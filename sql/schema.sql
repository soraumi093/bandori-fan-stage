-- ============================================================
-- BanDori Fan Stage — Supabase スキーマ
-- 使い方: Supabase Dashboard > SQL Editor にこのファイル全体を貼り付けて
--         1回だけ Run してください（再実行しても壊れないよう冪等に書いています）。
-- ============================================================

-- ---------- テーブル ----------

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  username text not null unique,
  display_name text not null default '',
  bio text not null default '',
  avatar_url text,
  language_pref text not null default 'en' check (language_pref in ('en', 'ja')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.posts (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references public.profiles (id) on delete cascade,
  category text not null check (category in ('songs', 'goods', 'game')),
  body text not null default '',
  image_url text, -- 写真なし（文字だけ）投稿のため NULL 可
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists posts_created_at_idx on public.posts (created_at desc);
create index if not exists posts_author_id_idx on public.posts (author_id);

create table if not exists public.likes (
  post_id uuid not null references public.posts (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (post_id, user_id)
);

-- 通報（運営最低限）。同じ人が同じ投稿を重複通報できないよう一意制約。
-- 管理者の確認は当面 Supabase Dashboard の Table Editor で行う
-- （status を resolved / dismissed に変える）。管理画面はベータ後に検討。
create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts (id) on delete cascade,
  reporter_id uuid not null references public.profiles (id) on delete cascade,
  reason text not null default '',
  status text not null default 'open'
    check (status in ('open', 'resolved', 'dismissed')),
  created_at timestamptz not null default now(),
  unique (post_id, reporter_id)
);

create index if not exists reports_status_created_at_idx
  on public.reports (status, created_at desc);

-- ---------- updated_at 自動更新 ----------

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists profiles_set_updated_at on public.profiles;
create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

drop trigger if exists posts_set_updated_at on public.posts;
create trigger posts_set_updated_at
  before update on public.posts
  for each row execute function public.set_updated_at();

-- ---------- 新規ユーザー登録時に profiles を自動作成 ----------

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, username, display_name)
  values (
    new.id,
    'fan_' || substr(replace(new.id::text, '-', ''), 1, 8),
    coalesce(new.raw_user_meta_data ->> 'display_name', '')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------- API ロールへの権限（RLS と併せて必要） ----------

grant usage on schema public to anon, authenticated;
grant select on public.profiles, public.posts, public.likes to anon;
grant select, insert, update, delete on public.profiles, public.posts, public.likes to authenticated;
-- 通報は「送る」と「自分の通報を見る」だけ。更新・削除は管理者（Dashboard）のみ。
grant select, insert on public.reports to authenticated;

-- ---------- RLS 有効化 ----------

alter table public.profiles enable row level security;
alter table public.posts enable row level security;
alter table public.likes enable row level security;
alter table public.reports enable row level security;

-- ---------- ポリシー: profiles（全員閲覧可・本人のみ作成/更新/削除） ----------

drop policy if exists "profiles are viewable by everyone" on public.profiles;
create policy "profiles are viewable by everyone"
  on public.profiles for select
  using (true);

drop policy if exists "users can insert their own profile" on public.profiles;
create policy "users can insert their own profile"
  on public.profiles for insert
  with check (auth.uid() = id);

drop policy if exists "users can update their own profile" on public.profiles;
create policy "users can update their own profile"
  on public.profiles for update
  using (auth.uid() = id)
  with check (auth.uid() = id);

drop policy if exists "users can delete their own profile" on public.profiles;
create policy "users can delete their own profile"
  on public.profiles for delete
  using (auth.uid() = id);

-- ---------- ポリシー: posts（全員閲覧可・本人のみ作成/更新/削除） ----------

drop policy if exists "posts are viewable by everyone" on public.posts;
create policy "posts are viewable by everyone"
  on public.posts for select
  using (true);

drop policy if exists "users can insert their own posts" on public.posts;
create policy "users can insert their own posts"
  on public.posts for insert
  with check (auth.uid() = author_id);

drop policy if exists "users can update their own posts" on public.posts;
create policy "users can update their own posts"
  on public.posts for update
  using (auth.uid() = author_id)
  with check (auth.uid() = author_id);

drop policy if exists "users can delete their own posts" on public.posts;
create policy "users can delete their own posts"
  on public.posts for delete
  using (auth.uid() = author_id);

-- ---------- ポリシー: likes（全員閲覧可・本人のみ作成/削除） ----------

drop policy if exists "likes are viewable by everyone" on public.likes;
create policy "likes are viewable by everyone"
  on public.likes for select
  using (true);

drop policy if exists "users can insert their own likes" on public.likes;
create policy "users can insert their own likes"
  on public.likes for insert
  with check (auth.uid() = user_id);

drop policy if exists "users can delete their own likes" on public.likes;
create policy "users can delete their own likes"
  on public.likes for delete
  using (auth.uid() = user_id);

-- ---------- ポリシー: reports（本人のみ通報・自分の通報だけ閲覧可） ----------

drop policy if exists "users can insert their own reports" on public.reports;
create policy "users can insert their own reports"
  on public.reports for insert
  with check (auth.uid() = reporter_id);

drop policy if exists "users can view their own reports" on public.reports;
create policy "users can view their own reports"
  on public.reports for select
  using (auth.uid() = reporter_id);

-- ---------- Storage: 投稿画像バケット post-images ----------

insert into storage.buckets (id, name, public)
values ('post-images', 'post-images', true)
on conflict (id) do nothing;

-- 読み取り: 公開バケットなので全員可
drop policy if exists "post images are publicly readable" on storage.objects;
create policy "post images are publicly readable"
  on storage.objects for select
  using (bucket_id = 'post-images');

-- アップロード: ログイン済みユーザーが自分のフォルダ（<user_id>/...）にだけ可
drop policy if exists "users can upload to their own folder" on storage.objects;
create policy "users can upload to their own folder"
  on storage.objects for insert
  with check (
    bucket_id = 'post-images'
    and auth.role() = 'authenticated'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "users can update their own post images" on storage.objects;
create policy "users can update their own post images"
  on storage.objects for update
  using (
    bucket_id = 'post-images'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "users can delete their own post images" on storage.objects;
create policy "users can delete their own post images"
  on storage.objects for delete
  using (
    bucket_id = 'post-images'
    and (storage.foldername(name))[1] = auth.uid()::text
  );
-- フォロー＋返信（コメント）追加。SQL Editorに貼ってRun（再実行可）。

create table if not exists public.follows (
  follower_id uuid not null references public.profiles (id) on delete cascade,
  following_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (follower_id, following_id),
  check (follower_id <> following_id)
);

create table if not exists public.comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts (id) on delete cascade,
  author_id uuid not null references public.profiles (id) on delete cascade,
  body text not null check (char_length(body) between 1 and 500),
  created_at timestamptz not null default now()
);

create index if not exists comments_post_id_idx on public.comments (post_id, created_at);

grant select on public.follows, public.comments to anon;
grant select, insert, delete on public.follows, public.comments to authenticated;

alter table public.follows enable row level security;
alter table public.comments enable row level security;

drop policy if exists "follows are viewable by everyone" on public.follows;
create policy "follows are viewable by everyone"
  on public.follows for select using (true);

drop policy if exists "users can follow as themselves" on public.follows;
create policy "users can follow as themselves"
  on public.follows for insert with check (auth.uid() = follower_id);

drop policy if exists "users can unfollow as themselves" on public.follows;
create policy "users can unfollow as themselves"
  on public.follows for delete using (auth.uid() = follower_id);

drop policy if exists "comments are viewable by everyone" on public.comments;
create policy "comments are viewable by everyone"
  on public.comments for select using (true);

drop policy if exists "users can insert their own comments" on public.comments;
create policy "users can insert their own comments"
  on public.comments for insert with check (auth.uid() = author_id);

drop policy if exists "users can delete their own comments" on public.comments;
create policy "users can delete their own comments"
  on public.comments for delete using (auth.uid() = author_id);

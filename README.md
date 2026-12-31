# BanDori Fan Stage

Unofficial BanG Dream! Fan Community — 非公式・非営利のファンSNSです。
株式会社ブシロードおよび関係会社とは一切関係ありません。

- 英語がデフォルト、画面右上の切替で日本語表示（UI文言のみ）
- 機能（この段階）: サインアップ／ログイン、プロフィール表示・編集、タイムライン（投稿の表示）
- 投稿カテゴリ: Songs / Goods / Game（写真なしの文字だけ投稿も可 ※投稿作成は次段階）

## セットアップの順序（大事：この順番で）

### 1. Supabase にテーブルを作る

1. Supabase Dashboard でプロジェクト `bandori-fan-stage` を開く
2. 左メニューの **SQL Editor** を開く
3. `sql/schema.sql` の中身を全部コピーして貼り付け、**Run** を押す
   - テーブル（profiles / posts / likes）、RLSポリシー、登録時のプロフィール自動作成、画像用バケット `post-images` がまとめて作られます

### 2. コードを GitHub に上げる

このフォルダ（`code/` の中身）を、GitHub リポジトリ `soraumi093/bandori-fan-stage` のルートに置きます。

- スマホだけの場合: GitHub のリポジトリ画面で「Add file → Upload files」からファイルをアップロード（フォルダ構成はこのフォルダの中身そのまま）
- PC がある場合: このフォルダで `git init` → commit → GitHub のリポジトリへ push

### 3. Vercel で公開する

1. Vercel ダッシュボードで **Add New → Project**
2. GitHub リポジトリ `bandori-fan-stage` を **Import**
3. Framework は Next.js が自動で選ばれるのでそのまま
4. **Environment Variables** に2つ追加する（値は Supabase Dashboard の Project Settings > API で確認）:
   - `NEXT_PUBLIC_SUPABASE_URL` = プロジェクトURL
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY` = Publishable key（anon public key）
   - ※ service_role などの秘密キーは入れないでください
5. **Deploy** を押す

### 4. Supabase 側のURL設定（メール確認リンク用）

1. Supabase Dashboard > Authentication > URL Configuration
2. **Site URL** に Vercel の公開URL（例: `https://bandori-fan-stage.vercel.app`）を設定
3. **Redirect URLs** に `https://<公開URL>/auth/callback` を追加

## ローカルで動かす場合（任意）

```bash
cp .env.local.example .env.local   # 中身に Supabase の URL と Publishable key を書く
npm install
npm run dev
```

## 技術構成

- Next.js (App Router) + React
- Supabase（認証・PostgreSQL・Storage）: `@supabase/supabase-js` / `@supabase/ssr`
- ホスティング: Vercel（Hobby）


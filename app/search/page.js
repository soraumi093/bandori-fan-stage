"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { useLanguage } from "@/lib/i18n/LanguageProvider";
import PostCard from "@/components/PostCard";

// アカウント検索＋投稿検索（MVP）。
// ユーザー名・表示名・投稿本文の部分一致（大文字小文字を区別しない）。
// 検索語に含まれる % や _ はワイルドカードとして扱わず、文字として探す。
function escapeLike(value) {
  return value.replace(/[\\%_]/g, (ch) => `\\${ch}`);
}

export default function SearchPage() {
  const { t } = useLanguage();
  const [keyword, setKeyword] = useState("");
  const [user, setUser] = useState(null);
  const [accounts, setAccounts] = useState(null);
  const [posts, setPosts] = useState(null);
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const supabase = createClient();
    supabase.auth.getUser().then(({ data }) => setUser(data.user ?? null));
  }, []);

  const handleSearch = async (event) => {
    event.preventDefault();
    const query = keyword.trim();
    if (!query || searching) return;

    setSearching(true);
    setError("");
    const supabase = createClient();
    const pattern = `%${escapeLike(query)}%`;

    const [byUsername, byDisplayName, postResult] = await Promise.all([
      supabase
        .from("profiles")
        .select("id, username, display_name, bio")
        .ilike("username", pattern)
        .limit(20),
      supabase
        .from("profiles")
        .select("id, username, display_name, bio")
        .ilike("display_name", pattern)
        .limit(20),
      supabase
        .from("posts")
        .select(
          "id, author_id, category, body, image_url, created_at, profiles!posts_author_id_fkey(username, display_name, avatar_url), likes(count)"
        )
        .ilike("body", pattern)
        .order("created_at", { ascending: false })
        .limit(50),
    ]);

    const firstError =
      byUsername.error ?? byDisplayName.error ?? postResult.error;
    if (firstError) {
      setError(firstError.message);
      setAccounts([]);
      setPosts([]);
    } else {
      // ユーザー名と表示名の両方に当たったアカウントは1件にまとめる
      const merged = new Map();
      for (const profile of [
        ...(byUsername.data ?? []),
        ...(byDisplayName.data ?? []),
      ]) {
        merged.set(profile.id, profile);
      }
      setAccounts([...merged.values()]);
      setPosts(postResult.data ?? []);
    }
    setSearching(false);
  };

  const handleDeleted = (postId) => {
    setPosts((current) =>
      current ? current.filter((post) => post.id !== postId) : current
    );
  };

  const hasSearched = accounts !== null && posts !== null;

  return (
    <>
      <h1 className="page-title">{t.search}</h1>
      <p className="page-subtitle">★ {t.searchHint}</p>

      <form className="form search-form" onSubmit={handleSearch}>
        <label>
          {t.search}
          <input
            type="search"
            value={keyword}
            onChange={(event) => setKeyword(event.target.value)}
            placeholder={t.searchPlaceholder}
          />
        </label>
        <button
          type="submit"
          className="button"
          disabled={searching || !keyword.trim()}
        >
          {searching ? t.searching : t.search}
        </button>
      </form>

      {error ? <p className="form-error">{error}</p> : null}

      {hasSearched ? (
        <>
          <h2 className="page-title search-section-title">{t.accounts}</h2>
          {accounts.length === 0 ? (
            <p className="empty-note">{t.noAccountsFound}</p>
          ) : (
            <div className="post-list">
              {accounts.map((profile) => (
                <article key={profile.id} className="profile-card">
                  <Link
                    href={`/u/${profile.username}`}
                    className="post-author"
                  >
                    {profile.display_name || profile.username}
                    <span className="post-username">@{profile.username}</span>
                  </Link>
                  {profile.bio ? (
                    <p className="profile-bio">{profile.bio}</p>
                  ) : null}
                </article>
              ))}
            </div>
          )}

          <h2 className="page-title search-section-title">{t.posts}</h2>
          {posts.length === 0 ? (
            <p className="empty-note">{t.noPostsFound}</p>
          ) : (
            <div className="post-list">
              {posts.map((post) => (
                <PostCard
                  key={post.id}
                  post={post}
                  currentUserId={user?.id ?? null}
                  onDeleted={handleDeleted}
                />
              ))}
            </div>
          )}
        </>
      ) : null}
    </>
  );
}

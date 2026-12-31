"use client";

import { useCallback, useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { useLanguage } from "@/lib/i18n/LanguageProvider";
import PostCard from "@/components/PostCard";
import PostForm from "@/components/PostForm";

// トップ＝タイムライン。投稿作成フォーム＋投稿一覧＋いいね操作。
// 投稿は新しい順に読み、投稿直後・削除直後は一覧をその場で更新する。
export default function TimelinePage() {
  const { t } = useLanguage();
  const [posts, setPosts] = useState(null);
  const [user, setUser] = useState(null);
  const [error, setError] = useState("");

  const loadPosts = useCallback(() => {
    const supabase = createClient();
    return supabase
      .from("posts")
      .select(
        "id, author_id, category, body, image_url, created_at, profiles!posts_author_id_fkey(username, display_name, avatar_url), likes(count)"
      )
      .order("created_at", { ascending: false })
      .limit(50)
      .then(({ data, error: queryError }) => {
        if (queryError) {
          setError(queryError.message);
          setPosts([]);
        } else {
          setPosts(data ?? []);
        }
      });
  }, []);

  useEffect(() => {
    const supabase = createClient();
    supabase.auth.getUser().then(({ data }) => setUser(data.user ?? null));
    loadPosts();
  }, [loadPosts]);

  const handlePosted = (newPost) => {
    // 投稿フォームから返ってきた1件を先頭に追加する
    setPosts((current) => (current ? [newPost, ...current] : [newPost]));
  };

  const handleDeleted = (postId) => {
    setPosts((current) =>
      current ? current.filter((post) => post.id !== postId) : current
    );
  };

  return (
    <>
      <h1 className="page-title">{t.siteName}</h1>
      <p className="page-subtitle">★ {t.tagline}</p>

      <PostForm user={user} onPosted={handlePosted} />

      <h2 className="page-title" style={{ fontSize: "1.1rem" }}>
        {t.timeline}
      </h2>

      {error ? <p className="form-error">{error}</p> : null}

      {posts === null ? (
        <p className="empty-note">{t.loading}</p>
      ) : posts.length === 0 ? (
        <p className="empty-note">{t.noPostsYet}</p>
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
  );
}

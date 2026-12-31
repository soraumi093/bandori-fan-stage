"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { useLanguage } from "@/lib/i18n/LanguageProvider";
import PostCard from "@/components/PostCard";

// 公開プロフィール：/u/<username> で誰でも見られる表示ページ
export default function PublicProfilePage() {
  const { t } = useLanguage();
  const params = useParams();
  const username = params.username;

  const [profile, setProfile] = useState(null);
  const [posts, setPosts] = useState([]);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    (async () => {
      const supabase = createClient();
      const { data: profileData } = await supabase
        .from("profiles")
        .select("*")
        .eq("username", username)
        .single();

      if (!profileData) {
        setNotFound(true);
        return;
      }
      setProfile(profileData);

      const { data: postData } = await supabase
        .from("posts")
        .select(
          "id, category, body, image_url, created_at, profiles!posts_author_id_fkey(username, display_name), likes(count)"
        )
        .eq("author_id", profileData.id)
        .order("created_at", { ascending: false })
        .limit(50);
      setPosts(postData ?? []);
    })();
  }, [username]);

  if (notFound) {
    return <p className="empty-note">@{username} — not found</p>;
  }

  if (!profile) {
    return <p className="empty-note">{t.loading}</p>;
  }

  return (
    <>
      <div className="profile-card">
        <p className="profile-display-name">
          {profile.display_name || profile.username}
        </p>
        <p className="profile-username">@{profile.username}</p>
        {profile.bio ? <p className="profile-bio">{profile.bio}</p> : null}
        <p className="profile-meta">
          {t.memberSince}: {new Date(profile.created_at).toLocaleDateString()}
        </p>
      </div>

      {posts.length === 0 ? (
        <p className="empty-note">{t.noPostsYet}</p>
      ) : (
        <div className="post-list">
          {posts.map((post) => (
            <PostCard key={post.id} post={post} />
          ))}
        </div>
      )}
    </>
  );
}

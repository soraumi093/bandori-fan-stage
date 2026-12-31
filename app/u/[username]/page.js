"use client";

import Link from "next/link";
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
  const [currentUserId, setCurrentUserId] = useState(null);
  const [isFollowing, setIsFollowing] = useState(false);
  const [followingList, setFollowingList] = useState([]);
  const [followersList, setFollowersList] = useState([]);
  const [followBusy, setFollowBusy] = useState(false);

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
          "id, author_id, category, body, image_url, created_at, profiles!posts_author_id_fkey(username, display_name, avatar_url), likes(count)"
        )
        .eq("author_id", profileData.id)
        .order("created_at", { ascending: false })
        .limit(50);
      setPosts(postData ?? []);

      const { data: userData } = await supabase.auth.getUser();
      const uid = userData.user?.id ?? null;
      setCurrentUserId(uid);

      const loadFollows = async () => {
        const [{ data: following }, { data: followers }] = await Promise.all([
          supabase
            .from("follows")
            .select("following_id, profiles!follows_following_id_fkey(username, display_name)")
            .eq("follower_id", profileData.id),
          supabase
            .from("follows")
            .select("follower_id, profiles!follows_follower_id_fkey(username, display_name)")
            .eq("following_id", profileData.id),
        ]);
        setFollowingList(following ?? []);
        setFollowersList(followers ?? []);
        setIsFollowing(
          Boolean(uid && (followers ?? []).some((f) => f.follower_id === uid))
        );
      };
      await loadFollows();
    })();
  }, [username]);

  const toggleFollow = async () => {
    if (!currentUserId || !profile || followBusy) return;
    setFollowBusy(true);
    const supabase = createClient();
    if (isFollowing) {
      await supabase
        .from("follows")
        .delete()
        .eq("follower_id", currentUserId)
        .eq("following_id", profile.id);
      setIsFollowing(false);
      setFollowersList((list) =>
        list.filter((f) => f.follower_id !== currentUserId)
      );
    } else {
      const { error } = await supabase.from("follows").insert({
        follower_id: currentUserId,
        following_id: profile.id,
      });
      if (!error) {
        setIsFollowing(true);
        const { data: me } = await supabase
          .from("profiles")
          .select("username, display_name")
          .eq("id", currentUserId)
          .single();
        setFollowersList((list) => [
          ...list,
          { follower_id: currentUserId, profiles: me },
        ]);
      }
    }
    setFollowBusy(false);
  };

  if (notFound) {
    return <p className="empty-note">@{username} — not found</p>;
  }

  if (!profile) {
    return <p className="empty-note">{t.loading}</p>;
  }

  return (
    <>
      <div className="profile-card">
        {profile.avatar_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img className="avatar-large" src={profile.avatar_url} alt="" />
        ) : null}
        <p className="profile-display-name">
          {profile.display_name || profile.username}
        </p>
        <p className="profile-username">@{profile.username}</p>
        {profile.bio ? <p className="profile-bio">{profile.bio}</p> : null}
        <p className="profile-meta">
          {t.memberSince}: {new Date(profile.created_at).toLocaleDateString()}
        </p>
        <p className="profile-meta">
          {t.following}: {followingList.length} / {t.followers}:{" "}
          {followersList.length}
        </p>
        {currentUserId && currentUserId !== profile.id ? (
          <button
            type="button"
            onClick={toggleFollow}
            disabled={followBusy}
            className="follow-button"
          >
            {isFollowing ? t.unfollow : t.follow}
          </button>
        ) : null}
        {followingList.length > 0 ? (
          <p className="profile-meta">
            {t.following}:{" "}
            {followingList.map((f) =>
              f.profiles ? (
                <Link key={f.following_id} href={`/u/${f.profiles.username}`}>
                  {f.profiles.display_name || f.profiles.username}{" "}
                </Link>
              ) : null
            )}
          </p>
        ) : null}
        {followersList.length > 0 ? (
          <p className="profile-meta">
            {t.followers}:{" "}
            {followersList.map((f) =>
              f.profiles ? (
                <Link key={f.follower_id} href={`/u/${f.profiles.username}`}>
                  {f.profiles.display_name || f.profiles.username}{" "}
                </Link>
              ) : null
            )}
          </p>
        ) : null}
      </div>

      {posts.length === 0 ? (
        <p className="empty-note">{t.noPostsYet}</p>
      ) : (
        <div className="post-list">
          {posts.map((post) => (
            <PostCard key={post.id} post={post} currentUserId={currentUserId} />
          ))}
        </div>
      )}
    </>
  );
}

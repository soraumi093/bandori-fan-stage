"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { useLanguage } from "@/lib/i18n/LanguageProvider";

// タイムライン上の投稿1件分の表示＋いいね操作＋自分の投稿の削除。
// likes テーブルの複合主キー (post_id, user_id) に合わせ、
// いいね済みなら削除・未いいねなら挿入でトグルする。
export default function PostCard({ post, currentUserId, onDeleted }) {
  const { t } = useLanguage();
  const author = post.profiles;
  const [liked, setLiked] = useState(false);
  const [likeCount, setLikeCount] = useState(post.likes?.[0]?.count ?? 0);
  const [likeBusy, setLikeBusy] = useState(false);
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [reportBusy, setReportBusy] = useState(false);
  const [reported, setReported] = useState(false);
  const [showReplies, setShowReplies] = useState(false);
  const [replies, setReplies] = useState(null);
  const [replyBody, setReplyBody] = useState("");
  const [replyBusy, setReplyBusy] = useState(false);
  const isOwnPost = currentUserId && post.author_id === currentUserId;

  useEffect(() => {
    setLikeCount(post.likes?.[0]?.count ?? 0);
  }, [post.likes]);

  useEffect(() => {
    if (!currentUserId) {
      setLiked(false);
      return;
    }
    const supabase = createClient();
    supabase
      .from("likes")
      .select("post_id")
      .eq("post_id", post.id)
      .eq("user_id", currentUserId)
      .maybeSingle()
      .then(({ data }) => setLiked(Boolean(data)));
  }, [currentUserId, post.id]);

  const toggleLike = async () => {
    if (!currentUserId || likeBusy) return;
    setLikeBusy(true);
    const supabase = createClient();
    try {
      if (liked) {
        const { error } = await supabase
          .from("likes")
          .delete()
          .eq("post_id", post.id)
          .eq("user_id", currentUserId);
        if (error) throw error;
        setLiked(false);
        setLikeCount((count) => Math.max(0, count - 1));
      } else {
        const { error } = await supabase
          .from("likes")
          .insert({ post_id: post.id, user_id: currentUserId });
        if (error) throw error;
        setLiked(true);
        setLikeCount((count) => count + 1);
      }
    } catch (err) {
      // 失敗時は表示を変えず、そのままにしておく（再タップで再試行できる）
      console.error("like toggle failed:", err.message);
    } finally {
      setLikeBusy(false);
    }
  };

  const handleDelete = async () => {
    if (!isOwnPost || deleteBusy) return;
    if (!window.confirm(t.deletePostConfirm)) return;
    setDeleteBusy(true);
    const supabase = createClient();
    const { error } = await supabase
      .from("posts")
      .delete()
      .eq("id", post.id);
    setDeleteBusy(false);
    if (!error && onDeleted) onDeleted(post.id);
  };

  // 他人の投稿を通報する。理由は任意。同じ投稿への重複通報は
  // reports の一意制約 (post_id, reporter_id) で弾かれる。
  const handleReport = async () => {
    if (!currentUserId || isOwnPost || reportBusy || reported) return;
    const reason = window.prompt(t.reportReasonPrompt, "");
    if (reason === null) return; // キャンセル
    setReportBusy(true);
    const supabase = createClient();
    const { error } = await supabase.from("reports").insert({
      post_id: post.id,
      reporter_id: currentUserId,
      reason: reason.trim().slice(0, 500),
    });
    setReportBusy(false);
    if (!error) {
      setReported(true);
      window.alert(t.reportSent);
    } else if (error.code === "23505") {
      setReported(true);
      window.alert(t.reportAlready);
    } else {
      console.error("report failed:", error.message);
      window.alert(t.reportFailed);
    }
  };

  const loadReplies = async () => {
    const supabase = createClient();
    const { data } = await supabase
      .from("comments")
      .select("id, body, created_at, author_id, profiles!comments_author_id_fkey(username, display_name)")
      .eq("post_id", post.id)
      .order("created_at", { ascending: true })
      .limit(100);
    setReplies(data ?? []);
  };

  const toggleReplies = async () => {
    const next = !showReplies;
    setShowReplies(next);
    if (next && replies === null) await loadReplies();
  };

  const submitReply = async (event) => {
    event.preventDefault();
    const body = replyBody.trim();
    if (!body || !currentUserId || replyBusy) return;
    setReplyBusy(true);
    const supabase = createClient();
    const { error } = await supabase
      .from("comments")
      .insert({ post_id: post.id, author_id: currentUserId, body });
    setReplyBusy(false);
    if (!error) {
      setReplyBody("");
      await loadReplies();
    } else {
      window.alert(error.message);
    }
  };

  return (
    <article className="post-card">
      <header className="post-card-header">
        {author ? (
          <Link href={`/u/${author.username}`} className="post-author">
            {author.display_name || author.username}
            <span className="post-username">@{author.username}</span>
          </Link>
        ) : (
          <span className="post-author">—</span>
        )}
        <span className="post-category">
          {t.categories[post.category] ?? post.category}
        </span>
      </header>

      {post.body ? <p className="post-body">{post.body}</p> : null}

      {post.image_url ? (
        // Supabase Storage の公開URLをそのまま表示する
        // eslint-disable-next-line @next/next/no-img-element
        <img src={post.image_url} alt="" className="post-image" />
      ) : null}

      <footer className="post-card-footer">
        <time dateTime={post.created_at}>
          {new Date(post.created_at).toLocaleString()}
        </time>
        <span className="post-actions">
          <button
            type="button"
            onClick={toggleLike}
            disabled={!currentUserId || likeBusy}
            className={liked ? "like-button liked" : "like-button"}
            title={currentUserId ? t.like : t.loginToLike}
            aria-pressed={liked}
          >
            ♥ {likeCount}
          </button>
          <button
            type="button"
            onClick={toggleReplies}
            className="delete-button"
          >
            {t.replies}
            {replies ? ` (${replies.length})` : ""}
          </button>
          {isOwnPost ? (
            <button
              type="button"
              onClick={handleDelete}
              disabled={deleteBusy}
              className="delete-button"
            >
              {t.deletePost}
            </button>
          ) : currentUserId ? (
            <button
              type="button"
              onClick={handleReport}
              disabled={reportBusy || reported}
              className="delete-button"
            >
              {t.reportPost}
            </button>
          ) : null}
        </span>
      </footer>

      {showReplies ? (
        <div className="replies">
          {replies === null ? (
            <p className="empty-note">{t.loading}</p>
          ) : replies.length === 0 ? (
            <p className="empty-note">{t.noRepliesYet}</p>
          ) : (
            replies.map((reply) => (
              <div key={reply.id} className="reply">
                {reply.profiles ? (
                  <Link
                    href={`/u/${reply.profiles.username}`}
                    className="post-author"
                  >
                    {reply.profiles.display_name || reply.profiles.username}
                    <span className="post-username">
                      @{reply.profiles.username}
                    </span>
                  </Link>
                ) : null}
                <p className="post-body">{reply.body}</p>
              </div>
            ))
          )}
          {currentUserId ? (
            <form onSubmit={submitReply} className="reply-form">
              <input
                value={replyBody}
                onChange={(event) => setReplyBody(event.target.value)}
                placeholder={t.writeReply}
                maxLength={500}
              />
              <button type="submit" disabled={replyBusy}>
                {t.reply}
              </button>
            </form>
          ) : (
            <p className="empty-note">{t.loginToReply}</p>
          )}
        </div>
      ) : null}
    </article>
  );
}

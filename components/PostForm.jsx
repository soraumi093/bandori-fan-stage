"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { useLanguage } from "@/lib/i18n/LanguageProvider";
import { categoryKeys } from "@/lib/i18n/dictionary";

// 投稿作成フォーム（写真は任意・文字だけ投稿OK）。
// schema.sql の posts テーブルと post-images バケットに合わせた作り。
// 使い方は page.js から <PostForm user={user} onPosted={...} /> と渡すだけ。
export default function PostForm({ user, onPosted }) {
  const { t } = useLanguage();
  const [category, setCategory] = useState("songs");
  const [body, setBody] = useState("");
  const [file, setFile] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  if (!user) {
    return <p className="form-note">{t.loginToPost}</p>;
  }

  const handleSubmit = async (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    if (!body.trim() && !file) {
      setError(t.postNeedsTextOrPhoto);
      return;
    }
    setBusy(true);
    setError("");

    try {
      const supabase = createClient();
      let imageUrl = null;

      if (file) {
        // 5MB超は無料枠の節約のため受け付けない
        if (file.size > 5 * 1024 * 1024) {
          throw new Error(t.imageTooLarge);
        }
        const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
        const path = `${user.id}/${Date.now()}-${safeName}`;
        const { error: uploadError } = await supabase.storage
          .from("post-images")
          .upload(path, file);
        if (uploadError) throw uploadError;
        const {
          data: { publicUrl },
        } = supabase.storage.from("post-images").getPublicUrl(path);
        imageUrl = publicUrl;
      }

      const { data, error: insertError } = await supabase
        .from("posts")
        .insert({
          author_id: user.id,
          category,
          body: body.trim(),
          image_url: imageUrl,
        })
        .select(
          "id, author_id, category, body, image_url, created_at, profiles!posts_author_id_fkey(username, display_name, avatar_url), likes(count)"
        )
        .single();
      if (insertError) throw insertError;

      setBody("");
      setFile(null);
      form.reset();
      if (onPosted) onPosted(data);
    } catch (err) {
      setError(err.message || String(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <form className="form post-form" onSubmit={handleSubmit}>
      <h2 className="post-form-title">{t.newPost}</h2>

      <label>
        {t.category}
        <select
          value={category}
          onChange={(event) => setCategory(event.target.value)}
        >
          {categoryKeys.map((key) => (
            <option key={key} value={key}>
              {t.categories[key]}
            </option>
          ))}
        </select>
      </label>

      <label>
        {t.writeComment}
        <textarea
          value={body}
          onChange={(event) => setBody(event.target.value)}
          rows={4}
          maxLength={1000}
          placeholder={t.writeComment}
        />
      </label>

      <label>
        {t.photoOptional}
        <input
          type="file"
          accept="image/*"
          onChange={(event) => setFile(event.target.files?.[0] ?? null)}
        />
      </label>

      {file ? <p className="form-note">{file.name}</p> : null}
      <p className="form-note">{t.postWithoutPhoto}</p>

      {error ? <p className="form-error">{error}</p> : null}

      <button type="submit" className="button" disabled={busy}>
        {busy ? t.posting : t.post}
      </button>
    </form>
  );
}

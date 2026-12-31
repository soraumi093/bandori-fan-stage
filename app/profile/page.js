"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { useLanguage } from "@/lib/i18n/LanguageProvider";

// 自分のプロフィール：表示＋編集
// username は半角英数字とアンダースコアのみ（URL に使うため）。重複すると保存時にエラーになる。
export default function MyProfilePage() {
  const { t, lang } = useLanguage();
  const supabase = createClient();

  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [username, setUsername] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [bio, setBio] = useState("");
  const [avatarFile, setAvatarFile] = useState(null);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    (async () => {
      const {
        data: { user: currentUser },
      } = await supabase.auth.getUser();
      setUser(currentUser);
      if (!currentUser) return;

      const { data } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", currentUser.id)
        .single();

      if (data) {
        setProfile(data);
        setUsername(data.username);
        setDisplayName(data.display_name);
        setBio(data.bio);
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    setSaved(false);

    const cleanedUsername = username.trim().toLowerCase();
    if (!/^[a-z0-9_]{3,20}$/.test(cleanedUsername)) {
      setError("Username: 3–20 chars, a–z / 0–9 / _ only.");
      setBusy(false);
      return;
    }

    let avatarUrl = profile.avatar_url;
    if (avatarFile) {
      const ext = avatarFile.name.split(".").pop() || "png";
      const path = `${user.id}/avatar-${Date.now()}.${ext}`;
      const { error: uploadError } = await supabase.storage
        .from("post-images")
        .upload(path, avatarFile);
      if (uploadError) {
        setBusy(false);
        setError(uploadError.message);
        return;
      }
      avatarUrl = supabase.storage.from("post-images").getPublicUrl(path).data.publicUrl;
    }

    const { error: updateError } = await supabase
      .from("profiles")
      .update({
        username: cleanedUsername,
        display_name: displayName.trim(),
        bio: bio.trim(),
        avatar_url: avatarUrl,
        language_pref: lang,
      })
      .eq("id", user.id);

    setBusy(false);
    if (updateError) {
      setError(updateError.message);
      return;
    }
    setSaved(true);
  };

  if (user === null) {
    return (
      <>
        <h1 className="page-title">{t.profile}</h1>
        <p className="empty-note">
          {t.loginRequired} <Link href="/login">{t.login}</Link>
        </p>
      </>
    );
  }

  if (!profile) {
    return <p className="empty-note">{t.loading}</p>;
  }

  return (
    <>
      <h1 className="page-title">{t.profile}</h1>
      <p className="page-subtitle">
        <Link href={`/u/${profile.username}`}>
          /u/{profile.username}
        </Link>
      </p>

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
      </div>

      <h2 className="page-title" style={{ fontSize: "1.1rem" }}>
        {t.editProfile}
      </h2>
      <form className="form" onSubmit={handleSave}>
        <label>
          {t.username}
          <input
            type="text"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
          />
        </label>
        <label>
          {t.displayName}
          <input
            type="text"
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
          />
        </label>
        <label>
          {t.avatar}
          <input
            type="file"
            accept="image/*"
            onChange={(e) => setAvatarFile(e.target.files?.[0] || null)}
          />
        </label>
        <label>
          {t.bio}
          <textarea
            rows={4}
            value={bio}
            onChange={(e) => setBio(e.target.value)}
          />
        </label>

        {error ? <p className="form-error">{error}</p> : null}
        {saved ? <p className="form-note">{t.saved}</p> : null}

        <button type="submit" className="button" disabled={busy}>
          {t.save}
        </button>
      </form>
    </>
  );
}

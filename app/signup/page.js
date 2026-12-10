"use client";

import { useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { useLanguage } from "@/lib/i18n/LanguageProvider";

// サインアップ（メールアドレス＋パスワード）
// 登録すると SQL のトリガーが profiles に初期プロフィールを自動作成する。
export default function SignupPage() {
  const { t } = useLanguage();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError("");

    const supabase = createClient();
    const { error: signUpError } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { display_name: displayName },
        emailRedirectTo: `${window.location.origin}/auth/callback`,
      },
    });

    setBusy(false);
    if (signUpError) {
      setError(signUpError.message);
      return;
    }
    setDone(true);
  };

  if (done) {
    return (
      <>
        <h1 className="page-title">{t.signup}</h1>
        <p className="form-note" style={{ marginTop: "1rem" }}>
          {t.checkEmail}
        </p>
        <p style={{ marginTop: "1rem" }}>
          <Link href="/login">{t.login}</Link>
        </p>
      </>
    );
  }

  return (
    <>
      <h1 className="page-title">{t.signup}</h1>
      <p className="page-subtitle">{t.tagline}</p>

      <form className="form" onSubmit={handleSubmit}>
        <label>
          {t.displayName}
          <input
            type="text"
            autoComplete="nickname"
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
          />
        </label>
        <label>
          {t.email}
          <input
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </label>
        <label>
          {t.password}
          <input
            type="password"
            required
            minLength={6}
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </label>

        {error ? <p className="form-error">{error}</p> : null}

        <button type="submit" className="button" disabled={busy}>
          {t.signup}
        </button>
        <p className="form-note">
          <Link href="/login">{t.login}</Link>
        </p>
      </form>
    </>
  );
}

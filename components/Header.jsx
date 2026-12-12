"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { useLanguage } from "@/lib/i18n/LanguageProvider";
import LanguageSwitcher from "./LanguageSwitcher";

// 共通ヘッダー：文字ロゴ（公式ロゴは使わない）＋ナビ＋言語切替
export default function Header() {
  const { t } = useLanguage();
  const [user, setUser] = useState(null);
  const supabase = createClient();

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => setUser(data.user));
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
    });
    return () => subscription.unsubscribe();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    window.location.href = "/";
  };

  return (
    <header className="site-header">
      <Link href="/" className="logo">
        <span className="logo-star" aria-hidden="true">
          ★
        </span>
        {t.siteName}
      </Link>

      <nav className="site-nav">
        <Link href="/">{t.timeline}</Link>
        <Link href="/search">{t.search}</Link>
        {user ? (
          <>
            <Link href="/profile">{t.profile}</Link>
            <button type="button" onClick={handleLogout} className="nav-button">
              {t.logout}
            </button>
          </>
        ) : (
          <>
            <Link href="/login">{t.login}</Link>
            <Link href="/signup">{t.signup}</Link>
          </>
        )}
        <LanguageSwitcher />
      </nav>
    </header>
  );
}

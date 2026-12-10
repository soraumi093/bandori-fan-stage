"use client";

import { useLanguage } from "@/lib/i18n/LanguageProvider";

// EN / 日本語 の切替ボタン
export default function LanguageSwitcher() {
  const { lang, setLang } = useLanguage();

  return (
    <div className="lang-switcher" role="group" aria-label="Language">
      <button
        type="button"
        className={lang === "en" ? "active" : ""}
        onClick={() => setLang("en")}
      >
        EN
      </button>
      <button
        type="button"
        className={lang === "ja" ? "active" : ""}
        onClick={() => setLang("ja")}
      >
        日本語
      </button>
    </div>
  );
}

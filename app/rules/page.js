"use client";

import { useLanguage } from "@/lib/i18n/LanguageProvider";

// 利用ルール（英語デフォルト／日本語切替）。
// 内容は仕様確定時の約束事：非公式・非営利、公式素材単体の投稿禁止、
// ゲーム画面は感想付き・個人情報なし。
export default function RulesPage() {
  const { t } = useLanguage();

  return (
    <section>
      <h1 className="page-title">{t.rulesTitle}</h1>
      <p className="page-subtitle">★ {t.tagline}</p>
      <div className="post-card rules-card">
        <p>{t.rulesIntro}</p>
        <ul className="rules-list">
          {t.rulesItems.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
        <p>{t.rulesOutro}</p>
      </div>
    </section>
  );
}

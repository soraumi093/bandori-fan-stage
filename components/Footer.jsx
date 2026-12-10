"use client";

import { useLanguage } from "@/lib/i18n/LanguageProvider";

// 共通フッター：非公式ファンサイトである旨の必須表記
export default function Footer() {
  const { t } = useLanguage();

  return (
    <footer className="site-footer">
      <p className="footer-title">
        BanDori Fan Stage — Unofficial BanG Dream! Fan Community
      </p>
      <p>{t.unofficial}</p>
    </footer>
  );
}

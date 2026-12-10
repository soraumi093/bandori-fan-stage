"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { dictionaries } from "./dictionary";

const LanguageContext = createContext({
  lang: "en",
  setLang: () => {},
  t: dictionaries.en,
});

// 言語切替の仕組み：選択は localStorage に保存し、次回も引き継ぐ。
// デフォルトは英語（海外ファンがメインターゲットのため）。
export function LanguageProvider({ children }) {
  const [lang, setLangState] = useState("en");

  useEffect(() => {
    const saved = window.localStorage.getItem("bfs-lang");
    if (saved === "en" || saved === "ja") {
      setLangState(saved);
    }
  }, []);

  const setLang = (next) => {
    setLangState(next);
    window.localStorage.setItem("bfs-lang", next);
  };

  return (
    <LanguageContext.Provider
      value={{ lang, setLang, t: dictionaries[lang] }}
    >
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  return useContext(LanguageContext);
}

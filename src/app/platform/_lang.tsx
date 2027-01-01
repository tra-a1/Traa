"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";

/**
 * Language state for the public platform site.
 *
 * English is the default (the owner asked for English); visitors can switch to
 * Khmer from the nav. The choice is remembered in localStorage for the whole
 * origin, so the chat app and the platform agree.
 */

export type Lang = "en" | "kh";

const KEY = "dopie.lang";

interface LangCtxValue {
  lang: Lang;
  setLang: (l: Lang) => void;
}

const LangCtx = createContext<LangCtxValue>({ lang: "en", setLang: () => {} });

export function LangProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Lang>("en");

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(KEY);
      if (saved === "en" || saved === "kh") setLangState(saved);
    } catch {
      /* storage blocked — keep the default */
    }
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang === "kh" ? "km" : "en";
  }, [lang]);

  const setLang = useCallback((l: Lang) => {
    setLangState(l);
    try {
      window.localStorage.setItem(KEY, l);
    } catch {
      /* ignore */
    }
  }, []);

  return <LangCtx.Provider value={{ lang, setLang }}>{children}</LangCtx.Provider>;
}

export function useLang() {
  return useContext(LangCtx);
}

export function LangSwitch() {
  const { lang, setLang } = useLang();
  const base = "rounded-md px-2 py-1 text-[11px] font-semibold transition";
  return (
    <div
      className="flex items-center rounded-lg border border-neutral-200 bg-neutral-50 p-0.5"
      role="group"
      aria-label="Language"
    >
      <button
        type="button"
        onClick={() => setLang("en")}
        aria-pressed={lang === "en"}
        className={`${base} ${lang === "en" ? "bg-neutral-900 text-white" : "text-neutral-500 hover:text-neutral-900"}`}
      >
        EN
      </button>
      <button
        type="button"
        onClick={() => setLang("kh")}
        aria-pressed={lang === "kh"}
        className={`${base} ${lang === "kh" ? "bg-neutral-900 text-white" : "text-neutral-500 hover:text-neutral-900"}`}
      >
        ខ្មែរ
      </button>
    </div>
  );
}

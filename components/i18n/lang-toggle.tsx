"use client";

import { useEffect, useState } from "react";
import { LANG_STORAGE_KEY } from "./ui-translator";

export function LangToggle() {
  const [lang, setLang] = useState<"vi" | "en">("vi");

  useEffect(() => {
    const saved = window.localStorage.getItem(LANG_STORAGE_KEY);
    setLang(saved === "en" ? "en" : "vi");
  }, []);

  const pick = (next: "vi" | "en") => {
    if (next === lang) return;
    window.localStorage.setItem(LANG_STORAGE_KEY, next);
    setLang(next);
    window.dispatchEvent(new Event("oak-lang-change"));
    if (next === "en") window.location.reload();
  };

  return (
    <span className="inline-flex items-center rounded border border-slate-700 overflow-hidden text-[11px] leading-none" data-no-translate>
      <button
        type="button"
        onClick={() => pick("vi")}
        className={`px-1.5 py-1 ${lang === "vi" ? "bg-blue-500 text-white" : "text-slate-400 hover:text-white"}`}
        aria-pressed={lang === "vi"}
      >
        VI
      </button>
      <button
        type="button"
        onClick={() => pick("en")}
        className={`px-1.5 py-1 ${lang === "en" ? "bg-blue-500 text-white" : "text-slate-400 hover:text-white"}`}
        aria-pressed={lang === "en"}
      >
        EN
      </button>
    </span>
  );
}

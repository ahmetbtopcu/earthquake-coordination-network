"use client";

import { useI18n } from "@/lib/i18n";

export default function LangToggle() {
  const { lang, setLang } = useI18n();
  const next = lang === "tr" ? "en" : "tr";
  return (
    <button
      type="button"
      onClick={() => setLang(next)}
      title={lang === "tr" ? "Switch to English" : "Türkçeye geç"}
      className="flex items-center gap-1 rounded-lg border border-cyan-700/50 bg-[#0c2540]/70 px-2.5 py-1 text-xs font-bold text-cyan-300 hover:border-cyan-400 hover:text-cyan-200 transition-colors"
    >
      <span>{lang === "tr" ? "EN" : "TR"}</span>
    </button>
  );
}

"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { API_BASE, authHeaders, getToken } from "@/lib/api";
import UserChip from "@/app/components/UserChip";
import LangToggle from "@/app/components/LangToggle";
import { useI18n } from "@/lib/i18n";

type Post = {
  id: number;
  user_id: number;
  author_label: string;
  body: string;
  created_at: string;
  phones?: string[];
};

const PHONE_RE = /(?:(?:\+90|0090|0)\s*)?(?:\(?[2-5][0-9]{2}\)?[\s\-]?)[0-9]{3}[\s\-]?[0-9]{2}[\s\-]?[0-9]{2}/g;

/** Metindeki telefon numaralarını turuncu vurgulu span'e çevirir */
function highlightPhones(text: string): React.ReactNode[] {
  const parts: React.ReactNode[] = [];
  let last = 0;
  let m: RegExpExecArray | null;
  PHONE_RE.lastIndex = 0;
  while ((m = PHONE_RE.exec(text)) !== null) {
    if (m.index > last) parts.push(text.slice(last, m.index));
    parts.push(
      <span key={m.index} className="font-mono font-semibold text-orange-300 bg-orange-500/15 px-0.5 rounded">
        {m[0]}
      </span>
    );
    last = m.index + m[0].length;
  }
  if (last < text.length) parts.push(text.slice(last));
  return parts;
}

export default function ToplulukPage() {
  const { t } = useI18n();
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [body, setBody] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const hasToken = typeof window !== "undefined" && !!getToken();

  const fetchPosts = () => {
    fetch(`${API_BASE}/api/community/posts`)
      .then((res) => (res.ok ? res.json() : []))
      .then((data) => setPosts(Array.isArray(data) ? data : []))
      .catch(() => setPosts([]))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchPosts();
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!body.trim() || !hasToken) return;
    setSubmitting(true);
    setError(null);
    fetch(`${API_BASE}/api/community/posts`, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...authHeaders() },
      body: JSON.stringify({ body: body.trim() }),
    })
      .then((res) => {
        if (!res.ok) return res.json().then((d) => { throw new Error(d.error || "Gönderilemedi."); });
        return res.json();
      })
      .then((newPost) => {
        setPosts((prev) => [newPost, ...prev]);
        setBody("");
      })
      .catch((err) => setError(err.message || "Bir hata oluştu."))
      .finally(() => setSubmitting(false));
  };

  return (
    <div className="min-h-screen bg-[#0c1929] text-cyan-100">
      <header className="border-b border-cyan-900/50 bg-[#0c1929]/95 backdrop-blur-sm">
        <div className="mx-auto max-w-3xl px-4 py-4 flex items-center justify-between">
          <Link href="/" className="text-cyan-300 hover:text-cyan-200 text-sm">{t("misc.backHome")}</Link>
          <h1 className="font-semibold text-white">{t("community.title")}</h1>
          <div className="flex items-center gap-2">
            <LangToggle />
            <UserChip />
            <Link href="/panel" className="text-cyan-300 hover:text-cyan-200 text-sm">{t("nav.panel")}</Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-4 py-6 space-y-6">
        <p className="text-sm text-cyan-200/80">{t("community.desc")}</p>

        {hasToken ? (
          <form onSubmit={handleSubmit} className="rounded-xl bg-[#0f172a]/90 border border-cyan-800/50 p-4 space-y-3">
            <label className="block text-sm font-medium text-cyan-200">{t("community.write")}</label>
            <textarea
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder={t("community.placeholder")}
              maxLength={2000}
              rows={3}
              className="w-full rounded-lg border border-cyan-700/50 bg-[#0f172a] text-white placeholder-cyan-500/60 px-3 py-2 resize-y"
            />
            {error && <p className="text-sm text-amber-300">{error}</p>}
            <button type="submit" disabled={submitting || !body.trim()}
              className="rounded-lg bg-emerald-500 hover:bg-emerald-400 text-white font-medium px-4 py-2 disabled:opacity-50">
              {submitting ? t("community.sharing") : t("community.share")}
            </button>
          </form>
        ) : (
          <div className="rounded-xl bg-cyan-500/10 border border-cyan-700/50 p-4 text-center text-cyan-200">
            {t("community.loginPrompt")}{" "}
            <Link href="/giris" className="text-cyan-300 hover:underline">{t("community.loginLink")}</Link>
            {" "}{t("community.or")}{" "}
            <Link href="/kayit" className="text-cyan-300 hover:underline">{t("community.registerLink")}</Link>.
          </div>
        )}

        <section>
          <h2 className="text-lg font-semibold text-white mb-3">{t("community.postsTitle")}</h2>
          {loading ? (
            <p className="text-cyan-400/80">{t("misc.loading")}</p>
          ) : posts.length === 0 ? (
            <p className="text-cyan-400/80 italic">{t("community.noPosts")}</p>
          ) : (
            <ul className="space-y-4">
              {posts.map((p) => {
                const hasPhone = p.phones && p.phones.length > 0;
                return (
                  <li
                    key={p.id}
                    className={`rounded-xl border p-4 ${hasPhone ? "bg-orange-500/8 border-orange-500/40" : "bg-[#0f172a]/90 border-cyan-800/50"}`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-2 flex-wrap">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-medium text-cyan-400">{p.author_label}</span>
                        {hasPhone && (
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-orange-500/25 border border-orange-500/50 text-orange-200">
                            <svg className="w-2.5 h-2.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                            </svg>
                            Acil İletişim
                          </span>
                        )}
                      </div>
                      <time className="text-xs text-cyan-500/80" dateTime={p.created_at}>
                        {new Date(p.created_at).toLocaleString("tr-TR")}
                      </time>
                    </div>
                    <p className="text-cyan-100 whitespace-pre-wrap break-words">
                      {hasPhone ? highlightPhones(p.body) : p.body}
                    </p>
                    {hasPhone && (
                      <p className="mt-2 text-[11px] text-orange-300/70 flex items-center gap-1">
                        <svg className="w-3 h-3 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                        Bu numaralar AFAD koordinasyon merkezine iletilmektedir.
                      </p>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </main>
    </div>
  );
}

"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { API_BASE, setToken, getToken, authHeaders } from "@/lib/api";
import LangToggle from "@/app/components/LangToggle";
import { useI18n } from "@/lib/i18n";

const DEMO_USERS = [
  { tc: "22222222222", labelKey: "demo.adminLabel" as const, badge: "ADMIN",    badgeColor: "bg-red-600",     featuresEn: ["Crisis Desk & Heat Map", "Blacklist Management", "CSV Export", "Manages all trucks"], featuresTr: ["Kriz Masası & Isı Haritası", "Kara Liste Yönetimi", "CSV/Excel Export", "Tüm tırları görür & yönetir"] },
  { tc: "33333333333", labelKey: "demo.coord"     as const, badge: "GÖNDEREN", badgeColor: "bg-emerald-700", featuresEn: ["Add & track trucks", "Fulfill needs", "QR cargo logging", "Community posts"],             featuresTr: ["Tır ekleme & takip", "İhtiyaç karşılama", "QR kargo kaydı", "Toplulukta paylaşım"] },
  { tc: "55555555555", labelKey: "demo.driver1"   as const, badge: "ŞOFÖR",    badgeColor: "bg-amber-700",   featuresEn: ["Driver Mode (one tap)", "2 active trucks en route", "Location & status update"],          featuresTr: ["Şoför Modu (tek dokunuş)", "Yolda 2 aktif tır", "Konum & durum güncelleme"] },
  { tc: "66666666666", labelKey: "demo.driver2"   as const, badge: "ŞOFÖR",    badgeColor: "bg-amber-700",   featuresEn: ["Driver Mode — different load", "Mobile kitchen + hygiene truck", "Status update"],       featuresTr: ["Şoför Modu — farklı yük tipi", "Seyyar mutfak + hijyen tırı", "Konum güncelleme"] },
  { tc: "99999999999", labelKey: "demo.volunteer" as const, badge: "GÖNÜLLÜ",  badgeColor: "bg-cyan-700",    featuresEn: ["Individual aid registration", "Community posting", "Send notifications"],                  featuresTr: ["Bireysel yardım kaydı", "Topluluk paylaşımı", "Bildirim gönderme"] },
  { tc: "11111111111", labelKey: "demo.victim1"   as const, badge: "ALACAK",   badgeColor: "bg-blue-700",    featuresEn: ["Shelter & Food & Medicine request", "Receive notifications", "See fulfilled requests"],    featuresTr: ["Barınak + Gıda + İlaç talebi", "Bildirim alma", "Karşılanan taleplerini görür"] },
  { tc: "44444444444", labelKey: "demo.victim2"   as const, badge: "ALACAK",   badgeColor: "bg-blue-700",    featuresEn: ["Emergency blood + Equipment", "Triage Red band", "Search & rescue alert"],                 featuresTr: ["Acil kan + Ekipman + Arama Kurtarma", "Triyaj Kırmızı band", "Arama kurtarma bildirimi"] },
  { tc: "77777777777", labelKey: "demo.victim3"   as const, badge: "ALACAK",   badgeColor: "bg-blue-700",    featuresEn: ["Psychological support request", "Clothing & shelter need", "Adıyaman region"],             featuresTr: ["Psikolojik destek talebi", "Giysi & barınak ihtiyacı", "Adıyaman bölgesi"] },
  { tc: "88888888888", labelKey: "demo.victim4"   as const, badge: "ALACAK",   badgeColor: "bg-blue-700",    featuresEn: ["Transport & search/rescue", "Malatya region", "Rubble report"],                            featuresTr: ["Nakliye + Arama kurtarma", "Malatya bölgesi", "Enkaz bildirimi"] },
];

export default function GirisPage() {
  const router = useRouter();
  const { t, lang } = useI18n();
  const [tc, setTc] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [checkingSession, setCheckingSession] = useState(true);
  const [showDemo, setShowDemo] = useState(false);

  useEffect(() => {
    if (!getToken()) { setCheckingSession(false); return; }
    fetch(`${API_BASE}/api/auth/me`, { headers: authHeaders() })
      .then((res) => { if (res.ok) { router.replace("/panel"); return; } setCheckingSession(false); })
      .catch(() => setCheckingSession(false));
  }, [router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/api/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tc: tc.trim(), password }),
      });
      const data = await res.json();
      if (!res.ok) { setError(data.error || t("login.errorTitle")); return; }
      setToken(data.token);
      router.push("/panel");
      router.refresh();
    } catch {
      setError(t("misc.connError"));
    } finally {
      setLoading(false);
    }
  };

  if (checkingSession) {
    return (
      <div className="min-h-screen bg-[#0c1929] text-cyan-100 flex items-center justify-center">
        <p className="text-cyan-300">{t("login.sessionChecking")}</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0c1929] text-cyan-100 flex flex-col">
      <header className="border-b border-cyan-900/50 bg-[#0c1929]/90 backdrop-blur-sm">
        <div className="mx-auto max-w-4xl px-4 py-4 flex items-center justify-between">
          <Link href="/" className="text-cyan-300 hover:text-cyan-200 text-sm transition-colors">
            {t("misc.backHome")}
          </Link>
          <LangToggle />
        </div>
      </header>

      <main className="flex-1 flex flex-col items-center justify-start p-4 py-10 gap-6">
        <div className="w-full max-w-sm">
          <h1 className="text-xl font-bold text-white mb-6">{t("login.title")}</h1>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-cyan-200 mb-1">{t("login.tc")}</label>
              <input
                type="text"
                inputMode="numeric"
                maxLength={11}
                value={tc}
                onChange={(e) => setTc(e.target.value.replace(/\D/g, ""))}
                className="w-full rounded-lg border border-cyan-700/50 bg-[#0f172a] text-white placeholder-cyan-500/60 px-3 py-2 focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500/50 outline-none transition-colors"
                placeholder="12345678901"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-cyan-200 mb-1">{t("login.password")}</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-lg border border-cyan-700/50 bg-[#0f172a] text-white px-3 py-2 focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500/50 outline-none transition-colors"
                required
              />
            </div>
            {error && (
              <div className="text-sm text-amber-200 border border-amber-500/40 bg-amber-500/10 px-4 py-3 rounded-lg">
                <p className="font-medium">{t("login.errorTitle")}</p>
                <p className="mt-1">{error}</p>
              </div>
            )}
            <button type="submit" disabled={loading} className="w-full rounded-lg bg-emerald-500 hover:bg-emerald-400 text-white py-2 font-medium disabled:opacity-50 transition-colors">
              {loading ? t("login.loading") : t("login.submit")}
            </button>
          </form>
          <p className="mt-4 text-sm text-cyan-300/90 text-center">
            {t("login.noAccount")}{" "}
            <Link href="/kayit" className="text-cyan-300 hover:text-cyan-200 underline">{t("login.registerLink")}</Link>.
          </p>
        </div>

        {/* Demo hesapları paneli */}
        <div className="w-full max-w-3xl">
          <button
            type="button"
            onClick={() => setShowDemo((v) => !v)}
            className="w-full flex items-center justify-between px-4 py-3 rounded-xl border border-cyan-700/50 bg-[#0f172a]/80 text-sm font-medium text-cyan-200 hover:border-cyan-500 transition-colors"
          >
            <span>{t("login.demoToggle")}</span>
            <span className="text-cyan-400 text-lg leading-none">{showDemo ? "▲" : "▼"}</span>
          </button>

          {showDemo && (
            <div className="mt-2 rounded-xl border border-cyan-800/50 bg-[#0a1628]/95 p-4 space-y-3">
              <p className="text-xs text-cyan-400/80 mb-3">
                {t("login.demoPassword")} <span className="font-mono font-bold text-cyan-300">123456</span>
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {DEMO_USERS.map((u) => (
                  <button
                    key={u.tc}
                    type="button"
                    onClick={() => { setTc(u.tc); setPassword("123456"); setShowDemo(false); }}
                    className="text-left rounded-lg border border-cyan-800/60 bg-[#0f172a] hover:border-cyan-500 hover:bg-[#0f172a]/80 p-3 transition-colors group"
                  >
                    <div className="flex items-center gap-2 mb-1.5">
                      <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${u.badgeColor} text-white`}>{u.badge}</span>
                      <span className="font-medium text-white text-sm group-hover:text-cyan-200">{t(u.labelKey)}</span>
                    </div>
                    <p className="font-mono text-xs text-cyan-400 mb-2">{u.tc}</p>
                    <ul className="space-y-0.5">
                      {(lang === "en" ? u.featuresEn : u.featuresTr).map((f, i) => (
                        <li key={i} className="text-xs text-cyan-300/80 flex items-start gap-1">
                          <span className="text-cyan-500 mt-0.5">›</span>{f}
                        </li>
                      ))}
                    </ul>
                  </button>
                ))}
              </div>
              <p className="text-xs text-cyan-500/60 mt-2 pt-2 border-t border-cyan-900/50">
                {t("login.demoNote")}
              </p>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { API_BASE, setToken, getToken, authHeaders } from "@/lib/api";
import LangToggle from "@/app/components/LangToggle";
import { useI18n } from "@/lib/i18n";

const TIP_GONDERECEK = "yardim_gonderecek";
const TIP_ALACAK = "yardim_alacak";

export default function KayitPage() {
  const router = useRouter();
  const { t } = useI18n();
  const searchParams = useSearchParams();
  const tipParam = searchParams.get("tip");
  const [userType, setUserType] = useState<string>(TIP_ALACAK);
  const [tc, setTc] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [checkingSession, setCheckingSession] = useState(true);

  useEffect(() => {
    if (tipParam === TIP_GONDERECEK || tipParam === TIP_ALACAK) setUserType(tipParam);
  }, [tipParam]);

  // Zaten giriş yapılmışsa panele yönlendir
  useEffect(() => {
    if (!getToken()) {
      setCheckingSession(false);
      return;
    }
    fetch(`${API_BASE}/api/auth/me`, { headers: authHeaders() })
      .then((res) => {
        if (res.ok) router.replace("/panel");
        else setCheckingSession(false);
      })
      .catch(() => setCheckingSession(false));
  }, [router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (tc.replace(/\D/g, "").length !== 11) {
      setError("TC Kimlik No 11 haneli olmalıdır");
      return;
    }
    if (password.length < 6) {
      setError("Şifre en az 6 karakter olmalıdır");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/api/auth/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tc: tc.trim().replace(/\D/g, ""),
          password,
          user_type: userType,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Kayıt tamamlanamadı. Bilgileri kontrol edip tekrar deneyin.");
        return;
      }
      setToken(data.token);
      router.push("/panel");
      router.refresh();
    } catch (err) {
      setError("Bağlantı zayıf. İnternet bağlantınızı kontrol edin veya sayfayı yenileyip tekrar deneyin.");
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

      <main className="flex-1 flex items-center justify-center p-4">
        <div className="w-full max-w-sm">
          <h1 className="text-xl font-bold text-white mb-6">{t("register.title")}</h1>

          <div className="flex gap-2 mb-6">
            <button
              type="button"
              onClick={() => setUserType(TIP_GONDERECEK)}
              className={`flex-1 py-2 rounded-lg border text-sm font-medium transition-colors ${
                userType === TIP_GONDERECEK
                  ? "border-cyan-500 bg-cyan-500/20 text-cyan-200"
                  : "border-cyan-700/50 text-cyan-400/80 hover:border-cyan-600"
              }`}
            >
              {t("register.sender")}
            </button>
            <button
              type="button"
              onClick={() => setUserType(TIP_ALACAK)}
              className={`flex-1 py-2 rounded-lg border text-sm font-medium transition-colors ${
                userType === TIP_ALACAK
                  ? "border-emerald-500 bg-emerald-500/20 text-emerald-200"
                  : "border-cyan-700/50 text-cyan-400/80 hover:border-cyan-600"
              }`}
            >
              {t("register.receiver")}
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-cyan-200 mb-1">{t("register.tc")}</label>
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
              <label className="block text-sm font-medium text-cyan-200 mb-1">{t("register.password")}</label>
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
            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-lg bg-emerald-500 hover:bg-emerald-400 text-white py-2 font-medium disabled:opacity-50 transition-colors"
            >
              {loading ? t("register.loading") : t("register.submit")}
            </button>
          </form>
          <p className="mt-4 text-sm text-cyan-300/90 text-center">
            {t("register.haveAccount")}{" "}
            <Link href="/giris" className="text-cyan-300 hover:text-cyan-200 underline">{t("register.loginLink")}</Link>.
          </p>
        </div>
      </main>
    </div>
  );
}

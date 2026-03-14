"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { API_BASE, authHeaders, getToken, clearToken } from "@/lib/api";
import UserChip from "@/app/components/UserChip";
import LangToggle from "@/app/components/LangToggle";
import { useI18n } from "@/lib/i18n";

type Supply = {
  id: number;
  user_id: number;
  title: string;
  plaka: string;
  current_location: string;
  eta: string;
  status: string;
  warehouse_id?: number;
};

export default function SurucuPage() {
  const router = useRouter();
  const { t } = useI18n();
  const [userId, setUserId] = useState<number | null>(null);
  const [supplies, setSupplies] = useState<Supply[]>([]);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState<number | null>(null);

  useEffect(() => {
    if (!getToken()) { router.push("/giris"); return; }
    Promise.all([
      fetch(`${API_BASE}/api/auth/me`, { headers: authHeaders() }).then((r) => (r.ok ? r.json() : null)),
      fetch(`${API_BASE}/api/supplies`, { headers: authHeaders() }).then((r) => (r.ok ? r.json() : [])),
    ])
      .then(([me, data]) => {
        if (!me) { clearToken(); router.push("/giris"); return; }
        // Sadece gönderen ve admin erişebilir
        if (me.user_type !== "yardim_gonderecek" && !me.is_admin) {
          router.push("/panel");
          return;
        }
        setUserId(me.id);
        const list = Array.isArray(data) ? data : [];
        setSupplies(list.filter((s: Supply) => s.user_id === me.id && s.status !== "teslim_edildi"));
      })
      .catch(() => setSupplies([]))
      .finally(() => setLoading(false));
  }, [router]);

  const updateStatus = async (supplyId: number, status: string) => {
    setUpdating(supplyId);
    try {
      const res = await fetch(`${API_BASE}/api/supplies/${supplyId}`, {
        method: "PATCH",
        headers: authHeaders(),
        body: JSON.stringify({ status }),
      });
      if (!res.ok) return;
      const updated = await res.json();
      setSupplies((prev) => prev.map((s) => (s.id === supplyId ? updated : s)).filter((s) => s.status !== "teslim_edildi"));
    } catch {}
    finally { setUpdating(null); }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0c1929] flex items-center justify-center">
        <p className="text-cyan-300">{t ? t("misc.loading") : "Yükleniyor…"}</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0c1929] text-cyan-100 pb-24">
      <header className="border-b border-cyan-900/50 bg-[#0c1929]/95 backdrop-blur-sm sticky top-0 z-10">
        <div className="mx-auto max-w-2xl px-4 py-4 flex items-center justify-between">
          <Link href="/panel" className="text-sm text-cyan-300 hover:text-cyan-200">← {t("nav.panel")}</Link>
          <span className="font-semibold text-white">{t("driver.title")}</span>
          <div className="flex items-center gap-2">
            <LangToggle />
            <UserChip />
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-2xl px-4 py-6 space-y-6">
        <p className="text-sm text-cyan-200/80">{t("driver.info")}</p>

        {supplies.length === 0 ? (
          <div className="rounded-xl border border-cyan-800/50 bg-[#0f172a]/90 p-8 text-center">
            <p className="text-cyan-400/80">{t("driver.noTrucks")}</p>
            <Link href="/panel" className="mt-4 inline-block text-cyan-300 hover:text-cyan-200 underline">
              {t("driver.addFromPanel")}
            </Link>
          </div>
        ) : (
          <ul className="space-y-4">
            {supplies.map((s) => (
              <li key={s.id} className="rounded-xl border-2 border-cyan-700/50 bg-[#0f172a]/90 p-4">
                <p className="font-semibold text-white">{s.title}</p>
                {s.plaka && <p className="text-sm text-cyan-400/80">{t("driver.plate")} {s.plaka}</p>}
                {s.current_location && <p className="text-sm text-cyan-200/90 mt-1">{t("driver.location")} {s.current_location}</p>}

                <div className="mt-4 grid grid-cols-1 gap-2">
                  <button type="button" onClick={() => updateStatus(s.id, "yolda")} disabled={updating === s.id}
                    className="rounded-xl py-4 bg-cyan-600 text-white font-bold text-lg hover:bg-cyan-500 disabled:opacity-50 touch-manipulation">
                    {t("driver.enRoute")}
                  </button>
                  <button type="button" onClick={() => updateStatus(s.id, "yolda")} disabled={updating === s.id}
                    className="rounded-xl py-4 bg-amber-500 text-white font-bold text-lg hover:bg-amber-400 disabled:opacity-50 touch-manipulation">
                    {t("driver.obstacle")}
                  </button>
                  <button type="button" onClick={() => updateStatus(s.id, "teslim_edildi")} disabled={updating === s.id}
                    className="rounded-xl py-4 bg-emerald-600 text-white font-bold text-lg hover:bg-emerald-500 disabled:opacity-50 touch-manipulation">
                    {t("driver.delivered")}
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </main>
    </div>
  );
}

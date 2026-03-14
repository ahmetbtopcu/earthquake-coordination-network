"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { API_BASE, authHeaders, getToken, clearToken } from "@/lib/api";
import UserChip from "@/app/components/UserChip";
import LangToggle from "@/app/components/LangToggle";
import { useI18n } from "@/lib/i18n";

type BlacklistEntry = {
  id: number;
  identifier_type: string;
  identifier_value: string;
  reason: string;
  created_at: string;
};

export default function KaraListePage() {
  const router = useRouter();
  const { t } = useI18n();
  const [list, setList] = useState<BlacklistEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({ identifier_type: "tc" as "tc" | "user_id" | "phone", identifier_value: "", reason: "Suistimal" });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchList = () => {
    fetch(`${API_BASE}/api/blacklist`, { headers: authHeaders() })
      .then((res) => {
        if (!res.ok && res.status === 401) {
          clearToken();
          router.push("/giris");
          return [];
        }
        return res.ok ? res.json() : [];
      })
      .then((data) => setList(Array.isArray(data) ? data : []))
      .catch(() => setList([]));
  };

  useEffect(() => {
    if (!getToken()) { router.push("/giris"); return; }
    fetch(`${API_BASE}/api/auth/me`, { headers: authHeaders() })
      .then((r) => (r.ok ? r.json() : null))
      .then((me) => {
        if (!me) { clearToken(); router.push("/giris"); return; }
        // Sadece admin erişebilir
        if (!me.is_admin) { router.push("/panel"); return; }
        fetchList();
        setLoading(false);
      })
      .catch(() => router.push("/panel"));
  }, [router]);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.identifier_value.trim()) return;
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch(`${API_BASE}/api/blacklist`, {
        method: "POST",
        headers: authHeaders(),
        body: JSON.stringify({
          identifier_type: form.identifier_type,
          identifier_value: form.identifier_value.trim(),
          reason: form.reason.trim() || "Suistimal",
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || "Eklenemedi.");
        return;
      }
      setForm({ ...form, identifier_value: "" });
      fetchList();
    } catch {
      setError("Bağlantı hatası.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleRemove = async (id: number) => {
    try {
      const res = await fetch(`${API_BASE}/api/blacklist/${id}`, {
        method: "DELETE",
        headers: authHeaders(),
      });
      if (res.ok) fetchList();
    } catch {}
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0c1929] flex items-center justify-center">
        <p className="text-cyan-300">Yükleniyor…</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0c1929] text-cyan-100">
      <header className="border-b border-cyan-900/50 bg-[#0c1929]/95 backdrop-blur-sm">
        <div className="mx-auto max-w-2xl px-4 py-4 flex items-center justify-between">
          <Link href="/panel" className="text-sm text-cyan-300 hover:text-cyan-200">← {t("nav.panel")}</Link>
          <span className="font-semibold text-white">{t("admin.blacklistTitle")}</span>
          <div className="flex items-center gap-2"><LangToggle /><UserChip /></div>
        </div>
      </header>

      <main className="mx-auto max-w-2xl px-4 py-6 space-y-6">
        <p className="text-sm text-cyan-200/80">
          Suistimal veya sahte ihbar yapan TC / kullanıcı / telefon numaralarını buradan sisteme ekleyin. Kara listedekiler talep açamaz ve kendilerine yardım karşılanamaz.
        </p>

        <form onSubmit={handleAdd} className="p-4 rounded-xl bg-[#0f172a]/90 border border-cyan-800/50 space-y-3">
          <h2 className="font-medium text-white">Listeye ekle</h2>
          {error && <p className="text-sm text-amber-300">{error}</p>}
          <div>
            <label className="block text-sm font-medium text-cyan-200 mb-1">Tür</label>
            <select
              value={form.identifier_type}
              onChange={(e) => setForm((f) => ({ ...f, identifier_type: e.target.value as "tc" | "user_id" | "phone" }))}
              className="w-full rounded-lg border border-cyan-700/50 bg-[#0f172a] text-white px-3 py-2"
            >
              <option value="tc">TC Kimlik No</option>
              <option value="user_id">Kullanıcı ID</option>
              <option value="phone">Telefon</option>
            </select>
          </div>
          <input
            type="text"
            placeholder={form.identifier_type === "tc" ? "11 haneli TC" : form.identifier_type === "phone" ? "Telefon numarası" : "Kullanıcı ID"}
            value={form.identifier_value}
            onChange={(e) => setForm((f) => ({ ...f, identifier_value: e.target.value }))}
            className="w-full rounded-lg border border-cyan-700/50 bg-[#0f172a] text-white placeholder-cyan-500/60 px-3 py-2"
          />
          <input
            type="text"
            placeholder="Sebep (örn. Sahte ihbar)"
            value={form.reason}
            onChange={(e) => setForm((f) => ({ ...f, reason: e.target.value }))}
            className="w-full rounded-lg border border-cyan-700/50 bg-[#0f172a] text-white placeholder-cyan-500/60 px-3 py-2"
          />
          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-lg bg-red-600 text-white py-2 font-medium hover:bg-red-500 disabled:opacity-50"
          >
            {submitting ? "Ekleniyor…" : "Kara listeye ekle"}
          </button>
        </form>

        <div>
          <h2 className="font-medium text-white mb-2">Kayıtlı liste</h2>
          {list.length === 0 ? (
            <p className="text-cyan-400/80 text-sm italic">Henüz kayıt yok.</p>
          ) : (
            <ul className="space-y-2">
              {list.map((b) => (
                <li
                  key={b.id}
                  className="flex items-center justify-between gap-2 p-3 rounded-lg bg-[#0f172a]/90 border border-cyan-800/50"
                >
                  <div>
                    <span className="font-mono text-sm text-white">{b.identifier_value}</span>
                    <span className="ml-2 text-xs text-cyan-400/80">({b.identifier_type})</span>
                    <p className="text-xs text-cyan-200/80 mt-0.5">{b.reason}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleRemove(b.id)}
                    className="text-sm text-red-300 hover:text-red-200 shrink-0"
                  >
                    Kaldır
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </main>
    </div>
  );
}

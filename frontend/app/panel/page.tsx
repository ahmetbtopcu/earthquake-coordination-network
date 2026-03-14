"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { API_BASE, authHeaders, getToken, clearToken } from "@/lib/api";
import { getCached, setCached, addQueuedAction, CACHE_KEYS } from "@/lib/offline-db";
import UseMyLocationButton from "@/app/components/UseMyLocationButton";
import CategoryCards from "@/app/components/CategoryCards";
import PanelSkeleton from "@/app/components/PanelSkeleton";
import StatusBadge from "@/app/components/StatusBadge";
import BottomNav from "@/app/components/BottomNav";
import SmsFallback from "@/app/components/SmsFallback";
import { useLiteMode } from "@/lib/useLiteMode";
import TriageNeedsView from "@/app/components/TriageNeedsView";
import UserChip from "@/app/components/UserChip";
import LangToggle from "@/app/components/LangToggle";
import { useI18n } from "@/lib/i18n";

type User = { id: number; tc: string; user_type: string; is_admin?: boolean };
type Need = {
  id: number;
  user_id: number;
  title: string;
  description: string;
  category: string;
  location?: string;
  status: string;
  created_at: string;
  flagged?: boolean;
  flag_reason?: string;
  urgency_score?: number;
  triage_band?: string;
};
type Supply = {
  id: number;
  user_id: number;
  title: string;
  content_summary: string;
  plaka: string;
  renk: string;
  current_location: string;
  eta: string;
  status: string;
  created_at: string;
  warehouse_id?: number;
};
type Warehouse = { id: number; name: string; location: string; status: string };
type CargoItem = { id: number; supply_id: number; qr_code: string; description: string; status: string; proof_url?: string; delivered_at?: string };

const UserTypeDonor = "donor";
const UserTypeRecipient = "recipient";

export default function PanelPage() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [needs, setNeeds] = useState<Need[]>([]);
  const [form, setForm] = useState({ title: "", description: "", category: "Diğer", location: "" });
  const [needSearch, setNeedSearch] = useState("");
  const [supplySearch, setSupplySearch] = useState("");
  const [supplies, setSupplies] = useState<Supply[]>([]);
  const [warehouses, setWarehouses] = useState<Warehouse[]>([]);
  const [cargoBySupply, setCargoBySupply] = useState<Record<number, CargoItem[]>>({});
  const [supplyForm, setSupplyForm] = useState({
    title: "",
    content_summary: "",
    plaka: "",
    renk: "",
    current_location: "",
    eta: "",
    warehouse_id: "" as string | number,
  });
  const [editingSupply, setEditingSupply] = useState<number | null>(null);
  const [supplyEdit, setSupplyEdit] = useState({ plaka: "", renk: "", current_location: "", eta: "" });
  const [notifications, setNotifications] = useState<{ id: number; title: string; body: string; read: boolean; created_at: string }[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [showNotifications, setShowNotifications] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [supplySubmitting, setSupplySubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fulfillProofUrl, setFulfillProofUrl] = useState<Record<number, string>>({});
  const [cargoDescription, setCargoDescription] = useState<Record<number, string>>({});
  const [expandedCargoSupplyId, setExpandedCargoSupplyId] = useState<number | null>(null);
  const [queuedSuccess, setQueuedSuccess] = useState<string | null>(null);
  const [showTriageView, setShowTriageView] = useState(false);
  const liteMode = useLiteMode();

  useEffect(() => {
    if (!getToken()) {
      router.push("/login");
      return;
    }
    fetch(`${API_BASE}/api/auth/me`, { headers: authHeaders() })
      .then((res) => {
        if (!res.ok) {
          clearToken();
          router.push("/login");
          return null;
        }
        return res.json();
      })
      .then((data) => {
        if (data) setUser(data);
      })
      .finally(() => setLoading(false));
  }, [router]);

  useEffect(() => {
    if (!user) return;
    const loadNeeds = () => {
      if (!navigator.onLine) {
        getCached<Need[]>(CACHE_KEYS.NEEDS).then((c) => c && setNeeds(c));
        return;
      }
      const url = liteMode
        ? `${API_BASE}/api/needs?fields=id,title,location,category,status,urgency_score,triage_band,created_at`
        : `${API_BASE}/api/needs`;
      fetch(url, { headers: authHeaders() })
        .then((res) => res.ok ? res.json() : [])
        .then((data) => {
          const list = Array.isArray(data) ? data : [];
          setNeeds(list);
          setCached(CACHE_KEYS.NEEDS, list);
        })
        .catch(() => getCached<Need[]>(CACHE_KEYS.NEEDS).then((c) => c && setNeeds(c)));
    };
    const loadSupplies = () => {
      if (!navigator.onLine) {
        getCached<Supply[]>(CACHE_KEYS.SUPPLIES).then((c) => c && setSupplies(c));
        return;
      }
      fetch(`${API_BASE}/api/supplies`, { headers: authHeaders() })
        .then((res) => res.ok ? res.json() : [])
        .then((data) => {
          const list = Array.isArray(data) ? data : [];
          setSupplies(list);
          setCached(CACHE_KEYS.SUPPLIES, list);
        })
        .catch(() => getCached<Supply[]>(CACHE_KEYS.SUPPLIES).then((c) => c && setSupplies(c)));
    };
    loadNeeds();
    loadSupplies();
    fetch(`${API_BASE}/api/notifications`, { headers: authHeaders() })
      .then((res) => res.ok ? res.json() : { notifications: [], unread_count: 0 })
      .then((data) => {
        setNotifications(Array.isArray(data.notifications) ? data.notifications : []);
        setUnreadCount(data.unread_count ?? 0);
      })
      .catch(() => {});
    fetch(`${API_BASE}/api/warehouses`, { headers: authHeaders() })
      .then((res) => res.ok ? res.json() : [])
      .then((data) => setWarehouses(Array.isArray(data) ? data : []))
      .catch(() => setWarehouses([]));
  }, [user, liteMode]);

  const fetchCargoForSupply = (supplyId: number) => {
    fetch(`${API_BASE}/api/supplies/${supplyId}/cargo`, { headers: authHeaders() })
      .then((res) => res.ok ? res.json() : [])
      .then((data) => setCargoBySupply((prev) => ({ ...prev, [supplyId]: Array.isArray(data) ? data : [] })))
      .catch(() => {});
  };

  const refreshNotifications = () => {
    if (!user) return;
    fetch(`${API_BASE}/api/notifications`, { headers: authHeaders() })
      .then((res) => res.ok ? res.json() : { notifications: [], unread_count: 0 })
      .then((data) => {
        setNotifications(Array.isArray(data.notifications) ? data.notifications : []);
        setUnreadCount(data.unread_count ?? 0);
      })
      .catch(() => {});
  };

  const handleCreateNeed = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim()) return;
    setSubmitting(true);
    setError(null);
    setQueuedSuccess(null);
    const payload = {
      title: form.title.trim(),
      description: form.description.trim(),
      category: form.category,
      location: form.location.trim(),
    };
    if (!navigator.onLine) {
      addQueuedAction("create_need", payload).then(() => {
        const tempId = -Date.now();
        setNeeds((prev) => [...prev, { id: tempId, user_id: user!.id, ...payload, status: "open", created_at: new Date().toISOString(), location: payload.location }]);
        setForm({ title: "", description: "", category: "Diğer", location: "" });
        setQueuedSuccess("Talebiniz kuyruğa alındı. Bağlantı gelince otomatik gönderilecek.");
        setTimeout(() => setQueuedSuccess(null), 5000);
      }).catch(() => setError("Kuyruğa eklenemedi."));
      setSubmitting(false);
      return;
    }
    try {
      const res = await fetch(`${API_BASE}/api/needs`, {
        method: "POST",
        headers: authHeaders(),
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Talep şu an oluşturulamadı. Bilgileri kontrol edip tekrar deneyin.");
        return;
      }
      setForm({ title: "", description: "", category: "Diğer", location: "" });
      setNeeds((prev) => [...prev, data]);
    } catch {
      setError("Bağlantı zayıf, lütfen tekrar deneyin.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleFulfill = async (id: number) => {
    setError(null);
    const proofUrl = fulfillProofUrl[id];
    try {
      const res = await fetch(`${API_BASE}/api/needs/${id}`, {
        method: "PATCH",
        headers: authHeaders(),
        body: JSON.stringify({ status: "fulfilled", ...(proofUrl ? { proof_url: proofUrl } : {}) }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || "Talep karşılanamadı.");
        return;
      }
      setNeeds((prev) =>
        prev.map((n) => (n.id === id ? { ...n, status: "fulfilled" } : n))
      );
      setFulfillProofUrl((prev) => ({ ...prev, [id]: "" }));
    } catch {
      setError("Bağlantı zayıf, lütfen tekrar deneyin.");
    }
  };

  const handleAddSupply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supplyForm.title.trim()) return;
    setSupplySubmitting(true);
    setError(null);
    setQueuedSuccess(null);
    const payload = {
      title: supplyForm.title.trim(),
      content_summary: supplyForm.content_summary.trim(),
      plaka: supplyForm.plaka.trim(),
      renk: supplyForm.renk.trim(),
      current_location: supplyForm.current_location.trim(),
      eta: supplyForm.eta.trim(),
      warehouse_id: supplyForm.warehouse_id ? Number(supplyForm.warehouse_id) : undefined,
    };
    if (!navigator.onLine) {
      addQueuedAction("create_supply", payload).then(() => {
        const tempId = -Date.now();
        setSupplies((prev) => [...prev, { id: tempId, user_id: user!.id, ...payload, status: "yolda", created_at: new Date().toISOString() }]);
        setSupplyForm({ title: "", content_summary: "", plaka: "", renk: "", current_location: "", eta: "", warehouse_id: "" });
        setQueuedSuccess("Tır kaydınız kuyruğa alındı. Bağlantı gelince otomatik gönderilecek.");
        setTimeout(() => setQueuedSuccess(null), 5000);
      }).catch(() => setError("Kuyruğa eklenemedi."));
      setSupplySubmitting(false);
      return;
    }
    try {
      const res = await fetch(`${API_BASE}/api/supplies`, {
        method: "POST",
        headers: authHeaders(),
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Tır kaydı şu an eklenemedi. Bilgileri kontrol edip tekrar deneyin.");
        return;
      }
      setSupplyForm({ title: "", content_summary: "", plaka: "", renk: "", current_location: "", eta: "", warehouse_id: "" });
      setSupplies((prev) => [...prev, data]);
    } catch {
      setError("Bağlantı zayıf, lütfen tekrar deneyin.");
    } finally {
      setSupplySubmitting(false);
    }
  };

  const handleSupplyTeslimEdildi = async (id: number) => {
    const s = supplies.find((x) => x.id === id);
    if (!s || s.user_id !== user?.id) return;
    setSupplySubmitting(true);
    try {
      const res = await fetch(`${API_BASE}/api/supplies/${id}`, {
        method: "PATCH",
        headers: authHeaders(),
        body: JSON.stringify({ status: "teslim_edildi" }),
      });
      if (!res.ok) return;
      const data = await res.json();
      setSupplies((prev) => prev.map((x) => (x.id === id ? data : x)));
      refreshNotifications();
    } catch {}
    finally {
      setSupplySubmitting(false);
    }
  };

  const handleTeslimAldim = async (supplyId: number) => {
    try {
      const res = await fetch(`${API_BASE}/api/notifications/teslim-aldim`, {
        method: "POST",
        headers: authHeaders(),
        body: JSON.stringify({ supply_id: supplyId }),
      });
      if (!res.ok) return;
      refreshNotifications();
    } catch {}
  };

  const handleMarkNotificationRead = async (id: number) => {
    try {
      await fetch(`${API_BASE}/api/notifications/${id}`, {
        method: "PATCH",
        headers: authHeaders(),
        body: JSON.stringify({ read: true }),
      });
      setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
      setUnreadCount((c) => Math.max(0, c - 1));
    } catch {}
  };

  const handleMarkAllNotificationsRead = async () => {
    try {
      await fetch(`${API_BASE}/api/notifications`, {
        method: "PATCH",
        headers: authHeaders(),
        body: JSON.stringify({ read_all: true }),
      });
      setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
      setUnreadCount(0);
    } catch {}
  };

  const handleUpdateSupplyLocation = async (id: number) => {
    const s = supplies.find((x) => x.id === id);
    if (!s || s.user_id !== user?.id) return;
    setSupplySubmitting(true);
    try {
      const res = await fetch(`${API_BASE}/api/supplies/${id}`, {
        method: "PATCH",
        headers: authHeaders(),
        body: JSON.stringify({
          plaka: supplyEdit.plaka !== undefined && supplyEdit.plaka !== "" ? supplyEdit.plaka : s.plaka,
          renk: supplyEdit.renk !== undefined && supplyEdit.renk !== "" ? supplyEdit.renk : s.renk,
          current_location: supplyEdit.current_location || s.current_location,
          eta: supplyEdit.eta || s.eta,
        }),
      });
      if (!res.ok) return;
      const data = await res.json();
      setSupplies((prev) => prev.map((x) => (x.id === id ? data : x)));
      setEditingSupply(null);
      setSupplyEdit({ plaka: "", renk: "", current_location: "", eta: "" });
    } catch {}
    finally {
      setSupplySubmitting(false);
    }
  };

  const handleAddCargo = async (supplyId: number) => {
    const desc = cargoDescription[supplyId]?.trim();
    if (!desc) return;
    try {
      const res = await fetch(`${API_BASE}/api/supplies/${supplyId}/cargo`, {
        method: "POST",
        headers: authHeaders(),
        body: JSON.stringify({ description: desc }),
      });
      if (!res.ok) return;
      const item = await res.json();
      setCargoBySupply((prev) => ({ ...prev, [supplyId]: [...(prev[supplyId] || []), item] }));
      setCargoDescription((prev) => ({ ...prev, [supplyId]: "" }));
    } catch {}
  };

  const toggleCargoPanel = (supplyId: number) => {
    if (expandedCargoSupplyId === supplyId) {
      setExpandedCargoSupplyId(null);
      return;
    }
    setExpandedCargoSupplyId(supplyId);
    fetchCargoForSupply(supplyId);
  };

  const handleLogout = () => {
    clearToken();
    router.push("/");
    router.refresh();
  };

  if (loading || !user) {
    return <PanelSkeleton />;
  }

  const { t } = useI18n();
  const isDonor = user.user_type === UserTypeDonor;
  const isRecipient = user.user_type === UserTypeRecipient;
  const myOpenNeed = isRecipient ? needs.find((n) => n.user_id === user.id && n.status === "open") : null;
  const canCreateNeed = isRecipient && !myOpenNeed;

  return (
    <div className="min-h-screen bg-[#0c1929] text-cyan-100">
      <header className="border-b border-cyan-900/50 bg-[#0c1929]/95 backdrop-blur-sm sticky top-0 z-30">
        {/* Üst satır: Marka + ana nav + araçlar */}
        <div className="mx-auto max-w-5xl px-4 py-3 flex items-center justify-between gap-4">
          {/* Sol: Marka + nav linkleri */}
          <div className="flex items-center gap-5">
            <Link href="/" className="flex items-center gap-2 shrink-0">
              <div className="w-7 h-7 rounded-full bg-cyan-400/20 border border-cyan-400 flex items-center justify-center">
                <svg className="w-4 h-4 text-cyan-300" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <circle cx="12" cy="12" r="3" /><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
                </svg>
              </div>
              <span className="hidden sm:inline text-sm font-semibold text-white">Earthquake Coordination Network</span>
            </Link>
            <nav className="hidden sm:flex items-center gap-4 text-sm text-cyan-200/90">
              <Link href="/" className="hover:text-cyan-300 transition-colors">{t("nav.home")}</Link>
              <Link href="/panel" className="text-cyan-300 font-semibold border-b border-cyan-400 pb-0.5">{t("nav.panel")}</Link>
              <Link href="/topluluk" className="hover:text-cyan-300 transition-colors">{t("nav.community")}</Link>
              <Link href="/iletisim" className="hover:text-cyan-300 transition-colors">{t("nav.contact")}</Link>
              {isDonor && (
                <Link href="/surucu" className="hover:text-cyan-300 transition-colors">{t("nav.driverMode")}</Link>
              )}
              {user.is_admin && (
                <>
                  <Link href="/admin/kriz-masasi" className="text-red-300 hover:text-red-200 transition-colors">{t("nav.crisisDesk")}</Link>
                  <Link href="/admin/kara-liste" className="text-red-300 hover:text-red-200 transition-colors">{t("nav.blacklist")}</Link>
                </>
              )}
            </nav>
          </div>

          {/* Sağ: LangToggle + Bildirimler + UserChip + Çıkış */}
          <div className="flex items-center gap-2 shrink-0">
            <LangToggle />

            {/* Bildirim zili */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setShowNotifications((v) => !v)}
                className="p-2 rounded-full hover:bg-cyan-500/20 text-cyan-200"
                title={t("panel.notifications")}
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" /></svg>
                {unreadCount > 0 && (
                  <span className="absolute top-0 right-0 flex h-4 w-4 items-center justify-center rounded-full bg-red-500 text-[10px] font-bold text-white">
                    {unreadCount > 99 ? "99+" : unreadCount}
                  </span>
                )}
              </button>
              {showNotifications && (
                <>
                  <div className="fixed inset-0 z-10" aria-hidden onClick={() => setShowNotifications(false)} />
                  <div className="absolute right-0 mt-1 w-80 max-h-96 overflow-auto rounded-lg border border-cyan-700/50 bg-[#0f172a] shadow-lg z-20">
                    <div className="p-2 border-b border-cyan-700/50 flex justify-between items-center">
                      <span className="font-medium text-white">{t("panel.notifications")}</span>
                      {unreadCount > 0 && (
                        <button type="button" onClick={handleMarkAllNotificationsRead} className="text-xs text-cyan-300 hover:underline">
                          {t("panel.markAllRead")}
                        </button>
                      )}
                    </div>
                    <ul className="divide-y divide-cyan-800/50">
                      {notifications.length === 0 ? (
                        <li className="p-4 text-sm text-cyan-400/80">{t("panel.noNotifications")}</li>
                      ) : (
                        notifications.map((n) => (
                          <li key={n.id} onClick={() => handleMarkNotificationRead(n.id)}
                            className={`p-3 text-sm cursor-pointer hover:bg-cyan-500/10 ${!n.read ? "bg-cyan-500/15" : ""}`}>
                            <p className="font-medium text-white">{n.title}</p>
                            <p className="mt-0.5 text-cyan-200/90">{n.body}</p>
                            <p className="mt-1 text-xs text-cyan-400/70">{new Date(n.created_at).toLocaleString("tr-TR")}</p>
                          </li>
                        ))
                      )}
                    </ul>
                  </div>
                </>
              )}
            </div>

            <UserChip />

            <button type="button" onClick={handleLogout} className="text-sm text-cyan-300 hover:text-cyan-200 transition-colors hidden sm:inline">
              {t("nav.logout")}
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-4 py-8">
        {queuedSuccess && (
          <div className="mb-4 p-4 rounded-lg border border-emerald-500/40 bg-emerald-500/15 text-emerald-200 text-sm flex items-center gap-2">
            <span className="text-lg" aria-hidden>✓</span>
            <p className="font-medium">{queuedSuccess}</p>
          </div>
        )}
        {liteMode && (
          <div className="mb-4 py-2 px-4 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-sm flex items-center gap-2">
            <span aria-hidden>📶</span>
            <span>Düşük veri modu — Metin odaklı arayüz (bağlantı yavaş)</span>
          </div>
        )}
        {error && (
          <div className="mb-4 p-4 rounded-lg border border-amber-200 dark:border-amber-800 bg-amber-50/80 dark:bg-amber-950/30 text-amber-800 dark:text-amber-200 text-sm">
            <p className="font-medium">Bir sorun oluştu</p>
            <p className="mt-1">{error}</p>
          </div>
        )}

        {isRecipient && (
          <section className="mb-8" id="talep-form">
            <h2 className="text-lg font-semibold text-white mb-4">
              {t("panel.createNeed")}
            </h2>
            {canCreateNeed ? (
              <form onSubmit={handleCreateNeed} className="p-4 bg-[#0f172a]/90 border border-cyan-800/50 rounded-lg shadow space-y-3">
                <input
                  type="text"
                  placeholder="İhtiyaç başlığı *"
                  value={form.title}
                  onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                  className="w-full rounded border border-cyan-700/50 bg-[#0f172a] px-3 py-2 text-white placeholder-cyan-500/50"
                  required
                />
                <textarea
                  placeholder="Açıklama"
                  value={form.description}
                  onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                  className="w-full rounded border border-cyan-700/50 bg-[#0f172a] px-3 py-2 text-white placeholder-cyan-500/50"
                  rows={2}
                />
                {liteMode ? (
                  <select
                    value={form.category}
                    onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
                    className="w-full rounded border border-cyan-700/50 bg-[#0f172a] px-3 py-2 text-white placeholder-cyan-500/50"
                  >
                    <option value="Barınak">Barınak</option>
                    <option value="Gıda">Gıda</option>
                    <option value="İlaç">İlaç</option>
                    <option value="Giysi">Giysi</option>
                    <option value="Ekipman">Ekipman</option>
                    <option value="Nakliye">Nakliye</option>
                    <option value="Psikolojik Destek">Psikolojik Destek</option>
                    <option value="Arama Kurtarma">Arama Kurtarma</option>
                    <option value="Diğer">Diğer</option>
                  </select>
                ) : (
                  <CategoryCards value={form.category} onChange={(v) => setForm((f) => ({ ...f, category: v }))} />
                )}
                <div>
                  <label className="block text-sm font-medium text-cyan-200 mb-1">Konum (isteğe bağlı)</label>
                  <input
                    type="text"
                    placeholder="Şehir, ilçe veya adres"
                    value={form.location}
                    onChange={(e) => setForm((f) => ({ ...f, location: e.target.value }))}
                    className="w-full rounded border border-cyan-700/50 bg-[#0f172a] px-3 py-2 text-white placeholder-cyan-500/50"
                  />
                  <UseMyLocationButton
                    onLocation={(text) => setForm((f) => ({ ...f, location: text }))}
                    className="mt-2"
                  />
                </div>
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full rounded bg-green-600 text-white py-2 font-medium hover:bg-green-700 disabled:opacity-50"
                >
                  {submitting ? "Gönderiliyor…" : "Talep Oluştur"}
                </button>
                <SmsFallback
                  title={form.title}
                  description={form.description}
                  category={form.category}
                  location={form.location}
                />
              </form>
            ) : (
              <p className="text-cyan-200/90 text-sm">
                Zaten bir açık talebiniz var. Bir kişi aynı anda yalnızca bir talep açabilir.
              </p>
            )}
            {myOpenNeed && (
              <div className="mt-4 p-4 bg-[#0f172a]/90 border border-cyan-800/50 rounded-lg shadow">
                <h3 className="font-medium text-white">Benim talebim</h3>
                <p className="text-sm text-cyan-200/90 mt-1">{myOpenNeed.title}</p>
                {(myOpenNeed as Need).location && (
                  <p className="text-xs text-cyan-400/80 mt-1">Konum: {(myOpenNeed as Need).location}</p>
                )}
                <span className="inline-block mt-2 text-xs px-2 py-0.5 rounded bg-amber-100 dark:bg-amber-900/50 text-amber-800 dark:text-amber-200">
                  {t("status.open")} — Awaiting aid
                </span>
              </div>
            )}
          </section>
        )}

        <section id="ihtiyaclar">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <h2 className="text-lg font-semibold text-white">
              {t("panel.needsTitle")}
            </h2>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setShowTriageView(false)}
                className={`text-sm px-3 py-1.5 rounded-lg ${!showTriageView ? "bg-cyan-500/25 font-medium" : "bg-cyan-500/10 text-cyan-200/90"}`}
              >
                {t("panel.listTab")}
              </button>
              {(isDonor || user.is_admin) && (
                <button
                  type="button"
                  onClick={() => setShowTriageView(true)}
                  className={`text-sm px-3 py-1.5 rounded-lg ${showTriageView ? "bg-red-100 dark:bg-red-950/50 text-red-800 dark:text-red-200 font-medium border border-red-300 dark:border-red-800" : "bg-cyan-500/10 text-cyan-200/90"}`}
                >
                  {t("panel.triageTab")}
                </button>
              )}
            </div>
          </div>
          {showTriageView ? (
            <TriageNeedsView
              needs={needs}
              liteMode={liteMode}
              onFulfill={isDonor ? handleFulfill : undefined}
              isDonor={isDonor}
            />
          ) : (
          <>
          {needs.length > 0 && (
            <input
              type="search"
              placeholder={t("panel.needSearch")}
              value={needSearch}
              onChange={(e) => setNeedSearch(e.target.value)}
              className="mb-4 w-full rounded-lg border border-cyan-700/50 bg-[#0f172a] px-3 py-2 text-white placeholder-cyan-500/50 text-sm"
              aria-label="İhtiyaç listesinde ara"
            />
          )}
          {needs.length === 0 ? (
            <p className="text-cyan-400/80 italic">{t("panel.noNeeds")}</p>
          ) : (
            <ul className="space-y-3">
              {needs
                .filter((n) => {
                  if (!needSearch.trim()) return true;
                  const q = needSearch.trim().toLowerCase();
                  return (
                    n.title.toLowerCase().includes(q) ||
                    (n.category && n.category.toLowerCase().includes(q)) ||
                    ((n as Need).location && (n as Need).location!.toLowerCase().includes(q))
                  );
                })
                .map((n) => (
                <li
                  key={n.id}
                  className={`p-4 rounded-lg shadow ${
                    n.status === "fulfilled"
                      ? "bg-cyan-500/20 opacity-75"
                      : "bg-[#0f172a]/90 border border-cyan-800/50"
                  }`}
                >
                  <div className="flex justify-between items-start gap-2">
                    <div>
                      <span className="font-medium text-white">{n.title}</span>
                      <span className="ml-2 text-xs px-2 py-0.5 rounded bg-cyan-500/25 text-cyan-200/90">
                        {n.category}
                      </span>
                      {n.flagged && (
                        <span className="ml-2 text-xs px-2 py-0.5 rounded bg-amber-200 dark:bg-amber-900/50 text-amber-800 dark:text-amber-200" title={n.flag_reason}>
                          {t("status.flagged")}
                        </span>
                      )}
                      <span className="ml-2">
                        <StatusBadge status={n.status} type="need" />
                      </span>
                    </div>
                    {isDonor && n.status === "open" && (
                      <div className="shrink-0 flex flex-col items-end gap-1">
                        <input
                          type="url"
                          placeholder="Teslimat kanıtı (foto linki, opsiyonel)"
                          value={fulfillProofUrl[n.id] ?? ""}
                          onChange={(e) => setFulfillProofUrl((p) => ({ ...p, [n.id]: e.target.value }))}
                          className="w-48 text-xs rounded border border-cyan-700/50 bg-[#0f172a] px-2 py-1 text-white"
                        />
                        <button
                          type="button"
                          onClick={() => handleFulfill(n.id)}
                          className="text-sm text-cyan-300 hover:underline"
                        >
                          {t("panel.fulfill")}
                        </button>
                      </div>
                    )}
                  </div>
                  {n.description && (
                    <p className="mt-1 text-sm text-cyan-200/90">{n.description}</p>
                  )}
                  {(n as Need).location && (
                    <p className="mt-1 text-xs text-cyan-400/80">Konum: {(n as Need).location}</p>
                  )}
                  <p className="mt-1 text-xs text-cyan-400/80">
                    {new Date(n.created_at).toLocaleString("tr-TR")}
                  </p>
                </li>
              ))}
            </ul>
          )}
          </>
          )}
        </section>

        <section className="mt-10 pb-20 md:pb-8" id="tirlar">
          <h2 className="text-lg font-semibold text-white mb-4">
            {t("panel.suppliesTitle")}
          </h2>

          {isDonor && (
            <form onSubmit={handleAddSupply} className="mb-6 p-4 bg-[#0f172a]/90 border border-cyan-800/50 rounded-lg shadow space-y-3">
              <h3 className="text-sm font-medium text-cyan-200">{t("panel.addSupply")}</h3>
              <input
                type="text"
                placeholder="Başlık (örn. Battaniye tırı)"
                value={supplyForm.title}
                onChange={(e) => setSupplyForm((f) => ({ ...f, title: e.target.value }))}
                className="w-full rounded border border-cyan-700/50 bg-[#0f172a] px-3 py-2 text-white placeholder-cyan-500/50"
              />
              <div className="grid sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  placeholder={t("panel.supplyPlate")}
                  value={supplyForm.plaka}
                  onChange={(e) => setSupplyForm((f) => ({ ...f, plaka: e.target.value.toUpperCase() }))}
                  className="w-full rounded border border-cyan-700/50 bg-[#0f172a] px-3 py-2 text-white placeholder-cyan-500/50"
                />
                <input
                  type="text"
                  placeholder={t("panel.supplyColor")}
                  value={supplyForm.renk}
                  onChange={(e) => setSupplyForm((f) => ({ ...f, renk: e.target.value }))}
                  className="w-full rounded border border-cyan-700/50 bg-[#0f172a] px-3 py-2 text-white placeholder-cyan-500/50"
                />
              </div>
              <input
                type="text"
                placeholder={t("panel.supplyContent")}
                value={supplyForm.content_summary}
                onChange={(e) => setSupplyForm((f) => ({ ...f, content_summary: e.target.value }))}
                className="w-full rounded border border-cyan-700/50 bg-[#0f172a] px-3 py-2 text-white placeholder-cyan-500/50"
              />
              <div>
                <input
                  type="text"
                  placeholder="Anlık konum (örn. Adana - Mersin yolu km 45)"
                  value={supplyForm.current_location}
                  onChange={(e) => setSupplyForm((f) => ({ ...f, current_location: e.target.value }))}
                  className="w-full rounded border border-cyan-700/50 bg-[#0f172a] px-3 py-2 text-white placeholder-cyan-500/50"
                />
                <UseMyLocationButton
                  onLocation={(text) => setSupplyForm((f) => ({ ...f, current_location: text }))}
                  className="mt-2"
                />
              </div>
              <input
                type="text"
                placeholder="Tahmini varış (örn. 2 saat sonra / Yarın 14:00)"
                value={supplyForm.eta}
                onChange={(e) => setSupplyForm((f) => ({ ...f, eta: e.target.value }))}
                className="w-full rounded border border-cyan-700/50 bg-[#0f172a] px-3 py-2 text-white placeholder-cyan-500/50"
              />
              <div>
                <label className="block text-sm font-medium text-cyan-200 mb-1">Varış noktası (Aktarma merkezi)</label>
                <select
                  value={String(supplyForm.warehouse_id || "")}
                  onChange={(e) => setSupplyForm((f) => ({ ...f, warehouse_id: e.target.value ? Number(e.target.value) : "" }))}
                  className="w-full rounded border border-cyan-700/50 bg-[#0f172a] px-3 py-2 text-white placeholder-cyan-500/50"
                >
                  <option value="">— Seçin (opsiyonel) —</option>
                  {warehouses.map((w) => (
                    <option key={w.id} value={w.id}>{w.name} — {w.location}</option>
                  ))}
                </select>
              </div>
              <button
                type="submit"
                disabled={supplySubmitting}
                className="w-full rounded bg-emerald-500 text-white py-2 font-medium hover:bg-emerald-400 disabled:opacity-50"
              >
                {supplySubmitting ? t("panel.supplySubmitting") : t("panel.addSupply")}
              </button>
            </form>
          )}

          {supplies.length > 0 && (
            <input
              type="search"
              placeholder="Başlık, plaka veya konumla ara…"
              value={supplySearch}
              onChange={(e) => setSupplySearch(e.target.value)}
              className="mb-4 w-full rounded-lg border border-cyan-700/50 bg-[#0f172a] px-3 py-2 text-white placeholder-cyan-500/50 text-sm"
              aria-label="Tır listesinde ara"
            />
          )}
          {supplies.length === 0 ? (
            <p className="text-cyan-400/80 italic">Henüz tır kaydı yok.</p>
          ) : (
            <ul className="space-y-4">
              {supplies
                .filter((s) => {
                  if (!supplySearch.trim()) return true;
                  const q = supplySearch.trim().toLowerCase();
                  return (
                    s.title.toLowerCase().includes(q) ||
                    (s.plaka && s.plaka.toLowerCase().includes(q)) ||
                    (s.current_location && s.current_location.toLowerCase().includes(q)) ||
                    (s.content_summary && s.content_summary.toLowerCase().includes(q))
                  );
                })
                .map((s) => (
                <li
                  key={s.id}
                  className={`p-4 rounded-lg shadow ${
                    s.status === "teslim_edildi"
                      ? "bg-cyan-500/20 opacity-75"
                      : "bg-[#0f172a]/90 border border-cyan-800/50"
                  }`}
                >
                  <div className="flex justify-between items-start gap-2">
                    <div>
                      <span className="font-medium text-white">{s.title}</span>
                      <span className="ml-2">
                        <StatusBadge status={s.status} type="supply" />
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-2 shrink-0">
                      {isDonor && s.user_id === user?.id && s.status !== "teslim_edildi" && (
                        <>
                          <button
                            type="button"
                            onClick={() => handleSupplyTeslimEdildi(s.id)}
                            disabled={supplySubmitting}
                            className="text-sm text-green-600 dark:text-green-400 hover:underline"
                          >
                            Teslim edildi olarak işaretle
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingSupply(s.id);
                              setSupplyEdit({ plaka: s.plaka, renk: s.renk, current_location: s.current_location, eta: s.eta });
                            }}
                            className="text-sm text-cyan-300 hover:underline"
                          >
                            Konum / varış güncelle
                          </button>
                        </>
                      )}
                      {isRecipient && s.status === "teslim_edildi" && (
                        <button
                          type="button"
                          onClick={() => handleTeslimAldim(s.id)}
                          className="text-sm text-green-600 dark:text-green-400 hover:underline"
                        >
                          Ürünü teslim aldım
                        </button>
                      )}
                    </div>
                  </div>
                  {(s.plaka || s.renk) && (
                    <p className="mt-1 text-sm text-cyan-200/90">
                      Plaka: <span className="font-medium text-cyan-100">{s.plaka || "—"}</span>
                      {s.renk ? <> · Renk: <span className="font-medium text-cyan-100">{s.renk}</span></> : null}
                    </p>
                  )}
                  {s.warehouse_id && (
                    <p className="mt-1 text-sm text-cyan-200/90">
                      Varış: <span className="font-medium text-cyan-100">{warehouses.find((w) => w.id === s.warehouse_id)?.name ?? `Depo #${s.warehouse_id}`}</span>
                    </p>
                  )}
                  {s.content_summary && (
                    <p className="mt-1 text-sm text-cyan-200/90">{s.content_summary}</p>
                  )}
                  <div className="mt-3 grid sm:grid-cols-2 gap-2 text-sm">
                    {editingSupply === s.id && (
                      <>
                        <div>
                          <span className="text-cyan-400/80">Plaka</span>
                          <input
                            type="text"
                            value={supplyEdit.plaka}
                            onChange={(e) => setSupplyEdit((x) => ({ ...x, plaka: e.target.value.toUpperCase() }))}
                            className="mt-1 w-full rounded border border-cyan-700/50 bg-[#0f172a] px-2 py-1 text-white text-sm"
                            placeholder="34 ABC 123"
                          />
                        </div>
                        <div>
                          <span className="text-cyan-400/80">Renk</span>
                          <input
                            type="text"
                            value={supplyEdit.renk}
                            onChange={(e) => setSupplyEdit((x) => ({ ...x, renk: e.target.value }))}
                            className="mt-1 w-full rounded border border-cyan-700/50 bg-[#0f172a] px-2 py-1 text-white text-sm"
                            placeholder="Beyaz"
                          />
                        </div>
                      </>
                    )}
                    <div>
                      <span className="text-cyan-400/80">Anlık konum:</span>{" "}
                      {editingSupply === s.id ? (
                        <input
                          type="text"
                          value={supplyEdit.current_location}
                          onChange={(e) => setSupplyEdit((x) => ({ ...x, current_location: e.target.value }))}
                          className="mt-1 w-full rounded border border-cyan-700/50 bg-[#0f172a] px-2 py-1 text-white text-sm"
                          placeholder="Konum"
                        />
                      ) : (
                        <span className="text-white">
                          {s.current_location || "—"}
                        </span>
                      )}
                    </div>
                    <div>
                      <span className="text-cyan-400/80">Tahmini varış:</span>{" "}
                      {editingSupply === s.id ? (
                        <input
                          type="text"
                          value={supplyEdit.eta}
                          onChange={(e) => setSupplyEdit((x) => ({ ...x, eta: e.target.value }))}
                          className="mt-1 w-full rounded border border-cyan-700/50 bg-[#0f172a] px-2 py-1 text-white text-sm"
                          placeholder="Örn. 2 saat sonra"
                        />
                      ) : (
                        <span className="text-white">
                          {s.eta || "—"}
                        </span>
                      )}
                    </div>
                  </div>
                  {editingSupply === s.id && (
                    <div className="mt-3 flex gap-2">
                      <button
                        type="button"
                        onClick={() => handleUpdateSupplyLocation(s.id)}
                        disabled={supplySubmitting}
                        className="rounded bg-emerald-500 text-white px-3 py-1.5 text-sm hover:bg-emerald-400 disabled:opacity-50"
                      >
                        Kaydet
                      </button>
                      <button
                        type="button"
                        onClick={() => { setEditingSupply(null); setSupplyEdit({ plaka: "", renk: "", current_location: "", eta: "" }); }}
                        className="rounded border border-cyan-600/50 px-3 py-1.5 text-sm text-cyan-200"
                      >
                        İptal
                      </button>
                    </div>
                  )}
                  {isDonor && s.user_id === user?.id && (
                    <div className="mt-3 border-t border-cyan-800/50 pt-3">
                      <button
                        type="button"
                        onClick={() => toggleCargoPanel(s.id)}
                        className="text-sm text-cyan-300 hover:underline"
                      >
                        {expandedCargoSupplyId === s.id ? "▼ Yükleri gizle" : "▶ Yükler (QR ile takip)"}
                      </button>
                      {expandedCargoSupplyId === s.id && (
                        <div className="mt-2 space-y-2">
                          <div className="flex gap-2">
                            <input
                              type="text"
                              placeholder="Yük açıklaması (örn. Palet 1 - Battaniye)"
                              value={cargoDescription[s.id] ?? ""}
                              onChange={(e) => setCargoDescription((p) => ({ ...p, [s.id]: e.target.value }))}
                              className="flex-1 rounded border border-cyan-700/50 bg-[#0f172a] px-2 py-1.5 text-sm text-white"
                            />
                            <button
                              type="button"
                              onClick={() => handleAddCargo(s.id)}
                              className="rounded bg-cyan-600 text-white px-3 py-1.5 text-sm hover:bg-cyan-500"
                            >
                              Ekle
                            </button>
                          </div>
                          <ul className="space-y-1.5 text-sm">
                            {(cargoBySupply[s.id] || []).map((c) => (
                              <li key={c.id} className="flex items-center justify-between gap-2 rounded bg-cyan-500/10 px-2 py-1.5">
                                <span className="font-mono text-xs text-cyan-200" title="QR kodu">{c.qr_code}</span>
                                <span className="truncate">{c.description}</span>
                                <span className="text-xs px-1.5 py-0.5 rounded bg-cyan-500/25">{c.status}</span>
                              </li>
                            ))}
                            {(cargoBySupply[s.id] || []).length === 0 && (
                              <li className="text-cyan-400/80 text-xs italic">Henüz yük kaydı yok. Yukarıdan ekleyin.</li>
                            )}
                          </ul>
                        </div>
                      )}
                    </div>
                  )}
                  <p className="mt-2 text-xs text-cyan-400/80">
                    {new Date(s.created_at).toLocaleString("tr-TR")}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </section>
      </main>
      <BottomNav isDonor={isDonor} isAdmin={!!user?.is_admin} />
    </div>
  );
}

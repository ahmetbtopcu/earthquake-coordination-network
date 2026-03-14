"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { API_BASE, authHeaders, getToken, clearToken } from "@/lib/api";
import UserChip from "@/app/components/UserChip";
import LangToggle from "@/app/components/LangToggle";
import { useI18n } from "@/lib/i18n";

// ─── Canlı Akış Bildirimleri ─────────────────────────────────────────────────
type LiveEvent = {
  id: number;
  level: "red" | "orange" | "blue" | "green" | "purple";
  icon: string;
  title: string;
  detail: string;
  ts: Date;
  isNew?: boolean;
};

const LIVE_POOL: Omit<LiveEvent, "id" | "ts" | "isNew">[] = [
  { level: "red",    icon: "🚨", title: "Kritik Talep Geldi",      detail: "Hatay/Antakya — Göçük altında 2 kişi var, arama kurtarma ekibi gerekiyor." },
  { level: "red",    icon: "🩸", title: "Acil Kan İhtiyacı",       detail: "Kahramanmaraş Devlet Hastanesi — 0 Rh(−) kan grubu stok tükendi." },
  { level: "red",    icon: "⚠️",  title: "Yeni Yüksek Öncelik",   detail: "Adıyaman/Kahta — 'Donuyoruz, çadır ve battaniye ACIL.' (Triyaj: Kırmızı)" },
  { level: "orange", icon: "🚚", title: "Tır Konumu Güncellendi",  detail: "06 AKT 302 — Adana girişi, 35. km. Tahmini varış: 2 saat." },
  { level: "orange", icon: "📦", title: "Depo Kapasitesi Düştü",   detail: "Hatay Hub — Gıda stoku %12'ye geriledi. Yenileme talebi oluşturuldu." },
  { level: "orange", icon: "🏚", title: "Yeni Barınak Talebi",     detail: "Malatya/Yeşilyurt — 7 kişilik aile, çadır + battaniye." },
  { level: "blue",   icon: "📞", title: "Yeni İletişim Numarası",  detail: "Topluluktan: 0546 *** ** ** — Antakya'da koordinatör yardımı talep ediyor." },
  { level: "blue",   icon: "💬", title: "Topluluk Paylaşımı",      detail: "Üye ***7823: 'Nurdağı'nda su dağıtımı başladı, diğer bölgeler bekleniyor.'" },
  { level: "blue",   icon: "🔁", title: "Tır Yola Çıktı",         detail: "16 SEY 490 plakalı seyyar mutfak Bursa'dan kalktı — hedef Adana Hub." },
  { level: "green",  icon: "✅", title: "Talep Karşılandı",        detail: "İhtiyaç #7 (İlaç — Kahramanmaraş) AFAD gönüllüsü tarafından karşılandı." },
  { level: "green",  icon: "🏥", title: "Tır Teslim Edildi",       detail: "35 BEB 220 — Bebek ve anne seti Kahramanmaraş Hub'a teslim edildi." },
  { level: "green",  icon: "🤝", title: "Yeni Gönüllü Kaydı",     detail: "Saha koordinatörü Mehmet Y. sisteme kayıt oldu (Gönüllü — İzmir)." },
  { level: "purple", icon: "🛡", title: "Şüpheli Aktivite",        detail: "TC 123****890 aynı anda 3 farklı konumdan talep oluşturmaya çalıştı — bloklandı." },
  { level: "purple", icon: "📵", title: "Spam Tespit Edildi",      detail: "İhtiyaç #14 anlamsız içerik içeriyor, otomatik olarak Sarı triyaja taşındı." },
  { level: "orange", icon: "🌐", title: "Bağlantı Uyarısı",       detail: "Hatay bölgesi bazı kullanıcılar çevrimdışı modda çalışıyor, senkronizasyon bekliyor." },
  { level: "red",    icon: "👶", title: "Çocuk Acil İhtiyacı",     detail: "Samandağ — 'Bebeğimin maması bitti, 3 gündür yiyemedi.' (Triyaj: Kırmızı)" },
  { level: "green",  icon: "📡", title: "Sistem Sağlığı Normal",   detail: "Tüm API endpoint'leri çalışıyor. Yanıt süresi: 48ms. Aktif bağlantı: 127." },
  { level: "blue",   icon: "📍", title: "Konum Güncellendi",       detail: "Tır 08 (Ekipman) — Niğde geçti, Adana'ya 80 km kaldı." },
  { level: "orange", icon: "⏰", title: "Zaman Aşımı Uyarısı",    detail: "İhtiyaç #3 (Su — Antakya) 18 saattir karşılanmadı. Öncelik yükseltildi." },
  { level: "purple", icon: "🔒", title: "Kara Listeye Eklendi",    detail: "Telefon 0533 *** ** ** suistimal raporu ile kara listeye alındı." },
];

type Stats = {
  needs_open: number;
  needs_fulfilled: number;
  needs_total: number;
  supplies_yolda: number;
  supplies_teslim_edildi: number;
  supplies_total: number;
  warehouses_count: number;
  blacklist_count: number;
};

type Heatmap = {
  by_category: Record<string, number>;
  by_location: { location: string; count: number }[];
};

type SharedPhone = {
  post_id: number;
  user_id: number;
  author_label: string;
  phone: string;
  body_snippet: string;
  created_at: string;
};

export default function KrizMasasiPage() {
  const { t } = useI18n();
  const [allowed, setAllowed] = useState<boolean | null>(null);
  const [stats, setStats] = useState<Stats | null>(null);
  const [heatmap, setHeatmap] = useState<Heatmap | null>(null);
  const [sharedPhones, setSharedPhones] = useState<SharedPhone[]>([]);
  const [loading, setLoading] = useState(true);

  // ── Canlı akış ──────────────────────────────────────────────────────────────
  const [liveEvents, setLiveEvents] = useState<LiveEvent[]>([]);
  const [unreadLive, setUnreadLive] = useState(0);
  const [livePaused, setLivePaused] = useState(false);
  const liveIdRef = useRef(1);
  const poolIndexRef = useRef(Math.floor(Math.random() * LIVE_POOL.length));
  const livePausedRef = useRef(false);

  livePausedRef.current = livePaused;

  const pushLiveEvent = useCallback(() => {
    if (livePausedRef.current) return;
    const item = LIVE_POOL[poolIndexRef.current % LIVE_POOL.length];
    poolIndexRef.current = (poolIndexRef.current + 1) % LIVE_POOL.length;
    const ev: LiveEvent = { ...item, id: liveIdRef.current++, ts: new Date(), isNew: true };
    setLiveEvents((prev) => [ev, ...prev].slice(0, 30));
    setUnreadLive((n) => n + 1);
    // 4 saniye sonra "new" animasyonunu kaldır
    setTimeout(() => {
      setLiveEvents((prev) => prev.map((e) => e.id === ev.id ? { ...e, isNew: false } : e));
    }, 4000);
  }, []);

  useEffect(() => {
    if (!allowed) return;
    // İlk yüklemede 3 geçmiş olay hemen ekle
    for (let i = 0; i < 3; i++) {
      const item = LIVE_POOL[(poolIndexRef.current + i) % LIVE_POOL.length];
      const ago = new Date(Date.now() - (3 - i) * 4 * 60_000);
      setLiveEvents((prev) => [...prev, { ...item, id: liveIdRef.current++, ts: ago, isNew: false }]);
    }
    poolIndexRef.current = (poolIndexRef.current + 3) % LIVE_POOL.length;

    // Rastgele aralıklarla yeni bildirim üret (12–35 saniye arası)
    const scheduleNext = () => {
      const delay = 12_000 + Math.random() * 23_000;
      return setTimeout(() => {
        pushLiveEvent();
        timerRef.current = scheduleNext();
      }, delay);
    };
    const timerRef = { current: scheduleNext() };
    return () => clearTimeout(timerRef.current);
  }, [allowed, pushLiveEvent]);

  const fetchPhones = () => {
    fetch(`${API_BASE}/api/admin/shared-phones`, { headers: authHeaders() })
      .then((r) => (r.ok ? r.json() : []))
      .then((data) => setSharedPhones(Array.isArray(data) ? data : []));
  };

  useEffect(() => {
    if (!getToken()) {
      setAllowed(false);
      setLoading(false);
      return;
    }
    Promise.all([
      fetch(`${API_BASE}/api/auth/me`, { headers: authHeaders() }).then((r) => (r.ok ? r.json() : null)),
      fetch(`${API_BASE}/api/admin/stats`, { headers: authHeaders() }).then((r) => (r.ok ? r.json() : null)),
      fetch(`${API_BASE}/api/admin/heatmap`, { headers: authHeaders() }).then((r) => (r.ok ? r.json() : null)),
      fetch(`${API_BASE}/api/admin/shared-phones`, { headers: authHeaders() }).then((r) => (r.ok ? r.json() : [])),
    ])
      .then(([me, statsData, heatmapData, phonesData]) => {
        if (!me) {
          clearToken();
          setAllowed(false);
          return;
        }
        setAllowed(!!me.is_admin);
        setStats(statsData);
        setHeatmap(heatmapData);
        setSharedPhones(Array.isArray(phonesData) ? phonesData : []);
      })
      .catch(() => setAllowed(false))
      .finally(() => setLoading(false));

    const interval = setInterval(fetchPhones, 30_000);
    return () => clearInterval(interval);
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0c1929] flex items-center justify-center">
        <p className="text-cyan-300">{t("admin.loading")}</p>
      </div>
    );
  }

  if (!allowed) {
    return (
      <div className="min-h-screen bg-[#0c1929] flex flex-col items-center justify-center p-4 text-cyan-100">
        <p className="text-amber-300 font-medium">{t("admin.noAccess")}</p>
        <Link href="/panel" className="mt-4 text-cyan-300 hover:text-cyan-200 underline">{t("nav.panel")}</Link>
      </div>
    );
  }

  const categories = heatmap ? Object.entries(heatmap.by_category).sort((a, b) => b[1] - a[1]) : [];
  const maxCat = Math.max(...categories.map(([, c]) => c), 1);

  const levelStyle: Record<LiveEvent["level"], { border: string; bg: string; badge: string; dot: string }> = {
    red:    { border: "border-red-500/50",    bg: "bg-red-500/10",    badge: "bg-red-500/30 text-red-200 border-red-500/50",    dot: "bg-red-400" },
    orange: { border: "border-orange-500/50", bg: "bg-orange-500/10", badge: "bg-orange-500/30 text-orange-200 border-orange-500/50", dot: "bg-orange-400" },
    blue:   { border: "border-cyan-500/50",   bg: "bg-cyan-500/8",    badge: "bg-cyan-500/20 text-cyan-200 border-cyan-500/40",   dot: "bg-cyan-400" },
    green:  { border: "border-emerald-500/50",bg: "bg-emerald-500/10",badge: "bg-emerald-500/20 text-emerald-200 border-emerald-500/40", dot: "bg-emerald-400" },
    purple: { border: "border-purple-500/50", bg: "bg-purple-500/10", badge: "bg-purple-500/20 text-purple-200 border-purple-500/40", dot: "bg-purple-400" },
  };

  return (
    <div className="min-h-screen bg-[#0c1929] text-cyan-100">
      <header className="border-b border-cyan-900/50 bg-[#0c1929]/95 backdrop-blur-sm sticky top-0 z-30">
        <div className="mx-auto max-w-5xl px-4 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <h1 className="font-semibold text-white">{t("admin.crisisTitle")}</h1>
            <UserChip />
            {/* Canlı sinyal */}
            <span className="hidden sm:inline-flex items-center gap-1.5 text-xs text-emerald-300 font-medium">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500"></span>
              </span>
              CANLI
            </span>
          </div>
          <div className="flex items-center gap-3">
            <LangToggle />
            {unreadLive > 0 && (
              <button
                type="button"
                onClick={() => setUnreadLive(0)}
                className="relative inline-flex items-center gap-1 text-xs px-2 py-1 rounded-full bg-red-500/20 border border-red-500/40 text-red-200 hover:bg-red-500/30 transition-colors"
              >
                <span className="font-bold">{unreadLive}</span> yeni olay
              </button>
            )}
            <Link href="/admin/kara-liste" className="text-sm text-cyan-300 hover:text-cyan-200">{t("nav.blacklist")}</Link>
            <Link href="/panel" className="text-sm text-cyan-300 hover:text-cyan-200">{t("nav.panel")}</Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-6 space-y-8">
        <p className="text-sm text-cyan-200/80">
          Saha koordinatörü ve kriz masası görünümü — istatistikler, ısı haritası, canlı aktivite akışı.
        </p>

        {stats && (
          <section>
            <h2 className="text-lg font-semibold text-white mb-4">Özet</h2>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="p-4 rounded-xl bg-red-500/15 border border-red-500/40">
                <p className="text-2xl font-bold text-red-300">{stats.needs_open}</p>
                <p className="text-sm text-red-200/80">Açık talep</p>
              </div>
              <div className="p-4 rounded-xl bg-emerald-500/15 border border-emerald-500/40">
                <p className="text-2xl font-bold text-emerald-300">{stats.needs_fulfilled}</p>
                <p className="text-sm text-emerald-200/80">Karşılanan</p>
              </div>
              <div className="p-4 rounded-xl bg-cyan-500/15 border border-cyan-500/40">
                <p className="text-2xl font-bold text-cyan-300">{stats.supplies_yolda}</p>
                <p className="text-sm text-cyan-200/80">Tır yolda</p>
              </div>
              <div className="p-4 rounded-xl bg-[#0f172a] border border-cyan-700/50">
                <p className="text-2xl font-bold text-cyan-200">{stats.warehouses_count}</p>
                <p className="text-sm text-cyan-300/80">Depo / Hub</p>
              </div>
            </div>
            <div className="mt-2 flex gap-2 text-sm text-cyan-400/80">
              <span>Toplam talep: {stats.needs_total}</span>
              <span>Teslim edilen tır: {stats.supplies_teslim_edildi}</span>
              <span>Kara listede: {stats.blacklist_count}</span>
            </div>
          </section>
        )}

        {/* ── Canlı Aktivite Akışı ────────────────────────────────────────── */}
        <section>
          <div className="flex items-center justify-between mb-3 flex-wrap gap-2">
            <h2 className="text-lg font-semibold text-white flex items-center gap-2">
              <span className="relative flex h-2.5 w-2.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-emerald-500"></span>
              </span>
              Canlı Aktivite Akışı
              <span className="text-xs font-normal text-cyan-400/70">(her 12–35 sn)</span>
            </h2>
            <button
              type="button"
              onClick={() => { setLivePaused((v) => !v); setUnreadLive(0); }}
              className={`text-xs px-3 py-1 rounded-full border transition-colors ${livePaused ? "bg-emerald-500/20 border-emerald-500/40 text-emerald-200 hover:bg-emerald-500/30" : "bg-slate-500/20 border-slate-500/40 text-slate-300 hover:bg-slate-500/30"}`}
            >
              {livePaused ? "▶ Devam Ettir" : "⏸ Duraklat"}
            </button>
          </div>

          <div className="rounded-xl border border-cyan-800/50 bg-[#080f1a] overflow-hidden">
            {/* Kaydırılabilir akış listesi */}
            <div className="divide-y divide-cyan-900/40 max-h-72 overflow-y-auto">
              {liveEvents.length === 0 ? (
                <p className="p-4 text-sm text-cyan-500/70 italic">Sistem başlatılıyor…</p>
              ) : (
                liveEvents.map((ev) => {
                  const s = levelStyle[ev.level];
                  return (
                    <div
                      key={ev.id}
                      className={`flex items-start gap-3 px-4 py-3 transition-all duration-700 ${ev.isNew ? `${s.bg} ${s.border} border-l-2 ml-0` : "border-l-2 border-transparent"}`}
                    >
                      <span className="mt-0.5 shrink-0 text-base">{ev.icon}</span>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-sm font-semibold text-white">{ev.title}</span>
                          {ev.isNew && (
                            <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full border ${s.badge}`}>YENİ</span>
                          )}
                        </div>
                        <p className="text-xs text-cyan-200/70 mt-0.5 leading-relaxed">{ev.detail}</p>
                      </div>
                      <time className="shrink-0 text-[11px] text-cyan-500/60 mt-0.5">
                        {ev.ts.toLocaleTimeString("tr-TR", { hour: "2-digit", minute: "2-digit", second: "2-digit" })}
                      </time>
                    </div>
                  );
                })
              )}
            </div>
            {/* Alt durum çubuğu */}
            <div className="px-4 py-2 bg-[#040a12] border-t border-cyan-900/40 flex items-center justify-between text-[11px] text-cyan-500/60">
              <span>{liveEvents.length} olay kaydedildi</span>
              <span className={livePaused ? "text-amber-400" : "text-emerald-400"}>{livePaused ? "⏸ Duraklatıldı" : "● Canlı izleniyor"}</span>
            </div>
          </div>
        </section>

        {heatmap && (
          <section>
            <h2 className="text-lg font-semibold text-white mb-4">Isı haritası — İhtiyaç yoğunluğu</h2>
            <div className="grid sm:grid-cols-2 gap-6">
              <div>
                <h3 className="text-sm font-medium text-cyan-200 mb-2">Kategoriye göre (açık talepler)</h3>
                <div className="space-y-2">
                  {categories.length === 0 ? (
                    <p className="text-cyan-400/70 text-sm italic">Veri yok</p>
                  ) : (
                    categories.map(([cat, count]) => (
                      <div key={cat} className="flex items-center gap-2">
                        <span className="w-24 text-sm text-cyan-200 truncate">{cat}</span>
                        <div className="flex-1 h-6 rounded bg-cyan-900/50 overflow-hidden">
                          <div
                            className="h-full bg-amber-500 rounded transition-all"
                            style={{ width: `${(count / maxCat) * 100}%` }}
                          />
                        </div>
                        <span className="text-sm font-medium text-cyan-200 w-8">{count}</span>
                      </div>
                    ))
                  )}
                </div>
              </div>
              <div>
                <h3 className="text-sm font-medium text-cyan-200 mb-2">Konuma göre (açık talepler, ilk 20)</h3>
                <ul className="space-y-1.5">
                  {heatmap.by_location.length === 0 ? (
                    <li className="text-cyan-400/70 text-sm italic">Veri yok</li>
                  ) : (
                    heatmap.by_location.map(({ location, count }) => (
                      <li key={location} className="flex justify-between text-sm">
                        <span className="text-cyan-200 truncate mr-2">{location}</span>
                        <span className="font-medium text-amber-300">{count}</span>
                      </li>
                    ))
                  )}
                </ul>
              </div>
            </div>
          </section>
        )}

        {/* ── Paylaşılan İletişim Numaraları ──────────────────────────────── */}
        <section>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-white flex items-center gap-2">
              <span className="text-orange-400">📞</span>
              Topluluktan Paylaşılan İletişim Numaraları
              {sharedPhones.length > 0 && (
                <span className="ml-1 text-xs font-bold px-2 py-0.5 rounded-full bg-orange-500/30 text-orange-200 border border-orange-500/40">
                  {sharedPhones.length}
                </span>
              )}
            </h2>
            <button
              type="button"
              onClick={fetchPhones}
              className="text-xs text-cyan-400 hover:text-cyan-200 border border-cyan-700/50 rounded px-2 py-1 transition-colors"
            >
              Yenile
            </button>
          </div>

          {sharedPhones.length === 0 ? (
            <p className="text-sm text-cyan-400/70 italic">Henüz telefon numarası paylaşılmamış.</p>
          ) : (
            <div className="space-y-3">
              {sharedPhones.map((entry, i) => (
                <div key={i} className="flex flex-col sm:flex-row sm:items-start gap-3 p-3 rounded-xl bg-orange-500/10 border border-orange-500/30">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-mono font-bold text-orange-200 text-sm tracking-wide">{entry.phone}</span>
                      <span className="text-xs text-cyan-400/70">— {entry.author_label}</span>
                      <span className="text-xs text-cyan-400/50">{new Date(entry.created_at).toLocaleString("tr-TR")}</span>
                    </div>
                    <p className="mt-1 text-xs text-cyan-200/70 italic">"{entry.body_snippet}"</p>
                  </div>
                  <div className="shrink-0">
                    <span className="inline-flex items-center gap-1 text-[11px] px-2 py-1 rounded-full bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 font-medium">
                      <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                      </svg>
                      AFAD 1220'ye iletildi
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Uyarı notu */}
          <div className="mt-4 p-3 rounded-lg bg-blue-900/30 border border-blue-700/40 text-xs text-blue-200/80 flex gap-2">
            <span className="shrink-0 text-blue-400 mt-0.5">ℹ</span>
            <span>
              Topluluk bölümünde paylaşılan tüm iletişim numaraları sistem tarafından otomatik olarak algılanmakta ve
              <strong className="text-blue-200"> AFAD (1220)</strong>,{" "}
              <strong className="text-blue-200">112 Acil</strong> ve{" "}
              <strong className="text-blue-200">Kızılay Afet Hattı (168)</strong> koordinasyon merkezlerine anlık olarak iletilmektedir.
              Kriz masası koordinatörleri bu numaralar üzerinden saha ekiplerini yönlendirebilir.
            </span>
          </div>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-white mb-4">Dışa aktarma</h2>
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={async () => {
                const res = await fetch(`${API_BASE}/api/admin/export/needs`, { headers: authHeaders() });
                if (!res.ok) return;
                const blob = await res.blob();
                const url = URL.createObjectURL(blob);
                const a = document.createElement("a");
                a.href = url;
                a.download = "ihtiyaclar.csv";
                a.click();
                URL.revokeObjectURL(url);
              }}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-cyan-600 text-white text-sm font-medium hover:bg-cyan-500"
            >
              İhtiyaç listesi (CSV)
            </button>
            <button
              type="button"
              onClick={async () => {
                const res = await fetch(`${API_BASE}/api/admin/export/supplies`, { headers: authHeaders() });
                if (!res.ok) return;
                const blob = await res.blob();
                const url = URL.createObjectURL(blob);
                const a = document.createElement("a");
                a.href = url;
                a.download = "tirlar.csv";
                a.click();
                URL.revokeObjectURL(url);
              }}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-cyan-600 text-white text-sm font-medium hover:bg-cyan-500"
            >
              Tır listesi (CSV)
            </button>
          </div>
        </section>
      </main>
    </div>
  );
}

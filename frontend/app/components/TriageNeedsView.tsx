"use client";

import { useState, useEffect } from "react";
import { API_BASE, authHeaders } from "@/lib/api";
import { getTriageBandLabel, type TriageBand } from "@/lib/triage";
import LazyProofImage from "./LazyProofImage";

type NeedItem = {
  id: number;
  title: string;
  description?: string;
  category?: string;
  location?: string;
  status: string;
  created_at?: string;
  urgency_score?: number;
  triage_band?: string;
  flagged?: boolean;
};

type TriageTab = "kirmizi" | "turuncu" | "sari";

const BANDS: TriageTab[] = ["kirmizi", "turuncu", "sari"];

const TAB_STYLE: Record<TriageTab, string> = {
  kirmizi: "bg-red-600 text-white border-red-700",
  turuncu: "bg-orange-500 text-white border-orange-600",
  sari: "bg-amber-500 text-amber-950 border-amber-600",
};

export default function TriageNeedsView({
  needs,
  liteMode,
  onFulfill,
  isGonderen,
  getProofUrl,
}: {
  needs: NeedItem[];
  liteMode: boolean;
  onFulfill?: (id: number) => void;
  isGonderen?: boolean;
  getProofUrl?: (id: number) => string;
}) {
  const [activeTab, setActiveTab] = useState<TriageTab>("kirmizi");
  const [detailId, setDetailId] = useState<number | null>(null);
  const [detail, setDetail] = useState<NeedItem | null>(null);

  const byBand = (band: TriageTab) =>
    needs.filter((n) => n.status === "open" && (n.triage_band === band || (band === "kirmizi" && (n.urgency_score ?? 0) >= 80) || (band === "turuncu" && (n.urgency_score ?? 0) >= 50 && (n.urgency_score ?? 0) < 80) || (band === "sari" && (n.urgency_score ?? 0) < 50)));

  useEffect(() => {
    if (!detailId) { setDetail(null); return; }
    fetch(`${API_BASE}/api/needs/${detailId}`, { headers: authHeaders() })
      .then((r) => r.ok ? r.json() : null)
      .then(setDetail)
      .catch(() => setDetail(null));
  }, [detailId]);

  return (
    <div className="space-y-4">
      <p className="text-sm text-cyan-200/90">
        Yardım ekipleri: talepler aciliyet skoruna göre sıralanır. Kırmızı → önce müdahale.
      </p>

      <div className="flex gap-2 border-b border-cyan-800/50 pb-2">
        {BANDS.map((band) => (
          <button
            key={band}
            type="button"
            onClick={() => setActiveTab(band)}
            className={`flex-1 py-2 px-3 rounded-t-lg text-sm font-medium border ${activeTab === band ? TAB_STYLE[band] : "bg-cyan-500/10 text-cyan-200 border-cyan-700/50"}`}
          >
            {band === "kirmizi" && "🔴"}
            {band === "turuncu" && "🟠"}
            {band === "sari" && "🟡"}
            {" "}
            {getTriageBandLabel(band)}
          </button>
        ))}
      </div>

      <ul className="space-y-2">
        {byBand(activeTab).map((n) => (
            <li
              key={n.id}
              className={`p-3 rounded-lg border ${n.flagged ? "border-amber-400 bg-amber-500/15" : "border-cyan-800/50"} bg-[#0f172a]/90`}
            >
              <div className="flex justify-between items-start gap-2">
                <div className="min-w-0">
                  <button
                    type="button"
                    onClick={() => setDetailId(detailId === n.id ? null : n.id)}
                    className="text-left font-medium text-white hover:underline block truncate"
                  >
                    {n.title}
                  </button>
                  {!liteMode && n.location && (
                    <p className="text-xs text-cyan-400/80 mt-0.5 truncate">{n.location}</p>
                  )}
                  {n.urgency_score != null && (
                    <span className="text-xs text-cyan-300/80">Skor: {n.urgency_score}</span>
                  )}
                </div>
                {isGonderen && (
                  <button
                    type="button"
                    onClick={() => onFulfill?.(n.id)}
                    className="text-sm text-green-600 dark:text-green-400 hover:underline shrink-0"
                  >
                    Karşıla
                  </button>
                )}
              </div>
              {detailId === n.id && detail && (
                <div className="mt-3 pt-3 border-t border-cyan-800/50 text-sm">
                  {detail.description && <p className="text-cyan-200/90">{detail.description}</p>}
                  {detail.location && <p className="text-cyan-400/80 mt-1">Konum: {detail.location}</p>}
                  {detail.created_at && <p className="text-xs text-cyan-300/80 mt-1">{new Date(detail.created_at).toLocaleString("tr-TR")}</p>}
                  {getProofUrl?.(n.id) && (
                    <div className="mt-2">
                      <LazyProofImage src={getProofUrl(n.id)} alt="Teslimat kanıtı" className="max-h-40" />
                    </div>
                  )}
                </div>
              )}
            </li>
          ))}
      </ul>
      {byBand(activeTab).length === 0 && (
        <p className="text-cyan-400/80 text-sm italic">Bu grupta açık talep yok.</p>
      )}
    </div>
  );
}

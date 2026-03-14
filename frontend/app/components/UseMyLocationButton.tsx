"use client";

import { useState } from "react";

type Props = {
  onLocation: (text: string) => void;
  disabled?: boolean;
  className?: string;
};

export default function UseMyLocationButton({ onLocation, disabled, className = "" }: Props) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleClick = () => {
    if (!navigator.geolocation) {
      setError("Tarayıcınız konum desteklemiyor.");
      return;
    }
    setLoading(true);
    setError(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude, longitude } = pos.coords;
        onLocation(`Enlem: ${latitude.toFixed(5)}, Boylam: ${longitude.toFixed(5)}`);
        setLoading(false);
      },
      () => {
        setError("Konum alınamadı. İzin verin veya manuel girin.");
        setLoading(false);
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
    );
  };

  return (
    <div className={className}>
      <button
        type="button"
        onClick={handleClick}
        disabled={disabled || loading}
        className="inline-flex items-center gap-2 rounded-lg border border-cyan-700/50 bg-[#0f172a] px-3 py-2 text-sm font-medium text-cyan-200 hover:bg-cyan-500/20 disabled:opacity-50"
      >
        <span aria-hidden>📍</span>
        {loading ? "Alınıyor…" : "Mevcut konumumu kullan"}
      </button>
      {error && (
        <p className="mt-1 text-xs text-amber-600 dark:text-amber-400">{error}</p>
      )}
    </div>
  );
}

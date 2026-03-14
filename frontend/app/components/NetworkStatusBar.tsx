"use client";

import { useEffect, useState } from "react";

type Status = "online" | "offline" | "syncing";

export default function NetworkStatusBar() {
  const [status, setStatus] = useState<Status>(() =>
    typeof navigator !== "undefined" && navigator.onLine ? "online" : "offline"
  );
  const [syncing, setSyncing] = useState(false);

  useEffect(() => {
    const handleOnline = () => setStatus("online");
    const handleOffline = () => setStatus("offline");
    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const onSyncState = (e: CustomEvent<boolean>) => setSyncing(e.detail);
    window.addEventListener("offline-sync-state" as never, onSyncState as EventListener);
    return () => window.removeEventListener("offline-sync-state" as never, onSyncState as EventListener);
  }, []);

  const showBar = status === "offline" || syncing;
  if (!showBar) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className={`sticky top-0 z-50 w-full py-2 px-4 text-center text-sm font-medium ${
        status === "offline"
          ? "bg-amber-500 text-amber-950"
          : "bg-blue-500 text-white"
      }`}
    >
      {status === "offline" && !syncing && (
        <>Şu an çevrimdışısınız. Değişiklikler cihazınıza kaydediliyor, bağlantı gelince otomatik gönderilecek.</>
      )}
      {syncing && (
        <>Bağlantı sağlandı, veriler güncelleniyor…</>
      )}
    </div>
  );
}

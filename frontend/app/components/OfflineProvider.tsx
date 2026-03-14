"use client";

import { useEffect } from "react";
import { flushSyncQueue } from "@/lib/offline-sync";
import NetworkStatusBar from "./NetworkStatusBar";

export default function OfflineProvider({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    if (typeof window === "undefined" || !("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("/sw.js").catch(() => {});
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const handleOnline = () => {
      flushSyncQueue();
    };
    window.addEventListener("online", handleOnline);
    return () => window.removeEventListener("online", handleOnline);
  }, []);

  return (
    <>
      <NetworkStatusBar />
      {children}
    </>
  );
}

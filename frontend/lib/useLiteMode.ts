"use client";

import { useState, useEffect } from "react";

/**
 * Network Information API ile düşük bant genişliği tespiti.
 * 2G/Edge veya yavaş bağlantıda Lite Mode (metin odaklı arayüz) önerilir.
 */
export function useLiteMode(): boolean {
  const [lite, setLite] = useState(false);

  useEffect(() => {
    if (typeof navigator === "undefined" || !("connection" in navigator)) return;
    type NetConn = { effectiveType?: string; downlink?: number; addEventListener?: (e: string, cb: () => void) => void; removeEventListener?: (e: string, cb: () => void) => void };
    const conn = (navigator as Navigator & { connection?: NetConn }).connection;
    const check = () => {
      const effectiveType = conn?.effectiveType;
      const downlink = conn?.downlink ?? 10;
      const slow = effectiveType === "slow-2g" || effectiveType === "2g" || downlink < 0.5;
      setLite(!!slow);
    };
    check();
    conn?.addEventListener?.("change", check);
    return () => conn?.removeEventListener?.("change", check);
  }, []);

  return lite;
}

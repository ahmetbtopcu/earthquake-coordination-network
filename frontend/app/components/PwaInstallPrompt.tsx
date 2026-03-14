"use client";

import { useEffect, useState } from "react";

export default function PwaInstallPrompt() {
  const [deferredPrompt, setDeferredPrompt] = useState<{ prompt: () => Promise<void> } | null>(null);
  const [showBanner, setShowBanner] = useState(false);

  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as unknown as { prompt: () => Promise<void> });
      if (typeof window !== "undefined" && !localStorage.getItem("pwa-install-dismissed")) {
        setShowBanner(true);
      }
    };
    window.addEventListener("beforeinstallprompt", handler);
    return () => window.removeEventListener("beforeinstallprompt", handler);
  }, []);

  const handleInstall = async () => {
    if (!deferredPrompt) return;
    await deferredPrompt.prompt();
    setShowBanner(false);
    localStorage.setItem("pwa-install-dismissed", "1");
  };

  const handleDismiss = () => {
    setShowBanner(false);
    localStorage.setItem("pwa-install-dismissed", "1");
  };

  if (!showBanner || !deferredPrompt) return null;

  return (
    <div className="fixed bottom-4 left-4 right-4 sm:left-auto sm:right-4 sm:max-w-sm z-50 p-4 rounded-xl bg-[#0f172a] border border-cyan-700/50 shadow-lg">
      <p className="text-sm font-medium text-white mb-2">
        Ana ekrana ekle
      </p>
      <p className="text-xs text-cyan-200/90 mb-3">
        İnternet kesilse bile son haline erişebilirsiniz.
      </p>
      <div className="flex gap-2">
        <button
          type="button"
          onClick={handleInstall}
          className="flex-1 rounded-lg bg-blue-600 text-white py-2 text-sm font-medium hover:bg-blue-700"
        >
          Ekle
        </button>
        <button
          type="button"
          onClick={handleDismiss}
          className="px-3 py-2 text-sm text-cyan-400 hover:text-cyan-200"
        >
          Sonra
        </button>
      </div>
    </div>
  );
}

"use client";

import Link from "next/link";
import { useI18n } from "@/lib/i18n";

type Props = { isGonderen?: boolean; isAdmin?: boolean };

export default function BottomNav({ isGonderen = false, isAdmin = false }: Props) {
  const { t } = useI18n();

  const scrollTo = (id: string, fallbackId?: string) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
    else if (fallbackId) document.getElementById(fallbackId)?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <nav
      className="fixed bottom-0 left-0 right-0 z-40 md:hidden border-t border-cyan-900/50 bg-[#0c1929]/95 backdrop-blur-sm safe-area-pb"
      aria-label="Ana navigasyon"
    >
      <div className="flex justify-around items-center h-14">
        <Link href="/"
          className="flex flex-col items-center justify-center flex-1 py-2 text-xs font-medium text-cyan-300 hover:text-white min-w-0">
          <span className="text-lg mb-0.5" aria-hidden>🏠</span>
          {t("nav.home")}
        </Link>

        <button type="button" onClick={() => scrollTo("ihtiyaclar")}
          className="flex flex-col items-center justify-center flex-1 py-2 text-xs font-medium text-cyan-300 hover:text-white min-w-0">
          <span className="text-lg mb-0.5" aria-hidden>📋</span>
          {t("nav.panel")}
        </button>

        <Link href="/topluluk"
          className="flex flex-col items-center justify-center flex-1 py-2 text-xs font-medium text-cyan-300 hover:text-white min-w-0">
          <span className="text-lg mb-0.5" aria-hidden>💬</span>
          {t("nav.community")}
        </Link>

        {isGonderen ? (
          <Link href="/surucu"
            className="flex flex-col items-center justify-center flex-1 py-2 text-xs font-medium text-cyan-300 hover:text-white min-w-0">
            <span className="text-lg mb-0.5" aria-hidden>🚚</span>
            {t("nav.driverMode")}
          </Link>
        ) : (
          <Link href="/iletisim"
            className="flex flex-col items-center justify-center flex-1 py-2 text-xs font-medium text-cyan-300 hover:text-white min-w-0">
            <span className="text-lg mb-0.5" aria-hidden>📞</span>
            {t("nav.contact")}
          </Link>
        )}

        {isAdmin && (
          <Link href="/admin/kriz-masasi"
            className="flex flex-col items-center justify-center flex-1 py-2 text-xs font-medium text-red-300 hover:text-red-200 min-w-0">
            <span className="text-lg mb-0.5" aria-hidden>🛡</span>
            Admin
          </Link>
        )}
      </div>
    </nav>
  );
}

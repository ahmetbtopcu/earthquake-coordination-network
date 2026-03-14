"use client";

import Link from "next/link";
import Image from "next/image";
import { useEffect, useState } from "react";
import { getToken } from "@/lib/api";
import UserChip from "@/app/components/UserChip";
import LangToggle from "@/app/components/LangToggle";
import { useI18n } from "@/lib/i18n";

export default function Home() {
  const [hasToken, setHasToken] = useState(false);
  const { t } = useI18n();

  useEffect(() => {
    setHasToken(!!getToken());
  }, []);

  return (
    <div className="min-h-screen bg-[#0c1929] text-white relative overflow-hidden flex flex-col">
      <header className="relative z-20 border-b border-cyan-900/50 bg-[#0c1929]/90 backdrop-blur-sm shrink-0">
        <div className="mx-auto max-w-6xl px-4 py-3 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-cyan-400/20 border-2 border-cyan-400 flex items-center justify-center">
              <svg className="w-6 h-6 text-cyan-300" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="12" cy="12" r="3" />
                <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
              </svg>
            </div>
            <span className="font-semibold text-white text-lg">Earthquake Coordination Network</span>
          </Link>

          <nav className="hidden sm:flex items-center gap-6 text-sm text-cyan-100/90">
            <Link href="/" className="hover:text-cyan-300 transition-colors">{t("nav.home")}</Link>
            <Link href="/panel" className="hover:text-cyan-300 transition-colors">{t("nav.panel")}</Link>
            <Link href="/community" className="hover:text-cyan-300 transition-colors">{t("nav.community")}</Link>
            <Link href="/contact" className="hover:text-cyan-300 transition-colors">{t("nav.contact")}</Link>
          </nav>

          <div className="flex items-center gap-2">
            <LangToggle />
            {hasToken ? (
              <>
                <UserChip />
                <Link
                  href="/panel"
                  className="rounded-lg bg-emerald-500 hover:bg-emerald-400 text-white font-medium px-5 py-2.5 transition-colors"
                >
                  {t("nav.goToPanel")}
                </Link>
              </>
            ) : (
              <>
                <Link href="/login" className="text-cyan-200 hover:text-white text-sm font-medium">
                  {t("nav.login")}
                </Link>
                <Link href="/register" className="rounded-lg bg-emerald-500 hover:bg-emerald-400 text-white font-medium px-4 py-2.5 text-sm transition-colors">
                  {t("nav.register")}
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="relative flex-1 min-h-[calc(100vh-64px)] w-full">
        <Image
          src="/images/anasayfa-gorsel.png"
          alt="Earthquake Coordination Network — Disaster management platform, stronger together"
          fill
          className="object-cover object-center"
          priority
          sizes="100vw"
        />
      </main>
    </div>
  );
}

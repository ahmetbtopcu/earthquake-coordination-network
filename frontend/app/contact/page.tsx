"use client";

import Link from "next/link";
import { useI18n } from "@/lib/i18n";

const EMERGENCY_NUMBERS = [
  { number: "112", agency: "Emergency Call Center (Single Number)", description: "All emergencies: Fire, Police, Gendarmerie, Ambulance, Disaster Management, Forest Fire, Coast Guard. Free, 24/7." },
  { number: "1220", agency: "Disaster and Emergency Management", description: "Earthquake, flood, fire and other disasters — information and aid. Mobile app also available." },
  { number: "110", agency: "Fire (legacy number)", description: "Fire, rescue. Also reachable via 112." },
  { number: "155", agency: "Police Emergency (legacy number)", description: "Security, crime reporting. Also reachable via 112." },
  { number: "156", agency: "Gendarmerie (legacy number)", description: "Security in rural areas. Also reachable via 112." },
  { number: "177", agency: "Forest Fire Report", description: "Forest fire reporting. Also reachable via 112." },
  { number: "158", agency: "Coast Guard", description: "Maritime and coastal emergencies. Also reachable via 112." },
  { number: "184", agency: "Social Assistance Hotline", description: "Ministry of Family and Social Services — social aid information." },
  { number: "182", agency: "Health Ministry Info Line", description: "Health information and referral (non-emergency)." },
  { number: "Alo 171", agency: "Red Crescent Disaster Info", description: "Disaster and blood donation information." },
];

export default function ContactPage() {
  const { t } = useI18n();
  return (
    <div className="min-h-screen bg-[#0c1929] text-cyan-100">
      <header className="border-b border-cyan-900/50 bg-[#0c1929]/95 backdrop-blur-sm">
        <div className="mx-auto max-w-3xl px-4 py-4 flex items-center justify-between">
          <Link href="/" className="text-cyan-300 hover:text-cyan-200 text-sm">{t("contact.back")}</Link>
          <h1 className="font-semibold text-white">{t("contact.title")}</h1>
          <span className="w-16" aria-hidden />
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-4 py-8 space-y-8">
        <p className="text-cyan-200/90">
          {t("contact.intro")} In life-threatening or disaster situations, call{" "}
          <strong className="text-white">112</strong> Emergency Call Center first; you will be connected to all emergency services.
        </p>

        <section>
          <h2 className="text-lg font-semibold text-white mb-4">{t("contact.emergencyTitle")}</h2>
          <ul className="space-y-4">
            {EMERGENCY_NUMBERS.map((item, i) => (
              <li
                key={i}
                className="rounded-xl bg-[#0f172a]/90 border border-cyan-800/50 p-4 flex flex-col sm:flex-row sm:items-start gap-3"
              >
                <div className="shrink-0">
                  <a
                    href={`tel:${item.number.replace(/\s/g, "")}`}
                    className="inline-block rounded-lg bg-cyan-600 text-white font-bold text-lg px-4 py-2 hover:bg-cyan-500 transition-colors"
                  >
                    {item.number}
                  </a>
                </div>
                <div className="min-w-0">
                  <p className="font-medium text-white">{item.agency}</p>
                  <p className="text-sm text-cyan-200/80 mt-1">{item.description}</p>
                </div>
              </li>
            ))}
          </ul>
        </section>

        <p className="text-sm text-cyan-400/80">
          {t("contact.disclaimer")}
        </p>
      </main>
    </div>
  );
}

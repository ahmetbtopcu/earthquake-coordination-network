"use client";

import { useI18n } from "@/lib/i18n";

const CATEGORIES = [
  { value: "Barınak", label: "Barınak", icon: "⛺" },
  { value: "Gıda", label: "Gıda", icon: "🥫" },
  { value: "İlaç", label: "İlaç", icon: "💊" },
  { value: "Giysi", label: "Giysi", icon: "👕" },
  { value: "Ekipman", label: "Ekipman", icon: "🔧" },
  { value: "Nakliye", label: "Nakliye", icon: "🚚" },
  { value: "Psikolojik Destek", label: "Psk. Destek", icon: "🧠" },
  { value: "Arama Kurtarma", label: "Arama Kurtarma", icon: "🔦" },
  { value: "Diğer", label: "Diğer", icon: "📦" },
] as const;

type Props = {
  value: string;
  onChange: (value: string) => void;
  name?: string;
};

export default function CategoryCards({ value, onChange, name = "category" }: Props) {
  const { t } = useI18n();
  return (
    <div className="space-y-2">
      <span className="text-sm font-medium text-cyan-200">{t("cat.Diğer") === "Other" ? "Category" : "Kategori"}</span>
      <div className="grid grid-cols-3 sm:grid-cols-5 gap-2" role="group" aria-label="Kategori seçin">
        {CATEGORIES.map((cat) => (
          <button
            key={cat.value}
            type="button"
            name={name}
            onClick={() => onChange(cat.value)}
            className={`flex flex-col items-center gap-1 p-3 rounded-lg border-2 text-sm font-medium transition-colors touch-manipulation min-h-[72px] ${
              value === cat.value
                ? "border-cyan-500 bg-cyan-500/20 text-cyan-100"
                : "border-cyan-700/50 bg-[#0f172a] text-cyan-200 hover:border-cyan-500"
            }`}
          >
            <span className="text-2xl" aria-hidden>{cat.icon}</span>
            <span>{t(`cat.${cat.value}` as Parameters<typeof t>[0]) || cat.label}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

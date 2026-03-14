"use client";

type Status = "open" | "fulfilled" | "yolda" | "teslim_edildi";

const CONFIG: Record<Status, { label: string; icon: string; className: string }> = {
  open: {
    label: "Bekliyor",
    icon: "⏳",
    className: "bg-amber-100 dark:bg-amber-900/40 text-amber-800 dark:text-amber-200 border-amber-200 dark:border-amber-800",
  },
  fulfilled: {
    label: "Karşılandı",
    icon: "✓",
    className: "bg-green-100 dark:bg-green-900/40 text-green-800 dark:text-green-200 border-green-200 dark:border-green-800",
  },
  yolda: {
    label: "Yolda",
    icon: "🚚",
    className: "bg-blue-100 dark:bg-blue-900/40 text-blue-800 dark:text-blue-200 border-blue-200 dark:border-blue-800",
  },
  teslim_edildi: {
    label: "Teslim edildi",
    icon: "✓",
    className: "bg-green-100 dark:bg-green-900/40 text-green-800 dark:text-green-200 border-green-200 dark:border-green-800",
  },
};

type Props = {
  status: string;
  type?: "need" | "supply";
};

export default function StatusBadge({ status, type = "need" }: Props) {
  const key: Status =
    type === "supply"
      ? status === "teslim_edildi"
        ? "teslim_edildi"
        : "yolda"
      : status === "fulfilled"
        ? "fulfilled"
        : "open";
  const config = CONFIG[key] ?? CONFIG.open;
  return (
    <span
      className={`inline-flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded border ${config.className}`}
      title={config.label}
    >
      <span aria-hidden>{config.icon}</span>
      {config.label}
    </span>
  );
}

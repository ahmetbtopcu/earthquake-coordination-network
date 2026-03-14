"use client";

import { useEffect, useState } from "react";
import { API_BASE, authHeaders, getToken } from "@/lib/api";
import { useI18n } from "@/lib/i18n";

type Me = { id: number; tc: string; user_type: string; is_admin?: boolean };

export default function UserChip() {
  const [me, setMe] = useState<Me | null>(null);

  useEffect(() => {
    if (!getToken()) return;
    fetch(`${API_BASE}/api/auth/me`, { headers: authHeaders() })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => setMe(d))
      .catch(() => {});
  }, []);

  const { t } = useI18n();

  if (!me) return null;

  const maskedTc = `***${me.tc.slice(-4)}`;

  let roleLabel: string;
  let roleColor: string;
  if (me.is_admin) {
    roleLabel = t("role.admin");
    roleColor = "bg-red-600";
  } else if (me.user_type === "yardim_gonderecek") {
    roleLabel = t("role.sender");
    roleColor = "bg-emerald-700";
  } else {
    roleLabel = t("role.receiver");
    roleColor = "bg-blue-700";
  }

  return (
    <div className="flex items-center gap-1.5 rounded-lg border border-cyan-700/40 bg-[#0c2540]/70 px-2.5 py-1">
      <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${roleColor} text-white leading-none`}>
        {roleLabel}
      </span>
      <span className="font-mono text-xs text-cyan-300 leading-none">{maskedTc}</span>
    </div>
  );
}

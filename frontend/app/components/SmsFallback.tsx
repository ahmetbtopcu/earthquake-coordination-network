"use client";

/**
 * İnternet uzun süre gelmezse talep verisini sıkıştırılmış SMS formatına çevirir.
 * Format: SOS#ENLEM#BOYLAM#KATEGORI#MESAJ (ör: SOS#37.12#36.45#CADIR#5 kisilik cadir)
 * Sunucu tarafında bu SMS işlenip veritabanına eklenebilir.
 */
const CAT_CODES: Record<string, string> = {
  Ekipman: "EKIPMAN",
  İlaç: "ILAC",
  Nakliye: "NAKLIYE",
  Diğer: "DIGER",
};

const SMS_NUMBER = process.env.NEXT_PUBLIC_SMS_NUMBER || "5550000000";

type Props = {
  title: string;
  description?: string;
  category: string;
  location?: string;
  disabled?: boolean;
};

export default function SmsFallback({ title, description, category, location, disabled }: Props) {
  const buildSms = () => {
    let lat = "";
    let lng = "";
    if (location && /Enlem:\s*([\d.]+).*Boylam:\s*([\d.]+)/.test(location)) {
      const m = location.match(/Enlem:\s*([\d.]+).*Boylam:\s*([\d.]+)/);
      if (m) { lat = m[1]; lng = m[2]; }
    }
    const cat = CAT_CODES[category] || "DIGER";
    const msg = [title, description, location].filter(Boolean).join(" ").slice(0, 80);
    return `SOS#${lat || "0"}#${lng || "0"}#${cat}#${msg}`.replace(/\s+/g, " ");
  };

  const handleSend = () => {
    const body = encodeURIComponent(buildSms());
    const url = `sms:${SMS_NUMBER}?body=${body}`;
    window.open(url, "_self");
  };

  return (
    <div className="mt-2 p-3 rounded-lg bg-[#0f172a]/80 border border-cyan-800/50">
      <p className="text-xs font-medium text-cyan-200 mb-1">
        İnternet yoksa SMS ile gönder
      </p>
      <p className="text-xs text-cyan-300/80 mb-2">
        Talep bilgisi sıkıştırılmış formatta hazırlanır. Tek tıkla sistem numarasına SMS atabilirsiniz.
      </p>
      <button
        type="button"
        onClick={handleSend}
        disabled={disabled}
        className="text-sm font-medium text-blue-600 dark:text-blue-400 hover:underline disabled:opacity-50"
      >
        SMS ile gönder
      </button>
    </div>
  );
}

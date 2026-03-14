"use client";

import Link from "next/link";

/** Türkiye acil durum ve afet numaraları (resmi kaynaklara göre) */
const ACIL_NUMARALAR = [
  {
    numara: "112",
    kurum: "Acil Çağrı Merkezi (Tek Numara)",
    aciklama: "Tüm acil durumlar: İtfaiye, Polis, Jandarma, Ambulans, AFAD, Orman yangını, Sahil Güvenlik. Ücretsiz, 7/24.",
  },
  {
    numara: "1220",
    kurum: "AFAD (Afet ve Acil Durum Yönetimi)",
    aciklama: "Deprem, sel, yangın vb. afetlerde bilgi ve yardım. AFAD Acil mobil uygulaması da kullanılabilir.",
  },
  {
    numara: "110",
    kurum: "İtfaiye (eski numara)",
    aciklama: "Yangın, kurtarma. 112 üzerinden de ulaşılır.",
  },
  {
    numara: "155",
    kurum: "Polis İmdat (eski numara)",
    aciklama: "Güvenlik, suç ihbarı. 112 üzerinden de ulaşılır.",
  },
  {
    numara: "156",
    kurum: "Jandarma (eski numara)",
    aciklama: "Kırsal bölgelerde güvenlik. 112 üzerinden de ulaşılır.",
  },
  {
    numara: "177",
    kurum: "Orman Yangın İhbar",
    aciklama: "Orman yangını bildirimi. 112 üzerinden de ulaşılır.",
  },
  {
    numara: "158",
    kurum: "Sahil Güvenlik",
    aciklama: "Deniz ve kıyı acil durumları. 112 üzerinden de ulaşılır.",
  },
  {
    numara: "184",
    kurum: "Sosyal Yardım Hattı",
    aciklama: "Aile, Çalışma ve Sosyal Hizmetler Bakanlığı — sosyal yardım bilgi hattı.",
  },
  {
    numara: "182",
    kurum: "Sağlık Bakanlığı Bilgi Hattı",
    aciklama: "Sağlık bilgisi ve yönlendirme (acil değil).",
  },
  {
    numara: "Alo 171",
    kurum: "Kızılay Afet Bilgi",
    aciklama: "Türk Kızılay — afet ve kan bağışı bilgisi.",
  },
];

export default function IletisimPage() {
  return (
    <div className="min-h-screen bg-[#0c1929] text-cyan-100">
      <header className="border-b border-cyan-900/50 bg-[#0c1929]/95 backdrop-blur-sm">
        <div className="mx-auto max-w-3xl px-4 py-4 flex items-center justify-between">
          <Link href="/" className="text-cyan-300 hover:text-cyan-200 text-sm">← Anasayfa</Link>
          <h1 className="font-semibold text-white">İletişim — Acil Numara ve Kaynaklar</h1>
          <span className="w-16" aria-hidden />
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-4 py-8 space-y-8">
        <p className="text-cyan-200/90">
          Acil durumlarda arayabileceğiniz resmi numaralar aşağıdadır. Hayati tehlike veya afet anında öncelikle{" "}
          <strong className="text-white">112</strong> Acil Çağrı Merkezi&apos;ni arayın; tüm acil hizmetlere bu numara üzerinden ulaştırılırsınız.
        </p>

        <section>
          <h2 className="text-lg font-semibold text-white mb-4">Acil ve Afet Numaraları</h2>
          <ul className="space-y-4">
            {ACIL_NUMARALAR.map((item, i) => (
              <li
                key={i}
                className="rounded-xl bg-[#0f172a]/90 border border-cyan-800/50 p-4 flex flex-col sm:flex-row sm:items-start gap-3"
              >
                <div className="shrink-0">
                  <a
                    href={`tel:${item.numara.replace(/\s/g, "")}`}
                    className="inline-block rounded-lg bg-cyan-600 text-white font-bold text-lg px-4 py-2 hover:bg-cyan-500 transition-colors"
                  >
                    {item.numara}
                  </a>
                </div>
                <div className="min-w-0">
                  <p className="font-medium text-white">{item.kurum}</p>
                  <p className="text-sm text-cyan-200/80 mt-1">{item.aciklama}</p>
                </div>
              </li>
            ))}
          </ul>
        </section>

        <p className="text-sm text-cyan-400/80">
          Bu liste bilgi amaçlıdır. Resmi güncellemeler için T.C. İçişleri Bakanlığı AFAD ve 112 Acil Çağrı Merkezi kaynaklarını kontrol edin.
        </p>
      </main>
    </div>
  );
}

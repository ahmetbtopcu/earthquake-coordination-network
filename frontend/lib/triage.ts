/**
 * Kriz anı triyaj: aciliyet skoru, zaman eskimesi, asılsız ihbar filtresi.
 * Afet tıbbındaki Kırmızı / Sarı / Yeşil mantığının yazılıma uyarlanması.
 */

export type NeedForTriage = {
  id: number;
  title: string;
  description: string;
  category: string;
  location: string;
  status: string;
  created_at: string;
  flagged?: boolean;
};

/** Hayati tehlike anahtar kelimeleri — skoru 90+ (Kırmızı) yapar */
const CRITICAL_KEYWORDS = [
  "kan", "kanama", "göçük", "göçük altında", "enkaz", "çocuk", "bebek",
  "donuyoruz", "donma", "nefes", "nefes alamıyor", "hayat", "hayati",
  "tehlike", "yaralı", "yaralılar", "sıkıştık", "sıkışık", "acil", "ölüyor",
  "kırık", "bilinç", "baygın", "kalp", "tansiyon",
];

/** Yüksek aciliyet kelimeleri — skoru 70+ (Turuncu) yapar */
const URGENT_KEYWORDS = [
  "acil", "hemen", "çok", "kritik", "su yok", "ilaç", "ilaç yok",
  "çadır yok", "barınak", "soğuk", "aç", "açız",
];

/** Anlamsız / spam benzeri kalıplar — Sarı listeye (doğrulama bekliyor) */
const SPAM_PATTERNS = [
  /asdasd|asdf|qwerty|^test$|^deneme$/i,
  /^[\W\d]+$/,                 // sadece rakam/sembol
  /(.)\1{3,}/,                 // aynı karakter 4+ tekrar
];

const CRITICAL_KEYWORD_SCORE = 92;
const URGENT_KEYWORD_SCORE = 75;
const BASE_SCORE = 10;
const MAX_TIME_DECAY_BONUS = 25;  // 12+ saat açık talep en üste
const TIME_DECAY_HOURS = 12;

/**
 * Metin içinde anahtar kelime arar (Türkçe karakter duyarsız).
 */
function hasKeyword(text: string, keywords: string[]): boolean {
  const lower = text.toLowerCase().replace(/[ıiİI]/g, "i").replace(/[ğgĞG]/g, "g").replace(/[üuÜU]/g, "u").replace(/[şsŞS]/g, "s").replace(/[öoÖO]/g, "o").replace(/[çcÇC]/g, "c");
  return keywords.some((k) => {
    const kNorm = k.toLowerCase().replace(/[ıi]/g, "i").replace(/ğ/g, "g").replace(/ü/g, "u").replace(/ş/g, "s").replace(/ö/g, "o").replace(/ç/g, "c");
    return lower.includes(kNorm);
  });
}

/**
 * Asılsız ihbar / spam benzeri mi?
 */
export function isLikelySpam(need: NeedForTriage): boolean {
  const text = `${need.title} ${need.description}`.trim();
  if (text.length < 5) return true;
  if (SPAM_PATTERNS.some((p) => p.test(text))) return true;
  const sameCharRepeated = /(.)\1{4,}/.test(text);
  if (sameCharRepeated) return true;
  return false;
}

/**
 * Aciliyet puanı (1-100). Kırmızı 80-100, Turuncu 50-79, Sarı 1-49.
 */
export function urgencyScore(need: NeedForTriage): number {
  let score = BASE_SCORE;

  if (need.status !== "open") return 0;

  if (hasKeyword(`${need.title} ${need.description}`, CRITICAL_KEYWORDS)) {
    score = Math.max(score, CRITICAL_KEYWORD_SCORE);
  }
  if (hasKeyword(`${need.title} ${need.description}`, URGENT_KEYWORDS)) {
    score = Math.max(score, URGENT_KEYWORD_SCORE);
  }

  const created = new Date(need.created_at).getTime();
  const hoursOpen = (Date.now() - created) / (1000 * 60 * 60);
  if (hoursOpen >= TIME_DECAY_HOURS) {
    const decayBonus = Math.min(MAX_TIME_DECAY_BONUS, Math.floor(hoursOpen / 6) * 5);
    score += decayBonus;
  }

  if (need.flagged) score = Math.min(score, 45);

  if (isLikelySpam(need)) score = Math.min(score, 40);

  return Math.min(100, Math.max(1, Math.round(score)));
}

export type TriageBand = "kirmizi" | "turuncu" | "sari";

export function getTriageBand(score: number): TriageBand {
  if (score >= 80) return "kirmizi";
  if (score >= 50) return "turuncu";
  return "sari";
}

export function getTriageBandLabel(band: TriageBand): string {
  switch (band) {
    case "kirmizi": return "Hayati tehlike — İlk 1 saat";
    case "turuncu": return "Acil ihtiyaç — İlk 12 saat";
    case "sari": return "Genel ihtiyaç";
    default: return "Genel ihtiyaç";
  }
}

import crypto from "crypto";
import { isLikelySpam } from "./triage";

/** Oturum süresi: 30 gün. Sunucu yeniden başlasa bile token geçerli kalır. */
const TOKEN_EXPIRY_MS = 30 * 24 * 60 * 60 * 1000;
const AUTH_SECRET = process.env.AUTH_SECRET || "deprem-yardim-afet-default-secret";

function getAuthSecret(): string {
  return AUTH_SECRET;
}

function base64UrlEncode(buf: Buffer): string {
  return buf.toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function base64UrlDecode(str: string): Buffer | null {
  try {
    const b64 = str.replace(/-/g, "+").replace(/_/g, "/");
    return Buffer.from(b64, "base64");
  } catch {
    return null;
  }
}

/** Kalıcı token üretir (sunucu yeniden başlasa da geçerli). */
export function createPersistentToken(userId: number): string {
  const payload = { userId, exp: Date.now() + TOKEN_EXPIRY_MS };
  const payloadStr = JSON.stringify(payload);
  const payloadB64 = base64UrlEncode(Buffer.from(payloadStr, "utf8"));
  const sig = crypto.createHmac("sha256", getAuthSecret()).update(payloadB64).digest();
  const sigB64 = base64UrlEncode(sig);
  return `${payloadB64}.${sigB64}`;
}

/** Kalıcı token doğrular; geçerliyse userId döner. */
export function verifyPersistentToken(token: string): number | undefined {
  if (!token || !token.includes(".")) return undefined;
  const [payloadB64, sigB64] = token.split(".");
  const payloadBuf = base64UrlDecode(payloadB64);
  const sigBuf = base64UrlDecode(sigB64);
  if (!payloadBuf || !sigBuf) return undefined;
  const expectedSig = crypto.createHmac("sha256", getAuthSecret()).update(payloadB64).digest();
  if (!crypto.timingSafeEqual(sigBuf, expectedSig)) return undefined;
  let payload: { userId?: number; exp?: number };
  try {
    payload = JSON.parse(payloadBuf.toString("utf8"));
  } catch {
    return undefined;
  }
  if (typeof payload.userId !== "number" || typeof payload.exp !== "number") return undefined;
  if (payload.exp < Date.now()) return undefined; // süresi dolmuş
  return payload.userId;
}

export const UserTypeGonderen = "yardim_gonderecek";
export const UserTypeAlacak = "yardim_alacak";

export type User = {
  id: number;
  tc: string;
  passwordHash: string;
  userType: string;
  createdAt: Date;
};

export type Need = {
  id: number;
  user_id: number;
  title: string;
  description: string;
  category: string;
  location: string;
  status: string;
  created_at: string;
  /** Suistimal: aynı kullanıcı/kısa sürede çok talep vb. */
  flagged?: boolean;
  flag_reason?: string;
  fulfilled_at?: string;
};

export type Warehouse = {
  id: number;
  name: string;
  location: string;
  status: string;
  created_at: string;
};

export type Supply = {
  id: number;
  user_id: number;
  title: string;
  content_summary: string;
  plaka: string;
  renk: string;
  current_location: string;
  eta: string;
  status: string;
  created_at: string;
  /** Varış noktası: aktarma merkezi (hub) */
  warehouse_id?: number;
};

export type CargoItem = {
  id: number;
  supply_id: number;
  qr_code: string;
  description: string;
  status: "pending" | "at_hub" | "delivered";
  proof_url?: string;
  delivered_at?: string;
  created_at: string;
};

export type BlacklistEntry = {
  id: number;
  identifier_type: "tc" | "user_id" | "phone";
  identifier_value: string;
  reason: string;
  created_at: string;
};

export type FulfillmentLog = {
  id: number;
  need_id: number;
  user_id: number;
  category: string;
  fulfilled_at: string;
};

/** Topluluk timeline — üyelerin anlık paylaşımları */
export type CommunityPost = {
  id: number;
  user_id: number;
  body: string;
  created_at: string;
  /** Opsiyonel: paylaşımda geçen telefon numaraları (otomatik regex ile doldurulur) */
  phones?: string[];
};

export type Notification = {
  id: number;
  user_id: number;
  type: string;
  title: string;
  body: string;
  supply_id: number | null;
  read: boolean;
  created_at: string;
};

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const [salt, hash] = stored.split(":");
  if (!salt || !hash) return false;
  const verify = crypto.scryptSync(password, salt, 64).toString("hex");
  return verify === hash;
}

declare global {
  var __store: {
    users: User[];
    sessions: Map<string, number>;
    needs: Need[];
    supplies: Supply[];
    notifications: Notification[];
    warehouses: Warehouse[];
    cargo: CargoItem[];
    blacklist: BlacklistEntry[];
    fulfillmentLog: FulfillmentLog[];
    communityPosts: CommunityPost[];
    nextUserId: number;
    nextNeedId: number;
    nextSupplyId: number;
    nextNotificationId: number;
    nextWarehouseId: number;
    nextCargoId: number;
    nextBlacklistId: number;
    nextFulfillmentLogId: number;
    nextCommunityPostId: number;
  } | undefined;
}

function hoursAgo(h: number): string {
  return new Date(Date.now() - h * 60 * 60 * 1000).toISOString();
}

/** Demo verisi: tüm özelliklerin görünmesi için gerçekçi örnek kayıtlar. Sadece store ilk kez oluşturulduğunda çalışır. */
function seedDemoDataIfEmpty() {
  const s = globalThis.__store!;
  if (s.needs.length > 0 || s.communityPosts.length > 0) return;

  // ── Demo kullanıcılar (şifre: 123456) ──────────────────────────────────────
  // id 1 — Ayşe K. (yardım alacak, Hatay)
  createUser("11111111111", "123456", UserTypeAlacak);
  // id 2 — Kızılay Lojistik (yardım gönderecek)
  createUser("22222222222", "123456", UserTypeGonderen);
  // id 3 — AFAD Gönüllüsü (yardım gönderecek)
  createUser("33333333333", "123456", UserTypeGonderen);
  // id 4 — Mehmet Y. (yardım alacak, Kahramanmaraş)
  createUser("44444444444", "123456", UserTypeAlacak);
  // id 5 — Şoför: Murat D. (yardım gönderecek) ← Şoför Modu demo
  createUser("55555555555", "123456", UserTypeGonderen);
  // id 6 — Şoför: Ali B. (yardım gönderecek) ← Şoför Modu demo
  createUser("66666666666", "123456", UserTypeGonderen);
  // id 7 — Fatma Ş. (yardım alacak, Adıyaman)
  createUser("77777777777", "123456", UserTypeAlacak);
  // id 8 — Hasan Ç. (yardım alacak, Malatya)
  createUser("88888888888", "123456", UserTypeAlacak);
  // id 9 — Sivil Gönüllü (yardım gönderecek)
  createUser("99999999999", "123456", UserTypeGonderen);

  // ── Yardım talepleri (açık + karşılanmış, tüm kategoriler) ─────────────────
  const needs: Need[] = [
    // Barınak
    { id: 1, user_id: 1, title: "Çadır ve battaniye acil", description: "2 çocuklu aile, Hatay Antakya. Soğukta kaldık, aile çadırı ve en az 4 battaniye lazım.", category: "Barınak", location: "Hatay, Antakya Merkez", status: "open", created_at: hoursAgo(4) },
    { id: 2, user_id: 7, title: "Prefabrik barınak veya çadır", description: "Evi tamamen yıkıldı, 6 kişilik geniş aile. Uzun süreli barınak çözümü gerekli.", category: "Barınak", location: "Adıyaman, Kahta", status: "open", created_at: hoursAgo(6) },
    // Gıda
    { id: 3, user_id: 4, title: "Su ve kuru gıda paketi", description: "15 kişilik aile grubu. Su, konserve, bisküvi, makarna ihtiyacı. Çocuklar var.", category: "Gıda", location: "Adıyaman, Merkez", status: "open", created_at: hoursAgo(8) },
    { id: 4, user_id: 8, title: "Bebek maması ve mama suyu", description: "8 aylık bebek için özel mama formülü ve steril su. Eczane ve market kapalı.", category: "Gıda", location: "Malatya, Yeşilyurt", status: "open", created_at: hoursAgo(2) },
    { id: 5, user_id: 1, title: "Sıcak yemek yardımı", description: "Mahallede 30 kişi, 2 gündür sıcak yemek yok. Seyyar mutfak veya hazır kumanya.", category: "Gıda", location: "Hatay, Samandağ", status: "fulfilled", created_at: hoursAgo(30), fulfilled_at: hoursAgo(18) },
    // İlaç
    { id: 6, user_id: 1, title: "Tansiyon ve şeker ilacı", description: "Kronik hastalık. Tansiyon ilacı (Amlodipine 5mg) ve metformin bitmek üzere. Eczane kapalı.", category: "İlaç", location: "Hatay, İskenderun", status: "open", created_at: hoursAgo(1) },
    { id: 7, user_id: 4, title: "Acil 0 Rh(-) kan", description: "Necip Fazıl Hastanesi'nde cerrahi hasta için 0 Rh negatif kan. Çok acil, stok bitti.", category: "İlaç", location: "Kahramanmaraş, Necip Fazıl Şehir Hastanesi", status: "open", created_at: hoursAgo(0.5) },
    { id: 8, user_id: 7, title: "Bebek maması ve bez", description: "4 aylık bebek için acil mama ve bez ihtiyacı.", category: "İlaç", location: "Adıyaman, Merkez", status: "fulfilled", created_at: hoursAgo(32), fulfilled_at: hoursAgo(24) },
    // Giysi
    { id: 9, user_id: 1, title: "Kadın ve çocuk kıyafeti", description: "Kadın (M beden) ve 7 yaş erkek çocuk için temiz kıyafet. Üstümüzdekiler enkaz altında kaldı.", category: "Giysi", location: "Hatay, Defne", status: "open", created_at: hoursAgo(12) },
    { id: 10, user_id: 8, title: "Erkek mont ve ayakkabı", description: "44 numara ayakkabı ve XL beden kaban. Soğuk hava devam ediyor, donuyoruz.", category: "Giysi", location: "Malatya, Battalgazi", status: "open", created_at: hoursAgo(7) },
    // Ekipman
    { id: 11, user_id: 4, title: "Arama kurtarma ekipmanı", description: "Mahallede enkaz altı arama devam ediyor. Kask, tıp eldiveni, fener ve sedye eksik.", category: "Ekipman", location: "Kahramanmaraş, Onikişubat", status: "open", created_at: hoursAgo(2) },
    { id: 12, user_id: 7, title: "Jeneratör — elektrik yok", description: "5 gündür elektrik yok. Küçük ya da orta güçlü dizel jeneratör, yakıtlı olursa iyi.", category: "Ekipman", location: "Adıyaman, Gölbaşı", status: "fulfilled", created_at: hoursAgo(50), fulfilled_at: hoursAgo(26) },
    // Nakliye
    { id: 13, user_id: 8, title: "Hastane nakli — ambulans", description: "Yaşlı hasta hastane nakliyesi gerekiyor. Taburcu edildi fakat araç yok.", category: "Nakliye", location: "Malatya, Merkez", status: "open", created_at: hoursAgo(3) },
    { id: 14, user_id: 4, title: "İlaç sevkiyatı — araç lazım", description: "Mersin'den bölgeye gelen ilaç kolileri için nakliye aracı gerekiyor.", category: "Nakliye", location: "Kahramanmaraş, Elbistan", status: "open", created_at: hoursAgo(9) },
    // Psikolojik Destek
    { id: 15, user_id: 1, title: "Psikolojik destek — çocuk", description: "8 yaşındaki çocuk deprem sonrası konuşmayı kesti. Uzman desteği gerekiyor.", category: "Psikolojik Destek", location: "Hatay, Antakya", status: "open", created_at: hoursAgo(16) },
    { id: 16, user_id: 7, title: "Psikolojik kriz desteği", description: "Anne kurtarılamadı. Aile bireylerinde şiddetli travma. Kriz müdahalesi gerekli.", category: "Psikolojik Destek", location: "Adıyaman, Merkez", status: "open", created_at: hoursAgo(5) },
    // Arama Kurtarma
    { id: 17, user_id: 4, title: "Enkaz altı ses geliyordu", description: "Sabah 07:00'de sesten koordinat belirlendi: 37.567, 36.918. Ekip gönderildi mi?", category: "Arama Kurtarma", location: "Kahramanmaraş, Onikişubat — Blok 14", status: "open", created_at: hoursAgo(3.5) },
    { id: 18, user_id: 8, title: "AKUT koordinatı — yıkılan bina", description: "5 katlı bina tamamen çöktü. Çevre sakinleri 3 kişinin içeride olduğunu söylüyor.", category: "Arama Kurtarma", location: "Malatya, Yeşilyurt — Fatih Mahallesi", status: "fulfilled", created_at: hoursAgo(20), fulfilled_at: hoursAgo(8) },
    // Diğer
    { id: 19, user_id: 4, title: "Şarj istasyonu — telefon öldü", description: "Jeneratörlü şarj noktası veya power bank lazım. İletişim kuramıyoruz.", category: "Diğer", location: "Kahramanmaraş, Andırın", status: "open", created_at: hoursAgo(14) },
    { id: 20, user_id: 1, title: "Portatif tuvalet — sağlık riski", description: "Mahalledeki 50+ kişi için tuvalet yok. Akut sağlık riski oluştu.", category: "Diğer", location: "Hatay, Belen", status: "open", created_at: hoursAgo(10) },
    // Spam filtresi / triyaj demo — flagged talepler (Sarı bant'ta bekler)
    { id: 21, user_id: 4, title: "asdasdasd yardım", description: "asdasd asdasd ihtiyac var asd.", category: "Diğer", location: "test test", status: "open", flagged: true, flag_reason: "Spam şüphesi: anlamsız karakter dizisi", created_at: hoursAgo(0.1) },
    { id: 22, user_id: 8, title: "YARDIM YARDIM YARDIM acil", description: "YARDIM YARDIM YARDIM YARDIM YARDIM acil yardım gerekiyor YARDIM.", category: "Gıda", location: "Malatya", status: "open", flagged: true, flag_reason: "Spam şüphesi: aşırı tekrar içeriyor", created_at: hoursAgo(0.05) },
  ];
  needs.forEach((n) => s.needs.push(n));
  s.nextNeedId = needs.length + 1;

  // ── Tırlar / yardım araçları (10 adet, şoför demo dahil) ──────────────────
  const supplies: Supply[] = [
    // Kullanıcı 2 — Kızılay Lojistik
    { id: 1, user_id: 2, title: "Gıda ve su tırı", content_summary: "Su (2000 L), konserve (200 koli), makarna, bisküvi, şeker, tuz.", plaka: "34 ABC 123", renk: "Beyaz", current_location: "Adana - Hatay yolu, KM 45", eta: "2 saat", status: "yolda", created_at: hoursAgo(3), warehouse_id: 2 },
    { id: 2, user_id: 2, title: "Battaniye ve çadır tırı", content_summary: "500 battaniye, 100 aile çadırı, uyku tulumu 200 adet.", plaka: "06 DEF 456", renk: "Mavi", current_location: "Hatay Dağıtım Merkezi", eta: "Teslim edildi", status: "teslim_edildi", created_at: hoursAgo(30), warehouse_id: 2 },
    { id: 3, user_id: 2, title: "Giysi kolisi", content_summary: "Her yaş ve beden için yazlık + kışlık kıyafet, mont, bot.", plaka: "34 XYZ 888", renk: "Kırmızı", current_location: "Osmaniye gişesi", eta: "3 saat", status: "yolda", created_at: hoursAgo(1.5), warehouse_id: 2 },
    // Kullanıcı 3 — AFAD Gönüllüsü
    { id: 4, user_id: 3, title: "İlaç ve tıbbi malzeme", content_summary: "Ağrı kesici (5000 adet), antibiyotik, bandaj seti, IV solüsyon, eldiven.", plaka: "35 GHI 789", renk: "Beyaz", current_location: "Kahramanmaraş girişi, D400 yol ayrımı", eta: "45 dk", status: "yolda", created_at: hoursAgo(1), warehouse_id: 3 },
    { id: 5, user_id: 3, title: "Ekipman ve jeneratör tırı", content_summary: "Kask (300 adet), fener, eldiven, 3x jeneratör (5 kW), yakıt bidonu.", plaka: "41 MNO 345", renk: "Turuncu", current_location: "Adana Toplanma Alanı — beklemede", eta: "Onay bekliyor", status: "yolda", created_at: hoursAgo(12), warehouse_id: 1 },
    // Kullanıcı 5 — Şoför: Murat D. (Şoför Modu'nda görünecek)
    { id: 6, user_id: 5, title: "Psikolojik destek araç gereçleri", content_summary: "Oyun malzemesi (çocuk), kitap, kalem, boyama seti. Sahra psikolog ekibi ile.", plaka: "06 PRK 771", renk: "Sarı", current_location: "Ankara çıkışı, E90 otoyolu", eta: "6 saat", status: "yolda", created_at: hoursAgo(2), warehouse_id: 2 },
    { id: 7, user_id: 5, title: "Arama kurtarma ekipmanı", content_summary: "Termal kamera (2 adet), hidrolik kurtarma makası, sedye, oksijen tüpü.", plaka: "06 AKT 302", renk: "Turuncu", current_location: "Niğde - Adana arası, 80. km", eta: "4 saat", status: "yolda", created_at: hoursAgo(3), warehouse_id: 3 },
    // Kullanıcı 6 — Şoför: Ali B. (Şoför Modu'nda görünecek)
    { id: 8, user_id: 6, title: "Sıcak yemek seyyar mutfak", content_summary: "Günde 500 porsiyon kapasite. LPG tüpü, tencere, tek kullanımlık kap.", plaka: "16 SEY 490", renk: "Beyaz", current_location: "Bursa - Ankara yolu, E90", eta: "5 saat", status: "yolda", created_at: hoursAgo(4), warehouse_id: 1 },
    { id: 9, user_id: 6, title: "Portatif tuvalet ve hijyen seti", content_summary: "20 adet portatif tuvalet, el dezenfektanı (100 L), sabun, kağıt havlu.", plaka: "16 HJN 115", renk: "Gri", current_location: "Ankara - Konya yolu, 55. km", eta: "7 saat", status: "yolda", created_at: hoursAgo(5), warehouse_id: 3 },
    // Kullanıcı 9 — Sivil Gönüllü
    { id: 10, user_id: 9, title: "Bebek ve anne seti", content_summary: "Bebek maması (çeşitli formüller), bez, ıslak mendil, pompa, kundak bezi.", plaka: "35 BEB 220", renk: "Pembe", current_location: "Kahramanmaraş Hub — teslim edildi", eta: "Teslim edildi", status: "teslim_edildi", created_at: hoursAgo(40), warehouse_id: 3 },
  ];
  supplies.forEach((sp) => s.supplies.push(sp));
  s.nextSupplyId = supplies.length + 1;

  // ── Topluluk timeline paylaşımları (15 adet) ───────────────────────────────
  const posts: CommunityPost[] = [
    { id: 1, user_id: 1, body: "Antakya merkezde çadır bölgesi kuruldu. İhtiyacı olanlar Atatürk Stadyumu'nun karşısına gelebilir.", created_at: hoursAgo(2) },
    { id: 2, user_id: 2, body: "34 ABC 123 plakalı gıda tırı Hatay'a yola çıktı. Tahminen 2 saat sonra Hatay Dağıtım Merkezi'nde.", created_at: hoursAgo(3) },
    { id: 3, user_id: 4, body: "🚨 Kahramanmaraş Necip Fazıl Hastanesi'nde 0 RH NEGATİF KAN ACIL. Uygun olanlar lütfen direkt hastaneye gitsin.", created_at: hoursAgo(1) },
    { id: 4, user_id: 3, body: "İlaç tırı (35 GHI 789) Kahramanmaraş girişinde. Tıbbi ekipman hub'a teslim edilecek. Koordinatörler bekleniyor.", created_at: hoursAgo(1.5) },
    { id: 5, user_id: 1, body: "Samandağ'da su dağıtım noktası açıldı — Belediye önü. Pet şişenizi getirin, sabah 08:00–akşam 17:00.", created_at: hoursAgo(5) },
    { id: 6, user_id: 2, body: "Battaniye ve çadır tırı Hatay'a başarıyla teslim edildi. 500 battaniye + 100 aile çadırı dağıtımda.", created_at: hoursAgo(22) },
    { id: 7, user_id: 7, body: "Adıyaman Kahta'da çadır kent kurulumuna başlandı. AFAD koordinasyonlu; kayıt için nüfus cüzdanı yeterli.", created_at: hoursAgo(10) },
    { id: 8, user_id: 3, body: "AFAD ve AKUT ekipleri bölgede koordineli çalışıyor. Acil: 112 | AFAD: 1220 | AKUT: 0216 564 0 564", created_at: hoursAgo(8) },
    { id: 9, user_id: 5, body: "Ankara'dan psikolojik destek ekibi ve oyun malzemeleri yola çıktı. Hedef Hatay. Tahmini varış: 6 saat.", created_at: hoursAgo(2) },
    { id: 10, user_id: 8, body: "Malatya Yeşilyurt'ta 5 katlı binanın enkazından 3 kişi kurtarıldı! AKUT ekibine teşekkürler. 🙏", created_at: hoursAgo(7) },
    { id: 11, user_id: 6, body: "Bursa'dan seyyar mutfak tırı hareket etti. Günlük 500 kişiye sıcak yemek verebiliriz. Toplanma noktası: Adana Hub.", created_at: hoursAgo(4) },
    { id: 12, user_id: 9, body: "İzmir Kızılay'ı bebek ve anne paketleri Kahramanmaraş'a teslim etti. Mamasını alamayan aileler K.Maraş Hub'a başvursun.", created_at: hoursAgo(35) },
    { id: 13, user_id: 4, body: "Dikkat: Kahramanmaraş'ta bazı çadır alanlarında kimlik kontrolü yapılıyor. TC kimliğinizi yanınızda bulundurun.", created_at: hoursAgo(14) },
    { id: 14, user_id: 1, body: "Hatay Defne'de psikolojik travma yaşayan çocuklar için sabah 10:00 – 12:00 arası gönüllü destek grubu kurulacak.", created_at: hoursAgo(3) },
    { id: 15, user_id: 3, body: "Portatif tuvalet + hijyen seti tırı yolda (16 HJN 115). Kahramanmaraş hub'a varınca dağıtım noktaları paylaşılacak.", created_at: hoursAgo(1) },
    // Telefon numarası içeren paylaşımlar
    { id: 16, user_id: 1, body: "Hatay Defne bölgesinde mahsur olan 4 kişilik aile var. İletişime geçebilirsiniz: 0532 411 87 23. Konum: Defne Mahallesi Çınar Sokak No:12.", created_at: hoursAgo(0.5) },
    { id: 17, user_id: 4, body: "Kahramanmaraş merkez enkaz bölgesinde göçük altında ses duyuluyor. Koordinatör ağabeyimin numarası: 0505 763 19 44. Ekipleri yönlendirin lütfen!", created_at: hoursAgo(0.75) },
    { id: 18, user_id: 2, body: "Adıyaman'da ilaç dağıtım noktası kurdum. Diyabetik ve kalp ilaçları mevcut. Ulaşmak için: 0546 288 35 67 (Zeynep Hanım)", created_at: hoursAgo(1.2) },
    { id: 19, user_id: 7, body: "Islak mendil, bebek bezi ve mama stokum var Antakya çarşı yakını. Teslim etmek isteyen gönüllüler beni arasın: 0533 912 60 01", created_at: hoursAgo(2.3) },
    { id: 20, user_id: 9, body: "Hatay Samandağ'da 3 yaşlı komşum var, tahliye edilemedi. Birileri yardımcı olabilirse iletişim: 0212 445 78 92. Acil durum!", created_at: hoursAgo(0.3) },
  ];
  posts.forEach((p) => s.communityPosts.push(p));
  s.nextCommunityPostId = posts.length + 1;

  // ── Bildirimler (8 adet, farklı kullanıcılar) ──────────────────────────────
  const notifications: Notification[] = [
    { id: 1, user_id: 1, type: "urun_ulasti", title: "Ürün bölgenize ulaştı", body: "Battaniye ve çadır tırı Hatay Dağıtım Merkezi'ne teslim edildi. Alım için merkeze başvurun.", supply_id: 2, read: false, created_at: hoursAgo(22) },
    { id: 2, user_id: 1, type: "teslim_aldim", title: "Talebiniz karşılandı", body: "Sıcak yemek talebiniz (ID #5) karşılandı. Teşekkürler.", supply_id: null, read: true, created_at: hoursAgo(18) },
    { id: 3, user_id: 2, type: "bilgi", title: "Tır yola çıktı", body: "Gıda ve su tırı (34 ABC 123) Adana'dan Hatay'a doğru hareket etti.", supply_id: 1, read: false, created_at: hoursAgo(3) },
    { id: 4, user_id: 4, type: "urun_ulasti", title: "Ürün bölgenize ulaştı", body: "İlaç tırı Kahramanmaraş Hub'a ulaştı. Dağıtım başlıyor.", supply_id: 4, read: false, created_at: hoursAgo(1) },
    { id: 5, user_id: 7, type: "teslim_aldim", title: "Talebiniz karşılandı", body: "Bebek maması ve bez talebiniz (ID #8) karşılandı.", supply_id: null, read: true, created_at: hoursAgo(24) },
    { id: 6, user_id: 8, type: "urun_ulasti", title: "Ürün bölgenize ulaştı", body: "Bebek ve anne seti Kahramanmaraş Hub'a teslim edildi. TC ile teslim alabilirsiniz.", supply_id: 10, read: false, created_at: hoursAgo(35) },
    { id: 7, user_id: 5, type: "bilgi", title: "Güzergah güncellendi", body: "Rotanız Hatay olarak onaylandı. Dağıtım Merkezi koordinatı paylaşıldı.", supply_id: 6, read: false, created_at: hoursAgo(1) },
    { id: 8, user_id: 6, type: "bilgi", title: "Hub onayı: Adana", body: "Seyyar mutfak tırı Adana Toplanma Alanı'na yönlendirildi. ETA: 5 saat.", supply_id: 8, read: true, created_at: hoursAgo(4) },
  ];
  notifications.forEach((n) => s.notifications.push(n));
  s.nextNotificationId = notifications.length + 1;

  // ── Kargo kalemleri (QR takip, 7 adet) ────────────────────────────────────
  const cargo: CargoItem[] = [
    { id: 1, supply_id: 1, qr_code: "CRG-001-A7F2", description: "Su paleti — 2000 L (50 koli)", status: "pending", created_at: hoursAgo(3) },
    { id: 2, supply_id: 1, qr_code: "CRG-001-B3K9", description: "Konserve ve makarna (200 koli)", status: "pending", created_at: hoursAgo(3) },
    { id: 3, supply_id: 4, qr_code: "CRG-004-C1M4", description: "İlaç kolisi #1 — ağrı kesici", status: "at_hub", created_at: hoursAgo(1) },
    { id: 4, supply_id: 4, qr_code: "CRG-004-D9X7", description: "İlaç kolisi #2 — IV solüsyon", status: "at_hub", created_at: hoursAgo(1) },
    { id: 5, supply_id: 2, qr_code: "CRG-002-E5P3", description: "Battaniye — 500 adet (10 koli)", status: "delivered", delivered_at: hoursAgo(22), created_at: hoursAgo(30) },
    { id: 6, supply_id: 2, qr_code: "CRG-002-F2R8", description: "Aile çadırı — 100 adet", status: "delivered", delivered_at: hoursAgo(22), created_at: hoursAgo(30) },
    { id: 7, supply_id: 10, qr_code: "CRG-010-G6S1", description: "Bebek maması seti (çeşitli formüller)", status: "delivered", delivered_at: hoursAgo(35), created_at: hoursAgo(40) },
  ];
  cargo.forEach((c) => s.cargo.push(c));
  s.nextCargoId = cargo.length + 1;

  // ── Kara liste (10 kayıt — sahte / suistimal) ──────────────────────────────
  const blacklist: BlacklistEntry[] = [
    { id: 1, identifier_type: "tc", identifier_value: "12312312312", reason: "Birden fazla sahte yardım talebi açtı. Koordinasyon merkezini meşgul etti.", created_at: hoursAgo(48) },
    { id: 2, identifier_type: "tc", identifier_value: "98798798798", reason: "Bölgeye gelen yardım araçlarını engellemeye çalıştı. Savcılık bildirimi yapıldı.", created_at: hoursAgo(36) },
    { id: 3, identifier_type: "phone", identifier_value: "05451234567", reason: "AFAD gönüllülerine hakaret ve tehdit. Telefon kayıtları mevcut.", created_at: hoursAgo(24) },
    { id: 4, identifier_type: "tc", identifier_value: "45645645645", reason: "Aynı ihtiyaç talebini 5 farklı TC ile sisteme girdi. Sistem suistimali.", created_at: hoursAgo(20) },
    { id: 5, identifier_type: "phone", identifier_value: "05329876543", reason: "Yardım dağıtım sırasında kavga çıkardı, ekibe zarar verdi.", created_at: hoursAgo(18) },
    { id: 6, identifier_type: "tc", identifier_value: "32132132132", reason: "Teslim alınan yardım malzemelerini sattığı tespit edildi.", created_at: hoursAgo(15) },
    { id: 7, identifier_type: "user_id", identifier_value: "999", reason: "Bot hesabı. Kısa sürede 30+ talep oluşturdu, spam tespiti.", created_at: hoursAgo(12) },
    { id: 8, identifier_type: "tc", identifier_value: "78978978978", reason: "Başkası adına sahte talep açtı. Mağdur şikâyeti var.", created_at: hoursAgo(8) },
    { id: 9, identifier_type: "phone", identifier_value: "05507654321", reason: "Koordinasyon ekibine yanlış konum bildirdi, ekip boşa gittirildi.", created_at: hoursAgo(6) },
    { id: 10, identifier_type: "tc", identifier_value: "65465465464", reason: "Karşılanan talebi tekrar açtı, çifte yardım almaya çalıştı.", created_at: hoursAgo(3) },
  ];
  blacklist.forEach((b) => s.blacklist.push(b));
  s.nextBlacklistId = blacklist.length + 1;

  // ── Karşılanan talepler logu (admin kriz masası istatistikleri için) ─────────
  s.fulfillmentLog.push(
    { id: 1,  need_id: 5,  user_id: 1,  category: "Gıda",             fulfilled_at: hoursAgo(18) },
    { id: 2,  need_id: 8,  user_id: 7,  category: "İlaç",             fulfilled_at: hoursAgo(24) },
    { id: 3,  need_id: 12, user_id: 7,  category: "Ekipman",          fulfilled_at: hoursAgo(26) },
    { id: 4,  need_id: 18, user_id: 8,  category: "Arama Kurtarma",   fulfilled_at: hoursAgo(8)  },
    { id: 5,  need_id: 2,  user_id: 7,  category: "Barınak",          fulfilled_at: hoursAgo(5)  },
    { id: 6,  need_id: 9,  user_id: 1,  category: "Giysi",            fulfilled_at: hoursAgo(4)  },
    { id: 7,  need_id: 15, user_id: 1,  category: "Psikolojik Destek",fulfilled_at: hoursAgo(3)  },
    { id: 8,  need_id: 10, user_id: 8,  category: "Giysi",            fulfilled_at: hoursAgo(2)  },
    { id: 9,  need_id: 3,  user_id: 4,  category: "Gıda",             fulfilled_at: hoursAgo(1)  },
    { id: 10, need_id: 14, user_id: 4,  category: "Nakliye",          fulfilled_at: hoursAgo(0.5)},
  );
  s.nextFulfillmentLogId = 11;
}

function getStore() {
  if (typeof globalThis.__store === "undefined") {
    const warehouses: Warehouse[] = [
      { id: 1, name: "Adana Toplanma Alanı", location: "Adana Merkez", status: "active", created_at: new Date().toISOString() },
      { id: 2, name: "Hatay Dağıtım Merkezi", location: "Hatay Antakya", status: "active", created_at: new Date().toISOString() },
      { id: 3, name: "Kahramanmaraş Hub", location: "Kahramanmaraş", status: "active", created_at: new Date().toISOString() },
    ];
    globalThis.__store = {
      users: [],
      sessions: new Map(),
      needs: [],
      supplies: [],
      notifications: [],
      warehouses,
      cargo: [],
      blacklist: [],
      fulfillmentLog: [],
      communityPosts: [],
      nextUserId: 1,
      nextNeedId: 1,
      nextSupplyId: 1,
      nextNotificationId: 1,
      nextWarehouseId: 4,
      nextCargoId: 1,
      nextBlacklistId: 1,
      nextFulfillmentLogId: 1,
      nextCommunityPostId: 1,
    };
    seedDemoDataIfEmpty();
  }
  return globalThis.__store;
}

export function createUser(tc: string, password: string, userType: string): User | null {
  const s = getStore();
  if (s.users.some((u) => u.tc === tc)) return null;
  const user: User = {
    id: s.nextUserId++,
    tc,
    passwordHash: hashPassword(password),
    userType,
    createdAt: new Date(),
  };
  s.users.push(user);
  return user;
}

export function findUserByTc(tc: string): User | undefined {
  return getStore().users.find((u) => u.tc === tc);
}

export function findUserById(id: number): User | undefined {
  return getStore().users.find((u) => u.id === id);
}

export function setSession(token: string, userId: number): void {
  getStore().sessions.set(token, userId);
}

/** Token'dan kullanıcı id döner. Önce kalıcı token (JWT benzeri) doğrulanır; böylece sunucu yeniden başlasa bile oturum açık kalır. */
export function getSession(token: string): number | undefined {
  const fromPersistent = verifyPersistentToken(token);
  if (fromPersistent !== undefined) return fromPersistent;
  return getStore().sessions.get(token);
}

export function listNeeds(): Need[] {
  return [...getStore().needs];
}

export function findNeedById(id: number): Need | undefined {
  return getStore().needs.find((n) => n.id === id);
}

export function countOpenNeedsByUser(userId: number): number {
  return getStore().needs.filter((n) => n.user_id === userId && n.status === "open").length;
}

/** Aynı kullanıcı kısa sürede çok talep açtıysa şüpheli işaretle (de-duplication). */
const DEDUP_WINDOW_MS = 5 * 60 * 1000; // 5 dakika
const DEDUP_MAX_NEEDS = 3; // Bu sürede 3'ten fazla talep = şüpheli

export function createNeed(userId: number, title: string, description: string, category: string, location = ""): Need {
  const s = getStore();
  if (isBlacklistedByUserId(userId)) {
    throw new Error("BLACKLISTED");
  }
  const recentByUser = s.needs.filter(
    (n) => n.user_id === userId && Date.now() - new Date(n.created_at).getTime() < DEDUP_WINDOW_MS
  );
  const need: Need = {
    id: s.nextNeedId++,
    user_id: userId,
    title,
    description: description || "",
    category: category || "Diğer",
    location: location || "",
    status: "open",
    created_at: new Date().toISOString(),
  };
  if (recentByUser.length >= DEDUP_MAX_NEEDS) {
    need.flagged = true;
    need.flag_reason = "Kısa sürede çok sayıda talep açıldı; doğrulama gerekebilir.";
  }
  if (isLikelySpam(need)) {
    need.flagged = true;
    need.flag_reason = need.flag_reason || "Doğrulama gerekebilir (şüpheli içerik).";
  }
  s.needs.push(need);
  return need;
}

/** Kritik malzeme kategorileri için hane başına dönem limiti (örnek). */
export const LIMITATION_RULES: { category: string; maxPerPeriod: number; periodDays: number }[] = [
  { category: "Ekipman", maxPerPeriod: 2, periodDays: 30 },
  { category: "İlaç", maxPerPeriod: 3, periodDays: 30 },
  { category: "Nakliye", maxPerPeriod: 1, periodDays: 14 },
  { category: "Diğer", maxPerPeriod: 5, periodDays: 30 },
];

export function getFulfillmentCountInPeriod(userId: number, category: string, periodDays: number): number {
  const s = getStore();
  const since = new Date();
  since.setDate(since.getDate() - periodDays);
  return s.fulfillmentLog.filter(
    (f) => f.user_id === userId && f.category === category && new Date(f.fulfilled_at) >= since
  ).length;
}

export function checkLimitation(userId: number, category: string): { allowed: boolean; message?: string } {
  const rule = LIMITATION_RULES.find((r) => r.category === category) ?? LIMITATION_RULES.find((r) => r.category === "Diğer");
  if (!rule) return { allowed: true };
  const count = getFulfillmentCountInPeriod(userId, category, rule.periodDays);
  if (count >= rule.maxPerPeriod) {
    return {
      allowed: false,
      message: `Bu kategoride (${category}) son ${rule.periodDays} günde en fazla ${rule.maxPerPeriod} talep karşılanabilir. Limit doldu.`,
    };
  }
  return { allowed: true };
}

export function isBlacklistedByUserId(userId: number): boolean {
  const s = getStore();
  const user = s.users.find((u) => u.id === userId);
  if (!user) return false;
  return s.blacklist.some(
    (b) =>
      (b.identifier_type === "user_id" && b.identifier_value === String(userId)) ||
      (b.identifier_type === "tc" && b.identifier_value === user.tc)
  );
}

export function isBlacklistedByTc(tc: string): boolean {
  return getStore().blacklist.some(
    (b) => b.identifier_type === "tc" && b.identifier_value === tc
  );
}

export function setNeedStatus(
  id: number,
  status: string,
  options?: { proof_url?: string }
): { ok: boolean; error?: string } {
  const s = getStore();
  const n = s.needs.find((x) => x.id === id);
  if (!n) return { ok: false, error: "Talep bulunamadı" };
  if (status === "fulfilled") {
    if (isBlacklistedByUserId(n.user_id)) return { ok: false, error: "Bu talep sahibi kara listede." };
    const limit = checkLimitation(n.user_id, n.category);
    if (!limit.allowed) return { ok: false, error: limit.message };
    n.fulfilled_at = new Date().toISOString();
    s.fulfillmentLog.push({
      id: s.nextFulfillmentLogId++,
      need_id: n.id,
      user_id: n.user_id,
      category: n.category,
      fulfilled_at: n.fulfilled_at,
    });
  }
  n.status = status;
  return { ok: true };
}

export function generateToken(): string {
  return crypto.randomBytes(16).toString("hex");
}

/** Giriş sonrası oturumun tarayıcı kapatılsa / sunucu yeniden başlasa bile açık kalması için kalıcı token kullanın. */

export function listSupplies(): Supply[] {
  return [...getStore().supplies];
}

export function createSupply(
  userId: number,
  title: string,
  contentSummary: string,
  plaka: string,
  renk: string,
  currentLocation: string,
  eta: string,
  warehouseId?: number
): Supply {
  const s = getStore();
  const supply: Supply = {
    id: s.nextSupplyId++,
    user_id: userId,
    title: title || "Yardım tırı",
    content_summary: contentSummary || "",
    plaka: plaka || "",
    renk: renk || "",
    current_location: currentLocation || "",
    eta: eta || "",
    status: "yolda",
    created_at: new Date().toISOString(),
  };
  if (warehouseId) supply.warehouse_id = warehouseId;
  s.supplies.push(supply);
  return supply;
}

export function updateSupply(
  id: number,
  updates: { plaka?: string; renk?: string; current_location?: string; eta?: string; status?: string }
): Supply | null {
  const s = getStore();
  const supply = s.supplies.find((x) => x.id === id);
  if (!supply) return null;
  const wasTeslim = supply.status === "teslim_edildi";
  if (updates.plaka !== undefined) supply.plaka = updates.plaka;
  if (updates.renk !== undefined) supply.renk = updates.renk;
  if (updates.current_location !== undefined) supply.current_location = updates.current_location;
  if (updates.eta !== undefined) supply.eta = updates.eta;
  if (updates.status !== undefined) supply.status = updates.status;
  if (updates.status === "teslim_edildi" && !wasTeslim) {
    s.users.filter((u) => u.userType === UserTypeAlacak).forEach((u) => {
      s.notifications.push({
        id: s.nextNotificationId++,
        user_id: u.id,
        type: "urun_ulasti",
        title: "Ürün bölgenize ulaştı",
        body: `Yardım tırı "${supply.title}" teslim edildi.${supply.current_location ? ` Konum: ${supply.current_location}` : ""}`,
        supply_id: supply.id,
        read: false,
        created_at: new Date().toISOString(),
      });
    });
  }
  return supply;
}

export function findSupplyById(id: number): Supply | undefined {
  return getStore().supplies.find((s) => s.id === id);
}

export function createNotification(
  userId: number,
  type: string,
  title: string,
  body: string,
  supplyId: number | null = null
): Notification {
  const s = getStore();
  const n: Notification = {
    id: s.nextNotificationId++,
    user_id: userId,
    type,
    title,
    body,
    supply_id: supplyId,
    read: false,
    created_at: new Date().toISOString(),
  };
  s.notifications.push(n);
  return n;
}

export function listNotificationsByUser(userId: number): Notification[] {
  return getStore().notifications
    .filter((n) => n.user_id === userId)
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
}

export function countUnreadByUser(userId: number): number {
  return getStore().notifications.filter((n) => n.user_id === userId && !n.read).length;
}

export function markNotificationRead(id: number, userId: number): boolean {
  const s = getStore();
  const n = s.notifications.find((x) => x.id === id && x.user_id === userId);
  if (!n) return false;
  n.read = true;
  return true;
}

export function markAllNotificationsRead(userId: number): void {
  getStore().notifications.forEach((n) => {
    if (n.user_id === userId) n.read = true;
  });
}

export function listUsersByType(userType: string): User[] {
  return getStore().users.filter((u) => u.userType === userType);
}

// ——— Warehouses (Aktarma merkezleri / Hub) ———
export function listWarehouses(): Warehouse[] {
  return [...getStore().warehouses];
}

export function createWarehouse(name: string, location: string): Warehouse {
  const s = getStore();
  const w: Warehouse = {
    id: s.nextWarehouseId++,
    name,
    location,
    status: "active",
    created_at: new Date().toISOString(),
  };
  s.warehouses.push(w);
  return w;
}

export function findWarehouseById(id: number): Warehouse | undefined {
  return getStore().warehouses.find((w) => w.id === id);
}

// ——— Cargo (QR ile yük takibi) ———
export function generateQrCode(): string {
  return `QR-${crypto.randomBytes(8).toString("hex").toUpperCase()}`;
}

export function createCargoItem(supplyId: number, description: string): CargoItem {
  const s = getStore();
  const item: CargoItem = {
    id: s.nextCargoId++,
    supply_id: supplyId,
    qr_code: generateQrCode(),
    description: description || "Yük",
    status: "pending",
    created_at: new Date().toISOString(),
  };
  s.cargo.push(item);
  return item;
}

export function listCargoBySupply(supplyId: number): CargoItem[] {
  return getStore().cargo.filter((c) => c.supply_id === supplyId);
}

export function updateCargoItem(
  id: number,
  updates: { status?: CargoItem["status"]; proof_url?: string }
): CargoItem | null {
  const s = getStore();
  const item = s.cargo.find((c) => c.id === id);
  if (!item) return null;
  if (updates.status) item.status = updates.status;
  if (updates.proof_url) item.proof_url = updates.proof_url;
  if (updates.status === "delivered") item.delivered_at = new Date().toISOString();
  return item;
}

export function findCargoById(id: number): CargoItem | undefined {
  return getStore().cargo.find((c) => c.id === id);
}

// ——— Blacklist ———
export function addToBlacklist(
  identifierType: "tc" | "user_id" | "phone",
  identifierValue: string,
  reason: string
): BlacklistEntry {
  const s = getStore();
  const entry: BlacklistEntry = {
    id: s.nextBlacklistId++,
    identifier_type: identifierType,
    identifier_value: identifierValue.trim(),
    reason: reason || "Suistimal",
    created_at: new Date().toISOString(),
  };
  s.blacklist.push(entry);
  return entry;
}

export function listBlacklist(): BlacklistEntry[] {
  return [...getStore().blacklist].sort(
    (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
  );
}

export function removeFromBlacklist(id: number): boolean {
  const s = getStore();
  const i = s.blacklist.findIndex((b) => b.id === id);
  if (i === -1) return false;
  s.blacklist.splice(i, 1);
  return true;
}

// --- Telefon numarası ayıklama ---
const PHONE_REGEX = /(?:(?:\+90|0090|0)\s*)?(?:\(?[2-5][0-9]{2}\)?[\s\-]?)[0-9]{3}[\s\-]?[0-9]{2}[\s\-]?[0-9]{2}/g;

export function extractPhones(text: string): string[] {
  const raw = text.match(PHONE_REGEX) ?? [];
  return [...new Set(raw.map((p) => p.replace(/\s+/g, " ").trim()))];
}

// --- Topluluk timeline ---
export function listCommunityPosts(): CommunityPost[] {
  return [...getStore().communityPosts]
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
    .map((p) => ({ ...p, phones: extractPhones(p.body) }));
}

export function createCommunityPost(userId: number, body: string): CommunityPost {
  const s = getStore();
  const trimmed = body.trim().slice(0, 2000);
  const post: CommunityPost = {
    id: s.nextCommunityPostId++,
    user_id: userId,
    body: trimmed,
    created_at: new Date().toISOString(),
    phones: extractPhones(trimmed),
  };
  s.communityPosts.push(post);
  return post;
}

/** Admin: Telefon numarası paylaşılan tüm postlar, yeniden eskiye */
export function listSharedPhones(): { post_id: number; user_id: number; author_label: string; phone: string; body_snippet: string; created_at: string }[] {
  const users = getStore().users;
  const result: ReturnType<typeof listSharedPhones> = [];
  for (const post of listCommunityPosts()) {
    if (!post.phones?.length) continue;
    const u = users.find((x) => x.id === post.user_id);
    const author_label = u ? `***${u.tc.slice(-4)}` : "Anonim";
    const body_snippet = post.body.length > 90 ? post.body.slice(0, 90) + "…" : post.body;
    for (const phone of post.phones) {
      result.push({ post_id: post.id, user_id: post.user_id, author_label, phone, body_snippet, created_at: post.created_at });
    }
  }
  return result;
}

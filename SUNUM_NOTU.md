# Deprem Yardım Ağı — Sunum Notu

> Sunucu: `cd frontend` → `npm run dev` → http://localhost:3000
> Tüm demo hesaplarda şifre: **123456**

---

## Demo Hesapları — Kim Ne Gösterir?

| TC | Kim | Panelde Ne Görür |
|---|---|---|
| **22222222222** | AFAD Koordinatörü *(Admin)* | Kriz Masası, Isı Haritası, Kara Liste, CSV Export + tüm tırları yönetir |
| **33333333333** | Kızılay Lojistik Sorumlusu | Tır ekleme, QR kargo takibi, ihtiyaç karşılama |
| **55555555555** | Şoför — Murat D. | Şoför Modu: 2 yolda tır, tek dokunuş konum/durum güncelleme |
| **66666666666** | Şoför — Ali B. | Şoför Modu: seyyar mutfak + hijyen tırı |
| **99999999999** | Sivil Gönüllü — Kemal | Bireysel yardım kaydı, topluluk paylaşımı |
| **11111111111** | Depremzede — Ayşe K. (Hatay) | Barınak + Gıda + İlaç talebi, gelen bildirimler |
| **44444444444** | Depremzede — Mehmet Y. (Kahramanmaraş) | Acil kan + Arama Kurtarma talebi, Kırmızı triyaj bandı |
| **77777777777** | Depremzede — Fatma Ş. (Adıyaman) | Psikolojik Destek + Giysi ihtiyacı |
| **88888888888** | Depremzede — Hasan Ç. (Malatya) | Nakliye + Enkaz bildirimi |

---

## Sayfalar

### / — Anasayfa
- Koyu mavi tema, arka plan görsel
- Üst menü: Anasayfa / Panel / Topluluk / İletişim
- Giriş yapılmamışsa: "Giriş" + "Kayıt" butonu; giriş yapılmışsa: "Panele Git"
- Oturum kalıcı — çıkış yapana kadar açık kalır (30 gün token)

### /giris — Giriş
- TC + Şifre ile giriş
- **"🎭 Demo hesapları" butonu** — açılınca tüm hesaplar karta dizili, tıklayınca formu otomatik doldurur
- Zaten giriş yapılmışsa otomatik /panel'e yönlendirir

### /kayit — Kayıt
- TC + Şifre + Kullanıcı tipi (Yardım Alacak / Yardım Gönderecek)
- Kayıt başarılıysa direkt panele girer

### /panel — Ana Panel *(giriş gerekli)*
**Yardım Gönderecek için:**
- Tüm açık yardım talepleri listesi (arama + filtreleme)
- Tır / yardım aracı ekleme formu (plaka, renk, içerik özeti, konum, ETA, hedef hub)
- Kendi tırlarını görme ve durum güncelleme
- İhtiyaç karşılama butonu (kanıt URL isteğe bağlı)
- QR kargo kaydı

**Yardım Alacak için:**
- Aktif talebini görme veya yeni talep açma formu (9 kategori)
- Gelen bildirimleri görme (okunmamış sayısı rozet olarak gösterilir)

**Her iki tipte:**
- Bildirim zili: okunmamış rozet, açılır liste, tek tıkla tümünü okundu işaretle
- Kategori filtresi (arama çubuğu)
- Lite Mode / Normal Mode geçişi
- Triyaj görünümü (Kriz sekmesi): Kırmızı / Turuncu / Sarı bandlar

### /surucu — Şoför Modu *(giriş gerekli)*
- Kendi adına kayıtlı, teslim edilmemiş tırları listeler
- Üç büyük buton: "Yoldayım" / "Kaza/Engel var" / "Teslim ettim"
- Mobil öncelikli, dokunmatik büyük butonlar

### /topluluk — Topluluk Timeline
- Üyelerden gerçek zamanlı paylaşımlar (enkaz güncellemeleri, kan ihtiyacı, tır hareketleri)
- Giriş yapanlar kısa mesaj (max 280 karakter) paylaşabilir
- Giriş yapılmamışsa yalnızca okuyabilir

### /iletisim — Acil Numaralar
- Statik sayfa: 112, AFAD 1220, Kızılay, AKUT, polis, jandarma, doğalgaz ve diğer acil hatlar
- Numaraya tıklayınca doğrudan ara (tel: linki)

### /admin/kriz-masasi *(yalnızca Admin — TC: 22222222222)*
- Özet kartlar: toplam talep, açık talep, karşılanan, aktif tır sayısı
- Isı haritası: kategoriye göre ihtiyaç yoğunluğu (bölge × kategori tablosu)
- CSV Export: tüm ihtiyaçları veya tırları indir

### /admin/kara-liste *(yalnızca Admin)*
- Suistimal yapan TC / kullanıcı ID / telefon ekle
- Sistemde 10 kayıtlı sahte profil mevcut (demo)
- Kara listedekiler talep açamaz, yardım alamaz

---

## Özellik Katmanları

### Kimlik Doğrulama
- TC Kimlik No + şifre (scrypt hash)
- Kalıcı JWT benzeri token — sunucu yeniden başlasa bile oturum açık kalır
- Çıkış yapana kadar 30 gün geçerli

### 9 Yardım Kategorisi
Barınak · Gıda · İlaç · Giysi · Ekipman · Nakliye · Psikolojik Destek · Arama Kurtarma · Diğer

### Tır Takip Sistemi
- Plaka + renk + içerik özeti + anlık konum + tahmini varış (ETA)
- Hedef dağıtım merkezi (Hub) bağlantısı: Adana / Hatay / Kahramanmaraş
- Durum: yolda → hub'da → teslim edildi
- QR kod otomatik üretilir, kargo paketi bazında takip

### Bildirim Sistemi
- "Ürün bölgenize ulaştı" → talep sahibine bildirim
- "Ürünü teslim aldım" → gönderene bildirim
- Panel üstünde okunmamış rozet, açılır liste

### Triyaj & Önceliklendirme
- Her talebe otomatik 1–100 arası aciliyet puanı (anahtar kelime bazlı: "kan", "göçük", "çocuk" vb.)
- Zamana bağlı eskime: 12 saat cevapsız → üste taşınır
- Kırmızı (hayati · ilk 1 saat) / Turuncu (acil · 12 saat) / Sarı (genel + spam beklemede)
- Spam filtresi: anlamsız karakter dizileri otomatik Sarı banda alınır

### Suistimal Önleme
- Kara liste: TC, telefon veya kullanıcı ID bazında engel
- Kısa sürede aşırı talep açanlar şüpheli işaretlenir
- Karşılama için kanıt fotoğrafı URL'si istenebilir

### Offline-First PWA
- Service Worker: site kabuk olarak cihaza indirilir, internet kessiz bile açılır
- IndexedDB: son bilinen ihtiyaç listesi lokalda saklanır
- Kuyruk: çevrimdışıyken gönderilen formlar internete gelince otomatik gönderilir
- Ağ durumu bildirimi: ekran üstünde "Çevrimdışısınız" / "Bağlantı sağlandı" çubuğu
- SMS Fallback: veri sıkıştırılmış SMS formatına dönüştürülür, tek tıkla gönderilir

### Lite Mode (Düşük Bant Genişliği)
- Bağlantı 3G'den yavaşsa otomatik Lite Mode: haritalar ve görseller gizlenir
- Görseller bulanık thumbnail olarak yüklenir, kullanıcı isterse tam boyut açar
- API yanıtları sadece ID + başlık + konum gönderir (payload %80 küçülür)

### Mobil UX
- Alt navigasyon çubuğu (BottomNav): Panel · Topluluk · Şoför · İletişim
- "Konumumu Kullan" butonu: GPS ile otomatik konum doldurma
- Dokunmatik büyük butonlar (Şoför Modu)

---

## Teknik Yığın (Hızlı Özet)
- **Frontend:** Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS
- **Backend:** Next.js API Routes (aynı proje içinde, Go backend gerektirmez)
- **Veri:** Sunucu belleği (in-memory store, `globalThis`) — demo amaçlı, DB bağlantısı gerektirmez
- **Auth:** HMAC-SHA256 imzalı token, `localStorage`'da saklanır
- **Admin:** `.env.local` dosyasında `ADMIN_TC` değişkeni ile belirlenir

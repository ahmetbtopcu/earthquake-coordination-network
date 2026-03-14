"use client";

import { createContext, useContext, useEffect, useState, ReactNode } from "react";

export type Lang = "tr" | "en";
const LS_KEY = "lang";

// ─── Translations ─────────────────────────────────────────────────────────────
const T = {
  tr: {
    // Nav
    "nav.home": "Anasayfa",
    "nav.panel": "Panel",
    "nav.community": "Topluluk",
    "nav.contact": "İletişim",
    "nav.login": "Giriş",
    "nav.register": "Kayıt",
    "nav.goToPanel": "Panele Git",
    "nav.logout": "Çıkış Yap",
    "nav.driverMode": "Şoför Modu",
    "nav.crisisDesk": "Kriz Masası",
    "nav.blacklist": "Kara liste",

    // Login
    "login.title": "Giriş Yap",
    "login.tc": "TC Kimlik No (11 hane)",
    "login.password": "Şifre",
    "login.submit": "Giriş Yap",
    "login.loading": "Giriş yapılıyor…",
    "login.noAccount": "Hesabınız yoksa",
    "login.registerLink": "kayıt olun",
    "login.demoToggle": "🎭 Demo hesapları — tüm özellikleri keşfet",
    "login.demoPassword": "Tüm hesaplarda şifre:",
    "login.demoNote": "Admin hesabı (22222222222) /admin/kriz-masasi ve /admin/kara-liste sayfalarına erişebilir.",
    "login.errorTitle": "Bir sorun oluştu",
    "login.sessionChecking": "Oturum kontrol ediliyor…",

    // Register
    "register.title": "Kayıt Ol",
    "register.tc": "TC Kimlik No (11 hane)",
    "register.password": "Şifre (en az 6 karakter)",
    "register.userType": "Hesap Türü",
    "register.sender": "Yardım Gönderecek",
    "register.receiver": "Yardım Alacak",
    "register.submit": "Kayıt Ol",
    "register.loading": "Kayıt yapılıyor…",
    "register.haveAccount": "Hesabınız var mı?",
    "register.loginLink": "giriş yapın",

    // Panel — header & nav
    "panel.title": "Panel",
    "panel.notifications": "Bildirimler",
    "panel.noNotifications": "Bildirim yok.",
    "panel.markAllRead": "Tümünü okundu işaretle",

    // Panel — needs
    "panel.needsTitle": "Yardım Talepleri",
    "panel.myNeed": "Talebim",
    "panel.createNeed": "Yeni Talep Oluştur",
    "panel.needTitle": "Başlık",
    "panel.needDesc": "Açıklama",
    "panel.needLoc": "Konum (isteğe bağlı)",
    "panel.needLocPlaceholder": "Şehir, ilçe veya adres",
    "panel.needSubmit": "Talep Oluştur",
    "panel.needSubmitting": "Gönderiliyor…",
    "panel.needSearch": "Başlık, kategori veya konumla ara…",
    "panel.noNeeds": "Henüz talep yok.",
    "panel.fulfill": "Karşıla",
    "panel.fulfilling": "Karşılanıyor…",
    "panel.proofPlaceholder": "Kanıt fotoğraf URL'si (isteğe bağlı)",
    "panel.queuedSuccess": "Talebiniz kuyruğa alındı. İnternet bağlantısı sağlandığında otomatik gönderilecek.",
    "panel.activeNeedLimit": "Zaten açık bir talebiniz var.",
    "panel.triageTab": "Kriz (Triyaj)",
    "panel.listTab": "Liste",

    // Panel — supplies
    "panel.suppliesTitle": "Yardım Araçları / Tırlar",
    "panel.addSupply": "Yeni Araç Ekle",
    "panel.supplyTitle": "Araç / Yük Adı",
    "panel.supplyContent": "İçerik Özeti",
    "panel.supplyPlate": "Plaka",
    "panel.supplyColor": "Renk",
    "panel.supplyLocation": "Anlık Konum",
    "panel.supplyEta": "Tahmini Varış (ETA)",
    "panel.supplyHub": "Hedef Hub / Merkez",
    "panel.supplySubmit": "Aracı Kaydet",
    "panel.supplySubmitting": "Kaydediliyor…",
    "panel.supplySearch": "Araç adı, plaka veya konumla ara…",
    "panel.noSupplies": "Henüz kayıtlı araç yok.",
    "panel.delivered": "Teslim Et",
    "panel.delivering": "İşleniyor…",
    "panel.editSupply": "Düzenle",
    "panel.updateSupply": "Güncelle",
    "panel.updating": "Güncelleniyor…",
    "panel.addCargo": "Kargo Ekle",
    "panel.cargoPlaceholder": "Kargo açıklaması",
    "panel.addCargoBtn": "QR Ekle",
    "panel.noHub": "Hub seçilmedi",
    "panel.mySupplies": "Araçlarım",
    "panel.allNeeds": "Tüm Talepler",

    // Status
    "status.open": "Açık",
    "status.fulfilled": "Karşılandı",
    "status.yolda": "Yolda",
    "status.teslim_edildi": "Teslim Edildi",
    "status.pending": "Beklemede",
    "status.at_hub": "Hub'da",
    "status.delivered": "Teslim",
    "status.flagged": "⚠ Şüpheli",

    // Categories
    "cat.Barınak": "Barınak",
    "cat.Gıda": "Gıda",
    "cat.İlaç": "İlaç",
    "cat.Giysi": "Giysi",
    "cat.Ekipman": "Ekipman",
    "cat.Nakliye": "Nakliye",
    "cat.Psikolojik Destek": "Psk. Destek",
    "cat.Arama Kurtarma": "Arama Kurtarma",
    "cat.Diğer": "Diğer",

    // Triage
    "triage.red": "Kırmızı — Hayati Tehlike (İlk 1 Saat)",
    "triage.orange": "Turuncu — Acil İhtiyaç (İlk 12 Saat)",
    "triage.yellow": "Sarı — Genel İhtiyaç",
    "triage.noNeeds": "Bu grupta açık talep yok.",
    "triage.score": "Aciliyet:",

    // Driver
    "driver.title": "Şoför Modu",
    "driver.info": "Yoldaki tırınızı seçin, tek dokunuşla durum güncelleyin.",
    "driver.noTrucks": "Yolda görünen tırınız yok.",
    "driver.addFromPanel": "Panelden tır ekleyin",
    "driver.enRoute": "🚚 Yoldayım",
    "driver.obstacle": "⚠ Kaza / Engel var",
    "driver.delivered": "✓ Teslim ettim",
    "driver.plate": "Plaka:",
    "driver.location": "Konum:",

    // Community
    "community.title": "Topluluk",
    "community.desc": "Anlık olaylarınızı, gözlemlerinizi veya bilgilerinizi buradan paylaşın. Üyeler timeline üzerinden birbirini takip edebilir.",
    "community.write": "Paylaşım yazın",
    "community.placeholder": "Durum, konum, ihtiyaç veya bilgi paylaşın…",
    "community.share": "Paylaş",
    "community.sharing": "Gönderiliyor…",
    "community.loginPrompt": "Paylaşım yapmak için",
    "community.loginLink": "giriş yapın",
    "community.or": "veya",
    "community.registerLink": "kayıt olun",
    "community.noPosts": "Henüz paylaşım yok.",
    "community.postsTitle": "Paylaşımlar",

    // Contact
    "contact.title": "İletişim — Acil Numara ve Kaynaklar",
    "contact.back": "← Anasayfa",
    "contact.intro": "Türkiye'deki acil durum ve afet iletişim numaraları. Kriz anında ilk aranacak hatlar.",
    "contact.emergencyTitle": "Acil ve Afet Numaraları",
    "contact.disclaimer": "Bu numaralar genel bilgi amaçlıdır. Gerçek bir afet durumunda önce 112'yi arayın.",

    // Admin — Crisis Desk
    "admin.crisisTitle": "Kriz Masası",
    "admin.statsNeeds": "Toplam Talep",
    "admin.statsOpen": "Açık",
    "admin.statsFulfilled": "Karşılanan",
    "admin.statsSupplies": "Aktif Tır",
    "admin.statsDelivered": "Teslim Edildi",
    "admin.statsWarehouses": "Hub Sayısı",
    "admin.statsBlacklist": "Kara Liste",
    "admin.heatmapTitle": "Isı Haritası — Kategori × Bölge",
    "admin.exportNeeds": "Talepleri İndir (CSV)",
    "admin.exportSupplies": "Tırları İndir (CSV)",
    "admin.loading": "Yükleniyor…",
    "admin.noAccess": "Bu sayfaya erişim yetkiniz yok.",

    // Admin — Blacklist
    "admin.blacklistTitle": "Kara liste",
    "admin.blacklistDesc": "Suistimal veya sahte ihbar yapan TC / kullanıcı / telefon numaralarını buradan sisteme ekleyin.",
    "admin.blacklistAdd": "Listeye ekle",
    "admin.blacklistType": "Tür",
    "admin.blacklistTypeTc": "TC Kimlik No",
    "admin.blacklistTypeUser": "Kullanıcı ID",
    "admin.blacklistTypePhone": "Telefon",
    "admin.blacklistReason": "Sebep (örn. Sahte ihbar)",
    "admin.blacklistSubmit": "Kara listeye ekle",
    "admin.blacklistSubmitting": "Ekleniyor…",
    "admin.blacklistList": "Kayıtlı liste",
    "admin.blacklistEmpty": "Henüz kayıt yok.",
    "admin.blacklistRemove": "Kaldır",

    // UserChip roles
    "role.admin": "Admin",
    "role.sender": "Gönderen",
    "role.receiver": "Alacak",

    // Demo accounts
    "demo.adminLabel": "AFAD Koordinatörü (Admin)",
    "demo.coord": "Kızılay Lojistik Sorumlusu",
    "demo.driver1": "Şoför — Murat D.",
    "demo.driver2": "Şoför — Ali B.",
    "demo.volunteer": "Sivil Gönüllü — Kemal",
    "demo.victim1": "Depremzede — Ayşe K.",
    "demo.victim2": "Depremzede — Mehmet Y.",
    "demo.victim3": "Depremzede — Fatma Ş.",
    "demo.victim4": "Depremzede — Hasan Ç.",

    // Misc
    "misc.loading": "Yükleniyor…",
    "misc.error": "Bir hata oluştu.",
    "misc.connError": "Bağlantı hatası.",
    "misc.backHome": "← Anasayfa",
    "misc.all": "Tümü",
    "misc.save": "Kaydet",
    "misc.cancel": "İptal",
  },

  en: {
    // Nav
    "nav.home": "Home",
    "nav.panel": "Panel",
    "nav.community": "Community",
    "nav.contact": "Contact",
    "nav.login": "Login",
    "nav.register": "Register",
    "nav.goToPanel": "Go to Panel",
    "nav.logout": "Logout",
    "nav.driverMode": "Driver Mode",
    "nav.crisisDesk": "Crisis Desk",
    "nav.blacklist": "Blacklist",

    // Login
    "login.title": "Login",
    "login.tc": "ID Number (11 digits)",
    "login.password": "Password",
    "login.submit": "Login",
    "login.loading": "Logging in…",
    "login.noAccount": "Don't have an account?",
    "login.registerLink": "register",
    "login.demoToggle": "🎭 Demo accounts — explore all features",
    "login.demoPassword": "All accounts password:",
    "login.demoNote": "Admin account (22222222222) can access /admin/crisis-desk and /admin/blacklist.",
    "login.errorTitle": "Something went wrong",
    "login.sessionChecking": "Checking session…",

    // Register
    "register.title": "Register",
    "register.tc": "ID Number (11 digits)",
    "register.password": "Password (at least 6 characters)",
    "register.userType": "Account Type",
    "register.sender": "Aid Sender",
    "register.receiver": "Aid Receiver",
    "register.submit": "Register",
    "register.loading": "Registering…",
    "register.haveAccount": "Already have an account?",
    "register.loginLink": "log in",

    // Panel
    "panel.title": "Panel",
    "panel.notifications": "Notifications",
    "panel.noNotifications": "No notifications.",
    "panel.markAllRead": "Mark all as read",

    // Panel — needs
    "panel.needsTitle": "Aid Requests",
    "panel.myNeed": "My Request",
    "panel.createNeed": "Create New Request",
    "panel.needTitle": "Title",
    "panel.needDesc": "Description",
    "panel.needLoc": "Location (optional)",
    "panel.needLocPlaceholder": "City, district or address",
    "panel.needSubmit": "Create Request",
    "panel.needSubmitting": "Submitting…",
    "panel.needSearch": "Search by title, category or location…",
    "panel.noNeeds": "No requests yet.",
    "panel.fulfill": "Fulfill",
    "panel.fulfilling": "Fulfilling…",
    "panel.proofPlaceholder": "Proof photo URL (optional)",
    "panel.queuedSuccess": "Your request has been queued. It will be sent automatically when internet is available.",
    "panel.activeNeedLimit": "You already have an active request.",
    "panel.triageTab": "Crisis (Triage)",
    "panel.listTab": "List",

    // Panel — supplies
    "panel.suppliesTitle": "Aid Vehicles / Trucks",
    "panel.addSupply": "Add New Vehicle",
    "panel.supplyTitle": "Vehicle / Load Name",
    "panel.supplyContent": "Content Summary",
    "panel.supplyPlate": "License Plate",
    "panel.supplyColor": "Color",
    "panel.supplyLocation": "Current Location",
    "panel.supplyEta": "Estimated Arrival (ETA)",
    "panel.supplyHub": "Target Hub / Center",
    "panel.supplySubmit": "Save Vehicle",
    "panel.supplySubmitting": "Saving…",
    "panel.supplySearch": "Search by name, plate or location…",
    "panel.noSupplies": "No vehicles registered yet.",
    "panel.delivered": "Mark Delivered",
    "panel.delivering": "Processing…",
    "panel.editSupply": "Edit",
    "panel.updateSupply": "Update",
    "panel.updating": "Updating…",
    "panel.addCargo": "Add Cargo",
    "panel.cargoPlaceholder": "Cargo description",
    "panel.addCargoBtn": "Add QR",
    "panel.noHub": "No hub selected",
    "panel.mySupplies": "My Vehicles",
    "panel.allNeeds": "All Requests",

    // Status
    "status.open": "Open",
    "status.fulfilled": "Fulfilled",
    "status.yolda": "En Route",
    "status.teslim_edildi": "Delivered",
    "status.pending": "Pending",
    "status.at_hub": "At Hub",
    "status.delivered": "Delivered",
    "status.flagged": "⚠ Suspicious",

    // Categories
    "cat.Barınak": "Shelter",
    "cat.Gıda": "Food",
    "cat.İlaç": "Medicine",
    "cat.Giysi": "Clothing",
    "cat.Ekipman": "Equipment",
    "cat.Nakliye": "Transport",
    "cat.Psikolojik Destek": "Psy. Support",
    "cat.Arama Kurtarma": "Search & Rescue",
    "cat.Diğer": "Other",

    // Triage
    "triage.red": "Red — Life-Threatening (First 1 Hour)",
    "triage.orange": "Orange — Urgent Need (First 12 Hours)",
    "triage.yellow": "Yellow — General Need",
    "triage.noNeeds": "No open requests in this group.",
    "triage.score": "Urgency:",

    // Driver
    "driver.title": "Driver Mode",
    "driver.info": "Select your truck and update status with one tap.",
    "driver.noTrucks": "No active vehicles en route.",
    "driver.addFromPanel": "Add a truck from Panel",
    "driver.enRoute": "🚚 I'm En Route",
    "driver.obstacle": "⚠ Accident / Obstacle",
    "driver.delivered": "✓ Delivered",
    "driver.plate": "Plate:",
    "driver.location": "Location:",

    // Community
    "community.title": "Community",
    "community.desc": "Share real-time updates, observations or information. Members can follow the timeline.",
    "community.write": "Write a post",
    "community.placeholder": "Share a status, location, need or information…",
    "community.share": "Post",
    "community.sharing": "Posting…",
    "community.loginPrompt": "To post, please",
    "community.loginLink": "log in",
    "community.or": "or",
    "community.registerLink": "register",
    "community.noPosts": "No posts yet.",
    "community.postsTitle": "Posts",

    // Contact
    "contact.title": "Contact — Emergency Numbers & Resources",
    "contact.back": "← Home",
    "contact.intro": "Emergency and disaster contact numbers in Turkey. First lines to call in a crisis.",
    "contact.emergencyTitle": "Emergency & Disaster Numbers",
    "contact.disclaimer": "These numbers are for general information. In a real disaster, call 112 first.",

    // Admin — Crisis Desk
    "admin.crisisTitle": "Crisis Desk",
    "admin.statsNeeds": "Total Requests",
    "admin.statsOpen": "Open",
    "admin.statsFulfilled": "Fulfilled",
    "admin.statsSupplies": "Active Trucks",
    "admin.statsDelivered": "Delivered",
    "admin.statsWarehouses": "Hub Count",
    "admin.statsBlacklist": "Blacklist",
    "admin.heatmapTitle": "Heat Map — Category × Region",
    "admin.exportNeeds": "Export Requests (CSV)",
    "admin.exportSupplies": "Export Trucks (CSV)",
    "admin.loading": "Loading…",
    "admin.noAccess": "You do not have permission to access this page.",

    // Admin — Blacklist
    "admin.blacklistTitle": "Blacklist",
    "admin.blacklistDesc": "Add abusive or fraudulent IDs / user IDs / phone numbers to block them from the system.",
    "admin.blacklistAdd": "Add to list",
    "admin.blacklistType": "Type",
    "admin.blacklistTypeTc": "ID Number",
    "admin.blacklistTypeUser": "User ID",
    "admin.blacklistTypePhone": "Phone",
    "admin.blacklistReason": "Reason (e.g. Fake report)",
    "admin.blacklistSubmit": "Add to Blacklist",
    "admin.blacklistSubmitting": "Adding…",
    "admin.blacklistList": "Registered list",
    "admin.blacklistEmpty": "No records yet.",
    "admin.blacklistRemove": "Remove",

    // UserChip roles
    "role.admin": "Admin",
    "role.sender": "Sender",
    "role.receiver": "Receiver",

    // Demo accounts
    "demo.adminLabel": "AFAD Coordinator (Admin)",
    "demo.coord": "Red Crescent Logistics",
    "demo.driver1": "Driver — Murat D.",
    "demo.driver2": "Driver — Ali B.",
    "demo.volunteer": "Civilian Volunteer — Kemal",
    "demo.victim1": "Earthquake Survivor — Ayşe K.",
    "demo.victim2": "Earthquake Survivor — Mehmet Y.",
    "demo.victim3": "Earthquake Survivor — Fatma Ş.",
    "demo.victim4": "Earthquake Survivor — Hasan Ç.",

    // Misc
    "misc.loading": "Loading…",
    "misc.error": "An error occurred.",
    "misc.connError": "Connection error.",
    "misc.backHome": "← Home",
    "misc.all": "All",
    "misc.save": "Save",
    "misc.cancel": "Cancel",
  },
} as const;

type TranslationKey = keyof typeof T.tr;

// ─── Context ──────────────────────────────────────────────────────────────────
interface I18nCtx {
  lang: Lang;
  setLang: (l: Lang) => void;
  t: (key: TranslationKey) => string;
}

const I18nContext = createContext<I18nCtx>({
  lang: "tr",
  setLang: () => {},
  t: (k) => k,
});

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>("tr");

  useEffect(() => {
    const stored = localStorage.getItem(LS_KEY) as Lang | null;
    if (stored === "en" || stored === "tr") setLangState(stored);
  }, []);

  const setLang = (l: Lang) => {
    setLangState(l);
    localStorage.setItem(LS_KEY, l);
  };

  const t = (key: TranslationKey): string =>
    (T[lang] as Record<string, string>)[key] ?? (T.tr as Record<string, string>)[key] ?? key;

  return <I18nContext.Provider value={{ lang, setLang, t }}>{children}</I18nContext.Provider>;
}

export function useI18n() {
  return useContext(I18nContext);
}

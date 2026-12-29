import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Archive, ArchiveRestore, ArrowLeft, BadgeCheck, BarChart3, Bell, BellRing, Boxes,
  Building2, CalendarDays, Check, ChevronDown, ClockAlert, ClipboardList, Cog,
  Container, Database, DatabaseZap, Download, Eye, EyeOff, FileSearch, FileSignature,
  FolderOpen, Forklift, Fuel, Gauge, Globe, History, Hourglass, IdCard, Images, KeyRound,
  Landmark, Languages, Layers, LayoutDashboard, LayoutTemplate, LibraryBig, Link2, LogOut, Mail, MapPin,
  MessagesSquare, Navigation, PackageCheck, Pencil, PlugZap, Plus, QrCode, Radar,
  ReceiptText, RefreshCw, Route, Satellite, Scale, ScrollText, Search, Settings2, ShieldCheck, SlidersHorizontal,
  Stamp, Star, Tags, Trash2, Truck, Upload, UserCog, Users, Wallet, WalletCards, Warehouse, Wrench,
  Workflow, X, Zap, type LucideIcon
} from "lucide-react";
import { MapViewer } from "@hatch/space-sdk/map";
import { api, type ApiResponse } from "./api";
import trackingMapImg from "./assets/tracking-map.png";
import {
  MAINTENANCE_TYPES, SECTIONS, TRACK_VEHICLES, sectionById,
  type SectionDef,
} from "../../server/src/config";

type Rec = ApiResponse<typeof api, "listRecords">["records"][number];
type SessionUser = ApiResponse<typeof api, "login">["user"];
type DashboardStats = ApiResponse<typeof api, "dashboardStats">;
const AuthCtx = createContext<{ token: string; user: SessionUser } | null>(null);
const useAuth = () => useContext(AuthCtx)!;

const ICONS: Record<string, LucideIcon> = {
  LayoutDashboard, Building2, Users, Stamp, MapPin, Route, Tags, Container,
  FileSignature, ClipboardList, Truck, Wallet, Wrench, PackageCheck, Fuel,
  ClockAlert, Hourglass, IdCard, Forklift, ShieldCheck, Database, Boxes,
  ReceiptText, Scale, BadgeCheck, Upload, Navigation, FolderOpen, Settings2,
  PlugZap, FileSearch, History, Globe, Images, LayoutTemplate, Mail, UserCog,
  KeyRound, ScrollText, Layers, DatabaseZap, Workflow, BarChart3, LibraryBig,
  MessagesSquare, Landmark, Satellite, Radar, Warehouse, Cog, Gauge, WalletCards,
};
const icon = (name: string): LucideIcon => ICONS[name] ?? Truck;

/* ---------------- Interface languages (21) ----------------
   مبدّل لغة الواجهة: عربي وإنجليزي وفلبيني وهندي وأردو وفرنساوي ولغات شائعة أخرى.
   تُترجم عناصر الواجهة الرئيسية والتنقل والعناوين، ويُحفظ الاختيار،
   مع RTL للعربي والأردو والفارسي وLTR لباقي اللغات. */
const LANGS = [
  { code: "ar", native: "العربية", dir: "rtl" },
  { code: "en", native: "English", dir: "ltr" },
  { code: "fil", native: "Filipino", dir: "ltr" },
  { code: "hi", native: "हिन्दी", dir: "ltr" },
  { code: "ur", native: "اردو", dir: "rtl" },
  { code: "fr", native: "Français", dir: "ltr" },
  { code: "es", native: "Español", dir: "ltr" },
  { code: "de", native: "Deutsch", dir: "ltr" },
  { code: "it", native: "Italiano", dir: "ltr" },
  { code: "pt", native: "Português", dir: "ltr" },
  { code: "ru", native: "Русский", dir: "ltr" },
  { code: "zh", native: "中文", dir: "ltr" },
  { code: "ja", native: "日本語", dir: "ltr" },
  { code: "ko", native: "한국어", dir: "ltr" },
  { code: "tr", native: "Türkçe", dir: "ltr" },
  { code: "fa", native: "فارسی", dir: "rtl" },
  { code: "bn", native: "বাংলা", dir: "ltr" },
  { code: "id", native: "Bahasa Indonesia", dir: "ltr" },
  { code: "ms", native: "Bahasa Melayu", dir: "ltr" },
  { code: "vi", native: "Tiếng Việt", dir: "ltr" },
  { code: "th", native: "ไทย", dir: "ltr" },
] as const;
type LangCode = (typeof LANGS)[number]["code"];
const langDir = (lang: LangCode): "rtl" | "ltr" => LANGS.find((l) => l.code === lang)?.dir ?? "rtl";

const UI_KEYS = [
  "dashboard", "reports", "finance", "fleet", "resources", "operations", "admin",
  "search", "searchAll", "logout", "site", "messages", "alerts", "notifications",
  "noNotifications", "demoAccount", "protectedSession", "language", "overviewTitle",
  "sections", "orders", "tracking", "fleetShort", "fleetNow", "alertsFollow",
  "quickActions", "externalLinks", "quickLinks", "integrationsHub",
] as const;
type UiKey = (typeof UI_KEYS)[number];

const UI_I18N: Record<LangCode, string[]> = {
  ar: ["لوحة التحكم", "التقارير والتحليل", "المالية", "الأسطول والصيانة", "العملاء والموارد", "العمليات", "الإدارة والمحتوى", "بحث الكل", "ابحث في كل الأقسام الـ44…", "خروج", "الموقع", "الرسائل", "التنبيهات", "الإشعارات", "لا توجد إشعارات جديدة", "حساب تجريبي (demo)", "جلسة محمية", "لغة الواجهة", "لوحة التحكم والعمليات", "قسم", "الأوامر", "التتبّع", "الأسطول", "مواقع الأسطول الآن", "تنبيهات تحتاج إلى متابعة", "إجراءات سريعة", "حالة الربط الخارجي", "روابط سريعة", "مركز التكاملات"],
  en: ["Dashboard", "Reports & Analysis", "Finance", "Fleet & Maintenance", "Customers & Resources", "Operations", "Admin & Content", "Search", "Search all 44 sections…", "Logout", "Site", "Messages", "Alerts", "Notifications", "No new notifications", "Demo account (demo)", "Protected session", "Interface language", "Dashboard & Operations", "sections", "Orders", "Tracking", "Fleet", "Fleet locations now", "Alerts needing follow-up", "Quick actions", "External connection status", "Quick links", "Integrations Hub"],
  fil: ["Dashboard", "Mga Ulat at Pagsusuri", "Pananalapi", "Fleet at Maintenance", "Mga Customer at Resource", "Operasyon", "Admin at Content", "Maghanap", "Hanapin ang lahat ng 44 na seksyon…", "Mag-log out", "Site", "Mga Mensahe", "Mga Alerto", "Mga Notification", "Walang bagong notification", "Demo account (demo)", "Protektadong session", "Wika ng interface", "Dashboard at Operasyon", "seksyon", "Mga Order", "Tracking", "Fleet", "Lokasyon ng fleet ngayon", "Mga alertong kailangang sundan", "Mabilisang aksyon", "Katayuan ng external na koneksyon", "Mabilisang link", "Integrations Hub"],
  hi: ["डैशबोर्ड", "रिपोर्ट और विश्लेषण", "वित्त", "बेड़ा और रखरखाव", "ग्राहक और संसाधन", "संचालन", "प्रशासन और सामग्री", "खोजें", "सभी 44 अनुभाग खोजें…", "लॉग आउट", "साइट", "संदेश", "अलर्ट", "सूचनाएं", "कोई नई सूचना नहीं", "डेमो खाता (demo)", "सुरक्षित सत्र", "इंटरफ़ेस भाषा", "डैशबोर्ड और संचालन", "अनुभाग", "ऑर्डर", "ट्रैकिंग", "बेड़ा", "अभी बेड़े के स्थान", "ध्यान देने योग्य अलर्ट", "त्वरित कार्रवाइयाँ", "बाहरी कनेक्शन की स्थिति", "त्वरित लिंक", "एकीकरण केंद्र"],
  ur: ["ڈیش بورڈ", "رپورٹس اور تجزیہ", "مالیات", "فلیٹ اور دیکھ بھال", "صارفین اور وسائل", "آپریشنز", "انتظامیہ اور مواد", "تلاش کریں", "تمام 44 حصے تلاش کریں…", "لاگ آؤٹ", "سائٹ", "پیغامات", "الرٹس", "اطلاعات", "کوئی نئی اطلاع نہیں", "ڈیمو اکاؤنٹ (demo)", "محفوظ سیشن", "انٹرفیس کی زبان", "ڈیش بورڈ اور آپریشنز", "حصے", "آرڈرز", "ٹریکنگ", "فلیٹ", "اب فلیٹ کے مقامات", "توجہ طلب الرٹس", "فوری اقدامات", "بیرونی رابطے کی حالت", "فوری لنکس", "انٹیگریشن مرکز"],
  fr: ["Tableau de bord", "Rapports et analyse", "Finance", "Flotte et maintenance", "Clients et ressources", "Opérations", "Admin et contenu", "Rechercher", "Rechercher les 44 sections…", "Déconnexion", "Site", "Messages", "Alertes", "Notifications", "Aucune nouvelle notification", "Compte démo (demo)", "Session protégée", "Langue de l'interface", "Tableau de bord et opérations", "sections", "Commandes", "Suivi", "Flotte", "Positions de la flotte", "Alertes à suivre", "Actions rapides", "État des connexions externes", "Liens rapides", "Centre d'intégrations"],
  es: ["Panel", "Informes y análisis", "Finanzas", "Flota y mantenimiento", "Clientes y recursos", "Operaciones", "Admin y contenido", "Buscar", "Buscar en las 44 secciones…", "Salir", "Sitio", "Mensajes", "Alertas", "Notificaciones", "Sin notificaciones nuevas", "Cuenta demo (demo)", "Sesión protegida", "Idioma de la interfaz", "Panel y operaciones", "secciones", "Órdenes", "Seguimiento", "Flota", "Ubicaciones de la flota", "Alertas por revisar", "Acciones rápidas", "Estado de conexiones externas", "Enlaces rápidos", "Centro de integraciones"],
  de: ["Dashboard", "Berichte & Analyse", "Finanzen", "Flotte & Wartung", "Kunden & Ressourcen", "Betrieb", "Admin & Inhalt", "Suche", "Alle 44 Bereiche suchen…", "Abmelden", "Website", "Nachrichten", "Warnungen", "Benachrichtigungen", "Keine neuen Benachrichtigungen", "Demo-Konto (demo)", "Geschützte Sitzung", "Oberflächensprache", "Dashboard & Betrieb", "Bereiche", "Aufträge", "Tracking", "Flotte", "Flottenstandorte jetzt", "Warnungen zur Nachverfolgung", "Schnellaktionen", "Status externer Verbindungen", "Schnelllinks", "Integrationszentrum"],
  it: ["Dashboard", "Report e analisi", "Finanza", "Flotta e manutenzione", "Clienti e risorse", "Operazioni", "Admin e contenuti", "Cerca", "Cerca in tutte le 44 sezioni…", "Esci", "Sito", "Messaggi", "Avvisi", "Notifiche", "Nessuna nuova notifica", "Account demo (demo)", "Sessione protetta", "Lingua dell'interfaccia", "Dashboard e operazioni", "sezioni", "Ordini", "Tracciamento", "Flotta", "Posizioni flotta ora", "Avvisi da seguire", "Azioni rapide", "Stato connessioni esterne", "Link rapidi", "Centro integrazioni"],
  pt: ["Painel", "Relatórios e análise", "Finanças", "Frota e manutenção", "Clientes e recursos", "Operações", "Admin e conteúdo", "Pesquisar", "Pesquisar nas 44 seções…", "Sair", "Site", "Mensagens", "Alertas", "Notificações", "Sem novas notificações", "Conta demo (demo)", "Sessão protegida", "Idioma da interface", "Painel e operações", "seções", "Pedidos", "Rastreamento", "Frota", "Localizações da frota", "Alertas para acompanhar", "Ações rápidas", "Estado das conexões externas", "Links rápidos", "Centro de integrações"],
  ru: ["Панель", "Отчёты и анализ", "Финансы", "Автопарк и обслуживание", "Клиенты и ресурсы", "Операции", "Админ и контент", "Поиск", "Поиск по 44 разделам…", "Выйти", "Сайт", "Сообщения", "Оповещения", "Уведомления", "Нет новых уведомлений", "Демо-аккаунт (demo)", "Защищённая сессия", "Язык интерфейса", "Панель и операции", "разделов", "Заказы", "Отслеживание", "Автопарк", "Местоположение автопарка", "Оповещения для проверки", "Быстрые действия", "Статус внешних подключений", "Быстрые ссылки", "Центр интеграций"],
  zh: ["仪表板", "报告与分析", "财务", "车队与维护", "客户与资源", "运营", "管理与内容", "搜索", "搜索全部44个部分…", "退出", "网站", "消息", "警报", "通知", "没有新通知", "演示账户 (demo)", "受保护会话", "界面语言", "仪表板与运营", "个部分", "订单", "跟踪", "车队", "车队当前位置", "需要跟进的警报", "快速操作", "外部连接状态", "快速链接", "集成中心"],
  ja: ["ダッシュボード", "レポートと分析", "財務", "フリートと整備", "顧客とリソース", "運用", "管理とコンテンツ", "検索", "44セクションを検索…", "ログアウト", "サイト", "メッセージ", "アラート", "通知", "新しい通知はありません", "デモアカウント (demo)", "保護されたセッション", "表示言語", "ダッシュボードと運用", "セクション", "注文", "追跡", "フリート", "現在のフリート位置", "要確認アラート", "クイックアクション", "外部接続の状態", "クイックリンク", "統合センター"],
  ko: ["대시보드", "보고서 및 분석", "재무", "차량 및 정비", "고객 및 리소스", "운영", "관리 및 콘텐츠", "검색", "44개 섹션 검색…", "로그아웃", "사이트", "메시지", "알림", "알림", "새 알림 없음", "데모 계정 (demo)", "보호된 세션", "인터페이스 언어", "대시보드 및 운영", "섹션", "주문", "추적", "차량", "현재 차량 위치", "확인이 필요한 알림", "빠른 작업", "외부 연결 상태", "빠른 링크", "통합 센터"],
  tr: ["Panel", "Raporlar ve Analiz", "Finans", "Filo ve Bakım", "Müşteriler ve Kaynaklar", "Operasyonlar", "Yönetim ve İçerik", "Ara", "44 bölümde ara…", "Çıkış", "Site", "Mesajlar", "Uyarılar", "Bildirimler", "Yeni bildirim yok", "Demo hesabı (demo)", "Korumalı oturum", "Arayüz dili", "Panel ve Operasyonlar", "bölüm", "Siparişler", "Takip", "Filo", "Filo konumları", "Takip gereken uyarılar", "Hızlı işlemler", "Harici bağlantı durumu", "Hızlı bağlantılar", "Entegrasyon Merkezi"],
  fa: ["داشبورد", "گزارش‌ها و تحلیل", "مالی", "ناوگان و نگهداری", "مشتریان و منابع", "عملیات", "مدیریت و محتوا", "جستجو", "جستجو در هر ۴۴ بخش…", "خروج", "سایت", "پیام‌ها", "هشدارها", "اعلان‌ها", "اعلان جدیدی نیست", "حساب آزمایشی (demo)", "نشست محافظت‌شده", "زبان رابط", "داشبورد و عملیات", "بخش", "سفارش‌ها", "ردیابی", "ناوگان", "موقعیت فعلی ناوگان", "هشدارهای نیازمند پیگیری", "اقدامات سریع", "وضعیت اتصال‌های خارجی", "پیوندهای سریع", "مرکز یکپارچه‌سازی"],
  bn: ["ড্যাশবোর্ড", "রিপোর্ট ও বিশ্লেষণ", "অর্থ", "বহর ও রক্ষণাবেক্ষণ", "গ্রাহক ও সম্পদ", "কার্যক্রম", "অ্যাডমিন ও বিষয়বস্তু", "খুঁজুন", "সব ৪৪টি বিভাগ খুঁজুন…", "লগ আউট", "সাইট", "বার্তা", "সতর্কতা", "বিজ্ঞপ্তি", "নতুন বিজ্ঞপ্তি নেই", "ডেমো অ্যাকাউন্ট (demo)", "সুরক্ষিত সেশন", "ইন্টারফেসের ভাষা", "ড্যাশবোর্ড ও কার্যক্রম", "বিভাগ", "অর্ডার", "ট্র্যাকিং", "বহর", "বহরের বর্তমান অবস্থান", "মনোযোগ প্রয়োজন সতর্কতা", "দ্রুত পদক্ষেপ", "বাহ্যিক সংযোগের অবস্থা", "দ্রুত লিঙ্ক", "ইন্টিগ্রেশন কেন্দ্র"],
  id: ["Dasbor", "Laporan & Analisis", "Keuangan", "Armada & Perawatan", "Pelanggan & Sumber Daya", "Operasi", "Admin & Konten", "Cari", "Cari di 44 bagian…", "Keluar", "Situs", "Pesan", "Peringatan", "Notifikasi", "Tidak ada notifikasi baru", "Akun demo (demo)", "Sesi terlindungi", "Bahasa antarmuka", "Dasbor & Operasi", "bagian", "Pesanan", "Pelacakan", "Armada", "Lokasi armada saat ini", "Peringatan perlu tindak lanjut", "Tindakan cepat", "Status koneksi eksternal", "Tautan cepat", "Pusat Integrasi"],
  ms: ["Papan Pemuka", "Laporan & Analisis", "Kewangan", "Armada & Penyelenggaraan", "Pelanggan & Sumber", "Operasi", "Admin & Kandungan", "Cari", "Cari dalam 44 bahagian…", "Log keluar", "Laman", "Mesej", "Amaran", "Pemberitahuan", "Tiada pemberitahuan baharu", "Akaun demo (demo)", "Sesi dilindungi", "Bahasa antara muka", "Papan Pemuka & Operasi", "bahagian", "Pesanan", "Penjejakan", "Armada", "Lokasi armada sekarang", "Amaran perlu tindakan", "Tindakan pantas", "Status sambungan luaran", "Pautan pantas", "Pusat Integrasi"],
  vi: ["Bảng điều khiển", "Báo cáo & Phân tích", "Tài chính", "Đội xe & Bảo trì", "Khách hàng & Tài nguyên", "Vận hành", "Quản trị & Nội dung", "Tìm kiếm", "Tìm trong 44 mục…", "Đăng xuất", "Trang web", "Tin nhắn", "Cảnh báo", "Thông báo", "Không có thông báo mới", "Tài khoản demo (demo)", "Phiên được bảo vệ", "Ngôn ngữ giao diện", "Bảng điều khiển & Vận hành", "mục", "Đơn hàng", "Theo dõi", "Đội xe", "Vị trí đội xe hiện tại", "Cảnh báo cần xử lý", "Thao tác nhanh", "Trạng thái kết nối bên ngoài", "Liên kết nhanh", "Trung tâm tích hợp"],
  th: ["แดชบอร์ด", "รายงานและการวิเคราะห์", "การเงิน", "กองรถและการบำรุงรักษา", "ลูกค้าและทรัพยากร", "การดำเนินงาน", "ผู้ดูแลและเนื้อหา", "ค้นหา", "ค้นหาใน 44 ส่วน…", "ออกจากระบบ", "เว็บไซต์", "ข้อความ", "การแจ้งเตือน", "การแจ้งเตือน", "ไม่มีการแจ้งเตือนใหม่", "บัญชีสาธิต (demo)", "เซสชันที่ปลอดภัย", "ภาษาของอินเทอร์เฟซ", "แดชบอร์ดและการดำเนินงาน", "ส่วน", "คำสั่งซื้อ", "การติดตาม", "กองรถ", "ตำแหน่งกองรถปัจจุบัน", "การแจ้งเตือนที่ต้องติดตาม", "การดำเนินการด่วน", "สถานะการเชื่อมต่อภายนอก", "ลิงก์ด่วน", "ศูนย์การเชื่อมต่อ"],
};
const t = (lang: LangCode, key: UiKey): string =>
  UI_I18N[lang][UI_KEYS.indexOf(key)] ?? UI_I18N.en[UI_KEYS.indexOf(key)] ?? key;
const groupLabel = (groupId: string, lang: LangCode): string => {
  const key: UiKey = groupId === "ops" ? "operations"
    : (["reports", "finance", "fleet", "resources", "admin"] as const).includes(groupId as never)
      ? (groupId as UiKey) : "dashboard";
  return t(lang, key);
};

/* عناوين الأقسام الرئيسية مترجمة؛ باقي الأقسام تظهر بعنوانها الإنجليزي */
const SECTION_TITLE_IDS = [
  "overview", "vehicles", "drivers", "orders", "tracking", "workshop", "customers",
  "customs", "inventory", "expenses", "zatca", "gps-link", "petroapp", "integrations",
  "users", "contact-requests",
] as const;
const SECTION_TITLES: Partial<Record<LangCode, string[]>> = {
  fil: ["Dashboard", "Mga Sasakyan", "Mga Driver", "Mga Order ng Transportasyon", "Live Tracking", "Workshop at Maintenance", "Mga Customer", "Customs Clearance", "Imbentaryo", "Mga Gastos", "ZATCA E-Invoicing", "GPS Tracking", "PetroApp Fuel", "Integrations Hub", "Mga User", "Mga Kahilingan sa Contact"],
  hi: ["डैशबोर्ड", "वाहन", "चालक", "परिवहन ऑर्डर", "लाइव ट्रैकिंग", "वर्कशॉप और रखरखाव", "ग्राहक", "सीमा शुल्क निकासी", "इन्वेंट्री", "खर्च", "ZATCA ई-चालान", "GPS ट्रैकिंग", "PetroApp ईंधन", "एकीकरण केंद्र", "उपयोगकर्ता", "संपर्क अनुरोध"],
  ur: ["ڈیش بورڈ", "گاڑیاں", "ڈرائیورز", "نقل و حمل کے آرڈرز", "لائیو ٹریکنگ", "ورکشاپ اور دیکھ بھال", "صارفین", "کسٹم کلیئرنس", "انوینٹری", "اخراجات", "ZATCA ای انوائسنگ", "GPS ٹریکنگ", "PetroApp ایندھن", "انٹیگریشن مرکز", "صارفین", "رابطہ درخواستیں"],
  fr: ["Tableau de bord", "Véhicules", "Chauffeurs", "Ordres de transport", "Suivi en direct", "Atelier et maintenance", "Clients", "Dédouanement", "Inventaire", "Dépenses", "Facturation ZATCA", "Suivi GPS", "Carburant PetroApp", "Centre d'intégrations", "Utilisateurs", "Demandes de contact"],
  es: ["Panel", "Vehículos", "Conductores", "Órdenes de transporte", "Seguimiento en vivo", "Taller y mantenimiento", "Clientes", "Despacho aduanero", "Inventario", "Gastos", "Facturación ZATCA", "Seguimiento GPS", "Combustible PetroApp", "Centro de integraciones", "Usuarios", "Solicitudes de contacto"],
  de: ["Dashboard", "Fahrzeuge", "Fahrer", "Transportaufträge", "Live-Tracking", "Werkstatt & Wartung", "Kunden", "Zollabfertigung", "Inventar", "Ausgaben", "ZATCA E-Rechnung", "GPS-Tracking", "PetroApp Kraftstoff", "Integrationszentrum", "Benutzer", "Kontaktanfragen"],
  it: ["Dashboard", "Veicoli", "Autisti", "Ordini di trasporto", "Tracciamento live", "Officina e manutenzione", "Clienti", "Sdoganamento", "Inventario", "Spese", "Fatturazione ZATCA", "Tracciamento GPS", "Carburante PetroApp", "Centro integrazioni", "Utenti", "Richieste di contatto"],
  pt: ["Painel", "Veículos", "Motoristas", "Pedidos de transporte", "Rastreamento ao vivo", "Oficina e manutenção", "Clientes", "Desembaraço aduaneiro", "Inventário", "Despesas", "Faturação ZATCA", "Rastreamento GPS", "Combustível PetroApp", "Centro de integrações", "Usuários", "Pedidos de contato"],
  ru: ["Панель", "Транспорт", "Водители", "Транспортные заказы", "Отслеживание онлайн", "Мастерская и обслуживание", "Клиенты", "Таможенное оформление", "Склад", "Расходы", "Электронные счета ZATCA", "GPS-отслеживание", "Топливо PetroApp", "Центр интеграций", "Пользователи", "Заявки на контакт"],
  zh: ["仪表板", "车辆", "司机", "运输订单", "实时跟踪", "维修车间与维护", "客户", "清关", "库存", "费用", "ZATCA电子发票", "GPS跟踪", "PetroApp燃油", "集成中心", "用户", "联系请求"],
  ja: ["ダッシュボード", "車両", "ドライバー", "輸送注文", "ライブ追跡", "整備工場とメンテナンス", "顧客", "通関", "在庫", "経費", "ZATCA電子請求", "GPS追跡", "PetroApp燃料", "統合センター", "ユーザー", "お問い合わせ"],
  ko: ["대시보드", "차량", "운전자", "운송 주문", "실시간 추적", "정비소 및 정비", "고객", "통관", "재고", "비용", "ZATCA 전자세금계산서", "GPS 추적", "PetroApp 연료", "통합 센터", "사용자", "연락 요청"],
  tr: ["Panel", "Araçlar", "Sürücüler", "Taşıma Siparişleri", "Canlı Takip", "Atölye ve Bakım", "Müşteriler", "Gümrükleme", "Envanter", "Giderler", "ZATCA E-Fatura", "GPS Takibi", "PetroApp Yakıt", "Entegrasyon Merkezi", "Kullanıcılar", "İletişim Talepleri"],
  fa: ["داشبورد", "وسایل نقلیه", "رانندگان", "سفارش‌های حمل‌ونقل", "ردیابی زنده", "تعمیرگاه و نگهداری", "مشتریان", "ترخیص گمرکی", "موجودی", "هزینه‌ها", "صورتحساب الکترونیکی ZATCA", "ردیابی GPS", "سوخت PetroApp", "مرکز یکپارچه‌سازی", "کاربران", "درخواست‌های تماس"],
  bn: ["ড্যাশবোর্ড", "যানবাহন", "চালক", "পরিবহন অর্ডার", "লাইভ ট্র্যাকিং", "ওয়ার্কশপ ও রক্ষণাবেক্ষণ", "গ্রাহক", "শুল্ক ছাড়পত্র", "ইনভেন্টরি", "খরচ", "ZATCA ই-চালান", "GPS ট্র্যাকিং", "PetroApp জ্বালানি", "ইন্টিগ্রেশন কেন্দ্র", "ব্যবহারকারী", "যোগাযোগের অনুরোধ"],
  id: ["Dasbor", "Kendaraan", "Pengemudi", "Pesanan Transportasi", "Pelacakan Langsung", "Bengkel & Perawatan", "Pelanggan", "Pengurusan Bea Cukai", "Inventaris", "Pengeluaran", "E-Faktur ZATCA", "Pelacakan GPS", "Bahan Bakar PetroApp", "Pusat Integrasi", "Pengguna", "Permintaan Kontak"],
  ms: ["Papan Pemuka", "Kenderaan", "Pemandu", "Pesanan Pengangkutan", "Penjejakan Langsung", "Bengkel & Penyelenggaraan", "Pelanggan", "Pelepasan Kastam", "Inventori", "Perbelanjaan", "E-Invois ZATCA", "Penjejakan GPS", "Bahan Api PetroApp", "Pusat Integrasi", "Pengguna", "Permintaan Hubungi"],
  vi: ["Bảng điều khiển", "Phương tiện", "Tài xế", "Đơn vận chuyển", "Theo dõi trực tiếp", "Xưởng & Bảo trì", "Khách hàng", "Thông quan", "Tồn kho", "Chi phí", "Hóa đơn điện tử ZATCA", "Theo dõi GPS", "Nhiên liệu PetroApp", "Trung tâm tích hợp", "Người dùng", "Yêu cầu liên hệ"],
  th: ["แดชบอร์ด", "ยานพาหนะ", "คนขับ", "คำสั่งขนส่ง", "การติดตามสด", "อู่และการบำรุงรักษา", "ลูกค้า", "พิธีการศุลกากร", "สินค้าคงคลัง", "ค่าใช้จ่าย", "ใบแจ้งหนี้อิเล็กทรอนิกส์ ZATCA", "การติดตาม GPS", "เชื้อเพลิง PetroApp", "ศูนย์การเชื่อมต่อ", "ผู้ใช้", "คำขอติดต่อ"],
};
function sectionTitle(def: SectionDef, lang: LangCode): string {
  if (lang === "ar") return def.title;
  if (lang === "en") return def.en;
  const idx = (SECTION_TITLE_IDS as readonly string[]).indexOf(def.id);
  return (idx >= 0 ? SECTION_TITLES[lang]?.[idx] : undefined) ?? def.en;
}


function tone(status: string): { bg: string; fg: string; dot: string } {
  if (/(غير متصل|منتهي|موقوف|ملغي|مرفوض|نفد|متأخر|مغلق|معطّلة|به أخطاء|فاشلة)/.test(status))
    return { bg: "var(--rose-soft)", fg: "var(--rose)", dot: "var(--rose)" };
  if (/(متصل|معتمدة|ناجحة|تمت المزامنة|نشط|ساري|متاحة|مكتمل|معتمد|منشور|تم الرد|تم التسليم|متعاقد|متوفر|مفعّلة|مدفوعة|تم السداد|جاهزة)/.test(status))
    return { bg: "var(--green-soft)", fg: "var(--green)", dot: "var(--green)" };
  if (/(قيد|جديد|مُسند|موزّع|قريب|منخفض|مستحق|قيد المراجعة|بانتظار|مسودة|إجازة|صيانة|متوقف)/.test(status))
    return { bg: "var(--gold-soft)", fg: "var(--gold)", dot: "var(--gold)" };
  return { bg: "var(--sky-soft)", fg: "var(--sky)", dot: "var(--sky)" };
}

function Pill({ status }: { status: string }) {
  if (!status) return <span className="text-[var(--dim)]">—</span>;
  const t = tone(status);
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold whitespace-nowrap"
      style={{ background: t.bg, color: t.fg, border: `1px solid ${t.dot}66`, boxShadow: `0 0 10px ${t.dot}2e` }}>
      <span className="h-1.5 w-1.5 rounded-full" style={{ background: t.dot, boxShadow: `0 0 6px ${t.dot}` }} />
      {status}
    </span>
  );
}

function Logo({ light = false, compact = false }: { light?: boolean; compact?: boolean }) {
  return (
    <div className="flex items-center gap-2.5">
      {/* شعار بشكل جديد: سداسيان متداخلان بنقطة مدارية وأيقونة مسار */}
      <span className="relative grid h-12 w-11 shrink-0 place-items-center" aria-hidden="true">
        <svg viewBox="0 0 100 108" className="absolute inset-0 h-full w-full"
          style={{ filter: "drop-shadow(0 0 9px rgba(34,211,238,.65))" }}>
          <polygon points="50,3 95,28 95,80 50,105 5,80 5,28" fill="rgba(14,124,134,.28)"
            stroke="#22d3ee" strokeWidth="6" strokeLinejoin="round" strokeDasharray="62 12" />
          <polygon points="50,20 79,37 79,71 50,88 21,71 21,37" fill="rgba(34,211,238,.16)"
            stroke="#67e8f9" strokeOpacity=".75" strokeWidth="3" strokeLinejoin="round" />
          <circle cx="90" cy="18" r="7" fill="#fbbf24" stroke="#04182b" strokeWidth="3" />
        </svg>
        <Route size={20} className="text-cyan-100" />
      </span>
      {!compact && (
        <div className="leading-tight">
          <div className="ltr text-left text-[9px] font-black tracking-[.22em]" style={{ color: "var(--gold)" }}>
            GLOBAL LOGISTICS SERVICES
          </div>
          <div className="text-[15px] font-black leading-tight" style={{ color: light ? "#fff" : "var(--navy)" }}>شركة جلوبال للخدمات اللوجستية</div>
        </div>
      )}
    </div>
  );
}

const inputCls = "w-full rounded-xl border border-[rgba(103,232,249,.25)] bg-[rgba(3,22,39,.65)] px-3 py-2 text-sm text-[var(--text)] outline-none focus:border-[var(--accent)]";
const btnPrimary = "inline-flex items-center gap-2 rounded-xl bg-[linear-gradient(135deg,#0891b2,#0e7c86)] px-4 py-2 text-sm font-bold text-white shadow-[0_6px_20px_rgba(34,211,238,.35)] transition hover:brightness-110 disabled:opacity-50";
const btnGhost = "inline-flex items-center gap-2 rounded-xl border border-[rgba(103,232,249,.25)] bg-[rgba(255,255,255,.04)] px-3 py-2 text-sm font-medium text-[var(--text)] transition hover:border-[var(--accent)] hover:text-white";

/* ---------------- ERP landing + Login ---------------- */
const ERP_MODULES = [
  { en: "Fleet", ar: "إدارة الأسطول والمركبات", short: "الأسطول", section: "vehicles", color: "#38bdf8", icon: Container },
  { en: "CRM", ar: "إدارة علاقات العملاء", short: "العملاء", section: "customers", color: "#2dd4bf", icon: MessagesSquare },
  { en: "Reports", ar: "التقارير", short: "التقارير", section: "rep-movement", color: "#f472b6", icon: Gauge },
  { en: "Customs", ar: "التخليص الجمركي", short: "التخليص", section: "customs", color: "#fbbf24", icon: Stamp },
  { en: "HR", ar: "الموارد البشرية والسائقين", short: "السائقون", section: "drivers", color: "#fb923c", icon: UserCog },
  { en: "Supply Chain", ar: "سلاسل الإمداد والمخزون", short: "المخزون", section: "inventory", color: "#60a5fa", icon: Warehouse },
  { en: "Accounting", ar: "المحاسبة والتسويات", short: "المحاسبة", section: "settlements", color: "#4ade80", icon: WalletCards },
  { en: "Project Mgmt", ar: "إدارة العمليات وأوامر النقل", short: "العمليات", section: "orders", color: "#c084fc", icon: Route },
] as const;

/* شكل أيقونة جديد بنفس الهوية: سداسي مقطّع الحواف + معيّن داخلي + نقطة مدارية */
function HexIcon({ color, icon: Icon, size = 54 }: { color: string; icon: LucideIcon; size?: number }) {
  return (
    <span className="relative grid shrink-0 place-items-center" style={{ width: size, height: size * 1.08 }}>
      <svg viewBox="0 0 100 108" className="absolute inset-0 h-full w-full" aria-hidden="true"
        style={{ filter: `drop-shadow(0 0 8px ${color}73)` }}>
        <polygon points="50,3 95,28 95,80 50,105 5,80 5,28" fill={`${color}24`}
          stroke={color} strokeWidth="6" strokeLinejoin="round" strokeDasharray="58 13" />
        <polygon points="50,19 80,54 50,89 20,54" fill="none" stroke={color}
          strokeOpacity=".5" strokeWidth="2.5" strokeLinejoin="round" />
        <circle cx="89" cy="19" r="6.5" fill={color} stroke="#04182b" strokeWidth="3" />
      </svg>
      <Icon size={size * 0.38} style={{ color }} />
    </span>
  );
}

const ERP_PALETTE = ["#22d3ee", "#2dd4bf", "#fb923c", "#4ade80", "#60a5fa", "#c084fc", "#f472b6", "#fbbf24"];
const SECTION_COLORS: Record<string, string> = {
  overview: "#22d3ee", customers: "#2dd4bf", drivers: "#fb923c", settlements: "#4ade80",
  expenses: "#4ade80", corrections: "#4ade80", "import-expenses": "#4ade80",
  inventory: "#60a5fa", orders: "#c084fc", assignments: "#c084fc", contracts: "#c084fc",
  vehicles: "#38bdf8", tracking: "#38bdf8", customs: "#fbbf24", documents: "#fbbf24",
  workshop: "#fb923c", "contact-requests": "#2dd4bf", users: "#c084fc", roles: "#c084fc",
  integrations: "#22d3ee", "my-trips": "#38bdf8",
  zatca: "#4ade80", "gps-link": "#38bdf8", petroapp: "#fb923c",
};
function sectionColor(id: string): string {
  if (id.startsWith("rep-")) return "#f472b6";
  const known = SECTION_COLORS[id];
  if (known) return known;
  const idx = Math.max(0, SECTIONS.findIndex((x) => x.id === id));
  return ERP_PALETTE[idx % ERP_PALETTE.length] ?? "#22d3ee";
}

function ErpCenter() {
  return (
    <div className="relative grid place-items-center" aria-hidden="true">
      <svg viewBox="0 0 200 216" className="w-[124px] sm:w-[168px] lg:w-[204px]"
        style={{ filter: "drop-shadow(0 0 26px rgba(34,211,238,.55))" }}>
        <defs>
          <linearGradient id="erpHex" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#67e8f9" /><stop offset="55%" stopColor="#22d3ee" /><stop offset="100%" stopColor="#0e7c86" />
          </linearGradient>
        </defs>
        <ellipse cx="100" cy="108" rx="96" ry="34" fill="none" stroke="#fbbf24" strokeOpacity=".55"
          strokeWidth="2" strokeDasharray="5 7" transform="rotate(-18 100 108)" />
        <polygon points="100,4 190,54 190,162 100,212 10,162 10,54" fill="rgba(8,47,73,.72)" stroke="url(#erpHex)" strokeWidth="5" strokeLinejoin="round" strokeDasharray="118 18" />
        <polygon points="100,24 168,108 100,192 32,108" fill="none" stroke="#22d3ee" strokeOpacity=".45" strokeWidth="2" strokeLinejoin="round" />
        <circle cx="182" cy="42" r="7" fill="#fbbf24" stroke="#04182b" strokeWidth="3" />
        <circle cx="18" cy="174" r="5" fill="#2dd4bf" stroke="#04182b" strokeWidth="3" />
      </svg>
      <div className="absolute text-center" dir="ltr">
        <div className="text-[30px] font-black leading-none tracking-wide text-white sm:text-[42px] lg:text-[50px]"
          style={{ textShadow: "0 0 18px rgba(34,211,238,.8)" }}>ERP</div>
        <div className="mt-1 text-[10px] font-bold tracking-[.42em] text-cyan-200 sm:text-xs">SYSTEM</div>
        <div dir="rtl" className="mt-2 text-[10px] font-bold leading-tight sm:text-xs" style={{ color: "#e8c476" }}>شركة جلوبال<br />للخدمات اللوجستية</div>
      </div>
    </div>
  );
}

function Login({ onLogin, toast }: { onLogin: (section: string, token: string, user: SessionUser) => void; toast: (m: string) => void }) {
  const [user, setUser] = useState("");
  const [pass, setPass] = useState("");
  const [show, setShow] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [needsSetup, setNeedsSetup] = useState(false);
  const [target, setTarget] = useState<{ section: string; label: string } | null>(null);
  useEffect(() => { api.authStatus({}).then((r) => setNeedsSetup(r.needsSetup)).catch(() => {}); }, []);
  const submit = async () => {
    setBusy(true); setError("");
    try {
      const r = needsSetup
        ? await api.setupAdmin({ username: user.trim(), password: pass })
        : await api.login({ username: user.trim(), password: pass });
      onLogin(target?.section ?? "overview", r.token, r.user);
    } catch (e) {
      setError(e instanceof Error ? e.message : "تعذّر تسجيل الدخول");
    } finally { setBusy(false); }
  };
  const cells: (typeof ERP_MODULES[number] | null)[] = [
    ERP_MODULES[0], ERP_MODULES[2], ERP_MODULES[1],
    ERP_MODULES[3], null, ERP_MODULES[4],
    ERP_MODULES[5], ERP_MODULES[7], ERP_MODULES[6],
  ];
  return (
    <div dir="rtl" className="relative min-h-screen overflow-hidden text-white"
      style={{ background: "radial-gradient(1100px 620px at 50% 38%, #0d3d63 0%, #07263f 46%, #031627 100%)" }}>
      <div className="pointer-events-none absolute inset-0 opacity-[.35]" aria-hidden="true"
        style={{ backgroundImage: "radial-gradient(rgba(103,232,249,.5) 1px, transparent 1.4px)", backgroundSize: "34px 34px" }} />
      <div className="relative mx-auto flex min-h-screen w-full max-w-5xl flex-col px-4 pt-safe pb-safe sm:px-8">
        <header className="flex items-center justify-between py-3 sm:py-5">
          <button type="button" className="px-5 py-2.5 text-sm font-black text-[#04263b] transition hover:brightness-110"
            style={{
              background: "linear-gradient(135deg,#67e8f9,#22d3ee)",
              clipPath: "polygon(14px 0, 100% 0, calc(100% - 14px) 100%, 0 100%)",
            }}
            onClick={() => setTarget({ section: "overview", label: "لوحة التحكم والعمليات" })}>
            دخول البرنامج
          </button>
          <Logo light />
        </header>

        <div className="text-center">
          <h1 className="text-[23px] font-black leading-snug sm:text-4xl">
            <span className="text-cyan-300">نظام ERP متكامل</span>
            <span className="mt-1 block text-white">لإدارة الأسطول والعمليات اللوجستية</span>
          </h1>
          <p className="mx-auto mt-1.5 max-w-xl text-[13px] leading-snug text-slate-300 sm:mt-2 sm:text-sm">
            نظام شركة جلوبال للخدمات اللوجستية: المركبات والسائقون وأوامر النقل والتخليص الجمركي والمخزون والمحاسبة والتقارير، مع ربط تجريبي بهيئة الزكاة والضريبة والدخل (ZATCA) وGPS وPetroApp — اضغط أي وحدة للدخول لقسمها.
          </p>
        </div>

        <main className="mx-auto grid w-full max-w-3xl flex-1 grid-cols-3 items-center gap-x-1 gap-y-2 py-3 sm:gap-x-6 sm:gap-y-8 sm:py-7">
          {cells.map((m, i) => m === null ? (
            <div key={`center-${i}`} className="flex justify-center"><ErpCenter /></div>
          ) : (
            <button key={m.section} type="button" aria-label={`الدخول إلى ${m.ar}`}
              className="group flex flex-col items-center gap-1 rounded-3xl px-1 py-1 text-center transition hover:bg-white/5 focus:bg-white/5 sm:gap-1.5 sm:py-2"
              onClick={() => { setError(""); setTarget({ section: m.section, label: m.ar }); }}>
              <span className="transition group-hover:scale-110"><HexIcon color={m.color} icon={m.icon} size={46} /></span>
              <span dir="ltr" className="text-[13px] font-extrabold leading-tight text-white sm:text-lg">
                جلوبال <span style={{ color: m.color }}>{m.en}</span>
              </span>
              <span className="text-[11px] font-semibold leading-tight sm:text-sm" style={{ color: m.color }}>{m.ar}</span>
            </button>
          ))}
        </main>

        <footer className="pb-20 pt-1 text-center text-xs text-slate-400 sm:pb-6">
          دخول محمي بجلسة خادمية — البيانات التجريبية للعرض فقط
        </footer>
      </div>

      {target && (
        <div className="fixed inset-0 z-50 grid place-items-center p-4" role="dialog" aria-modal="true" aria-label="تسجيل الدخول">
          <button type="button" aria-label="إغلاق" className="absolute inset-0 bg-[#020d18]/75 backdrop-blur-sm" onClick={() => setTarget(null)} />
          <div className="fade-up relative w-full max-w-md rounded-3xl border border-cyan-300/25 p-7 shadow-2xl"
            style={{ background: "linear-gradient(165deg,#0a2e4d,#051c31)" }}>
            <button type="button" aria-label="إغلاق نافذة الدخول" onClick={() => setTarget(null)}
              className="absolute end-4 top-4 rounded-lg p-2 text-slate-300 hover:bg-white/10"><X size={18} /></button>
            <Logo light />
            <h2 className="mt-6 text-2xl font-black">تسجيل الدخول</h2>
            <p className="mt-1 text-sm text-slate-300">الدخول إلى: <span className="font-bold text-cyan-200">{target.label}</span>{needsSetup ? " — إنشاء أول حساب مدير (لمالك البرنامج، كلمة سر 10 أحرف على الأقل)" : ""}</p>
            <form className="mt-5 space-y-4" onSubmit={(e) => { e.preventDefault(); submit(); }}>
              <div>
                <label htmlFor="login-user" className="mb-1.5 block text-sm font-medium">البريد الإلكتروني / اسم المستخدم</label>
                <input id="login-user" aria-label="اسم المستخدم" value={user} autoComplete="username"
                  className="w-full rounded-xl border border-white/15 bg-white/5 px-3 py-2.5 text-sm text-white outline-none focus:border-cyan-300"
                  onChange={(e) => setUser(e.target.value)} />
              </div>
              <div>
                <label htmlFor="login-pass" className="mb-1.5 block text-sm font-medium">كلمة المرور</label>
                <div className="relative">
                  <input id="login-pass" aria-label="كلمة المرور" type={show ? "text" : "password"} value={pass} autoComplete="current-password"
                    className="w-full rounded-xl border border-white/15 bg-white/5 px-3 py-2.5 text-sm text-white outline-none focus:border-cyan-300"
                    onChange={(e) => setPass(e.target.value)} />
                  <button type="button" aria-label={show ? "إخفاء كلمة المرور" : "إظهار كلمة المرور"} onClick={() => setShow(!show)}
                    className="absolute top-1/2 -translate-y-1/2 rounded-lg p-2 text-slate-300" style={{ insetInlineEnd: 4 }}>
                    {show ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
              </div>
              {error && <p role="alert" className="rounded-xl bg-rose-500/15 px-3 py-2 text-sm font-medium text-rose-200">{error}</p>}
              <div className="flex items-center justify-between text-sm">
                <span className="text-slate-400">الجلسة تنتهي بعد 12 ساعة</span>
                <button type="button" className="font-medium text-cyan-300" onClick={() => toast("اطلب إعادة تعيين كلمة السر من مدير النظام")}>نسيت كلمة المرور؟</button>
              </div>
              <button type="submit" disabled={busy} className="w-full rounded-xl py-3 text-base font-black text-[#04263b] transition hover:brightness-110 disabled:opacity-60"
                style={{ background: "linear-gradient(135deg,#67e8f9,#22d3ee 55%,#14919b)" }}>
                {busy ? "جارٍ التحقق…" : needsSetup ? "إنشاء حساب المدير والدخول" : "دخول"}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

/* ---------------- Top navigation: new shape, new order ----------------
   الترتيب الجديد للشريط العلوي (مختلف فعلياً عن السابق):
   التقارير ← المالية (وفيها ZATCA) ← الأسطول والصيانة (وفيه GPS وPetroApp)
   ← لوحة التحكم في المنتصف ← العملاء والموارد ← العمليات ← الإدارة والمحتوى.
   All 44 sections stay reachable: 6 group dropdowns + dashboard + ⌘K search. */
const NAV_GROUPS = [
  { id: "reports", label: "التقارير والتحليل", en: "Reports & Analysis", color: "#f472b6", icon: Gauge,
    sections: ["rep-fuel", "rep-movement", "history", "rep-finance", "rep-aging", "rep-workshop", "rep-ban", "rep-custody"] },
  { id: "finance", label: "المالية", en: "Finance", color: "#4ade80", icon: WalletCards,
    sections: ["zatca", "settlements", "pricing", "import-expenses", "expenses", "corrections"] },
  { id: "fleet", label: "الأسطول والصيانة", en: "Fleet & Maintenance", color: "#38bdf8", icon: Container,
    sections: ["gps-link", "vehicles", "petroapp", "workshop", "drivers", "inventory", "documents", "carriers", "readiness", "commercial"] },
  { id: "resources", label: "العملاء والموارد", en: "Customers & Resources", color: "#2dd4bf", icon: MessagesSquare,
    sections: ["contact-requests", "customers", "roles", "org", "users"] },
  { id: "ops", label: "العمليات", en: "Operations", color: "#c084fc", icon: Route,
    sections: ["tracking", "orders", "routes", "assignments", "my-trips", "contracts", "customs"] },
  { id: "admin", label: "الإدارة والمحتوى", en: "Admin & Content", color: "#fbbf24", icon: Cog,
    sections: ["integrations", "audit-log", "ops-settings", "media-library", "file-review", "site-settings", "site-pages"] },
] as const;

const groupOf = (sectionId: string) => NAV_GROUPS.find((g) => (g.sections as readonly string[]).includes(sectionId));

function TopNav({ current, go, lang, openPalette }: { current: string; go: (id: string) => void; lang: LangCode; openPalette: () => void }) {
  const [openGroup, setOpenGroup] = useState<string | null>(null);
  const activeGroup = groupOf(current)?.id;
  const open = NAV_GROUPS.find((g) => g.id === openGroup);
  useEffect(() => { setOpenGroup(null); }, [current]);
  // لوحة التحكم في المنتصف، والمجموعات حولها بالترتيب الجديد
  const ribbon: ({ kind: "group"; group: (typeof NAV_GROUPS)[number] } | { kind: "home" })[] = [
    { kind: "group", group: NAV_GROUPS[0] },
    { kind: "group", group: NAV_GROUPS[1] },
    { kind: "group", group: NAV_GROUPS[2] },
    { kind: "home" },
    { kind: "group", group: NAV_GROUPS[3] },
    { kind: "group", group: NAV_GROUPS[4] },
    { kind: "group", group: NAV_GROUPS[5] },
  ];
  const tileCls = "relative flex flex-col items-center justify-center gap-0.5 px-1 py-2 text-[11px] font-bold transition lg:flex-row lg:gap-1.5 lg:px-2 lg:text-[13px]";
  const tileClip = "polygon(12px 0, 100% 0, calc(100% - 12px) 100%, 0 100%)";
  return (
    <div className="relative">
      <nav aria-label="مجموعات أقسام النظام" className="grid grid-cols-4 gap-1.5 px-3 pb-3 lg:grid-cols-7 lg:gap-2 lg:px-6">
        {ribbon.map((item) => {
          if (item.kind === "home") {
            const active = current === "overview";
            return (
              <button key="home" type="button" onClick={() => go("overview")}
                aria-current={active ? "page" : undefined} aria-label={t(lang, "dashboard")}
                className={tileCls}
                style={{
                  clipPath: tileClip,
                  background: active
                    ? "linear-gradient(160deg, rgba(103,232,249,.38), rgba(14,124,134,.35))"
                    : "linear-gradient(160deg, rgba(34,211,238,.16), rgba(255,255,255,.03))",
                  boxShadow: active ? "0 0 20px rgba(34,211,238,.4)" : undefined,
                  color: "#fff",
                }}>
                <HexIcon color="#22d3ee" icon={Gauge} size={32} />
                <span className="text-center leading-tight">{t(lang, "dashboard")}</span>
              </button>
            );
          }
          const g = item.group;
          const isActive = activeGroup === g.id;
          const isOpen = openGroup === g.id;
          return (
            <button key={g.id} type="button" aria-expanded={isOpen} aria-haspopup="true"
              aria-label={`أقسام ${g.label} (${g.sections.length})`}
              onClick={() => setOpenGroup(isOpen ? null : g.id)}
              className={tileCls}
              style={{
                clipPath: tileClip,
                background: isActive || isOpen
                  ? `linear-gradient(160deg, ${g.color}40, ${g.color}14)`
                  : "linear-gradient(160deg, rgba(255,255,255,.055), rgba(255,255,255,.015))",
                boxShadow: isActive || isOpen ? `0 0 18px ${g.color}38` : undefined,
                color: isActive || isOpen ? "#fff" : "var(--dim)",
              }}>
              <span className="absolute inset-x-4 top-0 h-[3px] rounded-full" style={{ background: g.color, boxShadow: `0 0 9px ${g.color}` }} aria-hidden="true" />
              <HexIcon color={g.color} icon={g.icon} size={32} />
              <span className="text-center leading-tight lg:truncate">{groupLabel(g.id, lang)}</span>
              <span className="hidden rounded-full px-1.5 text-[11px] font-black lg:inline" style={{ background: `${g.color}26`, color: g.color }}>
                {g.sections.length}
              </span>
              <ChevronDown size={14} className={`hidden shrink-0 transition lg:block ${isOpen ? "rotate-180" : ""}`} />
            </button>
          );
        })}
        <button type="button" onClick={openPalette} aria-label="بحث في كل الأقسام الـ44"
          className={`${tileCls} text-[var(--dim)] lg:hidden`}
          style={{ clipPath: tileClip, background: "linear-gradient(160deg, rgba(251,191,36,.16), rgba(255,255,255,.02))" }}>
          <HexIcon color="#fbbf24" icon={Radar} size={32} />
          <span className="text-center leading-tight">{t(lang, "search")}</span>
        </button>
      </nav>
      {open && (
        <>
          <button type="button" aria-label="إغلاق قائمة الأقسام" className="fixed inset-0 z-30 cursor-default"
            onClick={() => setOpenGroup(null)} />
          <div className="fade-up absolute inset-x-3 top-full z-40 erp-card rounded-3xl p-4 shadow-2xl lg:inset-x-6"
            role="menu" aria-label={`أقسام ${open.label}`}
            style={{ borderColor: `${open.color}55`, boxShadow: `0 24px 50px rgba(0,0,0,.5), 0 0 28px ${open.color}26` }}>
            <div className="flex items-center justify-between px-1 pb-3">
              <p className="flex items-center gap-2 font-black text-white">
                <HexIcon color={open.color} icon={open.icon} size={34} />
                {groupLabel(open.id, lang)}
                <span className="text-xs font-semibold text-[var(--dim)]">{open.sections.length} {t(lang, "sections")}</span>
              </p>
              <button type="button" aria-label="إغلاق" className="rounded-lg p-2 text-[var(--dim)] hover:bg-white/10"
                onClick={() => setOpenGroup(null)}>
                <X size={17} />
              </button>
            </div>
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
              {open.sections.map((id) => {
                const def = sectionById(id);
                const active = current === id;
                return (
                  <button key={id} type="button" role="menuitem" onClick={() => go(id)}
                    aria-current={active ? "page" : undefined}
                    className="erp-card-inner flex items-start gap-3 rounded-2xl px-3 py-3 text-start transition hover:border-cyan-300/50"
                    style={active ? { outline: `2px solid ${open.color}`, boxShadow: `0 0 18px ${open.color}33` } : undefined}>
                    <HexIcon color={sectionColor(id)} icon={icon(def.icon)} size={40} />
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-bold text-white">{sectionTitle(def, lang)}</span>
                      <span className="mt-0.5 line-clamp-2 block text-xs leading-snug text-[var(--dim)]">{def.desc}</span>
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </>
      )}
    </div>
  );
}

/* Mobile bottom dock: the five everyday destinations within thumb reach. */
function MobileDock({ current, go, openPalette, lang }: {
  current: string; go: (id: string) => void; openPalette: () => void; lang: LangCode;
}) {
  const items = [
    { id: "vehicles", label: t(lang, "fleetShort"), icon: Container, color: "#38bdf8" },
    { id: "tracking", label: t(lang, "tracking"), icon: Satellite, color: "#2dd4bf" },
    { id: "overview", label: t(lang, "dashboard"), icon: Gauge, color: "#22d3ee" },
    { id: "orders", label: t(lang, "orders"), icon: Route, color: "#c084fc" },
  ] as const;
  return (
    <nav aria-label="تنقل سريع" className="fixed inset-x-0 bottom-0 z-40 border-t border-[rgba(103,232,249,.25)] pb-safe lg:hidden"
      style={{ background: "rgba(4,24,43,.94)", backdropFilter: "blur(10px)", boxShadow: "0 -12px 30px rgba(0,0,0,.4)" }}>
      <div className="grid grid-cols-5">
        {items.map((it) => {
          const active = current === it.id;
          return (
            <button key={it.id} type="button" onClick={() => go(it.id)}
              aria-current={active ? "page" : undefined} aria-label={it.label}
              className="flex flex-col items-center gap-0.5 py-2 text-[11px] font-bold"
              style={{ color: active ? it.color : "var(--dim)" }}>
              <HexIcon color={active ? it.color : "#5b7d96"} icon={it.icon} size={30} />
              {it.label}
            </button>
          );
        })}
        <button type="button" onClick={openPalette} aria-label="بحث في كل الأقسام"
          className="flex flex-col items-center gap-0.5 py-2 text-[11px] font-bold text-[var(--dim)]">
          <HexIcon color="#fbbf24" icon={Radar} size={30} />
          {t(lang, "search")}
        </button>
      </div>
    </nav>
  );
}

/* ---------------- Command palette ---------------- */
function Palette({ close, go, lang }: { close: () => void; go: (id: string) => void; lang: LangCode }) {
  const [q, setQ] = useState("");
  const [idx, setIdx] = useState(0);
  const norm = (t: string) => t.replace(/[ً-ٰٟ]/g, "").replaceAll("إ", "ا").replaceAll("أ", "ا").replaceAll("ة", "ه");
  const results = useMemo(() => {
    const order = [
      ...NAV_GROUPS.slice(0, 3).flatMap((g) => [...g.sections]),
      "overview",
      ...NAV_GROUPS.slice(3).flatMap((g) => [...g.sections]),
    ];
    return SECTIONS.filter((s) =>
      !q.trim() || norm(s.title).includes(norm(q.trim())) || s.en.toLowerCase().includes(q.trim().toLowerCase()) || norm(s.desc).includes(norm(q.trim())))
      .sort((x, y) => order.indexOf(x.id) - order.indexOf(y.id));
  }, [q]);
  useEffect(() => { setIdx(0); }, [q]);
  const groups = useMemo(() => {
    const map = new Map<string, SectionDef[]>();
    for (const s of results) { const g = groupOf(s.id) ? groupLabel(groupOf(s.id)!.id, lang) : t(lang, "dashboard"); map.set(g, [...(map.get(g) ?? []), s]); }
    return [...map.entries()];
  }, [results]);
  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center bg-slate-900/50 p-4 pt-[8vh]" role="dialog" aria-modal="true" aria-label="بحث الأقسام">
      <button type="button" aria-label="إغلاق البحث" className="absolute inset-0" onClick={close} />
      <div className="fade-up relative w-full max-w-xl overflow-hidden erp-card rounded-3xl shadow-2xl">
        <div className="flex items-center gap-3 border-b border-[var(--border)] px-5 py-4">
          <Search size={20} className="text-[var(--accent)]" />
          <input autoFocus aria-label="ابحث عن قسم أو صفحة" placeholder="ابحث عن قسم أو صفحة…"
            className="flex-1 bg-transparent text-base outline-none" value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "ArrowDown") { e.preventDefault(); setIdx(Math.min(idx + 1, results.length - 1)); }
              if (e.key === "ArrowUp") { e.preventDefault(); setIdx(Math.max(idx - 1, 0)); }
              if (e.key === "Enter" && results[idx]) { go(results[idx].id); close(); }
              if (e.key === "Escape") close();
            }} />
          <span className="ltr rounded-md bg-[var(--surface2)] px-2 py-1 text-[11px] font-bold text-[var(--dim)]">ESC</span>
        </div>
        <div className="scroll-thin max-h-[55vh] overflow-y-auto p-3">
          {groups.length === 0 && <p className="p-6 text-center text-sm text-[var(--dim)]">لا توجد نتائج مطابقة</p>}
          {groups.map(([group, items]) => (
            <div key={group} className="mb-2">
              <p className="px-3 py-1.5 text-xs font-bold text-[var(--gold)]">{group}</p>
              {items.map((s) => {
                const Icon = icon(s.icon);
                const flatIdx = results.indexOf(s);
                return (
                  <button key={s.id} type="button"
                    onClick={() => { go(s.id); close(); }}
                    onMouseEnter={() => setIdx(flatIdx)}
                    className="flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-start"
                    style={flatIdx === idx ? { background: "rgba(34,211,238,.12)", boxShadow: "inset 0 0 0 1px rgba(103,232,249,.35)" } : undefined}>
                    <HexIcon color={sectionColor(s.id)} icon={Icon} size={36} />
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-semibold text-[var(--navy)]">{sectionTitle(s, lang)}</span>
                      <span className="block truncate text-xs text-[var(--dim)]">{s.desc}</span>
                    </span>
                  </button>
                );
              })}
            </div>
          ))}
        </div>
        <div className="flex gap-4 border-t border-[var(--border)] px-5 py-3 text-xs text-[var(--dim)]">
          <span>↑↓ للتنقل</span><span>Enter للفتح</span><span>Esc للإغلاق</span>
          <span className="ms-auto">{results.length} وجهة</span>
        </div>
      </div>
    </div>
  );
}

/* ---------------- Record drawer (create / edit / view) ---------------- */
type DrawerState = { mode: "new" | "edit" | "view"; record?: Rec; preset?: Record<string, string> } | null;

function RecordDrawer({ def, state, close, toast }: {
  def: SectionDef; state: NonNullable<DrawerState>; close: () => void; toast: (m: string) => void;
}) {
  const qc = useQueryClient();
  const auth = useAuth();
  const [fields, setFields] = useState<Record<string, string>>(() => ({
    ...Object.fromEntries(def.columns.filter((c) => c.options?.length).map((c) => [c.key, c.options![0]!])),
    ...(state.record?.fields ?? {}), ...(state.preset ?? {}),
    ...(def.statuses.length && !state.record?.fields.status ? { status: def.statuses[0]! } : {}),
  }));
  const [error, setError] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(false);
  const save = useMutation({
    mutationFn: () => api.saveRecord({ token: auth.token, id: state.record?.id, section: def.id, fields }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["records"] });
      toast(state.mode === "new" ? "تمت الإضافة بنجاح" : "تم حفظ التعديلات");
      close();
    },
    onError: (e) => setError(e instanceof Error ? e.message : "تعذّر الحفظ"),
  });
  const del = useMutation({
    mutationFn: () => api.deleteRecord({ token: auth.token, id: state.record!.id }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["records"] }); toast("تم الحذف نهائياً"); close(); },
    onError: (e) => setError(e instanceof Error ? e.message : "تعذّر الحذف"),
  });
  const firstCol = def.columns[0];
  const submit = () => {
    if (firstCol && !(fields[firstCol.key] ?? "").trim()) {
      setError(`حقل «${firstCol.label}» مطلوب`);
      return;
    }
    save.mutate();
  };
  const title = state.mode === "new" ? (def.addLabel ?? "إضافة جديدة")
    : state.mode === "edit" ? `تعديل — ${state.record?.title ?? ""}` : (state.record?.title || def.title);
  return (
    <div className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-label={title}>
      <button type="button" aria-label="إغلاق" className="absolute inset-0 bg-slate-900/50" onClick={close} />
      <aside className="fade-up absolute inset-y-0 end-0 flex w-full max-w-md flex-col erp-card shadow-2xl">
        <div className="flex items-center justify-between border-b border-[rgba(103,232,249,.2)] px-5 py-4">
          <div className="flex items-center gap-3">
            <HexIcon color={sectionColor(def.id)} icon={icon(def.icon)} size={44} />
            <div>
              <p className="eyebrow" style={{ color: sectionColor(def.id) }}>{def.eyebrow}</p>
              <h2 className="text-lg font-bold text-[var(--navy)]">{title}</h2>
            </div>
          </div>
          <button type="button" aria-label="إغلاق الدرج" className="rounded-xl p-2 hover:bg-[var(--surface2)]" onClick={close}>
            <X size={20} />
          </button>
        </div>
        <div className="scroll-thin flex-1 overflow-y-auto px-5 py-4">
          {state.mode === "view" ? (
            <dl className="space-y-3">
              {def.columns.map((c) => (
                <div key={c.key} className="erp-card-inner flex items-start justify-between gap-4 rounded-2xl px-4 py-3">
                  <dt className="text-sm text-[var(--dim)]">{c.label}</dt>
                  <dd className="text-start text-sm font-semibold text-[var(--navy)]">
                    {c.key === "status" ? <Pill status={fields.status ?? ""} /> : (fields[c.key] || "—")}
                  </dd>
                </div>
              ))}
              {fields.notes && <p className="rounded-2xl bg-[var(--gold-soft)] px-4 py-3 text-sm">{fields.notes}</p>}
            </dl>
          ) : (
            <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); submit(); }}>
              {def.tabs && (
                <div>
                  <label htmlFor="f-tab" className="mb-1.5 block text-sm font-medium">التبويب</label>
                  <select id="f-tab" aria-label="التبويب" className={inputCls} value={fields.tab ?? def.tabs[0]}
                    onChange={(e) => setFields({ ...fields, tab: e.target.value })}>
                    {def.tabs.map((t) => <option key={t} value={t}>{t}</option>)}
                  </select>
                </div>
              )}
              {def.columns.map((c) => (
                <div key={c.key}>
                  <label htmlFor={`f-${c.key}`} className="mb-1.5 block text-sm font-medium">
                    {c.label}{c === firstCol ? " *" : ""}
                  </label>
                  {c.key === "status" && def.statuses.length ? (
                    <select id={`f-${c.key}`} aria-label={c.label} className={inputCls} value={fields.status ?? def.statuses[0]}
                      onChange={(e) => setFields({ ...fields, status: e.target.value })}>
                      {def.statuses.map((s) => <option key={s} value={s}>{s}</option>)}
                    </select>
                  ) : c.options?.length ? (
                    <select id={`f-${c.key}`} aria-label={c.label} className={inputCls}
                      value={c.options.includes(fields[c.key] ?? "") ? fields[c.key] : c.options[0]}
                      onChange={(e) => setFields({ ...fields, [c.key]: e.target.value })}>
                      {c.options.map((o) => <option key={o} value={o}>{o}</option>)}
                    </select>
                  ) : c.key === "notes" || c.key === "message" || c.key === "statement" ? (
                    <textarea id={`f-${c.key}`} aria-label={c.label} rows={3} className={inputCls}
                      placeholder={c.placeholder}
                      value={fields[c.key] ?? ""} onChange={(e) => setFields({ ...fields, [c.key]: e.target.value })} />
                  ) : (
                    <input id={`f-${c.key}`} aria-label={c.label} className={inputCls} placeholder={c.placeholder}
                      value={fields[c.key] ?? ""} onChange={(e) => setFields({ ...fields, [c.key]: e.target.value })} />
                  )}
                </div>
              ))}
              {error && <p role="alert" className="rounded-xl px-3 py-2 text-sm font-medium" style={{ background: "var(--rose-soft)", color: "var(--rose)" }}>{error}</p>}
            </form>
          )}
        </div>
        <div className="flex items-center gap-2 border-t border-[var(--border)] px-5 py-4 pb-safe">
          {state.mode !== "view" ? (
            <>
              <button type="button" className={`${btnPrimary} flex-1 justify-center`}
                disabled={save.isPending} onClick={submit}>
                <Check size={17} /> {save.isPending ? "جارٍ الحفظ…" : "حفظ"}
              </button>
              <button type="button" className={btnGhost} onClick={close}>إلغاء</button>
            </>
          ) : (
            <>
              {!def.readonly && state.record && (
                <DrawerEditButton def={def} record={state.record} close={close} toast={toast} />
              )}
              <button type="button" className={`${btnGhost} flex-1 justify-center`} onClick={close}>إغلاق</button>
            </>
          )}
          {state.record && !def.readonly && (
            confirmDelete ? (
              <button type="button" className="rounded-xl px-3 py-2 text-sm font-bold text-white" style={{ background: "#be123c" }}
                disabled={del.isPending} onClick={() => del.mutate()}>
                تأكيد الحذف
              </button>
            ) : (
              <button type="button" aria-label="حذف السجل" className="rounded-xl p-2.5 hover:bg-[var(--rose-soft)]"
                style={{ color: "var(--rose)" }} onClick={() => setConfirmDelete(true)}>
                <Trash2 size={18} />
              </button>
            )
          )}
        </div>
      </aside>
    </div>
  );
}

// Edit from view mode: re-open drawer in edit mode via a tiny event bridge.
function DrawerEditButton({ def, record, close, toast }: { def: SectionDef; record: Rec; close: () => void; toast: (m: string) => void }) {
  const [editing, setEditing] = useState(false);
  if (editing) return <RecordDrawer def={def} state={{ mode: "edit", record }} close={close} toast={toast} />;
  return (
    <button type="button" className={`${btnPrimary} flex-1 justify-center`}
      onClick={() => setEditing(true)}>
      <Pencil size={16} /> تعديل
    </button>
  );
}

/* ---------------- Generic table / cards / upload page ---------------- */
const PAGE_SIZE = 8;

function downloadCsv(name: string, rows: string[][]) {
  const cell = (c: string) => {
    let v = String(c);
    if (/^[=+\-@\t\r]/.test(v.trimStart())) v = "'" + v; // Formula Injection guard
    return `"${v.replaceAll('"', '""')}"`;
  };
  const csv = "﻿" + rows.map((r) => r.map(cell).join(",")).join("\n");
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url; a.download = name; a.click();
  URL.revokeObjectURL(url);
}

/* H-04: real stored files — base64 upload/download through server actions. */
async function fileToBase64(file: File): Promise<string> {
  const buf = new Uint8Array(await file.arrayBuffer());
  let bin = "";
  for (let i = 0; i < buf.length; i += 0x8000) {
    bin += String.fromCharCode(...buf.subarray(i, i + 0x8000));
  }
  return btoa(bin);
}
function todayRiyadh(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Riyadh" }).format(new Date());
}
async function downloadStoredFile(token: string, fileId: string, toast: (m: string) => void) {
  try {
    const f = await api.getFile({ token, fileId });
    const bytes = Uint8Array.from(atob(f.dataBase64), (c) => c.charCodeAt(0));
    const url = URL.createObjectURL(new Blob([bytes], { type: f.mime }));
    const a = document.createElement("a");
    a.href = url; a.download = f.name; a.click();
    URL.revokeObjectURL(url);
    toast(`تم تنزيل ${f.name}`);
  } catch { toast("تعذّر تنزيل الملف"); }
}

function TablePage({ def, records, toast, extra }: {
  def: SectionDef; records: Rec[]; toast: (m: string) => void; extra?: ReactNode;
}) {
  const qc = useQueryClient();
  const auth = useAuth();
  const [q, setQ] = useState("");
  const [statusF, setStatusF] = useState("الكل");
  const [typeF, setTypeF] = useState("الكل");
  const [tab, setTab] = useState(def.tabs?.[0] ?? "");
  const [showArchived, setShowArchived] = useState(false);
  const [page, setPage] = useState(1);
  const [drawer, setDrawer] = useState<DrawerState>(null);
  const [qr, setQr] = useState<Rec | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const mine = records.filter((r) => r.section === def.id);
  const active = mine.filter((r) => !r.archived);
  const filtered = mine.filter((r) => {
    if (showArchived !== r.archived) return false;
    // فلتر نوع الصيانة يبحث في كل التبويبات حتى لا يختفي سجل موجود في تبويب آخر
    if (def.tabs && tab !== "الكل" && typeF === "الكل" && (r.fields.tab ?? def.tabs[0]) !== tab) return false;
    if (statusF !== "الكل" && r.status !== statusF) return false;
    if (typeF !== "الكل" && r.fields.type !== typeF) return false;
    if (q.trim()) {
      const hay = Object.values(r.fields).join(" ") + r.code + r.title;
      if (!hay.includes(q.trim())) return false;
    }
    return true;
  });
  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const pageRows = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  useEffect(() => { setPage(1); }, [q, statusF, typeF, tab, showArchived]);

  const archive = useMutation({
    mutationFn: (r: Rec) => api.setArchived({ token: auth.token, id: r.id, archived: !r.archived }),
    onSuccess: (_d, r) => {
      qc.invalidateQueries({ queryKey: ["records"] });
      toast(r.archived ? "تمت استعادة السجل" : "تمت أرشفة السجل");
    },
    onError: () => toast("تعذّر تنفيذ الإجراء"),
  });
  const quickStatus = useMutation({
    mutationFn: (v: { r: Rec; status: string }) =>
      api.saveRecord({ token: auth.token, id: v.r.id, section: def.id, fields: { ...v.r.fields, status: v.status } }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["records"] }); toast("تم تحديث الحالة"); },
    onError: () => toast("تعذّر تحديث الحالة"),
  });

  const onUpload = async (file: File) => {
    let rowsCount = "—";
    try {
      const text = await file.text();
      rowsCount = String(Math.max(0, text.split("\n").filter((l) => l.trim()).length - 1));
    } catch { /* binary file */ }
    const fields: Record<string, string> = def.id === "import-expenses"
      ? { file: file.name, rows: rowsCount, result: `${rowsCount} / 0`, status: "مكتمل", date: todayRiyadh() }
      : { file: file.name, type: "ملف أعمال", uploadedBy: auth.user.username, status: "قيد المراجعة", rows: rowsCount };
    try {
      await api.uploadFile({
        token: auth.token, section: def.id, name: file.name,
        mime: file.type || "text/csv", dataBase64: await fileToBase64(file), fields,
      });
      qc.invalidateQueries({ queryKey: ["records"] });
      toast(`تم رفع ${file.name} وحفظه بنجاح`);
    } catch (e) {
      toast(e instanceof Error ? e.message : "تعذّر رفع الملف");
    }
  };

  return (
    <div className="space-y-4">
      {extra}
      {/* شريط الأدوات أولاً: بحث وفلاتر وإضافة قبل أي كروت */}
      <div className="erp-card rounded-3xl p-4 shadow-sm">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative min-w-52 flex-1">
            <Search size={17} className="absolute top-1/2 -translate-y-1/2 text-[var(--dim)]" style={{ insetInlineStart: 12 }} />
            <input aria-label={`بحث في ${def.title}`} placeholder="بحث…" value={q} onChange={(e) => setQ(e.target.value)}
              className="w-full rounded-xl border border-[rgba(103,232,249,.25)] bg-[rgba(3,22,39,.65)] py-2 pe-3 ps-10 text-sm text-white outline-none focus:border-[var(--accent)]" />
          </div>
          {def.statuses.length > 0 && (
            <label className="flex items-center gap-2 text-sm text-[var(--dim)]">
              <SlidersHorizontal size={16} /> الفلاتر
              <select aria-label="فلتر الحالة" className="rounded-xl border border-[rgba(103,232,249,.25)] bg-[rgba(3,22,39,.65)] px-3 py-2 text-sm text-[var(--text)]"
                value={statusF} onChange={(e) => setStatusF(e.target.value)}>
                <option value="الكل">كل الحالات</option>
                {def.statuses.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </label>
          )}
          {def.id === "workshop" && (
            <label className="flex items-center gap-2 text-sm text-[var(--dim)]">
              نوع الصيانة
              <select aria-label="فلتر نوع الصيانة" className="rounded-xl border border-[rgba(251,146,60,.45)] bg-[rgba(3,22,39,.65)] px-3 py-2 text-sm font-semibold text-[var(--text)]"
                value={typeF} onChange={(e) => setTypeF(e.target.value)}>
                <option value="الكل">كل أنواع الصيانة</option>
                {MAINTENANCE_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
            </label>
          )}
          <label className="flex cursor-pointer items-center gap-2 text-sm">
            <input type="checkbox" aria-label="عرض المؤرشف" checked={showArchived} onChange={(e) => setShowArchived(e.target.checked)}
              className="h-4 w-4 accent-[#22d3ee]" />
            عرض المؤرشف
          </label>
          <span className="rounded-full bg-cyan-300/10 px-2.5 py-1 text-xs font-bold text-cyan-200">{filtered.length} سجل</span>
          <button type="button" className={btnGhost} aria-label="تصدير CSV"
            onClick={() => {
              downloadCsv(`${def.id}.csv`, [def.columns.map((c) => c.label),
                ...filtered.map((r) => def.columns.map((c) => r.fields[c.key] ?? ""))]);
              toast("تم تصدير الملف");
            }}>
            <Download size={16} /> تصدير
          </button>
          {!def.readonly && def.kind !== "upload" && (
            <button type="button" className={btnPrimary}
              onClick={() => setDrawer({ mode: "new", preset: def.tabs ? { tab } : undefined })}>
              <Plus size={17} /> {def.addLabel ?? "إضافة"}
            </button>
          )}
        </div>

      </div>

      {def.tabs && (
        <div className="erp-card flex flex-wrap gap-1 rounded-2xl p-1.5" role="tablist" aria-label="تبويبات القسم">
          {def.tabs.map((t) => (
            <button key={t} type="button" role="tab" aria-selected={tab === t} onClick={() => setTab(t)}
              className="flex-1 rounded-xl px-4 py-2 text-sm font-semibold transition"
              style={tab === t
                ? { background: "linear-gradient(135deg,#67e8f9,#22d3ee)", color: "#04263b", boxShadow: "0 0 16px rgba(34,211,238,.4)" }
                : { background: "rgba(255,255,255,.04)", color: "var(--dim)", border: "1px solid rgba(103,232,249,.25)" }}>
              {t}
            </button>
          ))}
        </div>
      )}

      {def.id === "workshop" && (
        <section className="erp-card rounded-3xl p-4" aria-label="أنواع الصيانة">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3">
            <h2 className="flex items-center gap-2 font-black text-white">
              <HexIcon color="#fb923c" icon={Wrench} size={34} /> أنواع الصيانة
            </h2>
            <button type="button" aria-pressed={typeF === "الكل"} onClick={() => setTypeF("الكل")}
              className="rounded-full px-3 py-1.5 text-xs font-bold"
              style={typeF === "الكل"
                ? { background: "linear-gradient(135deg,#fdba74,#fb923c)", color: "#431407" }
                : { background: "rgba(255,255,255,.06)", color: "var(--dim)", border: "1px solid rgba(251,146,60,.4)" }}>
              كل الأنواع ({active.length})
            </button>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {MAINTENANCE_TYPES.map((t, ti) => {
              const n = active.filter((r) => r.fields.type === t).length;
              const selected = typeF === t;
              const color = ERP_PALETTE[ti % ERP_PALETTE.length] ?? "#fb923c";
              return (
                <button key={t} type="button" aria-pressed={selected} aria-label={`تصفية صيانة: ${t}`}
                  onClick={() => setTypeF(selected ? "الكل" : t)}
                  className="rounded-full px-3 py-1.5 text-xs font-bold transition hover:brightness-125"
                  style={selected
                    ? { background: color, color: "#04182b", boxShadow: `0 0 14px ${color}66` }
                    : { background: `${color}1a`, color, border: `1px solid ${color}55` }}>
                  {t} · {n}
                </button>
              );
            })}
          </div>
        </section>
      )}

      {def.kpis && (
        <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
          {def.kpis.map((k, ki) => {
            const n = k.status ? active.filter((r) => r.status === k.status).length : active.length;
            const selected = (k.status ?? "الكل") === statusF;
            const color = ERP_PALETTE[(ki + 1) % ERP_PALETTE.length] ?? "#22d3ee";
            return (
              <button key={k.label} type="button" aria-label={`تصفية: ${k.label}`}
                onClick={() => setStatusF(k.status ?? "الكل")}
                className="erp-card rounded-3xl p-4 text-start transition hover:brightness-110"
                style={selected
                  ? { outline: `2px solid ${color}`, boxShadow: `0 0 22px ${color}44` }
                  : { borderTop: `3px solid ${color}` }}>
                <div className="flex items-center justify-between gap-2">
                  <div className="text-3xl font-black text-white">{n}</div>
                  <HexIcon color={color} icon={icon(def.icon)} size={40} />
                </div>
                <div className="mt-1 text-sm font-semibold" style={{ color }}>{k.label}</div>
              </button>
            );
          })}
        </div>
      )}

      {(def.kind === "upload" || tab === "الاستيراد الجماعي") && (
        <div className="erp-card erp-upload rounded-3xl p-6 text-center">
          <Upload size={30} className="mx-auto text-[var(--accent)]" />
          <p className="mt-2 font-semibold text-[var(--navy)]">اسحب ملف Excel أو CSV هنا أو اختره من جهازك</p>
          <p className="mt-1 text-sm text-[var(--dim)]">يتم التحقق من الصفوف وعرض الناجح والفاشل بعد الرفع</p>
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            <button type="button" className={btnPrimary}
              onClick={() => fileRef.current?.click()}>
              <Upload size={16} /> رفع ملف
            </button>
            <button type="button" className={btnGhost}
              onClick={() => downloadCsv(`${def.id}-template.csv`, [def.columns.map((c) => c.label)])}>
              <Download size={16} /> تنزيل القالب
            </button>
          </div>
          <input ref={fileRef} type="file" accept=".csv,.xlsx,.xls,.pdf" className="hidden" aria-label="اختيار ملف للرفع"
            onChange={(e) => { const f = e.target.files?.[0]; if (f) void onUpload(f); e.target.value = ""; }} />
        </div>
      )}

      <div className="erp-card rounded-3xl p-4 shadow-sm">
        {def.kind === "cards" ? (
          pageRows.length === 0 ? <EmptyState def={def} onAdd={() => setDrawer({ mode: "new" })} /> : (
            <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {pageRows.map((r) => (
                <article key={r.id} className="erp-card-inner rounded-3xl p-4 transition hover:border-cyan-300/40">
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-3">
                      <div className="hex-clip grid h-[52px] w-12 shrink-0 place-items-center text-lg font-bold text-white"
                        style={{ background: "linear-gradient(150deg,#2dd4bf,#0e7c86 55%,#7c3aed)", filter: "drop-shadow(0 0 8px rgba(45,212,191,.45))" }}>
                        {(r.fields.nameAr ?? r.title).slice(0, 1)}
                      </div>
                      <div>
                        <h3 className="font-bold text-[var(--navy)]">{r.fields.nameAr ?? r.title}</h3>
                        <p className="ltr text-start text-xs text-[var(--dim)]">{r.code}</p>
                      </div>
                    </div>
                    <Pill status={r.status} />
                  </div>
                  <dl className="mt-3 space-y-1 text-sm text-[var(--dim)]">
                    <div className="flex justify-between"><dt>الهاتف</dt><dd className="ltr font-medium text-[var(--text)]">{r.fields.phone}</dd></div>
                    <div className="flex justify-between"><dt>المدينة</dt><dd className="font-medium text-[var(--text)]">{r.fields.city}</dd></div>
                  </dl>
                  <div className="mt-4 flex gap-2">
                    <button type="button" className={`${btnPrimary} flex-1 justify-center`}
                      onClick={() => setDrawer({ mode: "view", record: r })}>
                      فتح الملف
                    </button>
                    <button type="button" aria-label={r.archived ? "استعادة" : "أرشفة"} className={btnGhost}
                      onClick={() => archive.mutate(r)}>
                      {r.archived ? <ArchiveRestore size={16} /> : <Archive size={16} />}
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )
        ) : (
          <div className="scroll-thin mt-4 overflow-x-auto">
            <table className="w-full min-w-[640px] text-sm">
              <thead>
                <tr className="border-b border-[var(--border)] text-start">
                  {def.columns.map((c) => (
                    <th key={c.key} className="sticky top-0 bg-[var(--surface)] px-3 py-2.5 text-start font-semibold text-[var(--dim)]">{c.label}</th>
                  ))}
                  <th className="px-3 py-2.5 text-start font-semibold text-[var(--dim)]">إجراءات</th>
                </tr>
              </thead>
              <tbody>
                {pageRows.map((r) => (
                  <tr key={r.id} className="border-b border-[var(--border)]/60 transition hover:bg-[var(--surface2)]">
                    {def.columns.map((c) => (
                      <td key={c.key} className="px-3 py-2.5">
                        {c.key === "status" ? <Pill status={r.fields.status ?? ""} />
                          : c.key === "type" && def.id === "workshop" ? (
                            <span className="inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-bold"
                              style={{ background: "rgba(251,146,60,.16)", color: "#fdba74", border: "1px solid rgba(251,146,60,.45)" }}>
                              {r.fields.type || "—"}
                            </span>
                          ) : c.key === "statement" ? (
                            <span className="block max-w-[240px] truncate text-[var(--dim)]" title={r.fields.statement || ""}>
                              {r.fields.statement || "—"}
                            </span>
                          ) : <span className={c.key === "code" || c.key === "ref" ? "ltr font-semibold text-[var(--navy)]" : ""}>{r.fields[c.key] || "—"}</span>}
                      </td>
                    ))}
                    <td className="px-3 py-2.5">
                      <div className="flex items-center gap-1">
                        <button type="button" aria-label={`فتح ${r.title}`} className="rounded-lg p-2 hover:bg-[var(--accent-soft)]"
                          onClick={() => setDrawer({ mode: "view", record: r })}>
                          <Eye size={16} className="text-[var(--accent)]" />
                        </button>
                        {!def.readonly && (
                          <button type="button" aria-label={`تعديل ${r.title}`} className="rounded-lg p-2 hover:bg-[var(--surface2)]"
                            onClick={() => setDrawer({ mode: "edit", record: r })}>
                            <Pencil size={16} className="text-[var(--dim)]" />
                          </button>
                        )}
                        {def.id === "vehicles" && (
                          <button type="button" aria-label={`رمز QR ${r.title}`} className="rounded-lg p-2 hover:bg-[var(--surface2)]"
                            onClick={() => setQr(r)}>
                            <QrCode size={16} className="text-[var(--dim)]" />
                          </button>
                        )}
                        {def.id === "expenses" && r.status === "قيد المراجعة" && (
                          <>
                            <button type="button" aria-label="اعتماد" className="rounded-lg px-2 py-1.5 text-xs font-bold"
                              style={{ background: "var(--green-soft)", color: "var(--green)" }}
                              onClick={() => quickStatus.mutate({ r, status: "معتمد" })}>اعتماد</button>
                            <button type="button" aria-label="رفض" className="rounded-lg px-2 py-1.5 text-xs font-bold"
                              style={{ background: "var(--rose-soft)", color: "var(--rose)" }}
                              onClick={() => quickStatus.mutate({ r, status: "مرفوض" })}>رفض</button>
                          </>
                        )}
                        {def.id === "corrections" && r.status === "مستحق" && (
                          <button type="button" aria-label="سداد" className="rounded-lg px-2 py-1.5 text-xs font-bold"
                            style={{ background: "var(--green-soft)", color: "var(--green)" }}
                            onClick={() => quickStatus.mutate({ r, status: "تم السداد" })}>سداد</button>
                        )}
                        {def.id === "contact-requests" && r.status === "جديد" && (
                          <button type="button" aria-label="رد" className="rounded-lg px-2 py-1.5 text-xs font-bold"
                            style={{ background: "var(--accent-soft)", color: "var(--accent)" }}
                            onClick={() => quickStatus.mutate({ r, status: "تم الرد" })}>رد</button>
                        )}
                        {def.id === "documents" && (
                          <button type="button" aria-label={`تنزيل ${r.title}`} className="rounded-lg p-2 hover:bg-[var(--surface2)]"
                            onClick={() => downloadCsv(`${r.title}.txt`, [[r.title], [`النوع: ${r.fields.type}`], [`مرتبط بـ: ${r.fields.linked}`], [`الانتهاء: ${r.fields.expiry}`]])}>
                            <Download size={16} className="text-[var(--dim)]" />
                          </button>
                        )}
                        {r.fields.fileId && (
                          <button type="button" aria-label={`تنزيل الملف ${r.fields.fileName ?? r.title}`}
                            className="rounded-lg p-2 hover:bg-[var(--surface2)]"
                            onClick={() => void downloadStoredFile(auth.token, r.fields.fileId!, toast)}>
                            <Download size={16} className="text-[var(--accent)]" />
                          </button>
                        )}
                        {!def.readonly && (
                          <button type="button" aria-label={r.archived ? `استعادة ${r.title}` : `أرشفة ${r.title}`}
                            className="rounded-lg p-2 hover:bg-[var(--surface2)]" onClick={() => archive.mutate(r)}>
                            {r.archived ? <ArchiveRestore size={16} className="text-[var(--accent)]" /> : <Archive size={16} className="text-[var(--dim)]" />}
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {pageRows.length === 0 && <EmptyState def={def} onAdd={def.readonly ? undefined : () => setDrawer({ mode: "new" })} />}
          </div>
        )}

        <div className="mt-4 flex items-center justify-between text-sm text-[var(--dim)]">
          <span>الصفحة {page} من {pages} · {filtered.length} عنصر في الصفحة</span>
          <div className="flex gap-2">
            <button type="button" className={btnGhost} disabled={page <= 1} onClick={() => setPage(page - 1)}>السابق</button>
            <button type="button" className={btnGhost} disabled={page >= pages} onClick={() => setPage(page + 1)}>التالي</button>
          </div>
        </div>
      </div>

      {drawer && <RecordDrawer def={def} state={drawer} close={() => setDrawer(null)} toast={toast} />}
      {qr && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-slate-900/50 p-4" role="dialog" aria-modal="true" aria-label="رمز المركبة">
          <div className="fade-up w-full max-w-xs erp-card rounded-3xl p-6 text-center shadow-2xl">
            <h3 className="font-bold text-[var(--navy)]">{qr.title}</h3>
            <div className="mx-auto mt-4 grid w-40 grid-cols-10 gap-0.5 rounded-xl bg-white p-2" aria-hidden="true">
              {Array.from({ length: 100 }, (_, i) => (
                <span key={i} className="aspect-square rounded-[2px]"
                  style={{ background: ((i * 37 + qr.id * 13) % 5) < 2 ? "#0b2a4a" : "#ffffff" }} />
              ))}
            </div>
            <p className="ltr mt-3 text-xs text-[var(--dim)]">{qr.fields.vehicle}</p>
            <button type="button" className={`${btnPrimary} mt-4 w-full justify-center`}
              onClick={() => setQr(null)}>إغلاق</button>
          </div>
        </div>
      )}
    </div>
  );
}

function EmptyState({ def, onAdd }: { def: SectionDef; onAdd?: () => void }) {
  const Icon = icon(def.icon);
  return (
    <div className="py-12 text-center">
      <div className="flex justify-center">
        <HexIcon color={sectionColor(def.id)} icon={Icon} size={64} />
      </div>
      <p className="mt-3 font-semibold text-[var(--navy)]">لا توجد عناصر مطابقة</p>
      <p className="mt-1 text-sm text-[var(--dim)]">جرّب تغيير البحث أو الفلاتر، أو أضف عنصراً جديداً.</p>
      {onAdd && (
        <button type="button" className={`${btnPrimary} mt-4`} onClick={onAdd}>
          <Plus size={16} /> {def.addLabel ?? "إضافة"}
        </button>
      )}
    </div>
  );
}

/* ---------------- Static fleet map (always-visible base map) ---------------- */
// Stored static map of Saudi Arabia (center 24.2, 44.13 · zoom 6 · 1100×640)
// with vehicle pins projected onto it, so the map is never blank even where
// interactive map tiles/workers are blocked. If the image itself fails, a
// drawn coordinate plot with the same pins takes its place.
const MAP_CENTER = { lat: 24.2, lng: 44.13 };
const MAP_W = 1100, MAP_H = 640, MAP_ZOOM = 6;
function projectPin(lat: number, lng: number): { left: string; top: string } {
  const ws = 256 * 2 ** MAP_ZOOM;
  const px = (la: number, ln: number) => {
    const s = Math.sin((la * Math.PI) / 180);
    return {
      x: ((ln + 180) / 360) * ws,
      y: (0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * ws,
    };
  };
  const p = px(lat, lng), c = px(MAP_CENTER.lat, MAP_CENTER.lng);
  return {
    left: `${((p.x - c.x + MAP_W / 2) / MAP_W) * 100}%`,
    top: `${((p.y - c.y + MAP_H / 2) / MAP_H) * 100}%`,
  };
}
const vehicleColor = (s: string) => (s === "متحرك" ? "#4ade80" : s === "متوقف" ? "#fbbf24" : "#fb7185");

function StaticFleetMap({ vehicles, selectedId, onSelect }: {
  vehicles: typeof TRACK_VEHICLES; selectedId?: string; onSelect?: (index: number) => void;
}) {
  const [imgError, setImgError] = useState(false);
  return (
    <div className="relative w-full overflow-hidden" dir="ltr"
      style={{ aspectRatio: `${MAP_W} / ${MAP_H}`, background: "linear-gradient(150deg,#e8f1f6,#d7e9ee)" }}
      role="img" aria-label="خريطة المملكة ومواقع المركبات">
      {!imgError ? (
        <img src={trackingMapImg} alt="خريطة المملكة العربية السعودية ومواقع مركبات الأسطول"
          className="absolute inset-0 h-full w-full object-cover" style={{ filter: "saturate(.85) brightness(.94)" }} onError={() => setImgError(true)} />
      ) : (
        <div className="absolute inset-0" aria-hidden="true" style={{
          background:
            "repeating-linear-gradient(0deg,transparent,transparent 47px,rgba(14,124,134,.14) 48px)," +
            "repeating-linear-gradient(90deg,transparent,transparent 47px,rgba(14,124,134,.14) 48px)," +
            "linear-gradient(150deg,#eef6f8,#dceef0)",
        }}>
          {[["الرياض", 24.71, 46.68], ["جدة", 21.49, 39.19], ["الدمام", 26.42, 50.09],
            ["المدينة المنورة", 24.47, 39.61], ["ينبع", 24.09, 38.06], ["مكة المكرمة", 21.39, 39.86]].map(([name, la, ln]) => (
            <span key={name as string} className="absolute -translate-x-1/2 translate-y-2 text-[11px] font-semibold text-[#0b2a4a]/70"
              style={projectPin(la as number, ln as number)}>{name}</span>
          ))}
        </div>
      )}
      {vehicles.map((v, i) => {
        const pos = projectPin(v.lat, v.lng);
        const sel = v.id === selectedId;
        const c = vehicleColor(v.status);
        return (
          <button key={v.id} type="button" aria-label={`${v.name} — ${v.status} — ${v.place}`}
            title={`${v.name} · ${v.driver} · ${v.status}`}
            onClick={() => onSelect?.(i)}
            className="absolute z-10 grid -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full"
            style={{ ...pos, width: sel ? 34 : 26, height: sel ? 34 : 26 }}>
            {v.status === "متحرك" && (
              <span className="absolute inset-0 animate-ping rounded-full opacity-30" style={{ background: c }} />
            )}
            <span className="relative grid place-items-center rounded-full border-[3px] border-white shadow-md"
              style={{ width: sel ? 22 : 16, height: sel ? 22 : 16, background: c }}>
              {sel && <Truck size={11} className="text-white" />}
            </span>
            {sel && (
              <span className="absolute -top-6 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-lg px-2 py-0.5 text-[11px] font-bold text-white shadow"
                style={{ background: "#38bdf8" }} dir="rtl">
                {v.name} · {v.speed} كم/س
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

/* ---------------- Overview ---------------- */
function Overview({ records, stats, go, toast, onRefresh, lang }: {
  records: Rec[]; stats?: DashboardStats; go: (id: string) => void; toast: (m: string) => void; onRefresh: () => void; lang: LangCode;
}) {
  const [quickOpen, setQuickOpen] = useState(false);
  const inSec = (id: string) => records.filter((r) => r.section === id && !r.archived);
  // M-06: KPIs/charts come from server aggregates over ALL scoped data,
  // never from whichever page of records happens to be loaded. Loaded
  // records are only a fallback while stats are in flight.
  const cnt = (section: string, status?: string) => stats
    ? stats.counts.filter((c) => c.section === section && !c.archived && (status === undefined || c.status === status))
        .reduce((a, c) => a + c.n, 0)
    : inSec(section).filter((r) => status === undefined || r.status === status).length;
  const expiringDocs = stats
    ? stats.alertRecords.filter((d) => d.section === "documents")
    : inSec("documents").filter((d) => d.status !== "ساري");
  const expiringCount = stats
    ? stats.counts.filter((c) => c.section === "documents" && !c.archived && c.status !== "ساري").reduce((a, c) => a + c.n, 0)
    : expiringDocs.length;
  const kpis = [
    { label: "رحلات قيد التنفيذ", value: cnt("orders", "قيد التنفيذ"), sub: "على الطريق الآن", icon: Navigation, sec: "tracking", color: "#22d3ee" },
    { label: "المركبات المتاحة", value: cnt("vehicles", "متاحة"), sub: "جاهزة للإسناد الآن", icon: Check, sec: "vehicles", color: "#4ade80" },
    { label: "مستندات منتهية / قريبة", value: expiringCount, sub: "تحتاج إلى تجديد", icon: FolderOpen, sec: "documents", color: "#fb7185" },
    { label: "أوامر النقل", value: cnt("orders"), sub: "أمر مسجل", icon: ClipboardList, sec: "orders", color: "#c084fc" },
    { label: "السائقون النشطون", value: cnt("drivers", "نشط"), sub: `من ${cnt("drivers")} سائق`, icon: IdCard, sec: "drivers", color: "#fb923c" },
    { label: "إجمالي المركبات", value: cnt("vehicles"), sub: "مركبة ومقطورة", icon: Container, sec: "vehicles", color: "#38bdf8" },
  ];
  const alertSrc = stats ? stats.alertRecords : records.filter((r) => !r.archived);
  const alerts = [
    ...alertSrc.filter((d) => d.section === "documents").map((d) => ({ text: `${d.title} — ${d.status} (${d.fields.expiry})`, sec: "documents", tone: d.status })),
    ...alertSrc.filter((w) => w.section === "workshop" && w.status === "متأخر").map((w) => ({ text: `أمر عمل متأخر ${w.code} — ${w.fields.vehicle}`, sec: "workshop", tone: "متأخر" })),
    ...alertSrc.filter((c) => c.section === "contact-requests" && c.status === "جديد").slice(0, 2).map((c) => ({ text: `طلب تواصل جديد: ${c.fields.subject}`, sec: "contact-requests", tone: "جديد" })),
    ...alertSrc.filter((i) => i.section === "inventory" && i.status === "نفد").map((i) => ({ text: `نفد مخزون: ${i.fields.item}`, sec: "inventory", tone: "نفد" })),
  ].slice(0, 6);
  const activity = [42, 58, 47, 71, 64, 83, 76];
  const days = ["السبت", "الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة"];
  const maxAct = Math.max(...activity);
  const actX = (i: number) => 14 + (i / (activity.length - 1)) * 272;
  const actPoints = activity.map((v, i) => `${actX(i)},${110 - (v / maxAct) * 92}`).join(" ");
  const fleetByStatus = ["متاحة", "في رحلة", "صيانة", "موقوفة"].map((s) => ({
    s, n: cnt("vehicles", s),
  }));
  const totalFleet = Math.max(1, fleetByStatus.reduce((a, b) => a + b.n, 0));
  const donutColors = ["#4ade80", "#22d3ee", "#fbbf24", "#fb7185"];
  let acc = 0;
  const donut = fleetByStatus.map((f, i) => {
    const frac = f.n / totalFleet;
    const seg = { ...f, color: donutColors[i], dash: `${frac * 251.2} 251.2`, offset: -acc * 251.2 };
    acc += frac;
    return seg;
  });
  const orderByStatus = sectionById("orders").statuses.map((s) => ({ s, n: cnt("orders", s) }));
  const maxOrders = Math.max(1, ...orderByStatus.map((o) => o.n));
  const audit = stats ? stats.recentAudit : inSec("audit-log").slice(-6).reverse();
  const quickActions = [
    { label: "أمر نقل جديد", sec: "orders", icon: ClipboardList },
    { label: "عميل جديد", sec: "customers", icon: Users },
    { label: "معاملة تخليص جديدة", sec: "customs", icon: Stamp },
    { label: "طلب صيانة", sec: "workshop", icon: Wrench },
    { label: "التتبّع المباشر", sec: "tracking", icon: MapPin },
  ];

  return (
    <div className="space-y-4">
      {/* الخريطة أولاً، وبجانبها التنبيهات والإجراءات السريعة */}
      <div className="grid items-start gap-4 xl:grid-cols-3">
        <section className="overflow-hidden erp-card rounded-3xl shadow-sm xl:col-span-2" aria-label="مواقع الأسطول الآن">
          <div className="flex items-center justify-between px-5 pt-4 pb-3">
            <h2 className="flex items-center gap-2 text-lg font-bold text-[var(--navy)]">
              <MapPin size={19} className="text-[var(--accent)]" /> {t(lang, "fleetNow")}
            </h2>
            <button type="button" className="flex items-center gap-1 text-sm font-semibold text-[var(--accent)]"
              onClick={() => go("tracking")}>
              التتبّع المباشر <ArrowLeft size={15} />
            </button>
          </div>
          <StaticFleetMap vehicles={TRACK_VEHICLES} onSelect={() => go("tracking")} />
          <div className="flex flex-wrap gap-x-5 gap-y-1 px-5 py-3 text-xs text-[var(--dim)]">
            {(["متحرك", "متوقف", "غير متصل"] as const).map((s) => (
              <span key={s} className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full" style={{ background: vehicleColor(s) }} />
                {s} ({TRACK_VEHICLES.filter((v) => v.status === s).length})
              </span>
            ))}
          </div>
        </section>
        <div className="space-y-4">
          {/* تنبيهات تحتاج إلى متابعة */}
      {alerts.length > 0 && (
        <section className="rounded-3xl p-5" aria-label="تنبيهات تحتاج إلى متابعة"
          style={{ background: "linear-gradient(135deg,rgba(251,191,36,.16),rgba(7,38,63,.97) 55%)", border: "1px solid rgba(251,191,36,.4)", boxShadow: "0 14px 34px rgba(0,0,0,.38), 0 0 22px rgba(251,191,36,.12)" }}>
          <h2 className="flex items-center gap-2 text-lg font-bold text-[var(--navy)]">
            <HexIcon color="#fbbf24" icon={Bell} size={36} /> {t(lang, "alertsFollow")}
            <span className="grid h-6 min-w-6 place-items-center rounded-full px-1.5 text-xs font-bold text-white"
              style={{ background: "var(--gold)", color: "#3a2f10" }}>{alerts.length}</span>
          </h2>
          <ul className="mt-2 grid">
            {alerts.map((a, i) => (
              <li key={i}>
                <button type="button" onClick={() => go(a.sec)}
                  className="flex w-full items-center gap-3 border-b border-[var(--border)]/60 py-2.5 text-start text-sm hover:text-[var(--accent)]">
                  <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: tone(a.tone).dot }} />
                  <span className="flex-1">{a.text}</span>
                  <ArrowLeft size={15} className="shrink-0 text-[var(--dim)]" />
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

        <section className="erp-card rounded-3xl p-4" aria-label="إجراءات سريعة">
          <h2 className="flex items-center gap-2 pb-3 text-base font-bold text-white">
            <HexIcon color="#22d3ee" icon={Zap} size={34} /> {t(lang, "quickActions")}
          </h2>
    {/* إجراء سريع / تحديث البيانات */}
    <div className="flex flex-wrap items-center gap-2">
      <div className="relative">
        <button type="button" className={btnPrimary}
          aria-expanded={quickOpen} onClick={() => setQuickOpen(!quickOpen)}>
          <Zap size={16} /> إجراء سريع <ChevronDown size={15} className={`transition ${quickOpen ? "rotate-180" : ""}`} />
        </button>
        {quickOpen && (
          <div className="absolute start-0 top-full z-30 mt-2 w-60 erp-card rounded-3xl p-2 shadow-2xl">
            {quickActions.map((a) => (
              <button key={a.sec} type="button" onClick={() => { setQuickOpen(false); go(a.sec); }}
                className="flex w-full items-center gap-2.5 rounded-2xl px-3 py-2.5 text-start text-sm font-medium hover:bg-[var(--surface2)]">
                <a.icon size={17} className="text-[var(--accent)]" /> {a.label}
              </button>
            ))}
          </div>
        )}
      </div>
      <button type="button" className={btnGhost} onClick={() => { onRefresh(); toast("تم تحديث البيانات"); }}>
        تحديث البيانات
      </button>
      <span className="ms-auto hidden items-center gap-2 text-sm text-[var(--dim)] md:flex">
        <span className="h-2 w-2 animate-pulse rounded-full bg-green-400" style={{ boxShadow: "0 0 8px #4ade80" }} />
        {TRACK_VEHICLES.filter((v) => v.status === "متحرك").length} مركبة متحركة الآن
      </span>
    </div>

        </section>
        </div>
      </div>

      {/* 6 KPI */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        {kpis.map((k) => (
          <button key={k.label} type="button" onClick={() => go(k.sec)} aria-label={k.label}
            className="erp-card rounded-3xl p-4 text-start transition hover:brightness-110"
            style={{ borderTop: `3px solid ${k.color}`, boxShadow: `0 14px 34px rgba(0,0,0,.38), 0 0 18px ${k.color}26` }}>
            <HexIcon color={k.color} icon={k.icon} size={46} />
            <div className="mt-2 text-3xl font-black leading-none text-white">{k.value}</div>
            <div className="mt-1.5 text-sm font-bold" style={{ color: k.color }}>{k.label}</div>
            <div className="text-xs text-[var(--dim)]">{k.sub}</div>
          </button>
        ))}
      </div>

      {/* حالة الربط الخارجي: ZATCA وGPS وPetroApp */}
      <section className="erp-card rounded-3xl p-5 shadow-sm" aria-label="حالة الربط الخارجي">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 text-lg font-bold text-[var(--navy)]">
            <HexIcon color="#22d3ee" icon={Link2} size={36} /> {t(lang, "externalLinks")}
          </h2>
          <button type="button" className="flex items-center gap-1 text-sm font-semibold text-[var(--accent)]"
            onClick={() => go("integrations")}>
            {t(lang, "integrationsHub")} <ArrowLeft size={15} />
          </button>
        </div>
        <div className="mt-3 grid gap-2.5 md:grid-cols-3">
          {[
            { sec: "petroapp", title: "PetroApp — الوقود", color: "#fb923c", icon: Fuel, status: "متصل", sub: "آخر مزامنة: اليوم 08:40 · 23 عملية تزويد" },
            { sec: "zatca", title: "ZATCA — هيئة الزكاة والضريبة والدخل", color: "#4ade80", icon: Landmark, status: "متصل", sub: "آخر مزامنة: اليوم 09:05 · 17 فاتورة معتمدة" },
            { sec: "gps-link", title: "GPS — تتبع المركبات", color: "#38bdf8", icon: Satellite, status: "متصل", sub: "آخر مزامنة: قبل دقيقة · 6 من 8 مركبات" },
          ].map((x) => (
            <button key={x.sec} type="button" onClick={() => go(x.sec)} aria-label={`فتح ${x.title}`}
              className="erp-card-inner flex items-center gap-3 rounded-2xl px-3.5 py-3 text-start transition hover:border-cyan-300/50"
              style={{ borderTop: `3px solid ${x.color}` }}>
              <HexIcon color={x.color} icon={x.icon} size={42} />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-black text-white">{x.title}</span>
                <span className="block truncate text-xs text-[var(--dim)]">{x.sub} · تجريبي</span>
              </span>
              <Pill status={x.status} />
            </button>
          ))}
        </div>
      </section>

      {/* روابط سريعة كشريط سداسيات */}
      <section className="erp-card rounded-3xl p-5 shadow-sm" aria-label="روابط سريعة">
        <h2 className="text-lg font-bold text-[var(--navy)]">{t(lang, "quickLinks")}</h2>
        <div className="mt-3 grid grid-cols-2 gap-2 md:grid-cols-3 xl:grid-cols-6">
          {["contact-requests", "rep-finance", "workshop", "expenses", "customs", "tracking"].map((id) => {
            const s = sectionById(id);
            const Icon = icon(s.icon);
            return (
              <button key={id} type="button" onClick={() => go(id)}
                className="erp-card-inner flex items-center gap-2.5 rounded-2xl px-3 py-2.5 text-start text-sm font-semibold text-[var(--navy)] transition hover:border-cyan-300/50">
                <HexIcon color={sectionColor(id)} icon={Icon} size={34} /> {s.title}
                <ArrowLeft size={14} className="ms-auto shrink-0 text-[var(--dim)]" />
              </button>
            );
          })}
        </div>
      </section>

      {/* الرسوم */}
      <div className="grid gap-4 xl:grid-cols-3">
        <section className="erp-card rounded-3xl p-5 shadow-sm" aria-label="أوامر حسب الحالة">
          <h2 className="text-lg font-bold text-[var(--navy)]">أوامر حسب الحالة</h2>
          <p className="text-sm text-[var(--dim)]">أوامر النقل المسجلة ({cnt("orders")})</p>
          <ul className="mt-4 space-y-3">
            {orderByStatus.map((o) => (
              <li key={o.s}>
                <div className="flex justify-between text-sm"><span>{o.s}</span><b className="text-[var(--navy)]">{o.n}</b></div>
                <div className="mt-1 h-2.5 rounded-full bg-[var(--surface2)]">
                  <div className="h-full rounded-full transition-all" style={{ width: `${(o.n / maxOrders) * 100}%`, background: tone(o.s).dot }} />
                </div>
              </li>
            ))}
          </ul>
        </section>
        <section className="erp-card rounded-3xl p-5 shadow-sm" aria-label="حالة الأسطول">
          <h2 className="text-lg font-bold text-[var(--navy)]">حالة الأسطول</h2>
          <p className="text-sm text-[var(--dim)]">توزيع المركبات حسب الحالة</p>
          <div className="mt-3 flex items-center gap-5">
            <div className="relative shrink-0">
              <svg viewBox="0 0 100 100" className="h-32 w-32 -rotate-90" role="img" aria-label="رسم دائري لحالة الأسطول">
                <circle cx="50" cy="50" r="40" fill="none" stroke="var(--surface2)" strokeWidth="13" />
                {donut.map((d) => (
                  <circle key={d.s} cx="50" cy="50" r="40" fill="none" stroke={d.color} strokeWidth="13"
                    strokeDasharray={d.dash} strokeDashoffset={d.offset} />
                ))}
              </svg>
              <div className="absolute inset-0 grid place-items-center text-center">
                <div>
                  <div className="text-2xl font-bold leading-none text-[var(--navy)]">{cnt("vehicles")}</div>
                  <div className="mt-0.5 text-[11px] text-[var(--dim)]">مركبة</div>
                </div>
              </div>
            </div>
            <ul className="flex-1 space-y-2.5 text-sm">
              {donut.map((d) => (
                <li key={d.s} className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: d.color }} />
                  <span className="flex-1">{d.s}</span>
                  <b className="text-[var(--navy)]">{d.n}</b>
                  <span className="w-10 text-end text-xs text-[var(--dim)]">{Math.round((d.n / totalFleet) * 100)}٪</span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="erp-card rounded-3xl p-5 shadow-sm" aria-label="اتجاه النشاط">
          <h2 className="text-lg font-bold text-[var(--navy)]">اتجاه النشاط</h2>
          <p className="text-sm text-[var(--dim)]">رحلات منفذة — آخر 7 أيام</p>
          <svg viewBox="0 0 300 118" className="mt-4 w-full" style={{ direction: "ltr" }} role="img" aria-label="رسم خطي لاتجاه النشاط آخر 7 أيام">
            <defs>
              <linearGradient id="actFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#22d3ee" stopOpacity="0.4" />
                <stop offset="100%" stopColor="#22d3ee" stopOpacity="0.02" />
              </linearGradient>
            </defs>
            {[28, 58, 88].map((y) => (
              <line key={y} x1="0" x2="300" y1={y} y2={y} stroke="var(--border)" strokeDasharray="3 4" />
            ))}
            <polygon points={`14,118 ${actPoints} 286,118`} fill="url(#actFill)" />
            <polyline points={actPoints} fill="none" stroke="#22d3ee" strokeWidth="2.5" style={{ filter: "drop-shadow(0 0 5px rgba(34,211,238,.8))" }} strokeLinejoin="round" strokeLinecap="round" />
            {activity.map((v, i) => (
              <g key={i}>
                <circle cx={actX(i)} cy={110 - (v / maxAct) * 92} r="4"
                  fill={i === activity.length - 1 ? "#fbbf24" : "#22d3ee"} stroke="#07263f" strokeWidth="2" />
                <text x={actX(i)} y={100 - (v / maxAct) * 92} textAnchor="middle"
                  fontSize="10" fontWeight="700" fill="var(--dim)">{v}</text>
              </g>
            ))}
          </svg>
          <div className="flex justify-between text-[11px] text-[var(--dim)]" dir="ltr">
            {days.map((d) => <span key={d}>{d}</span>)}
          </div>
        </section>

      </div>

      {/* مستندات تنتهي + نشاط حديث */}
      <div className="grid gap-4 xl:grid-cols-2">
        <section className="erp-card rounded-3xl p-5 shadow-sm" aria-label="مستندات تنتهي">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-[var(--navy)]">مستندات تنتهي قريباً</h2>
            <button type="button" className="flex items-center gap-1 text-sm font-semibold text-[var(--accent)]"
              onClick={() => go("documents")}>
              كل المستندات <ArrowLeft size={15} />
            </button>
          </div>
          <ul className="mt-3 divide-y divide-[var(--border)]/70">
            {expiringDocs.map((d) => (
              <li key={d.id}>
                <button type="button" onClick={() => go("documents")}
                  className="flex w-full items-center justify-between gap-2 py-2.5 text-start text-sm hover:text-[var(--accent)]">
                  <span className="flex items-center gap-2.5">
                    <HexIcon color="#fbbf24" icon={FolderOpen} size={30} /> {d.title}
                  </span>
                  <span className="flex shrink-0 items-center gap-2">
                    <span className="ltr text-xs text-[var(--dim)]">{d.fields.expiry}</span>
                    <Pill status={d.status} />
                  </span>
                </button>
              </li>
            ))}
            {expiringDocs.length === 0 && (
              <li className="py-6 text-center text-sm text-[var(--dim)]">كل المستندات سارية</li>
            )}
          </ul>
        </section>
        <section className="erp-card rounded-3xl p-5 shadow-sm" aria-label="نشاط حديث">
          <h2 className="text-lg font-bold text-[var(--navy)]">نشاط حديث</h2>
          <ul className="mt-3 divide-y divide-[var(--border)]/70">
            {audit.map((a) => (
              <li key={a.id} className="flex items-start gap-3 py-2.5 text-sm">
                <HexIcon color="#22d3ee" icon={History} size={32} />
                <span className="flex-1">
                  <b className="text-[var(--navy)]">{a.fields.action}</b> — {a.fields.details}
                  <span className="block text-xs text-[var(--dim)]">{a.fields.time} · {a.fields.user}</span>
                </span>
              </li>
            ))}
            {audit.length === 0 && <li className="py-6 text-center text-sm text-[var(--dim)]">لا يوجد نشاط حديث بعد</li>}
          </ul>
        </section>
      </div>
    </div>
  );
}

/* ---------------- Live tracking ---------------- */
function Tracking({ toast, go }: { toast: (m: string) => void; go: (id: string) => void }) {
  const [filter, setFilter] = useState("الكل");
  const [q, setQ] = useState("");
  const [selected, setSelected] = useState(0);
  const [interactive, setInteractive] = useState(false);
  const [tick, setTick] = useState(0);
  const vehicles = TRACK_VEHICLES.filter((v) =>
    (filter === "الكل" || v.status === filter) &&
    (!q.trim() || v.name.includes(q.trim()) || v.driver.includes(q.trim()) || v.place.includes(q.trim())));
  const sel = vehicles[Math.min(selected, Math.max(0, vehicles.length - 1))];
  const colorOf = (s: string) => (s === "متحرك" ? "#4ade80" : s === "متوقف" ? "#fbbf24" : "#fb7185");
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2 erp-card rounded-3xl p-4 shadow-sm">
        <div className="relative min-w-52 flex-1">
          <Search size={17} className="absolute top-1/2 -translate-y-1/2 text-[var(--dim)]" style={{ insetInlineStart: 12 }} />
          <input aria-label="بحث مركبة" placeholder="ابحث عن مركبة أو سائق أو موقع…" value={q}
            onChange={(e) => { setQ(e.target.value); setSelected(0); }}
            className="w-full rounded-xl border border-[rgba(103,232,249,.25)] bg-[rgba(3,22,39,.65)] py-2 pe-3 ps-10 text-sm text-white outline-none focus:border-[var(--accent)]" />
        </div>
        {["الكل", "متحرك", "متوقف", "غير متصل"].map((f) => (
          <button key={f} type="button" aria-pressed={filter === f} onClick={() => { setFilter(f); setSelected(0); }}
            className="rounded-full px-4 py-2 text-sm font-semibold"
            style={filter === f ? { background: "linear-gradient(135deg,#67e8f9,#22d3ee)", color: "#04263b", boxShadow: "0 0 16px rgba(34,211,238,.4)" }
              : { background: "var(--surface2)", color: "var(--dim)" }}>
            {f} {f !== "الكل" && `(${TRACK_VEHICLES.filter((v) => v.status === f).length})`}
          </button>
        ))}
        <button type="button" className={btnGhost} onClick={() => { setTick(tick + 1); toast("تم تحديث مواقع المركبات"); }}>
          <RefreshCw size={15} /> تحديث المواقع
        </button>
        <button type="button" aria-label="فتح الربط مع GPS لتتبع المركبات" onClick={() => go("gps-link")}
          className="inline-flex items-center gap-2 rounded-full px-3 py-2 text-xs font-bold"
          style={{ background: "rgba(56,189,248,.14)", color: "#7dd3fc", border: "1px solid rgba(56,189,248,.5)" }}>
          <Satellite size={15} /> مصدر المواقع: ربط GPS — متصل (تجريبي)
        </button>
      </div>

      <div className="grid gap-4 xl:grid-cols-3">
        <section className="erp-card rounded-3xl p-4 shadow-sm" aria-label="قائمة المركبات">
          <h2 className="px-1 text-lg font-bold text-[var(--navy)]">المركبات ({vehicles.length})</h2>
          <ul className="scroll-thin mt-2 max-h-[520px] space-y-1 overflow-y-auto">
            {vehicles.map((v, i) => (
              <li key={v.id}>
                <button type="button" onClick={() => setSelected(i)} aria-pressed={sel?.id === v.id}
                  className="flex w-full items-center gap-3 rounded-2xl px-3 py-3 text-start transition hover:bg-[var(--surface2)]"
                  style={sel?.id === v.id ? { background: "rgba(56,189,248,.13)", boxShadow: "inset 0 0 0 1px rgba(56,189,248,.4)" } : undefined}>
                  <span className="h-3 w-3 shrink-0 rounded-full border-2 border-white shadow" style={{ background: colorOf(v.status) }} />
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold text-[var(--navy)]">{v.name} · {v.driver}</span>
                    <span className="block truncate text-xs text-[var(--dim)]">{v.place}</span>
                  </span>
                  <span className="text-end text-xs text-[var(--dim)]">
                    <b className="block text-sm text-[var(--navy)]">{v.speed} كم/س</b>
                    قبل {v.updatedMin} د
                  </span>
                </button>
              </li>
            ))}
            {vehicles.length === 0 && <li className="p-6 text-center text-sm text-[var(--dim)]">لا توجد مركبات مطابقة</li>}
          </ul>
        </section>
        <div className="overflow-hidden erp-card rounded-3xl shadow-sm xl:col-span-2">
          <div className="relative">
            {interactive ? (
              <MapViewer
                places={vehicles.map((v) => ({ label: v.name, lat: v.lat, lng: v.lng }))}
                selectedIndex={sel ? vehicles.indexOf(sel) : null}
                onSelectPlace={(i) => { if (i !== null) setSelected(i); }}
                onUnavailable={() => { setInteractive(false); toast("الخريطة التفاعلية غير متاحة هنا — تُعرض الخريطة الثابتة بمواقع المركبات"); }}
                marker={(place, i, isSel) => {
                  const v = vehicles[i];
                  const c = v ? vehicleColor(v.status) : "#d6455b";
                  return `<div style="width:${isSel ? 22 : 16}px;height:${isSel ? 22 : 16}px;border-radius:50%;background:${c};border:3px solid #fff;box-shadow:0 2px 8px rgba(0,0,0,.35)" title="${place.label}"></div>`;
                }}
                style={{ height: 480, width: "100%" }}
              />
            ) : (
              <StaticFleetMap vehicles={vehicles} selectedId={sel?.id} onSelect={setSelected} />
            )}
            <button type="button" aria-pressed={interactive}
              className="absolute bottom-3 start-3 z-20 flex items-center gap-1.5 rounded-xl border border-cyan-300/40 bg-[#051c31]/90 px-3 py-2 text-xs font-bold text-white shadow-lg backdrop-blur"
              onClick={() => setInteractive(!interactive)}>
              <MapPin size={14} className="text-[var(--accent)]" />
              {interactive ? "الخريطة الثابتة" : "الخريطة التفاعلية"}
            </button>
          </div>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1 border-t border-[var(--border)] px-5 py-2.5 text-xs text-[var(--dim)]">
            {(["متحرك", "متوقف", "غير متصل"] as const).map((s) => (
              <span key={s} className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full" style={{ background: vehicleColor(s) }} />
                {s} ({TRACK_VEHICLES.filter((v) => v.status === s).length})
              </span>
            ))}
            <a href="https://www.facebook.com/maps/attribution_terms" target="_blank" rel="noopener"
              className="ltr ms-auto hover:text-[var(--accent)]">
              © OpenStreetMap contributors, Map Data Legal Notices
            </a>
          </div>
          {sel && (
            <div className="flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-[var(--border)] px-5 py-4">
              <div className="flex items-center gap-3">
                <HexIcon color={colorOf(sel.status)} icon={Truck} size={46} />
                <div>
                  <div className="font-bold text-[var(--navy)]">{sel.name} · {sel.driver}</div>
                  <div className="text-sm text-[var(--dim)]">{sel.place}</div>
                </div>
              </div>
              <Pill status={sel.status} />
              <span className="text-sm">السرعة <b className="text-[var(--navy)]">{sel.speed} كم/س</b></span>
              <span className="text-sm text-[var(--dim)]">آخر تحديث قبل {Math.max(0, sel.updatedMin - tick)} دقيقة</span>
            </div>
          )}
        </div>

      </div>
    </div>
  );
}

/* ---------------- Reports ---------------- */
function ReportPage({ def, records, toast }: { def: SectionDef; records: Rec[]; toast: (m: string) => void }) {
  const [fav, setFav] = useState(() => localStorage.getItem(`fav-${def.id}`) === "1");
  const [shown, setShown] = useState(true);
  const [company, setCompany] = useState("الكل");
  const [branchF, setBranchF] = useState("الكل");
  const [customer, setCustomer] = useState("الكل");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [contract, setContract] = useState("الكل");
  const [routeF, setRouteF] = useState("الكل");
  const rows = records.filter((r) => r.section === def.id && !r.archived)
    .filter((r) => (!from || (r.fields.date ?? "") >= from) && (!to || (r.fields.date ?? "") <= to))
    .filter((r) => company === "الكل" || (r.fields.company || r.company) === company)
    .filter((r) => branchF === "الكل" || (r.fields.branch || r.branch) === branchF)
    .filter((r) => customer === "الكل" || (r.fields.customer || r.fields.party) === customer)
    .filter((r) => contract === "الكل" || r.fields.contract === contract)
    .filter((r) => routeF === "الكل" || r.fields.route === routeF);
  const total = rows.reduce((a, r) => a + (Number(String(r.fields.amount ?? "0").replaceAll(",", "")) || 0), 0);
  const reportTypes = SECTIONS.filter((s) => s.kind === "report");
  const select = (label: string, value: string, set: (v: string) => void, options: string[]) => (
    <label className="block">
      <span className="mb-1.5 block text-sm font-medium">{label}</span>
      <select aria-label={label} className={inputCls} value={value} onChange={(e) => set(e.target.value)}>
        <option value="الكل">الكل</option>
        {options.map((o) => <option key={o} value={o}>{o}</option>)}
      </select>
    </label>
  );
  return (
    <div className="space-y-4">
      <div className="erp-card rounded-3xl p-5 shadow-sm">
        <h2 className="flex items-center gap-2 text-lg font-bold text-[var(--navy)]">
          <SlidersHorizontal size={18} className="text-[var(--accent)]" /> فلاتر التقرير
        </h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <label className="block">
            <span className="mb-1.5 block text-sm font-medium">من تاريخ</span>
            <input type="date" aria-label="من تاريخ" className={inputCls} value={from} onChange={(e) => setFrom(e.target.value)} />
          </label>
          <label className="block">
            <span className="mb-1.5 block text-sm font-medium">إلى تاريخ</span>
            <input type="date" aria-label="إلى تاريخ" className={inputCls} value={to} onChange={(e) => setTo(e.target.value)} />
          </label>
          {select("الشركة", company, setCompany, ["شركة جلوبال للخدمات اللوجستية", "شركة جلوبال للنقل"])}
          {select("الفرع", branchF, setBranchF, ["فرع الرياض", "فرع جدة", "فرع الدمام", "فرع ينبع"])}
          {select("العميل", customer, setCustomer, ["عميل 1", "عميل 2", "عميل 3", "عميل 4", "عميل 5"])}
          {select("العقد", contract, setContract, ["CTR-2026-101", "CTR-2026-102"])}
          {select("المسار", routeF, setRouteF, ["جدة → الرياض", "الدمام → الرياض"])}
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          <button type="button" className={btnPrimary}
            onClick={() => { setShown(true); toast("تم إنشاء التقرير"); }}>
            عرض التقرير
          </button>
          <button type="button" className={btnGhost}
            onClick={() => {
              downloadCsv(`${def.id}.csv`, [def.columns.map((c) => c.label),
                ...rows.map((r) => def.columns.map((c) => r.fields[c.key] ?? "")),
                ["", "", "الإجمالي", "", String(total), ""]]);
              toast("تم تصدير التقرير CSV");
            }}>
            <Download size={16} /> طباعة / PDF (تصدير)
          </button>
          <button type="button" className={btnGhost} onClick={() => toast("سيُجهَّز التقرير في الخلفية ويصلك إشعار عند اكتماله")}>
            تقرير خلفي
          </button>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {reportTypes.map((t) => {
          const Icon = icon(t.icon);
          const active = t.id === def.id;
          return (
            <div key={t.id} className="erp-card rounded-3xl p-4"
              style={active ? { outline: "2px solid #f472b6", boxShadow: "0 0 22px rgba(244,114,182,.3)" } : { borderTop: "3px solid rgba(244,114,182,.55)" }}>
              <div className="flex items-start justify-between">
                <HexIcon color="#f472b6" icon={Icon} size={42} />
                {active && (
                  <button type="button" aria-label={fav ? "إزالة من المفضلة" : "إضافة إلى المفضلة"}
                    onClick={() => { setFav(!fav); localStorage.setItem(`fav-${def.id}`, fav ? "0" : "1"); toast(fav ? "أُزيل من المفضلة" : "أُضيف إلى المفضلة"); }}>
                    <Star size={19} style={{ color: "var(--gold)", fill: fav ? "var(--gold)" : "none" }} />
                  </button>
                )}
              </div>
              <p className="mt-2.5 text-sm font-bold text-[var(--navy)]">{t.title}</p>
            </div>
          );
        })}
      </div>

      {shown && (
        <div className="erp-card rounded-3xl p-5 shadow-sm">
          <h2 className="text-lg font-bold text-[var(--navy)]">{def.title} — النتائج</h2>
          {def.id === "rep-fuel" && <p className="mt-1 text-sm text-[var(--dim)]">مؤشر الاستهلاك المتوسط: <b className="text-[var(--navy)]">32.4 لتر / 100 كم</b></p>}
          {def.id === "rep-aging" && <p className="mt-1 text-sm text-[var(--dim)]">فئات التعمير: 0–30 يوم · 31–60 · 61–90 · أكثر من 90 يوماً</p>}
          <div className="scroll-thin mt-3 overflow-x-auto">
            <table className="w-full min-w-[620px] text-sm">
              <thead>
                <tr className="border-b border-[var(--border)]">
                  {def.columns.map((c) => <th key={c.key} className="px-3 py-2.5 text-start font-semibold text-[var(--dim)]">{c.label}</th>)}
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.id} className="border-b border-[var(--border)]/60 hover:bg-[var(--surface2)]">
                    {def.columns.map((c) => (
                      <td key={c.key} className="px-3 py-2.5">
                        {c.key === "status" ? <Pill status={r.fields.status ?? ""} /> : (r.fields[c.key] || "—")}
                      </td>
                    ))}
                  </tr>
                ))}
                {rows.length === 0 && (
                  <tr><td colSpan={def.columns.length} className="px-3 py-10 text-center text-[var(--dim)]">لا توجد بيانات في الفترة المحددة</td></tr>
                )}
              </tbody>
              <tfoot>
                <tr className="font-bold text-[var(--navy)]">
                  <td className="px-3 py-3" colSpan={4}>الإجمالي ({rows.length} سجل)</td>
                  <td className="px-3 py-3">{total.toLocaleString("en-US")} ر.س</td>
                  <td />
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

/* ---------------- Settings / integrations / roles / trips / media ---------------- */
function useConfigRecord(section: string, records: Rec[]) {
  const qc = useQueryClient();
  const auth = useAuth();
  const existing = records.find((r) => r.section === section);
  const save = useMutation({
    mutationFn: (fields: Record<string, string>) =>
      api.saveRecord({ token: auth.token, id: existing?.id, section, fields }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["records"] }),
  });
  return { existing, save };
}

function Toggle({ label, desc, value, onChange }: { label: string; desc?: string; value: boolean; onChange: (v: boolean) => void }) {
  return (
    <div className="erp-card-inner flex items-center justify-between gap-4 rounded-2xl px-4 py-3">
      <div>
        <p className="text-sm font-semibold text-[var(--navy)]">{label}</p>
        {desc && <p className="text-xs text-[var(--dim)]">{desc}</p>}
      </div>
      <button type="button" role="switch" aria-checked={value} aria-label={label} onClick={() => onChange(!value)}
        className="relative h-7 w-12 shrink-0 rounded-full transition" style={{ background: value ? "linear-gradient(135deg,#67e8f9,#22d3ee)" : "rgba(255,255,255,.14)", boxShadow: value ? "0 0 14px rgba(34,211,238,.5)" : undefined }}>
        <span className="absolute top-1 h-5 w-5 rounded-full bg-white shadow transition-all"
          style={{ insetInlineStart: value ? 24 : 4 }} />
      </button>
    </div>
  );
}

function SettingsPage({ def, records, toast }: { def: SectionDef; records: Rec[]; toast: (m: string) => void }) {
  const { existing, save } = useConfigRecord(`${def.id}-config`, records);
  const isOps = def.id === "ops-settings";
  const defaults: Record<string, string> = isOps
    ? { company: "شركة جلوبال للخدمات اللوجستية", branch: "فرع الرياض", orderPrefix: "ORD-", contractPrefix: "CTR-", autoAssign: "1", banHours: "1", notifyExpiry: "1", expiryDays: "30", smsNotify: "0" }
    : { siteName: "شركة جلوبال للخدمات اللوجستية | Global Logistics Services", tagline: "شريكك في النقل واللوجستيات", headerMenu: "الرئيسية، خدماتنا، الأسطول، تواصل معنا", footerMenu: "من نحن، الوظائف، سياسة الخصوصية", seoTitle: "شركة جلوبال للخدمات اللوجستية والنقل", seoDesc: "حلول نقل حاويات وتخليص جمركي داخل المملكة" };
  const [fields, setFields] = useState<Record<string, string> | null>(null);
  const values = fields ?? { ...defaults, ...(existing?.fields ?? {}) };
  const set = (k: string, v: string) => setFields({ ...values, [k]: v });
  const text = (k: string, label: string) => (
    <label className="block" key={k}>
      <span className="mb-1.5 block text-sm font-medium">{label}</span>
      <input aria-label={label} className={inputCls} value={values[k] ?? ""} onChange={(e) => set(k, e.target.value)} />
    </label>
  );
  return (
    <div className="space-y-4">
      <div className="erp-card rounded-3xl p-5 shadow-sm">
        <h2 className="text-lg font-bold text-[var(--navy)]">{isOps ? "الافتراضيات وبادئات الترقيم" : "هوية الموقع"}</h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {isOps
            ? [text("company", "الشركة الافتراضية"), text("branch", "الفرع الافتراضي"),
               text("orderPrefix", "بادئة ترقيم أوامر النقل"), text("contractPrefix", "بادئة ترقيم العقود"),
               text("expiryDays", "عتبة تنبيه الانتهاء (يوم)")]
            : [text("siteName", "اسم الموقع"), text("tagline", "الشعار الفرعي"),
               text("headerMenu", "قائمة الهيدر"), text("footerMenu", "قائمة الفوتر")]}
        </div>
      </div>
      {isOps ? (
        <div className="erp-card rounded-3xl p-5 shadow-sm">
          <h2 className="text-lg font-bold text-[var(--navy)]">سير العمل والإشعارات</h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <Toggle label="الإسناد التلقائي" desc="إسناد الأوامر لأقرب مركبة متاحة" value={values.autoAssign === "1"} onChange={(v) => set("autoAssign", v ? "1" : "0")} />
            <Toggle label="احترام ساعات منع التشغيل" desc="منع الإسناد خلال ساعات الحظر" value={values.banHours === "1"} onChange={(v) => set("banHours", v ? "1" : "0")} />
            <Toggle label="تنبيهات انتهاء المستندات" desc="إشعار قبل انتهاء أي مستند" value={values.notifyExpiry === "1"} onChange={(v) => set("notifyExpiry", v ? "1" : "0")} />
            <Toggle label="إشعارات SMS للعملاء" desc="رسالة عند بدء الرحلة وتسليمها" value={values.smsNotify === "1"} onChange={(v) => set("smsNotify", v ? "1" : "0")} />
          </div>
        </div>
      ) : (
        <div className="erp-card rounded-3xl p-5 shadow-sm">
          <h2 className="text-lg font-bold text-[var(--navy)]">إعدادات SEO</h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {text("seoTitle", "عنوان SEO")}{text("seoDesc", "وصف SEO")}
          </div>
        </div>
      )}
      <div className="sticky bottom-4 flex justify-end erp-card rounded-3xl p-3 shadow-lg">
        <button type="button" className={btnPrimary} disabled={save.isPending}
          onClick={() => save.mutate(values, { onSuccess: () => toast("تم حفظ الإعدادات") })}>
          <Check size={16} /> {save.isPending ? "جارٍ الحفظ…" : "حفظ الإعدادات"}
        </button>
      </div>
    </div>
  );
}

/* ---------------- External integrations: ZATCA / GPS / PetroApp ----------------
   وضع تجريبي كامل: حالة اتصال ومزامنة وبيانات تجريبية وإعدادات واضحة،
   بدون أي بيانات اعتماد حقيقية أو مفاتيح API. */
type ProviderId = "zatca" | "gps" | "petro";
interface ProviderSetting {
  key: string; label: string; desc?: string;
  kind: "select" | "toggle" | "text"; options?: string[];
}
interface ProviderDef {
  id: ProviderId; sectionId: string; configSection: string;
  title: string; en: string; desc: string; color: string; icon: LucideIcon;
  defaultLastSync: string;
  metrics: { label: string; value: string; sub: string }[];
  settings: ProviderSetting[];
  defaults: Record<string, string>;
  log: { time: string; text: string; status: string }[];
  note: string;
}
const PROVIDERS: ProviderDef[] = [
  {
    id: "petro", sectionId: "petroapp", configSection: "petroapp-config",
    title: "الربط مع PetroApp للوقود", en: "PetroApp Fuel",
    desc: "تزويد الوقود من محطات PetroApp ومؤشرات الاستهلاك ومطابقة كل عملية تزويد مع مصروفات المركبة.",
    color: "#fb923c", icon: Fuel, defaultLastSync: "اليوم 08:40",
    metrics: [
      { label: "عمليات تزويد اليوم", value: "23", sub: "عملية مسجلة" },
      { label: "لترات اليوم", value: "4,860 لتر", sub: "ديزل" },
      { label: "تكلفة اليوم", value: "9,720 ر.س", sub: "قبل المطابقة" },
      { label: "مركبات مرتبطة", value: "38", sub: "بطاقة / QR لكل مركبة" },
    ],
    settings: [
      { key: "stationScope", label: "نطاق المحطات", kind: "select", options: ["كل محطات PetroApp الشريكة", "محطات المنطقة الشرقية فقط", "محطات محددة يدوياً"] },
      { key: "autoMatch", label: "مطابقة تلقائية مع المصروفات", desc: "ترحيل كل تزويد لمصروفات المركبة والسائق", kind: "toggle" },
      { key: "consumptionAlert", label: "تنبيهات استهلاك غير طبيعي", desc: "تنبيه عند تجاوز مؤشر الاستهلاك للحد", kind: "toggle" },
      { key: "consumptionLimit", label: "حد تنبيه الاستهلاك", kind: "select", options: ["أعلى من المتوسط بـ 15٪", "أعلى من المتوسط بـ 25٪", "أعلى من المتوسط بـ 40٪"] },
      { key: "syncInterval", label: "فترة المزامنة", kind: "select", options: ["كل ساعة", "كل 6 ساعات", "مرة يومياً"] },
    ],
    defaults: { stationScope: "كل محطات PetroApp الشريكة", autoMatch: "1", consumptionAlert: "1", consumptionLimit: "أعلى من المتوسط بـ 25٪", syncInterval: "كل ساعة" },
    log: [
      { time: "اليوم 08:40", text: "مزامنة 23 عملية تزويد ومطابقتها مع المصروفات", status: "ناجحة" },
      { time: "أمس 22:15", text: "تنبيه استهلاك: شاحنة 15 أعلى من المتوسط", status: "بانتظار المراجعة" },
      { time: "أمس 08:30", text: "مزامنة 19 عملية تزويد", status: "ناجحة" },
    ],
    note: "وضع تجريبي: لا توجد بيانات اعتماد PetroApp حقيقية هنا. الربط الفعلي يحتاج حساب PetroApp للشركة وربط كل مركبة ببطاقتها.",
  },
  {
    id: "zatca", sectionId: "zatca", configSection: "zatca-config",
    title: "الربط مع هيئة الزكاة والضريبة والدخل", en: "ZATCA E-Invoicing",
    desc: "فوترة إلكترونية وفواتير مبيعات: إرسال الفواتير لهيئة الزكاة والضريبة والدخل (ZATCA) واعتمادها مع رمز QR والضريبة 15٪.",
    color: "#4ade80", icon: Landmark, defaultLastSync: "اليوم 09:05",
    metrics: [
      { label: "فواتير مبيعات اليوم", value: "18", sub: "فاتورة صادرة" },
      { label: "معتمدة من الهيئة", value: "17", sub: "تم قبولها" },
      { label: "بانتظار الاعتماد", value: "1", sub: "قيد الإرسال" },
      { label: "ضريبة اليوم", value: "6,412 ر.س", sub: "ضريبة قيمة مضافة 15٪" },
    ],
    settings: [
      { key: "environment", label: "بيئة الربط", kind: "select", options: ["بيئة تجريبية (Sandbox)", "بيئة إنتاجية — تحتاج اعتماد الهيئة"] },
      { key: "taxNumber", label: "الرقم الضريبي", kind: "text" },
      { key: "invoiceType", label: "نوع الفواتير", kind: "select", options: ["فواتير ضريبية + مبسطة", "فواتير ضريبية فقط", "فواتير مبسطة فقط"] },
      { key: "autoSend", label: "إرسال تلقائي للهيئة", desc: "إرسال كل فاتورة مبيعات فور إصدارها", kind: "toggle" },
      { key: "qrCode", label: "تضمين رمز QR", desc: "رمز QR معتمد على كل فاتورة", kind: "toggle" },
    ],
    defaults: { environment: "بيئة تجريبية (Sandbox)", taxNumber: "رقم ضريبي تجريبي — بدون رقم حقيقي", invoiceType: "فواتير ضريبية + مبسطة", autoSend: "1", qrCode: "1" },
    log: [
      { time: "اليوم 09:05", text: "اعتماد 17 فاتورة مبيعات من الهيئة", status: "ناجحة" },
      { time: "اليوم 08:12", text: "فاتورة INV-2026-1045 بانتظار الاعتماد", status: "بانتظار الاعتماد" },
      { time: "أمس 17:40", text: "رفض فاتورة لعدم اكتمال الرقم الضريبي للعميل", status: "مرفوضة" },
    ],
    note: "وضع تجريبي: لا توجد بيانات اعتماد أو شهادة ZATCA حقيقية هنا. الربط الفعلي يحتاج تأهيل الفوترة الإلكترونية وشهادة الربط من الهيئة.",
  },
  {
    id: "gps", sectionId: "gps-link", configSection: "gps-config",
    title: "الربط مع GPS لتتبع المركبات", en: "GPS Fleet Tracking",
    desc: "تتبع المركبات لحظة بلحظة عبر GPS: مواقع وسرعات وحالة أجهزة التتبع وتنبيهات السرعة والدخول والخروج من المناطق.",
    color: "#38bdf8", icon: Satellite, defaultLastSync: "قبل دقيقة",
    metrics: [
      { label: "مركبات متصلة", value: "6 من 8", sub: "جهاز تتبع يعمل" },
      { label: "متحركة الآن", value: "5", sub: "على الطريق" },
      { label: "تنبيهات سرعة اليوم", value: "2", sub: "تجاوز حد السرعة" },
      { label: "دقة الموقع", value: "±5 م", sub: "تجريبي" },
    ],
    settings: [
      { key: "provider", label: "مزود GPS", kind: "select", options: ["مزود GPS تجريبي", "Injaz GPS", "مزود آخر"] },
      { key: "interval", label: "فترة تحديث الموقع", kind: "select", options: ["كل 30 ثانية", "كل دقيقة", "كل 5 دقائق"] },
      { key: "speedAlerts", label: "تنبيهات السرعة", desc: "تنبيه فوري عند تجاوز حد السرعة", kind: "toggle" },
      { key: "geofence", label: "تنبيهات المناطق (Geofence)", desc: "دخول وخروج المركبات من الموانئ والمستودعات", kind: "toggle" },
      { key: "offlineAlert", label: "تنبيه انقطاع الجهاز", desc: "تنبيه إذا توقف جهاز التتبع عن الإرسال", kind: "toggle" },
    ],
    defaults: { provider: "مزود GPS تجريبي", interval: "كل 30 ثانية", speedAlerts: "1", geofence: "1", offlineAlert: "1" },
    log: [
      { time: "قبل دقيقة", text: "تحديث مواقع 6 مركبات متصلة", status: "ناجحة" },
      { time: "اليوم 07:55", text: "تنبيه سرعة: شاحنة 15 — 91 كم/س", status: "بانتظار المراجعة" },
      { time: "اليوم 06:20", text: "انقطاع جهاز تتبع شاحنة 21", status: "غير متصل" },
    ],
    note: "وضع تجريبي: لا توجد بيانات اعتماد GPS حقيقية هنا. الربط الفعلي يحتاج حساب مزود التتبع وأجهزة GPS مركبة على المركبات.",
  },
];

function ProviderPanel({ provider, records, toast, go, detailed }: {
  provider: ProviderDef; records: Rec[]; toast: (m: string) => void;
  go: (id: string) => void; detailed: boolean;
}) {
  const { existing, save } = useConfigRecord(provider.configSection, records);
  const [fields, setFields] = useState<Record<string, string> | null>(null);
  const [busy, setBusy] = useState<"" | "test" | "sync">("");
  const [status, setStatus] = useState<string | null>(null);
  const [lastSync, setLastSync] = useState<string | null>(null);
  const [extraLog, setExtraLog] = useState<{ time: string; text: string; status: string }[]>([]);
  const values = fields ?? { ...provider.defaults, ...(existing?.fields ?? {}) };
  const set = (k: string, v: string) => setFields({ ...values, [k]: v });
  const connStatus = status ?? existing?.fields.status ?? "متصل";
  const syncLabel = lastSync ?? existing?.fields.lastSync ?? provider.defaultLastSync;
  const def = sectionById(provider.sectionId);
  const demoRows = records.filter((r) => r.section === provider.sectionId && !r.archived);
  const nowLabel = () => {
    const d = new Date();
    return `الآن ${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
  };
  const test = () => {
    setBusy("test");
    setTimeout(() => {
      setBusy("");
      setStatus("متصل");
      toast(`نجح اختبار الاتصال التجريبي مع ${provider.en}`);
    }, 700);
  };
  const sync = () => {
    setBusy("sync");
    setTimeout(() => {
      const label = nowLabel();
      setBusy("");
      setStatus("متصل");
      setLastSync(label);
      setExtraLog([{ time: label, text: `مزامنة تجريبية يدوية مع ${provider.en}`, status: "ناجحة" }, ...extraLog]);
      save.mutate({ ...values, status: "متصل", lastSync: label });
      toast(`تمت المزامنة التجريبية مع ${provider.en}`);
    }, 900);
  };
  const actionButtons = (
    <div className="flex flex-wrap gap-2">
      <button type="button" className={`${btnPrimary} flex-1 justify-center`} disabled={busy !== ""}
        aria-label={`مزامنة ${provider.title} الآن`} onClick={sync}>
        <RefreshCw size={16} className={busy === "sync" ? "animate-spin" : ""} />
        {busy === "sync" ? "جارٍ المزامنة…" : "مزامنة الآن"}
      </button>
      <button type="button" className={btnGhost} disabled={busy !== ""}
        aria-label={`اختبار اتصال ${provider.title}`} onClick={test}>
        <PlugZap size={16} /> {busy === "test" ? "جارٍ الاختبار…" : "اختبار الاتصال"}
      </button>
      {!detailed && (
        <button type="button" className={btnGhost} aria-label={`فتح قسم ${provider.title}`}
          onClick={() => go(provider.sectionId)}>
          فتح القسم <ArrowLeft size={15} />
        </button>
      )}
    </div>
  );
  const header = (
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div className="flex items-start gap-3">
        <HexIcon color={provider.color} icon={provider.icon} size={detailed ? 62 : 52} />
        <div className="min-w-0">
          <h2 className="text-lg font-black leading-tight text-white">{provider.title}</h2>
          <p dir="ltr" className="text-left text-[11px] font-black tracking-[.2em]" style={{ color: provider.color }}>
            {provider.en.toUpperCase()}
          </p>
          <p className="mt-1 max-w-xl text-sm leading-snug text-[var(--dim)]">{provider.desc}</p>
        </div>
      </div>
      <div className="flex flex-col items-end gap-1.5">
        <Pill status={connStatus} />
        <span className="text-xs text-[var(--dim)]">آخر مزامنة: <b className="text-white">{syncLabel}</b></span>
        <span className="rounded-full px-2 py-0.5 text-[11px] font-bold"
          style={{ background: "var(--gold-soft)", color: "var(--gold)", border: "1px solid rgba(251,191,36,.4)" }}>
          وضع تجريبي
        </span>
      </div>
    </div>
  );
  const metrics = (
    <div className="grid grid-cols-2 gap-2.5 xl:grid-cols-4">
      {provider.metrics.map((m) => (
        <div key={m.label} className="erp-card-inner rounded-2xl px-3.5 py-3"
          style={{ borderTop: `3px solid ${provider.color}` }}>
          <div className="text-xl font-black leading-none text-white">{m.value}</div>
          <div className="mt-1 text-xs font-bold" style={{ color: provider.color }}>{m.label}</div>
          <div className="text-[11px] text-[var(--dim)]">{m.sub}</div>
        </div>
      ))}
    </div>
  );
  if (!detailed) {
    return (
      <section className="erp-card space-y-4 rounded-3xl p-5" aria-label={provider.title}
        style={{ borderTop: `3px solid ${provider.color}`, boxShadow: `0 14px 34px rgba(0,0,0,.38), 0 0 20px ${provider.color}22` }}>
        {header}
        {metrics}
        {actionButtons}
      </section>
    );
  }
  return (
    <div className="space-y-4">
      <section className="erp-card space-y-4 rounded-3xl p-5" aria-label={provider.title}
        style={{ borderTop: `3px solid ${provider.color}`, boxShadow: `0 14px 34px rgba(0,0,0,.38), 0 0 24px ${provider.color}26` }}>
        {header}
        {metrics}
        {actionButtons}
        <p className="rounded-2xl px-4 py-3 text-sm" style={{ background: "var(--gold-soft)", color: "var(--gold)" }}>
          {provider.note}
        </p>
      </section>
      <div className="grid items-start gap-4 xl:grid-cols-2">
        <section className="erp-card rounded-3xl p-5" aria-label={`إعدادات ${provider.title}`}>
          <h3 className="flex items-center gap-2 font-black text-white">
            <HexIcon color={provider.color} icon={Settings2} size={36} /> إعدادات الربط
          </h3>
          <div className="mt-4 space-y-3">
            {provider.settings.map((st) => st.kind === "toggle" ? (
              <Toggle key={st.key} label={st.label} desc={st.desc}
                value={values[st.key] === "1"} onChange={(v) => set(st.key, v ? "1" : "0")} />
            ) : (
              <label key={st.key} className="block">
                <span className="mb-1.5 block text-sm font-medium">{st.label}</span>
                {st.kind === "select" ? (
                  <select aria-label={st.label} className={inputCls} value={values[st.key] ?? st.options?.[0]}
                    onChange={(e) => set(st.key, e.target.value)}>
                    {st.options?.map((o) => <option key={o} value={o}>{o}</option>)}
                  </select>
                ) : (
                  <input aria-label={st.label} className={inputCls} value={values[st.key] ?? ""}
                    onChange={(e) => set(st.key, e.target.value)} />
                )}
              </label>
            ))}
          </div>
          <button type="button" className={`${btnPrimary} mt-4 w-full justify-center`} disabled={save.isPending}
            aria-label={`حفظ إعدادات ${provider.title}`}
            onClick={() => save.mutate({ ...values, status: connStatus, lastSync: syncLabel },
              { onSuccess: () => toast(`حُفظت إعدادات ${provider.en}`) })}>
            <Check size={16} /> {save.isPending ? "جارٍ الحفظ…" : "حفظ إعدادات الربط"}
          </button>
        </section>
        <section className="erp-card rounded-3xl p-5" aria-label={`سجل مزامنة ${provider.title}`}>
          <h3 className="flex items-center gap-2 font-black text-white">
            <HexIcon color={provider.color} icon={History} size={36} /> سجل المزامنة
          </h3>
          <ul className="mt-3 divide-y divide-[var(--border)]/70">
            {[...extraLog, ...provider.log].map((entry, i) => (
              <li key={i} className="flex items-start gap-3 py-3 text-sm">
                <span className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full"
                  style={{ background: tone(entry.status).dot, boxShadow: `0 0 8px ${tone(entry.status).dot}` }} />
                <span className="flex-1">
                  {entry.text}
                  <span className="block text-xs text-[var(--dim)]">{entry.time}</span>
                </span>
                <Pill status={entry.status} />
              </li>
            ))}
          </ul>
        </section>
      </div>
      <section className="erp-card rounded-3xl p-5" aria-label={`بيانات تجريبية — ${provider.title}`}>
        <h3 className="flex items-center gap-2 font-black text-white">
          <HexIcon color={provider.color} icon={Database} size={36} />
          {provider.id === "zatca" ? "فواتير مبيعات تجريبية" : provider.id === "gps" ? "أجهزة تتبع تجريبية" : "عمليات تزويد تجريبية"}
          <span className="text-xs font-semibold text-[var(--dim)]">{demoRows.length} سجل</span>
        </h3>
        <div className="scroll-thin mt-3 overflow-x-auto">
          <table className="w-full min-w-[640px] text-sm">
            <thead>
              <tr>
                {def.columns.map((c) => (
                  <th key={c.key} className="px-3 py-2.5 text-start font-semibold">{c.label}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {demoRows.map((r) => (
                <tr key={r.id} className="border-b border-[var(--border)]/60">
                  {def.columns.map((c) => (
                    <td key={c.key} className="px-3 py-2.5">
                      {c.key === "status" ? <Pill status={r.fields.status ?? ""} /> : (r.fields[c.key] || "—")}
                    </td>
                  ))}
                </tr>
              ))}
              {demoRows.length === 0 && (
                <tr><td colSpan={def.columns.length} className="px-3 py-10 text-center text-[var(--dim)]">
                  لا توجد بيانات تجريبية بعد — اضغط «مزامنة الآن»
                </td></tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

function Integrations({ records, toast, go, focus }: {
  records: Rec[]; toast: (m: string) => void; go: (id: string) => void; focus?: ProviderId;
}) {
  const { existing, save } = useConfigRecord("integrations-config", records);
  const [fields, setFields] = useState<Record<string, string> | null>(null);
  const [testing, setTesting] = useState(false);
  const [smtpConnected, setSmtpConnected] = useState(false);
  const values = fields ?? { smtpHost: "smtp.example.com", smtpUser: "noreply@example.com", ...(existing?.fields ?? {}) };
  const set = (k: string, v: string) => setFields({ ...values, [k]: v });
  if (focus) {
    const provider = PROVIDERS.find((p) => p.id === focus) ?? PROVIDERS[0]!;
    return (
      <div className="space-y-4">
        <ProviderPanel provider={provider} records={records} toast={toast} go={go} detailed />
        <div className="flex flex-wrap gap-2">
          {PROVIDERS.filter((p) => p.id !== focus).map((p) => (
            <button key={p.id} type="button" className={btnGhost} onClick={() => go(p.sectionId)}
              aria-label={`فتح ${p.title}`}>
              <HexIcon color={p.color} icon={p.icon} size={28} /> {p.title}
            </button>
          ))}
          <button type="button" className={btnGhost} onClick={() => go("integrations")}
            aria-label="فتح مركز التكاملات والربط الخارجي">
            <HexIcon color="#22d3ee" icon={Link2} size={28} /> مركز التكاملات
          </button>
        </div>
      </div>
    );
  }
  return (
    <div className="space-y-4">
      <div className="grid items-start gap-4 xl:grid-cols-3">
        {PROVIDERS.map((p) => (
          <ProviderPanel key={p.id} provider={p} records={records} toast={toast} go={go} detailed={false} />
        ))}
      </div>
      <section className="erp-card rounded-3xl p-5" aria-label="SMTP"
        style={{ borderTop: "3px solid #60a5fa" }}>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <HexIcon color="#60a5fa" icon={Mail} size={52} />
            <div>
              <h2 className="ltr text-start text-lg font-bold text-[var(--navy)]">SMTP</h2>
              <p className="text-sm text-[var(--dim)]">إرسال إشعارات البريد الإلكتروني — وضع تجريبي بدون بيانات اعتماد حقيقية.</p>
            </div>
          </div>
          <Pill status={smtpConnected ? "متصل" : "غير متصل"} />
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <label className="block">
            <span className="mb-1.5 block text-sm font-medium">خادم البريد</span>
            <input aria-label="SMTP خادم البريد" className={`${inputCls} ltr text-left`} value={values.smtpHost ?? ""}
              onChange={(e) => set("smtpHost", e.target.value)} />
          </label>
          <label className="block">
            <span className="mb-1.5 block text-sm font-medium">اسم المستخدم</span>
            <input aria-label="SMTP اسم المستخدم" className={`${inputCls} ltr text-left`} value={values.smtpUser ?? ""}
              onChange={(e) => set("smtpUser", e.target.value)} />
          </label>
        </div>
        <div className="mt-4 flex gap-2">
          <button type="button" className={`${btnPrimary} flex-1 justify-center`} disabled={testing}
            aria-label="اختبار اتصال SMTP"
            onClick={() => {
              setTesting(true);
              setTimeout(() => { setTesting(false); setSmtpConnected(true); toast("نجح اختبار الاتصال مع SMTP"); }, 700);
            }}>
            {testing ? "جارٍ الاختبار…" : "اختبار الاتصال"}
          </button>
          <button type="button" className={btnGhost} disabled={save.isPending}
            aria-label="حفظ إعدادات SMTP"
            onClick={() => save.mutate(values, { onSuccess: () => toast("حُفظت إعدادات SMTP") })}>
            حفظ
          </button>
        </div>
      </section>
    </div>
  );
}

function Roles({ records, toast }: { records: Rec[]; toast: (m: string) => void }) {
  const auth = useAuth();
  const [nu, setNu] = useState({ username: "", password: "", role: "viewer", company: "*", branch: "*" });
  const createUser = useMutation({
    mutationFn: () => api.createUser({ token: auth.token, username: nu.username, password: nu.password,
      role: nu.role as "admin" | "ops" | "fleet" | "accountant" | "customs" | "driver" | "viewer",
      company: nu.company, branch: nu.branch }),
    onSuccess: () => { toast("أُنشئ المستخدم"); setNu({ ...nu, username: "", password: "" }); },
    onError: (e) => toast(e instanceof Error ? e.message : "تعذّر إنشاء المستخدم"),
  });
  const { existing, save } = useConfigRecord("roles-config", records);
  const roles = ["مدير النظام", "مدير عمليات", "مشرف أسطول", "محاسب", "موظف تخليص", "سائق"];
  const modules = ["نظرة عامة", "العملاء", "التخليص الجمركي", "أوامر النقل", "المركبات والسائقين", "الورشة والمخزون", "المالية والعهد", "التقارير", "المحتوى", "المستخدمون"];
  const perms = ["عرض", "إنشاء", "تعديل", "حذف", "اعتماد"];
  const [role, setRole] = useState(roles[1]!);
  const [matrix, setMatrix] = useState<Record<string, boolean> | null>(null);
  const saved: Record<string, boolean> = (() => {
    try { return JSON.parse(existing?.fields.matrix ?? "{}") as Record<string, boolean>; } catch { return {}; }
  })();
  const value = (m: string, p: string) => {
    const k = `${role}|${m}|${p}`;
    if (matrix && k in matrix) return matrix[k]!;
    if (k in saved) return saved[k]!;
    if (role === "مدير النظام") return true;
    if (p === "عرض") return true;
    if (role === "سائق") return m === "نظرة عامة" && p === "تعديل";
    if (role === "محاسب") return m.startsWith("المالية") || m === "التقارير";
    return p !== "حذف";
  };
  const users = records.filter((r) => r.section === "users" && !r.archived);
  return (
    <div className="space-y-4">
      {auth.user.role === "admin" && (
        <div className="erp-card rounded-3xl p-5 shadow-sm">
          <h2 className="text-lg font-bold text-[var(--navy)]">إنشاء مستخدم (صلاحيات مفروضة على السيرفر)</h2>
          <div className="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
            <input aria-label="اسم المستخدم الجديد" placeholder="اسم المستخدم" className={inputCls} value={nu.username} onChange={(e) => setNu({ ...nu, username: e.target.value })} />
            <input aria-label="كلمة سر المستخدم الجديد" type="password" placeholder="كلمة السر (10+)" className={inputCls} value={nu.password} onChange={(e) => setNu({ ...nu, password: e.target.value })} />
            <select aria-label="دور المستخدم الجديد" className={inputCls} value={nu.role} onChange={(e) => setNu({ ...nu, role: e.target.value })}>
              <option value="admin">مدير النظام</option><option value="ops">مدير عمليات</option>
              <option value="fleet">مشرف أسطول</option><option value="accountant">محاسب</option>
              <option value="customs">موظف تخليص</option><option value="driver">سائق</option>
              <option value="viewer">عرض فقط</option>
            </select>
            <input aria-label="شركة المستخدم" placeholder="الشركة (* للكل)" className={inputCls} value={nu.company} onChange={(e) => setNu({ ...nu, company: e.target.value })} />
            <input aria-label="فرع المستخدم" placeholder="الفرع (* للكل)" className={inputCls} value={nu.branch} onChange={(e) => setNu({ ...nu, branch: e.target.value })} />
          </div>
          <button type="button" className={`${btnPrimary} mt-3`} disabled={createUser.isPending} onClick={() => createUser.mutate()}>إنشاء المستخدم</button>
        </div>
      )}
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {roles.map((r) => (
          <button key={r} type="button" onClick={() => setRole(r)} aria-pressed={role === r}
            className="erp-card rounded-3xl p-4 text-start transition hover:brightness-110"
            style={role === r ? { outline: "2px solid #c084fc", boxShadow: "0 0 22px rgba(192,132,252,.3)" } : undefined}>
            <span className="flex items-center gap-2.5 font-bold text-[var(--navy)]">
              <HexIcon color="#c084fc" icon={KeyRound} size={36} /> {r}
            </span>
            <span className="mt-1 block text-sm text-[var(--dim)]">
              {users.filter((u) => u.fields.role === r).length} مستخدم
            </span>
          </button>
        ))}
      </div>
      <div className="erp-card rounded-3xl p-5 shadow-sm">
        <h2 className="text-lg font-bold text-[var(--navy)]">مصفوفة صلاحيات: {role}</h2>
        <div className="scroll-thin mt-3 overflow-x-auto">
          <table className="w-full min-w-[560px] text-sm">
            <thead>
              <tr className="border-b border-[var(--border)]">
                <th className="px-3 py-2.5 text-start font-semibold text-[var(--dim)]">الوحدة</th>
                {perms.map((p) => <th key={p} className="px-3 py-2.5 font-semibold text-[var(--dim)]">{p}</th>)}
              </tr>
            </thead>
            <tbody>
              {modules.map((m) => (
                <tr key={m} className="border-b border-[var(--border)]/60">
                  <td className="px-3 py-2.5 font-medium">{m}</td>
                  {perms.map((p) => (
                    <td key={p} className="px-3 py-2.5 text-center">
                      <input type="checkbox" aria-label={`${m} - ${p}`} checked={value(m, p)}
                        disabled={role === "مدير النظام"}
                        className="h-5 w-5 accent-[#22d3ee]"
                        onChange={(e) => setMatrix({ ...(matrix ?? {}), [`${role}|${m}|${p}`]: e.target.checked })} />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="mt-4 flex justify-end">
          <button type="button" className={btnPrimary} disabled={save.isPending}
            onClick={() => save.mutate({ matrix: JSON.stringify({ ...saved, ...(matrix ?? {}) }) },
              { onSuccess: () => toast(`حُفظت صلاحيات ${role}`) })}>
            <Check size={16} /> حفظ الصلاحيات
          </button>
        </div>
      </div>
    </div>
  );
}

function Trips({ def, records, toast }: { def: SectionDef; records: Rec[]; toast: (m: string) => void }) {
  const qc = useQueryClient();
  const auth = useAuth();
  const steps = def.statuses;
  const trips = records.filter((r) => r.section === def.id && !r.archived);
  const advance = useMutation({
    mutationFn: (r: Rec) => {
      const next = steps[Math.min(steps.indexOf(r.status) + 1, steps.length - 1)]!;
      return api.saveRecord({ token: auth.token, id: r.id, section: def.id, fields: { ...r.fields, status: next } });
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["records"] }); toast("تم تحديث خطوة الرحلة"); },
    onError: () => toast("تعذّر تحديث الرحلة"),
  });
  return (
    <div className="grid gap-4 md:grid-cols-2">
      {trips.map((r) => {
        const stepIdx = Math.max(0, steps.indexOf(r.status));
        return (
          <article key={r.id} className="erp-card rounded-3xl p-5 shadow-sm">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="ltr text-start font-bold text-[var(--navy)]">{r.code}</h3>
                <p className="mt-0.5 text-sm text-[var(--dim)]">{r.fields.route} · {r.fields.vehicle} · {r.fields.customer}</p>
              </div>
              <Pill status={r.status} />
            </div>
            <ol className="mt-5 flex items-center" aria-label="خطوات الرحلة">
              {steps.map((s, i) => (
                <li key={s} className="flex flex-1 items-center last:flex-none">
                  <div className="flex flex-col items-center gap-1.5">
                    <span className="hex-clip grid h-9 w-8 place-items-center text-xs font-black"
                      style={{ background: i <= stepIdx ? "linear-gradient(150deg,#67e8f9,#22d3ee 60%,#0e7c86)" : "rgba(255,255,255,.12)", color: i <= stepIdx ? "#04263b" : "var(--dim)", filter: i <= stepIdx ? "drop-shadow(0 0 7px rgba(34,211,238,.55))" : undefined }}>
                      {i < stepIdx ? <Check size={15} /> : i + 1}
                    </span>
                    <span className="whitespace-nowrap text-[11px] font-medium" style={{ color: i <= stepIdx ? "var(--navy)" : "var(--dim)" }}>{s}</span>
                  </div>
                  {i < steps.length - 1 && (
                    <span className="mx-1 mb-5 h-1 flex-1 rounded-full" style={{ background: i < stepIdx ? "var(--accent)" : "var(--border)" }} />
                  )}
                </li>
              ))}
            </ol>
            <div className="mt-4 flex gap-2">
              {stepIdx < steps.length - 1 ? (
                <button type="button" className={`${btnPrimary} flex-1 justify-center`}
                  disabled={advance.isPending} onClick={() => advance.mutate(r)}>
                  الخطوة التالية: {steps[stepIdx + 1]}
                </button>
              ) : (
                <button type="button" className={`${btnPrimary} flex-1 justify-center`} style={{ background: "linear-gradient(135deg,#16a34a,#15803d)" }}
                  onClick={() => toast("تم إرفاق إثبات التسليم للرحلة")}>
                  <BadgeCheck size={16} /> إثبات التسليم
                </button>
              )}
            </div>
          </article>
        );
      })}
      {trips.length === 0 && <EmptyState def={def} />}
    </div>
  );
}

function MediaLibrary({ def, records, toast }: { def: SectionDef; records: Rec[]; toast: (m: string) => void }) {
  const qc = useQueryClient();
  const auth = useAuth();
  const [q, setQ] = useState("");
  const [previews, setPreviews] = useState<Record<number, string>>({});
  const fileRef = useRef<HTMLInputElement>(null);
  const items = records.filter((r) => r.section === def.id && !r.archived)
    .filter((r) => !q.trim() || r.title.includes(q.trim()));
  const del = useMutation({
    mutationFn: (id: number) => api.deleteRecord({ token: auth.token, id }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["records"] }); toast("تم حذف الصورة"); },
  });
  const upload = async (file: File) => {
    try {
      const { record } = await api.uploadFile({ token: auth.token, section: def.id,
        name: file.name, mime: file.type || "image/png", dataBase64: await fileToBase64(file),
        fields: { name: file.name, size: `${(file.size / 1024 / 1024).toFixed(1)} MB`, date: todayRiyadh(), hue: String(Math.floor(Math.random() * 360)) },
      });
      setPreviews({ ...previews, [record.id]: URL.createObjectURL(file) });
      qc.invalidateQueries({ queryKey: ["records"] });
      toast("تم رفع الصورة وحفظها");
    } catch (e) {
      toast(e instanceof Error ? e.message : "تعذّر رفع الصورة");
    }
  };
  // Load stored previews from the server for images uploaded earlier.
  useEffect(() => {
    let live = true;
    for (const r of items) {
      if (!r.fields.fileId || previews[r.id]) continue;
      void api.getFile({ token: auth.token, fileId: r.fields.fileId })
        .then((f) => { if (live) setPreviews((p) => ({ ...p, [r.id]: `data:${f.mime};base64,${f.dataBase64}` })); })
        .catch(() => undefined);
    }
    return () => { live = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items.length]);
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2 erp-card rounded-3xl p-4 shadow-sm">
        <div className="relative min-w-52 flex-1">
          <Search size={17} className="absolute top-1/2 -translate-y-1/2 text-[var(--dim)]" style={{ insetInlineStart: 12 }} />
          <input aria-label="بحث في الصور" placeholder="ابحث عن صورة…" value={q} onChange={(e) => setQ(e.target.value)}
            className="w-full rounded-xl border border-[rgba(103,232,249,.25)] bg-[rgba(3,22,39,.65)] py-2 pe-3 ps-10 text-sm text-white outline-none focus:border-[var(--accent)]" />
        </div>
        <button type="button" className={btnPrimary} onClick={() => fileRef.current?.click()}>
          <Upload size={16} /> رفع صورة
        </button>
        <input ref={fileRef} type="file" accept="image/*" className="hidden" aria-label="اختيار صورة"
          onChange={(e) => { const f = e.target.files?.[0]; if (f) void upload(f); e.target.value = ""; }} />
      </div>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-4">
        {items.map((r) => {
          const hue = Number(r.fields.hue ?? 190);
          return (
            <article key={r.id} className="overflow-hidden erp-card rounded-3xl shadow-sm">
              {previews[r.id] ? (
                <img src={previews[r.id]} alt={r.title} className="h-36 w-full object-cover" />
              ) : (
                <div className="grid h-36 place-items-center" role="img" aria-label={r.title}
                  style={{ background: `linear-gradient(140deg,hsl(${hue} 55% 32%),hsl(${(hue + 60) % 360} 60% 48%))` }}>
                  <Images size={34} className="text-white/80" />
                </div>
              )}
              <div className="p-3.5">
                <h3 className="truncate text-sm font-bold text-[var(--navy)]">{r.title}</h3>
                <p className="text-xs text-[var(--dim)]">{r.fields.size} · {r.fields.date}</p>
                <div className="mt-2.5 flex gap-2">
                  <button type="button" className={`${btnGhost} flex-1 justify-center !py-1.5 text-xs`}
                    onClick={() => {
                      if (r.fields.fileId) void downloadStoredFile(auth.token, r.fields.fileId, toast);
                      else toast("لا يوجد ملف محفوظ لهذه الصورة");
                    }}>
                    تنزيل الصورة
                  </button>
                  <button type="button" aria-label={`حذف ${r.title}`} className="rounded-xl p-2 hover:bg-[var(--rose-soft)]"
                    style={{ color: "var(--rose)" }} onClick={() => del.mutate(r.id)}>
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
            </article>
          );
        })}
      </div>
      {items.length === 0 && <EmptyState def={def} onAdd={() => fileRef.current?.click()} />}
    </div>
  );
}

/* زر الشريط العلوي بشكل جديد: أيقونة سداسية ملوّنة وعنوان صغير تحتها */
function TopAction({ label, ariaLabel, color, icon: Icon, badge, badgeBg, onClick, className = "" }: {
  label: string; ariaLabel: string; color: string; icon: LucideIcon;
  badge?: number; badgeBg?: string; onClick: () => void; className?: string;
}) {
  return (
    <button type="button" aria-label={ariaLabel} onClick={onClick}
      className={`relative flex shrink-0 flex-col items-center gap-0 rounded-2xl px-1 py-0.5 transition hover:bg-white/5 ${className}`}>
      <HexIcon color={color} icon={Icon} size={40} />
      <span className="hidden text-[10px] font-bold leading-tight xl:block" style={{ color }}>{label}</span>
      {badge !== undefined && badge > 0 && (
        <span className="absolute -top-0.5 -end-0.5 z-10 grid h-5 min-w-5 place-items-center rounded-full px-1 text-[10px] font-black text-white"
          style={{ background: badgeBg ?? "#be123c", boxShadow: "0 0 10px rgba(0,0,0,.45)" }}>{badge}</span>
      )}
    </button>
  );
}

/* ---------------- App shell: top bar + grouped modules, no sidebar ---------------- */
export function App() {
  const qc = useQueryClient();
  const [auth, setAuth] = useState<{ token: string; user: SessionUser } | null>(null);
  const authed = auth !== null;
  const [section, setSection] = useState("overview");
  const [palette, setPalette] = useState(false);
  const [lang, setLangState] = useState<LangCode>(() => {
    const saved = localStorage.getItem("global-erp-lang");
    return LANGS.some((l) => l.code === saved) ? (saved as LangCode) : "ar";
  });
  const setLang = (v: LangCode) => {
    setLangState(v);
    localStorage.setItem("global-erp-lang", v);
  };
  const [bellOpen, setBellOpen] = useState(false);
  const [toastMsg, setToastMsg] = useState("");
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const toast = (m: string) => {
    setToastMsg(m);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToastMsg(""), 3200);
  };

  // M-06 client side: pagination is PER SECTION — entering a section loads
  // its first server page, further pages of that same section on demand
  // (button below). Small auxiliary sections a page needs (config records,
  // users, provider rows) ride along on page 1. Dashboard numbers come
  // from dashboardStats aggregates, not from loaded pages.
  const auxSections = (id: string): string[] => {
    const d = sectionById(id);
    if (d.kind === "settings") return [`${id}-config`];
    if (d.kind === "integrations") return ["integrations-config", "petroapp", "petroapp-config", "zatca", "zatca-config", "gps-link", "gps-config"];
    if (d.kind === "roles") return ["roles-config", "users"];
    return [];
  };
  const recordsQ = useInfiniteQuery({
    queryKey: ["records", auth?.token, section],
    initialPageParam: 1,
    queryFn: async ({ pageParam }) => {
      const token = auth!.token;
      const r = await api.listRecords({ token, section, page: pageParam, pageSize: 200 });
      if (pageParam === 1) {
        const aux = await Promise.all(auxSections(section).map(async (sec) => {
          try { return (await api.listRecords({ token, section: sec, page: 1, pageSize: 200 })).records; }
          catch { return []; }
        }));
        return { ...r, records: [...r.records, ...aux.flat()] };
      }
      return r;
    },
    getNextPageParam: (last) => (last.hasMore ? last.page + 1 : undefined),
    enabled: authed,
  });
  const statsQ = useQuery({
    queryKey: ["dashboard-stats", auth?.token, section],
    queryFn: () => api.dashboardStats({ token: auth!.token }),
    enabled: authed,
  });
  // Demo seed is manual, admin-only, and the server refuses on non-empty data.
  const seed = useMutation({
    mutationFn: () => api.seedDemo({ token: auth!.token }),
    onSuccess: (r) => { qc.invalidateQueries({ queryKey: ["records"] }); qc.invalidateQueries({ queryKey: ["dashboard-stats"] }); toast(r.seeded ? `زُرعت ${r.seeded} بيانات تجريبية` : "البيانات موجودة بالفعل — لم يتغير شيء"); },
    onError: (e) => toast(e instanceof Error ? e.message : "تعذّر الزرع"),
  });

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        if (authed) setPalette(true);
      }
      if (e.key === "Escape") { setPalette(false); setBellOpen(false); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [authed]);

  useEffect(() => {
    document.documentElement.dir = langDir(lang);
    document.documentElement.lang = lang;
  }, [lang]);

  if (!authed) {
    return (
      <div>
        <Login onLogin={(sec, token, user) => { setSection(sec); setAuth({ token, user }); }} toast={toast} />
        {toastMsg && <Toast msg={toastMsg} />}
      </div>
    );
  }

  const def = sectionById(section);
  const records = recordsQ.data?.pages.flatMap((p) => p.records) ?? [];
  const recordsTotal = recordsQ.data?.pages[0]?.total ?? 0;
  const stats = statsQ.data;
  const newContacts = stats
    ? stats.counts.filter((c) => c.section === "contact-requests" && c.status === "جديد" && !c.archived).reduce((a, c) => a + c.n, 0)
    : 0;
  const alerts = (stats?.alertRecords ?? []).filter((r) =>
    (r.section === "documents" && r.status !== "ساري") ||
    (r.section === "workshop" && r.status === "متأخر")).slice(0, 6);
  const go = (id: string) => { setSection(id); setBellOpen(false); window.scrollTo({ top: 0 }); };
  const DefIcon = icon(def.icon);
  const group = groupOf(def.id);

  return (
    <AuthCtx.Provider value={auth}>
    <div dir={langDir(lang)} lang={lang} className="min-h-screen text-[var(--text)]">
      <header className="sticky top-0 z-30 border-b border-[rgba(103,232,249,.22)] pt-safe backdrop-blur"
        style={{ background: "rgba(4,24,43,.92)", boxShadow: "0 10px 30px rgba(0,0,0,.35)" }}>
        {/* ترتيب جديد للشريط العلوي: الحساب والخروج ← اللغة ← الموقع ← الرسائل
            ← التنبيهات ← البحث ← ERP ← الشعار في الطرف الآخر */}
        <div className="mx-auto flex max-w-[1500px] items-center gap-1.5 px-3 py-2.5 sm:gap-2 sm:px-4 lg:px-6">
          <div className="hidden items-center gap-2 md:flex" aria-label="الحساب الحالي">
            <HexIcon color="#c084fc" icon={ShieldCheck} size={42} />
            <div className="hidden leading-tight xl:block">
              <div className="text-sm font-semibold text-white">{auth.user.username} · {auth.user.role}</div>
              <div className="flex items-center gap-1.5 text-xs text-[var(--dim)]">
                <span className="h-2 w-2 rounded-full bg-cyan-300" style={{ boxShadow: "0 0 8px #22d3ee" }} />
                {t(lang, "protectedSession")}
              </div>
            </div>
          </div>
          <TopAction label={t(lang, "logout")} ariaLabel="تسجيل الخروج" color="#fb7185" icon={LogOut}
            onClick={() => { void api.logout({ token: auth.token }).catch(() => {}); setAuth(null); qc.clear(); }} />
          <label className="relative shrink-0">
            <span className="sr-only">{t(lang, "language")}</span>
            <Languages size={16} className="pointer-events-none absolute top-1/2 -translate-y-1/2 text-amber-300" style={{ insetInlineStart: 9 }} />
            <select aria-label={t(lang, "language")}
              className="w-[112px] rounded-xl border border-[rgba(251,191,36,.55)] bg-[rgba(3,22,39,.75)] py-2 pe-2 ps-8 text-xs font-bold text-white sm:w-[136px] sm:text-sm"
              style={{ boxShadow: "0 0 14px rgba(251,191,36,.18)" }}
              value={lang}
              onChange={(e) => {
                const v = e.target.value as LangCode;
                setLang(v);
                toast(LANGS.find((l) => l.code === v)?.native ?? v);
              }}>
              {LANGS.map((l) => <option key={l.code} value={l.code}>{l.native}</option>)}
            </select>
          </label>
          <TopAction label={t(lang, "site")} ariaLabel="عرض الموقع" color="#60a5fa" icon={Globe}
            className="hidden sm:flex" onClick={() => go("site-pages")} />
          <TopAction label={t(lang, "messages")} ariaLabel="طلبات التواصل" color="#2dd4bf" icon={MessagesSquare}
            badge={newContacts} badgeBg="#0d9488" onClick={() => go("contact-requests")} />
          <div className="relative shrink-0">
            <TopAction label={t(lang, "alerts")} ariaLabel="الإشعارات" color="#fbbf24" icon={BellRing}
              badge={alerts.length} onClick={() => setBellOpen(!bellOpen)} />
            {bellOpen && (
              <div className="absolute start-0 top-full z-40 mt-2 w-80 max-w-[calc(100vw-2rem)] erp-card rounded-3xl p-3 shadow-2xl">
                <p className="px-2 py-1 font-bold text-[var(--navy)]">{t(lang, "notifications")}</p>
                {alerts.length === 0 && <p className="px-2 py-3 text-sm text-[var(--dim)]">{t(lang, "noNotifications")}</p>}
                {alerts.map((a) => (
                  <button key={a.id} type="button" className="flex w-full items-center gap-2.5 rounded-2xl px-2 py-2.5 text-start text-sm hover:bg-[var(--surface2)]"
                    onClick={() => go(a.section)}>
                    <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: tone(a.status).dot }} />
                    <span className="flex-1">{a.title} — {a.status}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
          <button type="button" aria-label="بحث سريع ⌘K" onClick={() => setPalette(true)}
            className="hidden min-w-0 flex-1 items-center gap-2 border border-[rgba(103,232,249,.3)] bg-[rgba(3,22,39,.65)] px-4 py-2 text-sm text-[var(--dim)] transition hover:border-[var(--accent)] md:flex lg:max-w-md"
            style={{ clipPath: "polygon(16px 0, 100% 0, calc(100% - 16px) 100%, 0 100%)" }}>
            <Radar size={17} className="shrink-0 text-cyan-300" />
            <span className="truncate">{t(lang, "searchAll")}</span>
            <span className="ltr ms-auto rounded bg-cyan-300/15 px-1.5 text-[11px] font-bold text-cyan-200">⌘K</span>
          </button>
          <span dir="ltr" className="ms-auto hidden shrink-0 items-center gap-1.5 border border-cyan-300/35 bg-cyan-300/10 px-4 py-2 text-[11px] font-black tracking-[.22em] text-cyan-200 xl:flex"
            style={{
              clipPath: "polygon(12px 0, 100% 0, calc(100% - 12px) 100%, 0 100%)",
              boxShadow: "0 0 16px rgba(34,211,238,.25)",
            }}>
            ERP SYSTEM
          </span>
          <button type="button" aria-label="لوحة التحكم — شركة جلوبال للخدمات اللوجستية" onClick={() => go("overview")}
            className="ms-auto shrink-0 text-start xl:ms-0">
            <span className="sm:hidden"><Logo compact /></span>
            <span className="hidden sm:block"><Logo /></span>
          </button>
        </div>
        <div className="mx-auto max-w-[1500px]">
          <TopNav current={section} go={go} lang={lang} openPalette={() => setPalette(true)} />
        </div>
      </header>

      <main className="mx-auto max-w-[1500px] px-4 py-5 pb-28 lg:px-6 lg:pb-safe">
        {/* عنوان القسم مدمج في سطر واحد بدل بطاقة البطل الكبيرة */}
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <HexIcon color={sectionColor(def.id)} icon={DefIcon} size={52} />
          <div className="min-w-0 flex-1">
            <p className="flex flex-wrap items-center gap-2 text-xs font-bold" style={{ color: group?.color ?? "#22d3ee" }}>
              {group ? groupLabel(group.id, lang) : t(lang, "dashboard")}
              <span dir="ltr" className="text-[10px] font-black tracking-[.25em] text-cyan-300">{def.eyebrow}</span>
            </p>
            <h1 className="text-2xl font-black leading-tight text-white lg:text-[30px]">
              {def.id === "overview" ? t(lang, "overviewTitle") : sectionTitle(def, lang)}
            </h1>
            <p className="text-sm text-[var(--dim)]">{def.desc}</p>
          </div>
          <span className="hidden items-center gap-2 rounded-full px-3 py-1.5 text-xs font-semibold md:flex"
            style={{ background: "var(--gold-soft)", color: "var(--gold)", border: "1px solid rgba(251,191,36,.4)" }}>
            <CalendarDays size={14} /> بيانات تجريبية
          </span>
        </div>

        <div className="mt-5" key={section}>
          {auth.user.role === "admin" && stats && stats.total === 0 ? (
            <div className="erp-card rounded-3xl p-10 text-center shadow-sm">
              <p className="font-semibold text-[var(--navy)]">قاعدة البيانات فارغة</p>
              <p className="mt-1 text-sm text-[var(--dim)]">يمكنك زرع بيانات تجريبية للعرض، أو البدء بإدخال بياناتك من الأقسام.</p>
              <button type="button" className={`${btnPrimary} mt-4`} disabled={seed.isPending}
                onClick={() => seed.mutate()}>زرع بيانات تجريبية</button>
            </div>
          ) : recordsQ.isPending || seed.isPending ? (
            <div className="erp-card rounded-3xl p-14 text-center shadow-sm">
              <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-[var(--accent-soft)] border-t-[var(--accent)]" />
              <p className="mt-4 font-medium text-[var(--dim)]">جارٍ التحميل…</p>
            </div>
          ) : recordsQ.isError ? (
            <div className="erp-card rounded-3xl p-10 text-center shadow-sm">
              <p className="font-semibold" style={{ color: "var(--rose)" }}>تعذّر تحميل البيانات</p>
              <button type="button" className={`${btnPrimary} mt-4`}
                onClick={() => recordsQ.refetch()}>إعادة المحاولة</button>
            </div>
          ) : def.kind === "overview" ? (
            <Overview records={records} stats={stats} go={go} toast={toast} onRefresh={() => { void recordsQ.refetch(); void statsQ.refetch(); }} lang={lang} />
          ) : def.kind === "tracking" ? (
            <Tracking toast={toast} go={go} />
          ) : def.kind === "report" ? (
            <ReportPage def={def} records={records} toast={toast} />
          ) : def.kind === "settings" ? (
            <SettingsPage def={def} records={records} toast={toast} />
          ) : def.kind === "integrations" ? (
            <Integrations records={records} toast={toast} go={go}
              focus={def.id === "zatca" ? "zatca" : def.id === "gps-link" ? "gps" : def.id === "petroapp" ? "petro" : undefined} />
          ) : def.kind === "roles" ? (
            <Roles records={records} toast={toast} />
          ) : def.kind === "trips" ? (
            <Trips def={def} records={records} toast={toast} />
          ) : def.kind === "media" ? (
            <MediaLibrary def={def} records={records} toast={toast} />
          ) : (
            <TablePage def={def} records={records} toast={toast} />
          )}
        </div>

        {recordsQ.hasNextPage && (
          <div className="mt-5 text-center">
            <button type="button" className={btnGhost} disabled={recordsQ.isFetchingNextPage}
              onClick={() => void recordsQ.fetchNextPage()}>
              {recordsQ.isFetchingNextPage ? "جارٍ التحميل…" :
                `تحميل المزيد من سجلات هذا القسم (${records.filter((r) => r.section === section).length} من ${recordsTotal})`}
            </button>
          </div>
        )}

        <footer className="mt-8 pb-4 text-center text-xs text-[var(--dim)]">
          شركة جلوبال للخدمات اللوجستية | <span dir="ltr" className="font-bold tracking-widest text-cyan-300">ERP SYSTEM</span> — نسخة تجريبية ببيانات وهمية
        </footer>
      </main>

      <MobileDock current={section} go={go} openPalette={() => setPalette(true)} lang={lang} />
      {palette && <Palette close={() => setPalette(false)} go={go} lang={lang} />}
      {toastMsg && <Toast msg={toastMsg} />}
    </div>
    </AuthCtx.Provider>
  );
}

function Toast({ msg }: { msg: string }) {
  return (
    <div role="status" className="fade-up fixed bottom-24 start-1/2 z-[60] lg:bottom-6 flex -translate-x-1/2 items-center gap-2 rounded-2xl px-5 py-3 text-sm font-semibold text-white shadow-2xl"
      style={{ background: "linear-gradient(135deg,#0a2e4d,#051c31)", border: "1px solid rgba(103,232,249,.4)", boxShadow: "0 0 24px rgba(34,211,238,.35)", translate: "0 0" }}>
      <Check size={17} style={{ color: "var(--accent2)" }} /> {msg}
    </div>
  );
}

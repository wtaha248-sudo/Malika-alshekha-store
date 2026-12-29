// Shared section configuration for the Global Logistics Services fleet ERP console.
// Used by the client (nav, columns, filters) and the server (demo seed).

export interface ColumnDef { key: string; label: string; options?: string[]; placeholder?: string }

/** أنواع الصيانة المعتمدة في قسم الأسطول والصيانة */
export const MAINTENANCE_TYPES = [
  "قطع غيار",
  "صيانة بلوف",
  "برمجة وكمبيوتر",
  "كفرات",
  "بطاريات",
  "بنشر",
  "إصلاح على الطريق",
  "قطع غيار على الطريق",
  "تغيير زيوت",
  "مخرطة",
  "إصلاح مكيفات",
  "فلاتر زيت",
  "فلاتر ديزل",
  "فلاتر هواء",
] as const;
export type SectionKind =
  | "overview" | "tracking" | "table" | "cards" | "report" | "settings"
  | "integrations" | "roles" | "trips" | "media" | "upload";

export interface SectionDef {
  id: string;
  title: string;
  en: string;
  eyebrow: string;
  desc: string;
  icon: string;
  group: string;
  kind: SectionKind;
  columns: ColumnDef[];
  statuses: string[];
  tabs?: string[];
  addLabel?: string;
  readonly?: boolean;
  kpis?: { label: string; status?: string }[];
}

const C = (key: string, label: string): ColumnDef => ({ key, label });
const code = C("code", "الكود");
const status = C("status", "الحالة");
const branch = C("branch", "الفرع");
const date = C("date", "التاريخ");
const amount = C("amount", "المبلغ (ر.س)");

export const GROUPS = [
  "نظرة عامة",
  "إدارة العمليات",
  "نظام إدارة الأسطول",
  "المالية والعهد",
  "إدارة المحتوى",
  "التواصل مع العملاء",
  "المستخدمون والصلاحيات",
] as const;

export const SECTIONS: SectionDef[] = [
  // ---- نظرة عامة / إدارة العمليات ----
  { id: "overview", title: "نظرة عامة", en: "Overview", eyebrow: "OPERATIONS OVERVIEW", desc: "لوحة التحكم والعمليات — مؤشرات الأسطول والتنبيهات والنشاط الحديث في مكان واحد.", icon: "LayoutDashboard", group: "نظرة عامة", kind: "overview", columns: [], statuses: [] },
  { id: "org", title: "الهيكل التنظيمي", en: "Organization", eyebrow: "ORGANIZATION", desc: "الشركات والفروع ومراكز التكلفة ونطاق الوصول.", icon: "Building2", group: "إدارة العمليات", kind: "table", tabs: ["الشركات", "الفروع", "مراكز التكلفة", "نطاق الوصول"], addLabel: "إضافة عنصر",
    columns: [code, C("nameAr", "الاسم بالعربية"), C("nameEn", "الاسم بالإنجليزية"), C("company", "الشركة"), status], statuses: ["نشط", "موقوف"] },
  { id: "customers", title: "العملاء", en: "Customers", eyebrow: "CUSTOMER RELATIONSHIPS", desc: "ملفات العملاء وبيانات التواصل والعناوين والأرقام الضريبية.", icon: "Users", group: "إدارة العمليات", kind: "cards", addLabel: "عميل جديد",
    columns: [C("nameAr", "الاسم بالعربية"), C("nameEn", "الاسم بالإنجليزية"), code, C("phone", "الهاتف"), C("email", "البريد الإلكتروني"), C("city", "المدينة"), C("address", "العنوان"), C("tax", "الرقم الضريبي / السجل"), status, C("notes", "ملاحظات")], statuses: ["نشط", "موقوف", "جديد"] },
  { id: "customs", title: "التخليص الجمركي", en: "Customs Clearance", eyebrow: "CUSTOMS CLEARANCE", desc: "معاملات التخليص ومراحلها من الوصول حتى تسليم الأصول.", icon: "Stamp", group: "إدارة العمليات", kind: "table", addLabel: "معاملة جديدة",
    columns: [C("code", "المعاملة"), C("customer", "العميل"), C("bol", "بوليصة الشحن / الوكيل"), C("route", "المسار والموانئ"), C("containers", "الحاويات / الباركود"), C("stage", "المرحلة"), C("claims", "المطالبات المالية"), C("handover", "تسليم الأصول"), status],
    statuses: ["مرحلة 1 - وصول", "مرحلة 2 - فحص", "مرحلة 3 - رسوم", "مرحلة 4 - فسح", "مرحلة 5 - نقل", "مرحلة 6 - تسليم", "مرحلة 7 - إغلاق", "بانتظار التسليم", "مدفوعة"],
    kpis: [{ label: "إجمالي المعاملات" }, { label: "بانتظار التسليم", status: "بانتظار التسليم" }, { label: "مدفوعة / قيد الحركة", status: "مدفوعة" }] },
  { id: "tracking", title: "التتبّع المباشر", en: "Live Tracking", eyebrow: "LIVE TRACKING", desc: "مواقع المركبات لحظة بلحظة وحالتها وسرعتها وآخر تحديث.", icon: "MapPin", group: "إدارة العمليات", kind: "tracking", columns: [], statuses: ["متحرك", "متوقف", "غير متصل"] },

  // ---- نظام إدارة الأسطول: المدخلات ----
  { id: "routes", title: "المسارات", en: "Routes", eyebrow: "FLEET INPUTS", desc: "مسارات النقل بين المدن والموانئ والمسافات والمدد المتوقعة.", icon: "Route", group: "نظام إدارة الأسطول", kind: "table", tabs: ["المسارات", "البيانات المرجعية"], addLabel: "مسار جديد",
    columns: [C("route", "المسار (من → إلى)"), C("distance", "المسافة (كم)"), C("duration", "المدة المتوقعة"), C("service", "نوع الخدمة"), status], statuses: ["نشط", "موقوف"] },
  { id: "pricing", title: "التسعيرة", en: "Pricing", eyebrow: "FLEET INPUTS", desc: "أسعار النقل لكل مسار وخدمة وحجم حاوية حسب الشركة.", icon: "Tags", group: "نظام إدارة الأسطول", kind: "table", addLabel: "سعر جديد",
    columns: [C("company", "الشركة"), C("route", "المسار"), C("service", "الخدمة"), C("size", "حجم الحاوية"), C("price", "السعر (ر.س)"), status], statuses: ["ساري", "منتهي"] },
  // العمليات
  { id: "assignments", title: "التعميدات وتوزيع الحاويات", en: "Assignments", eyebrow: "FLEET OPERATIONS", desc: "تعميدات الشحنات وتوزيع الحاويات على المركبات والسائقين.", icon: "Container", group: "نظام إدارة الأسطول", kind: "table", addLabel: "تعميد جديد",
    columns: [C("code", "التعميد / الشحنة"), C("customer", "العميل"), C("containers", "الحاويات"), C("route", "المسار"), status, C("window", "الاستلام / التسليم")], statuses: ["جديد", "موزّع", "قيد التنفيذ", "مكتمل"] },
  { id: "contracts", title: "عقود النقل", en: "Transport Contracts", eyebrow: "FLEET OPERATIONS", desc: "عقود النقل مع العملاء وأسعارها لكل مسار وخدمة وحجم حاوية.", icon: "FileSignature", group: "نظام إدارة الأسطول", kind: "table", addLabel: "إنشاء عقد",
    columns: [C("code", "رقم العقد"), C("customer", "العميل"), C("service", "الخدمة"), status, C("period", "المدة"), C("rates", "الأسعار (مسار / خدمة / حجم)")], statuses: ["ساري", "قيد التجديد", "منتهي"] },
  { id: "orders", title: "أوامر النقل", en: "Transport Orders", eyebrow: "FLEET OPERATIONS", desc: "أوامر النقل اليومية وإسنادها للمركبات والسائقين ومتابعة تنفيذها.", icon: "ClipboardList", group: "نظام إدارة الأسطول", kind: "table", tabs: ["الأوامر", "الاستيراد الجماعي"], addLabel: "أمر نقل جديد",
    columns: [C("code", "رقم الأمر"), C("customer", "العميل"), C("route", "المسار"), C("vehicleDriver", "المركبة / السائق"), C("loadAt", "موعد التحميل"), status],
    statuses: ["جديد", "مُسند", "قيد التنفيذ", "مكتمل", "ملغي"],
    kpis: [{ label: "إجمالي الأوامر" }, { label: "جديد", status: "جديد" }, { label: "قيد التنفيذ", status: "قيد التنفيذ" }, { label: "مكتمل", status: "مكتمل" }] },
  // التقارير السبعة
  ...([
    ["rep-movement", "تقرير حركة النقل", "Movement Report", "Truck", "حركة المركبات والرحلات المنفذة خلال الفترة."],
    ["rep-finance", "التقرير المالي", "Finance Report", "Wallet", "الإيرادات والمصروفات وصافي الربحية حسب الفترة والفرع."],
    ["rep-workshop", "تقرير الورشة والمركبات", "Workshop Report", "Wrench", "أوامر العمل وتكاليف الصيانة وجاهزية المركبات."],
    ["rep-custody", "تقرير العهد والمخزون والوثائق", "Custody Report", "PackageCheck", "العهد المسلمة وحالة المخزون والوثائق المنتهية والقريبة."],
    ["rep-fuel", "تقرير الوقود ومؤشر التزويد", "Fuel Report", "Fuel", "استهلاك الوقود ومؤشر التزويد لكل مركبة وسائق."],
    ["rep-ban", "تقرير ساعات منع التشغيل", "Ban Hours Report", "ClockAlert", "التشغيل خلال ساعات المنع والمخالفات المسجلة."],
    ["rep-aging", "تقرير عمر الأوامر والالتزامات", "Aging Report", "Hourglass", "تعمير الأوامر والالتزامات المفتوحة حسب فئات العمر."],
  ] as const).map(([id, title, en, icon, desc]): SectionDef => ({
    id, title, en, eyebrow: "FLEET REPORTS", desc, icon, group: "نظام إدارة الأسطول", kind: "report",
    columns: [C("ref", "المرجع"), C("party", "العميل / المركبة"), C("detail", "التفاصيل"), date, amount, status],
    statuses: ["مكتمل", "قيد التنفيذ", "متأخر", "معتمد"],
  })),
  // المركبات والسائقين
  { id: "vehicles", title: "المركبات والمقطورات", en: "Vehicles & Trailers", eyebrow: "FLEET ASSETS", desc: "أسطول المركبات والمقطورات وحالتها وسائقها الحالي ومستنداتها.", icon: "Truck", group: "نظام إدارة الأسطول", kind: "table", addLabel: "مركبة جديدة",
    columns: [C("vehicle", "المركبة"), C("type", "النوع"), status, C("driver", "السائق الحالي"), branch, C("docsExpiry", "انتهاء المستندات")],
    statuses: ["متاحة", "في رحلة", "صيانة", "موقوفة"],
    kpis: [{ label: "إجمالي المركبات" }, { label: "متاحة", status: "متاحة" }, { label: "في رحلة", status: "في رحلة" }, { label: "صيانة", status: "صيانة" }] },
  { id: "drivers", title: "السائقين", en: "Drivers", eyebrow: "FLEET ASSETS", desc: "السائقون ورخصهم ومركباتهم الحالية وفروعهم.", icon: "IdCard", group: "نظام إدارة الأسطول", kind: "table", addLabel: "سائق جديد",
    columns: [C("driver", "السائق"), C("license", "الرخصة / الهوية"), status, C("vehicle", "المركبة الحالية"), branch, C("licenseExpiry", "انتهاء الرخصة")],
    statuses: ["نشط", "إجازة", "موقوف"],
    kpis: [{ label: "إجمالي السائقين" }, { label: "نشط", status: "نشط" }, { label: "إجازة", status: "إجازة" }] },
  { id: "carriers", title: "الناقلون الخارجيون", en: "External Carriers", eyebrow: "FLEET ASSETS", desc: "شركات النقل الخارجية المتعاقد معها ومركباتها.", icon: "Forklift", group: "نظام إدارة الأسطول", kind: "table", addLabel: "ناقل جديد",
    columns: [C("carrier", "الناقل"), C("vehiclesCount", "عدد المركبات"), C("contact", "مسؤول التواصل"), C("phone", "الهاتف"), status], statuses: ["متعاقد", "قيد الاعتماد", "موقوف"] },
  { id: "readiness", title: "سياسات الجاهزية", en: "Readiness Policies", eyebrow: "FLEET ASSETS", desc: "قواعد جاهزية المركبات والسائقين قبل الإسناد.", icon: "ShieldCheck", group: "نظام إدارة الأسطول", kind: "table", addLabel: "سياسة جديدة",
    columns: [C("policy", "السياسة"), C("scope", "النطاق"), C("rule", "القاعدة"), status], statuses: ["مفعّلة", "معطّلة"] },
  { id: "commercial", title: "البيانات التجارية والمسارات", en: "Commercial Data", eyebrow: "FLEET ASSETS", desc: "المدن والموانئ والخدمات وأنواع الحاويات المرجعية.", icon: "Database", group: "نظام إدارة الأسطول", kind: "table", tabs: ["مدن", "موانئ", "خدمات", "حاويات"], addLabel: "عنصر جديد",
    columns: [code, C("nameAr", "الاسم بالعربية"), C("nameEn", "الاسم بالإنجليزية"), status], statuses: ["نشط", "موقوف"] },

  { id: "workshop", title: "الورشة والصيانة", en: "Workshop & Maintenance", eyebrow: "MAINTENANCE", desc: "طلبات الصيانة وأوامر العمل بأنواع محددة: قطع غيار، بلوف، برمجة وكمبيوتر، كفرات، بطاريات، بنشر، إصلاح وقطع غيار على الطريق، تغيير زيوت، مخرطة، إصلاح مكيفات، وفلاتر زيت وديزل وهواء — مع بيان لكل شغل.", icon: "Wrench", group: "نظام إدارة الأسطول", kind: "table", tabs: ["طلبات الصيانة", "أوامر العمل", "صيانة وقائية"], addLabel: "طلب صيانة",
    columns: [
      C("code", "الرقم"), C("vehicle", "المركبة"),
      { key: "type", label: "نوع الصيانة", options: [...MAINTENANCE_TYPES] },
      { key: "statement", label: "البيان", placeholder: "اكتب وصف الشغل المطلوب أو المنفّذ…" },
      C("priority", "الأولوية"), status, C("dates", "الفتح / الاستحقاق"), C("cost", "التكلفة (ر.س)"),
    ],
    statuses: ["مفتوح", "قيد التنفيذ", "متأخر", "مكتمل"],
    kpis: [{ label: "مفتوحة", status: "مفتوح" }, { label: "قيد التنفيذ", status: "قيد التنفيذ" }, { label: "متأخرة", status: "متأخر" }, { label: "مكتملة", status: "مكتمل" }] },
  { id: "inventory", title: "المخزون والمشتريات", en: "Inventory & Purchasing", eyebrow: "INVENTORY", desc: "أصناف المخزون وحركاتها وطلبات الشراء والموردون.", icon: "Boxes", group: "نظام إدارة الأسطول", kind: "table", tabs: ["الأصناف", "الحركات", "طلبات الشراء", "الموردون"], addLabel: "صنف جديد",
    columns: [code, C("item", "الصنف"), C("category", "الفئة"), C("unit", "الوحدة"), C("qty", "الكمية"), C("reorder", "حد إعادة الطلب"), status],
    statuses: ["متوفر", "منخفض", "نفد"],
    kpis: [{ label: "إجمالي الأصناف" }, { label: "منخفض", status: "منخفض" }, { label: "نفد", status: "نفد" }] },

  // ---- المالية والعهد ----
  { id: "expenses", title: "المصروفات والعهد والعمولات", en: "Expenses & Custody", eyebrow: "FINANCE", desc: "مصروفات التشغيل والعهد والعمولات واعتمادها.", icon: "ReceiptText", group: "المالية والعهد", kind: "table", tabs: ["المصروفات", "العهد", "العمولات"], addLabel: "مصروف جديد",
    columns: [C("code", "الرقم"), C("type", "النوع"), C("person", "الموظف / السائق"), amount, date, status],
    statuses: ["قيد المراجعة", "معتمد", "مرفوض"],
    kpis: [{ label: "قيد المراجعة", status: "قيد المراجعة" }, { label: "معتمد", status: "معتمد" }, { label: "مرفوض", status: "مرفوض" }] },
  { id: "settlements", title: "التسويات والتصدير المحاسبي", en: "Settlements & Export", eyebrow: "FINANCE", desc: "دفعات التسوية وتصديرها للمحاسبة بصيغ Excel وCSV.", icon: "Scale", group: "المالية والعهد", kind: "table", addLabel: "دفعة تسوية",
    columns: [C("period", "الفترة"), C("companyBranch", "الشركة / الفرع"), C("total", "الإجمالي (ر.س)"), status], statuses: ["مسودة", "جاهزة للتصدير", "مُصدّرة", "مقفلة"] },
  { id: "corrections", title: "التصحيحات وسداد المستحقات", en: "Corrections & Payables", eyebrow: "FINANCE", desc: "تصحيحات القيود والمستحقات المستحقة السداد.", icon: "BadgeCheck", group: "المالية والعهد", kind: "table", tabs: ["التصحيحات", "المستحقات"], addLabel: "تصحيح جديد",
    columns: [C("ref", "المرجع"), C("type", "النوع"), C("beforeAfter", "قبل / بعد"), amount, status], statuses: ["قيد المراجعة", "معتمد", "تم السداد", "مستحق"] },
  { id: "import-expenses", title: "استيراد المصروفات", en: "Expense Import", eyebrow: "FINANCE", desc: "رفع ملفات Excel وCSV لاستيراد المصروفات مع التحقق من الصفوف.", icon: "Upload", group: "المالية والعهد", kind: "upload", addLabel: "رفع ملف",
    columns: [C("file", "الملف"), C("rows", "الصفوف"), C("result", "ناجح / فاشل"), status, date], statuses: ["مكتمل", "قيد المعالجة", "به أخطاء"] },

  // ---- تشغيل شخصي وإعدادات ----
  { id: "my-trips", title: "رحلاتي كسائق", en: "My Trips", eyebrow: "DRIVER PORTAL", desc: "رحلاتك المسندة وخطوات تنفيذها وإثبات التسليم.", icon: "Navigation", group: "إدارة العمليات", kind: "trips", addLabel: "رحلة جديدة",
    columns: [C("code", "رقم الرحلة"), C("route", "المسار"), C("vehicle", "المركبة"), C("customer", "العميل"), status], statuses: ["مُسندة", "بدأت", "تم التحميل", "تم التسليم"] },
  { id: "documents", title: "المستندات الخاصة", en: "Documents", eyebrow: "DOCUMENTS", desc: "مستندات المركبات والسائقين والشركة وتواريخ انتهائها.", icon: "FolderOpen", group: "إدارة العمليات", kind: "table", tabs: ["الكل", "مركبات", "سائقون", "شركة"], addLabel: "رفع مستند",
    columns: [C("doc", "المستند"), C("type", "النوع"), C("linked", "مرتبط بـ"), C("expiry", "الانتهاء"), status], statuses: ["ساري", "قريب الانتهاء", "منتهي"],
    kpis: [{ label: "ساري", status: "ساري" }, { label: "قريب الانتهاء", status: "قريب الانتهاء" }, { label: "منتهي", status: "منتهي" }] },
  { id: "ops-settings", title: "إعدادات التشغيل", en: "Operations Settings", eyebrow: "SETTINGS", desc: "الافتراضيات وبادئات الترقيم ومفاتيح سير العمل والإشعارات وعتبات الانتهاء.", icon: "Settings2", group: "إدارة العمليات", kind: "settings", columns: [], statuses: [] },
  { id: "zatca", title: "الربط مع هيئة الزكاة والضريبة والدخل", en: "ZATCA E-Invoicing", eyebrow: "ZATCA INTEGRATION", desc: "فوترة إلكترونية وفواتير مبيعات مرتبطة بهيئة الزكاة والضريبة والدخل (ZATCA): حالة الاتصال والمزامنة واعتماد الفواتير — وضع تجريبي بدون بيانات اعتماد حقيقية.", icon: "Landmark", group: "المالية والعهد", kind: "integrations",
    columns: [C("invoice", "رقم الفاتورة"), C("customer", "العميل"), C("amount", "المبلغ قبل الضريبة (ر.س)"), C("vat", "الضريبة 15٪ (ر.س)"), status, C("date", "التاريخ")],
    statuses: ["معتمدة", "بانتظار الاعتماد", "مرفوضة"] },
  { id: "gps-link", title: "الربط مع GPS لتتبع المركبات", en: "GPS Fleet Tracking", eyebrow: "GPS INTEGRATION", desc: "ربط GPS لتتبع المركبات لحظة بلحظة: حالة اتصال الأجهزة والمزامنة وتنبيهات السرعة والمناطق — وضع تجريبي بدون بيانات اعتماد حقيقية.", icon: "Satellite", group: "نظام إدارة الأسطول", kind: "integrations",
    columns: [C("vehicle", "المركبة"), C("driver", "السائق"), C("place", "آخر موقع"), C("speed", "السرعة"), status, C("updated", "آخر تحديث")],
    statuses: ["متصل", "غير متصل"] },
  { id: "petroapp", title: "الربط مع PetroApp للوقود", en: "PetroApp Fuel", eyebrow: "PETROAPP INTEGRATION", desc: "ربط PetroApp لتزويد الوقود ومؤشرات الاستهلاك ومطابقة عمليات التزويد مع المصروفات — وضع تجريبي بدون بيانات اعتماد حقيقية.", icon: "Fuel", group: "نظام إدارة الأسطول", kind: "integrations",
    columns: [C("vehicle", "المركبة"), C("station", "المحطة"), C("liters", "اللترات"), C("cost", "التكلفة (ر.س)"), status, C("date", "التاريخ")],
    statuses: ["تمت المزامنة", "بانتظار المزامنة"] },
  { id: "integrations", title: "مركز التكاملات والربط الخارجي", en: "Integrations Hub", eyebrow: "SETTINGS", desc: "مركز ربط ZATCA وGPS وPetroApp والبريد: حالة الاتصال والمزامنة وإعدادات كل ربط في مكان واحد — وضع تجريبي بدون بيانات اعتماد حقيقية.", icon: "PlugZap", group: "إدارة العمليات", kind: "integrations", columns: [], statuses: [] },
  { id: "file-review", title: "مراجعة ملفات الأعمال", en: "Business File Review", eyebrow: "OPERATIONS", desc: "مراجعة ملفات الأعمال المرفوعة واعتمادها قبل الترحيل.", icon: "FileSearch", group: "إدارة العمليات", kind: "upload", addLabel: "رفع ملف",
    columns: [C("file", "الملف"), C("type", "النوع"), C("uploadedBy", "رفعه"), status, C("rows", "الصفوف")], statuses: ["قيد المراجعة", "معتمد", "مرفوض"] },
  { id: "history", title: "تاريخ الحركة والمصاريف", en: "Movement History", eyebrow: "OPERATIONS", desc: "سجل الحركة والمصاريف حسب الدفعة مع الإجماليات (قراءة فقط).", icon: "History", group: "إدارة العمليات", kind: "table", readonly: true,
    columns: [C("batch", "الدفعة"), C("movement", "الحركة"), C("vehicle", "المركبة"), amount, date], statuses: [] },

  // ---- الموقع وإدارة المحتوى ----
  { id: "site-pages", title: "صفحات الموقع", en: "Site Pages", eyebrow: "CONTENT LIBRARY", desc: "صفحات الموقع التعريفي بالعربية والإنجليزية وحالة نشرها.", icon: "Globe", group: "إدارة المحتوى", kind: "table", addLabel: "صفحة جديدة",
    columns: [C("titleAr", "العنوان بالعربية"), C("titleEn", "العنوان بالإنجليزية"), C("slug", "الرابط (slug)"), status, C("updated", "آخر تحديث")], statuses: ["منشور", "مسودة"] },
  { id: "media-library", title: "مكتبة الصور", en: "Media Library", eyebrow: "CONTENT LIBRARY", desc: "صور الموقع والمحتوى وروابطها.", icon: "Images", group: "إدارة المحتوى", kind: "media", addLabel: "رفع صورة",
    columns: [C("name", "الاسم"), C("size", "الحجم"), date], statuses: [] },
  { id: "site-settings", title: "إعدادات الموقع", en: "Site Settings", eyebrow: "CONTENT LIBRARY", desc: "هوية الموقع وقوائم الهيدر والفوتر وإعدادات SEO.", icon: "LayoutTemplate", group: "إدارة المحتوى", kind: "settings", columns: [], statuses: [] },

  // ---- التواصل ----
  { id: "contact-requests", title: "طلبات التواصل", en: "Contact Requests", eyebrow: "CUSTOMER CONTACT", desc: "رسائل نموذج التواصل من الموقع والرد عليها.", icon: "Mail", group: "التواصل مع العملاء", kind: "table", addLabel: "طلب جديد",
    columns: [C("name", "الاسم"), C("contact", "بريد / هاتف"), C("subject", "الموضوع"), C("message", "الرسالة"), date, status], statuses: ["جديد", "تم الرد", "مغلق"],
    kpis: [{ label: "جديد", status: "جديد" }, { label: "تم الرد", status: "تم الرد" }, { label: "مغلق", status: "مغلق" }] },

  // ---- المستخدمون والصلاحيات ----
  { id: "users", title: "المستخدمون والموظفون", en: "Users & Staff", eyebrow: "ACCESS CONTROL", desc: "حسابات الدخول والموظفون وأدوارهم وفروعهم.", icon: "UserCog", group: "المستخدمون والصلاحيات", kind: "table", tabs: ["الحسابات", "الموظفون"], addLabel: "مستخدم جديد",
    columns: [C("user", "المستخدم"), C("role", "الدور"), C("companyBranch", "الشركة / الفرع"), status, C("lastLogin", "آخر دخول")], statuses: ["نشط", "موقوف"] },
  { id: "roles", title: "الأدوار والصلاحيات", en: "Roles & Permissions", eyebrow: "ACCESS CONTROL", desc: "الأدوار ومصفوفة صلاحياتها على الوحدات.", icon: "KeyRound", group: "المستخدمون والصلاحيات", kind: "roles", columns: [], statuses: [] },
  { id: "audit-log", title: "سجل العمليات", en: "Audit Log", eyebrow: "ACCESS CONTROL", desc: "سجل تدقيق بكل العمليات المنفذة في النظام (قراءة فقط).", icon: "ScrollText", group: "المستخدمون والصلاحيات", kind: "table", readonly: true,
    columns: [C("time", "الوقت"), C("user", "المستخدم"), C("action", "الإجراء"), C("entity", "الكيان"), C("details", "التفاصيل")], statuses: [] },
];

export const sectionById = (id: string): SectionDef =>
  SECTIONS.find((s) => s.id === id) ?? SECTIONS[0]!;

// Sidebar tree: nested groups with counters, mirroring the reference.
export interface NavNode { label: string; icon?: string; sectionId?: string; children?: NavNode[] }
const leaf = (sectionId: string): NavNode => ({ label: sectionById(sectionId).title, icon: sectionById(sectionId).icon, sectionId });

export const NAV: NavNode[] = [
  leaf("overview"), leaf("org"), leaf("customers"), leaf("customs"), leaf("tracking"),
  { label: "أنظمة متخصصة", icon: "Layers", children: [
    { label: "نظام إدارة الأسطول", icon: "Truck", children: [
      { label: "المدخلات", icon: "DatabaseZap", children: [leaf("routes"), leaf("pricing")] },
      { label: "العمليات", icon: "Workflow", children: [leaf("assignments"), leaf("contracts"), leaf("orders")] },
      { label: "التقارير", icon: "BarChart3", children: [leaf("rep-movement"), leaf("rep-finance"), leaf("rep-workshop"), leaf("rep-custody"), leaf("rep-fuel"), leaf("rep-ban"), leaf("rep-aging")] },
      leaf("gps-link"), leaf("vehicles"), leaf("petroapp"), leaf("drivers"), leaf("carriers"), leaf("readiness"), leaf("commercial"),
    ] },
  ] },
  leaf("workshop"), leaf("inventory"),
  { label: "المالية والعهد", icon: "Wallet", children: [leaf("zatca"), leaf("expenses"), leaf("settlements"), leaf("corrections"), leaf("import-expenses")] },
  leaf("my-trips"), leaf("documents"), leaf("ops-settings"), leaf("integrations"), leaf("file-review"), leaf("history"),
  { label: "الموقع وإدارة المحتوى", icon: "Globe", children: [
    { label: "مكتبة المحتوى", icon: "LibraryBig", children: [leaf("site-pages"), leaf("media-library")] },
    leaf("site-settings"),
  ] },
  { label: "التواصل مع العملاء", icon: "MessagesSquare", children: [leaf("contact-requests")] },
  { label: "المستخدمون والصلاحيات", icon: "ShieldCheck", children: [leaf("users"), leaf("roles"), leaf("audit-log")] },
];

export const countLeaves = (node: NavNode): number =>
  node.sectionId ? 1 : (node.children ?? []).reduce((n, c) => n + countLeaves(c), 0);

// ---------------- Demo seed (generic names only) ----------------
export interface SeedRow { section: string; fields: Record<string, string> }

const cities = ["الرياض", "جدة", "الدمام", "مكة المكرمة", "المدينة المنورة", "الخبر", "ينبع", "الجبيل"];
const branches = ["فرع الرياض", "فرع جدة", "فرع الدمام", "فرع ينبع"];
const pick = <T,>(arr: readonly T[], i: number): T => arr[i % arr.length]!;
const custName = (n: number) => `عميل ${n}`;
const money = (n: number) => n.toLocaleString("en-US");
// Fixed UTC calendar math: demo dates must not shift with the server timezone (M-04).
const dstr = (offset: number) =>
  new Date(Date.UTC(2026, 11, 22 + offset)).toISOString().slice(0, 10);

export function seedRows(): SeedRow[] {
  const rows: SeedRow[] = [];
  const add = (section: string, fields: Record<string, string>) => rows.push({ section, fields });

  // الهيكل التنظيمي
  ["شركة جلوبال للخدمات اللوجستية", "شركة جلوبال للنقل"].forEach((n, i) =>
    add("org", { tab: "الشركات", code: `COMP-0${i + 1}`, nameAr: n, nameEn: `Global Company ${i + 1}`, company: "—", status: "نشط" }));
  branches.forEach((b, i) =>
    add("org", { tab: "الفروع", code: `BR-0${i + 1}`, nameAr: b, nameEn: `Branch ${i + 1}`, company: "شركة جلوبال للخدمات اللوجستية", status: i === 3 ? "موقوف" : "نشط" }));
  ["مركز تكلفة النقل", "مركز تكلفة الورشة", "مركز تكلفة الإدارة"].forEach((n, i) =>
    add("org", { tab: "مراكز التكلفة", code: `CC-10${i + 1}`, nameAr: n, nameEn: `Cost Center ${i + 1}`, company: "شركة جلوبال للخدمات اللوجستية", status: "نشط" }));
  ["نطاق المملكة كاملاً", "نطاق المنطقة الشرقية", "نطاق المنطقة الغربية"].forEach((n, i) =>
    add("org", { tab: "نطاق الوصول", code: `SC-0${i + 1}`, nameAr: n, nameEn: `Scope ${i + 1}`, company: "شركة جلوبال للخدمات اللوجستية", status: "نشط" }));

  // العملاء
  for (let i = 1; i <= 9; i++) add("customers", {
    nameAr: custName(i), nameEn: `Customer ${i}`, code: `CUST-${1000 + i}`,
    phone: `05${50000000 + i * 111111}`, email: `customer${i}@example.com`,
    city: pick(cities, i), address: `حي تجريبي ${i}، ${pick(cities, i)}`,
    tax: `3000${100000 + i * 137}00003`, status: i === 8 ? "جديد" : i === 9 ? "موقوف" : "نشط",
    notes: i % 3 === 0 ? "يفضّل التسليم الصباحي" : "",
  });

  // التخليص الجمركي
  const stages = sectionById("customs").statuses;
  for (let i = 1; i <= 10; i++) add("customs", {
    code: `CLR-26${100 + i}`, customer: custName(pick([1, 2, 3, 4, 5], i)),
    bol: `BOL-${7000 + i * 13} / وكيل ${pick([1, 2, 3], i)}`,
    route: `${pick(["ميناء جدة الإسلامي", "ميناء الملك عبدالعزيز بالدمام", "ميناء ينبع"], i)} → ${pick(cities, i + 2)}`,
    containers: `${1 + (i % 4)} حاوية · BC-${90000 + i * 7}`,
    stage: pick(stages, i), claims: `${money(1200 + i * 450)} ر.س`,
    handover: i % 3 === 0 ? "تم التسليم" : "قيد التجهيز", status: pick(stages, i),
  });

  // المسارات + مرجعية
  const routePairs: [string, string, number][] = [
    ["جدة", "الرياض", 950], ["الدمام", "الرياض", 400], ["ينبع", "الرياض", 1050],
    ["الجبيل", "الرياض", 480], ["جدة", "مكة المكرمة", 80], ["الدمام", "الخبر", 25],
    ["الرياض", "المدينة المنورة", 850], ["جدة", "المدينة المنورة", 420],
  ];
  routePairs.forEach(([a, b, km], i) => add("routes", {
    tab: "المسارات", route: `${a} → ${b}`, distance: String(km),
    duration: `${Math.max(1, Math.round(km / 75))} ساعة`, service: pick(["نقل حاويات", "نقل عام", "نقل مبرد"], i),
    status: i === 7 ? "موقوف" : "نشط",
  }));
  cities.forEach((c) => add("routes", { tab: "البيانات المرجعية", route: c, distance: "—", duration: "—", service: "مدينة", status: "نشط" }));

  // التسعيرة
  routePairs.slice(0, 6).forEach(([a, b], i) => add("pricing", {
    company: "شركة جلوبال للخدمات اللوجستية", route: `${a} → ${b}`, service: pick(["نقل حاويات", "نقل عام"], i),
    size: pick(["20 قدم", "40 قدم", "40 قدم HC"], i), price: money(1400 + i * 350), status: i === 5 ? "منتهي" : "ساري",
  }));

  // التعميدات
  for (let i = 1; i <= 8; i++) add("assignments", {
    code: `ASG-${3100 + i}`, customer: custName(pick([1, 2, 3, 4, 5, 6], i)),
    containers: `${1 + (i % 3)} × ${pick(["20 قدم", "40 قدم"], i)}`,
    route: `${pick(routePairs, i)[0]} → ${pick(routePairs, i)[1]}`,
    status: pick(sectionById("assignments").statuses, i),
    window: `${dstr(i - 4)} / ${dstr(i - 2)}`,
  });

  // عقود النقل
  for (let i = 1; i <= 7; i++) add("contracts", {
    code: `CTR-2026-${100 + i}`, customer: custName(i), service: pick(["نقل حاويات", "نقل عام", "نقل مبرد"], i),
    status: i === 6 ? "قيد التجديد" : i === 7 ? "منتهي" : "ساري",
    period: `2026-01-01 ← 2026-12-31`,
    rates: `${pick(routePairs, i)[0]} → ${pick(routePairs, i)[1]} · ${money(1500 + i * 200)} ر.س / 40 قدم`,
  });

  // أوامر النقل
  for (let i = 1; i <= 12; i++) add("orders", {
    tab: "الأوامر", code: `ORD-${5200 + i}`, customer: custName(pick([1, 2, 3, 4, 5, 6, 7], i)),
    route: `${pick(routePairs, i)[0]} → ${pick(routePairs, i)[1]}`,
    vehicleDriver: `شاحنة ${pick([3, 7, 11, 15, 21, 28], i)} / سواق ${pick([2, 5, 8, 12, 17], i)}`,
    loadAt: `${dstr(i - 6)} ${String(6 + (i % 12)).padStart(2, "0")}:00`,
    status: pick(sectionById("orders").statuses, i),
  });
  add("orders", { tab: "الاستيراد الجماعي", code: "IMP-ORD-01", customer: "—", route: "ملف أوامر ديسمبر", vehicleDriver: "—", loadAt: dstr(-3), status: "مكتمل" });

  // التقارير
  for (const sec of SECTIONS.filter((s) => s.kind === "report")) {
    for (let i = 1; i <= 8; i++) add(sec.id, {
      ref: `${sec.id.toUpperCase().replace("REP-", "RPT-")}-${100 + i}`,
      party: sec.id === "rep-finance" || sec.id === "rep-aging" ? custName(pick([1, 2, 3, 4, 5], i)) : `شاحنة ${pick([3, 7, 11, 15, 21, 28, 34], i)}`,
      detail: pick(["رحلة منفذة", "قيد متابعة", "تسوية فترة", "فحص دوري", "تزويد وقود", "التزام مفتوح"], i),
      date: dstr(i - 9), amount: money(650 + i * 275), status: pick(sec.statuses, i),
      company: "شركة جلوبال للخدمات اللوجستية", branch: pick(branches, i),
      customer: custName(pick([1, 2, 3, 4, 5], i)),
    });
  }

  // المركبات
  const vTypes = ["رأس قاطرة", "شاحنة مسطحة", "مقطورة حاويات", "شاحنة مبردة", "صهريج"];
  for (let i = 1; i <= 14; i++) add("vehicles", {
    vehicle: `شاحنة ${i} · لوحة ${1000 + i * 37}`, type: pick(vTypes, i),
    status: pick(["متاحة", "في رحلة", "في رحلة", "متاحة", "صيانة", "موقوفة"], i),
    driver: `سواق ${i}`, branch: pick(branches, i), docsExpiry: dstr(i * 17 - 40),
  });
  // السائقين
  for (let i = 1; i <= 12; i++) add("drivers", {
    driver: `سواق ${i}`, license: `رخصة ${2400000 + i * 913} · هوية 10${40000000 + i * 7717}`,
    status: i % 6 === 0 ? "إجازة" : i === 11 ? "موقوف" : "نشط",
    vehicle: `شاحنة ${i}`, branch: pick(branches, i), licenseExpiry: dstr(i * 23 - 30),
  });
  // ناقلون خارجيون / جاهزية / تجارية
  for (let i = 1; i <= 5; i++) add("carriers", {
    carrier: `ناقل خارجي ${i}`, vehiclesCount: String(4 + i * 3), contact: `مسؤول ${i}`,
    phone: `05${60000000 + i * 222222}`, status: i === 5 ? "قيد الاعتماد" : "متعاقد",
  });
  [["فحص قبل الرحلة", "المركبات", "فحص يومي موثّق قبل أي إسناد"], ["سريان الرخصة", "السائقون", "لا إسناد إذا انتهت الرخصة خلال 7 أيام"],
   ["سريان الاستمارة", "المركبات", "تنبيه قبل 30 يوماً من الانتهاء"], ["حد ساعات القيادة", "السائقون", "راحة إلزامية بعد 9 ساعات قيادة"]]
    .forEach(([policy, scope, rule], i) => add("readiness", { policy: policy!, scope: scope!, rule: rule!, status: i === 3 ? "معطّلة" : "مفعّلة" }));
  cities.forEach((c, i) => add("commercial", { tab: "مدن", code: `CTY-0${i + 1}`, nameAr: c, nameEn: `City ${i + 1}`, status: "نشط" }));
  ["ميناء جدة الإسلامي", "ميناء الملك عبدالعزيز بالدمام", "ميناء ينبع التجاري", "ميناء الجبيل التجاري"].forEach((p, i) =>
    add("commercial", { tab: "موانئ", code: `PRT-0${i + 1}`, nameAr: p, nameEn: `Port ${i + 1}`, status: "نشط" }));
  ["نقل حاويات", "نقل عام", "نقل مبرد", "تخليص جمركي"].forEach((s, i) =>
    add("commercial", { tab: "خدمات", code: `SRV-0${i + 1}`, nameAr: s, nameEn: `Service ${i + 1}`, status: "نشط" }));
  ["20 قدم", "40 قدم", "40 قدم HC", "45 قدم"].forEach((s, i) =>
    add("commercial", { tab: "حاويات", code: `CNT-0${i + 1}`, nameAr: s, nameEn: `Container ${s}`, status: "نشط" }));

  // الورشة والصيانة — بيانات تجريبية موزعة على كل أنواع الصيانة الأربعة عشر، مع بيان لكل شغل
  const maintenanceStatements: Record<string, string> = {
    "قطع غيار": "تغيير تيل فرامل أمامي وفحص الطنابير",
    "صيانة بلوف": "ضبط خلوص البلوف وفحص ضغط السلندرات",
    "برمجة وكمبيوتر": "فحص كمبيوتر ومسح أكواد الأعطال وتحديث البرمجة",
    "كفرات": "تركيب كفرين أماميين وميزان وترصيص",
    "بطاريات": "تغيير بطارية 12V وفحص الدينمو والشحن",
    "بنشر": "إصلاح بنشر كفر خلفي وفحص ضغط الهواء",
    "إصلاح على الطريق": "إصلاح عطل على الطريق السريع وإعادة تشغيل المركبة",
    "قطع غيار على الطريق": "توصيل وتركيب قطعة غيار على الطريق لمركبة متعطلة",
    "تغيير زيوت": "تغيير زيت محرك 15W-40 مع الفلتر",
    "مخرطة": "خرط طنابير فرامل وتسوية سطحها في المخرطة",
    "إصلاح مكيفات": "إصلاح مكيف الكابينة وشحن فريون وفحص الكمبروسر",
    "فلاتر زيت": "تغيير فلتر زيت المحرك وفحص مستوى الزيت",
    "فلاتر ديزل": "تغيير فلتر ديزل وتنظيف خزان الوقود من الرواسب",
    "فلاتر هواء": "تغيير فلتر هواء المحرك وتنظيف مجرى السحب",
  };
  MAINTENANCE_TYPES.forEach((type, ti) => {
    for (let k = 0; k < 2; k++) {
      const i = ti * 2 + k + 1;
      add("workshop", {
        tab: pick(["طلبات الصيانة", "أوامر العمل", "صيانة وقائية"], i), code: `WO-${8100 + i}`,
        vehicle: `شاحنة ${pick([2, 5, 9, 13, 18, 21, 28], i)}`, type,
        statement: maintenanceStatements[type] ?? `شغل ${type} تجريبي`,
        priority: pick(["عالية", "متوسطة", "منخفضة"], i), status: pick(sectionById("workshop").statuses, i),
        dates: `${dstr(i - 16)} / ${dstr(i - 6)}`, cost: money(250 + i * 135),
      });
    }
  });
  // المخزون
  const items: [string, string, string][] = [
    ["زيت محرك 15W-40", "زيوت", "لتر"], ["فلتر زيت", "فلاتر", "حبة"], ["إطار 315/80", "إطارات", "حبة"],
    ["بطارية 12V", "كهرباء", "حبة"], ["تيل فرامل", "فرامل", "طقم"], ["فلتر هواء", "فلاتر", "حبة"],
    ["سائل تبريد", "زيوت", "لتر"], ["لمبة إشارة", "كهرباء", "حبة"],
  ];
  items.forEach(([item, category, unit], i) => add("inventory", {
    tab: "الأصناف", code: `ITM-${200 + i}`, item, category, unit,
    qty: String([140, 32, 6, 0, 18, 45, 90, 210][i]), reorder: String([50, 20, 8, 4, 10, 15, 40, 60][i]),
    status: i === 3 ? "نفد" : i === 2 || i === 4 ? "منخفض" : "متوفر",
  }));
  for (let i = 1; i <= 4; i++) add("inventory", { tab: "الحركات", code: `MOV-${300 + i}`, item: pick(items, i)[0], category: "صرف للورشة", unit: pick(items, i)[2], qty: String(i * 3), reorder: "—", status: "متوفر" });
  for (let i = 1; i <= 4; i++) add("inventory", { tab: "طلبات الشراء", code: `PO-${400 + i}`, item: pick(items, i + 2)[0], category: "طلب شراء", unit: pick(items, i + 2)[2], qty: String(10 + i * 5), reorder: "—", status: i % 2 ? "منخفض" : "متوفر" });
  for (let i = 1; i <= 4; i++) add("inventory", { tab: "الموردون", code: `SUP-0${i}`, item: `مورد ${i}`, category: pick(["قطع غيار", "زيوت", "إطارات"], i), unit: "—", qty: "—", reorder: "—", status: "متوفر" });

  // المالية
  for (let i = 1; i <= 11; i++) add("expenses", {
    tab: pick(["المصروفات", "العهد", "العمولات"], i), code: `EXP-${6100 + i}`,
    type: pick(["وقود", "رسوم موانئ", "صيانة طارئة", "عهدة سائق", "عمولة مبيعات"], i),
    person: `سواق ${pick([2, 4, 6, 8, 10], i)}`, amount: money(180 + i * 140),
    date: dstr(i - 12), status: pick(sectionById("expenses").statuses, i),
  });
  for (let i = 1; i <= 6; i++) add("settlements", {
    period: `2026-${String(6 + i).padStart(2, "0")}`, companyBranch: pick(branches, i),
    total: money(48000 + i * 12500), status: pick(sectionById("settlements").statuses, i),
  });
  for (let i = 1; i <= 8; i++) add("corrections", {
    tab: i <= 4 ? "التصحيحات" : "المستحقات", ref: `ADJ-${700 + i}`,
    type: pick(["تصحيح مبلغ", "تصحيح حساب", "مستحق سائق", "مستحق مورد"], i),
    beforeAfter: `${money(900 + i * 100)} ← ${money(850 + i * 100)}`, amount: money(850 + i * 100),
    status: i <= 4 ? pick(["قيد المراجعة", "معتمد"], i) : pick(["مستحق", "تم السداد"], i),
  });
  for (let i = 1; i <= 5; i++) add("import-expenses", {
    file: `expenses-2026-${String(7 + i).padStart(2, "0")}.xlsx`, rows: String(40 + i * 17),
    result: `${38 + i * 17} / ${2}`, status: i === 5 ? "به أخطاء" : "مكتمل", date: dstr(i - 20),
  });

  // رحلاتي
  for (let i = 1; i <= 6; i++) add("my-trips", {
    code: `TRP-${9100 + i}`, route: `${pick(routePairs, i)[0]} → ${pick(routePairs, i)[1]}`,
    vehicle: `شاحنة ${pick([3, 7, 11], i)}`, customer: custName(pick([1, 2, 3, 4], i)),
    status: pick(sectionById("my-trips").statuses, i),
  });
  // المستندات
  const docs: [string, string, string][] = [
    ["استمارة شاحنة 3", "استمارة", "شاحنة 3"], ["تأمين شاحنة 7", "تأمين", "شاحنة 7"],
    ["رخصة سواق 2", "رخصة قيادة", "سواق 2"], ["بطاقة تشغيل شاحنة 11", "بطاقة تشغيل", "شاحنة 11"],
    ["سجل تجاري الشركة", "سجل تجاري", "الشركة"], ["رخصة نقل", "رخصة نشاط", "الشركة"],
    ["فحص دوري شاحنة 5", "فحص دوري", "شاحنة 5"], ["تأمين سواق 8", "تأمين طبي", "سواق 8"],
  ];
  docs.forEach(([doc, type, linked], i) => add("documents", {
    tab: linked.startsWith("شاحنة") ? "مركبات" : linked.startsWith("سواق") ? "سائقون" : "شركة",
    doc, type, linked, expiry: dstr([140, 12, -6, 200, 300, 45, 9, 90][i]!),
    status: i === 2 ? "منتهي" : i === 1 || i === 6 ? "قريب الانتهاء" : "ساري",
  }));
  // مراجعة ملفات / تاريخ
  for (let i = 1; i <= 6; i++) add("file-review", {
    file: `business-file-${i}.csv`, type: pick(["أوامر نقل", "مصروفات", "عملاء"], i),
    uploadedBy: `موظف ${pick([1, 2, 3], i)}`, status: pick(sectionById("file-review").statuses, i),
    rows: String(25 + i * 11),
  });
  for (let i = 1; i <= 10; i++) add("history", {
    batch: `BATCH-2026-${String(10 + (i % 3)).padStart(2, "0")}`,
    movement: pick(["رحلة مكتملة", "مصروف وقود", "رسوم ميناء", "صيانة"], i),
    vehicle: `شاحنة ${pick([3, 7, 11, 15], i)}`, amount: money(400 + i * 160), date: dstr(i - 14),
  });

  // المحتوى
  [["الرئيسية", "Home", "home"], ["من نحن", "About Us", "about"], ["خدماتنا", "Services", "services"],
   ["الأسطول", "Fleet", "fleet"], ["تواصل معنا", "Contact", "contact"], ["الوظائف", "Careers", "careers"]]
    .forEach(([titleAr, titleEn, slug], i) => add("site-pages", {
      titleAr: titleAr!, titleEn: titleEn!, slug: slug!, status: i === 5 ? "مسودة" : "منشور", updated: dstr(i - 15),
    }));
  ["شاحنة على الطريق", "ميناء جدة", "مستودع الرياض", "فريق التشغيل", "حاويات الميناء", "أسطول الليل"]
    .forEach((name, i) => add("media-library", { name, size: `${(1.2 + i * 0.4).toFixed(1)} MB`, date: dstr(i - 18), hue: String((i * 47) % 360) }));

  // طلبات التواصل
  for (let i = 1; i <= 8; i++) add("contact-requests", {
    name: `زائر ${i}`, contact: `visitor${i}@example.com · 05${70000000 + i * 333333}`,
    subject: pick(["طلب عرض سعر", "استفسار عن النقل", "شراكة", "توظيف سائق"], i),
    message: "أرغب في معرفة أسعار نقل الحاويات بين جدة والرياض ومواعيد التنفيذ المتاحة.",
    date: dstr(i - 9), status: pick(sectionById("contact-requests").statuses, i),
  });

  // المستخدمون
  const roles = ["مدير النظام", "مدير عمليات", "مشرف أسطول", "محاسب", "موظف تخليص", "سائق"];
  for (let i = 1; i <= 8; i++) add("users", {
    tab: "الحسابات", user: i === 1 ? "مدير النظام (demo)" : `مستخدم ${i}`, role: pick(roles, i - 1),
    companyBranch: pick(branches, i), status: i === 8 ? "موقوف" : "نشط", lastLogin: `${dstr(i - 8)} 09:${String(10 + i * 5)}`,
  });
  for (let i = 1; i <= 6; i++) add("users", {
    tab: "الموظفون", user: `موظف ${i}`, role: pick(roles.slice(1), i),
    companyBranch: pick(branches, i), status: "نشط", lastLogin: `${dstr(i - 6)} 08:${String(15 + i * 6)}`,
  });

  // سجل العمليات
  const auditActions: [string, string, string][] = [
    ["إنشاء", "أمر نقل ORD-5212", "أُنشئ أمر نقل جديد لعميل 3"],
    ["اعتماد", "مصروف EXP-6108", "اعتُمد مصروف وقود بقيمة 1,300 ر.س"],
    ["تعديل", "مركبة شاحنة 7", "حُدّث السائق الحالي إلى سواق 7"],
    ["أرشفة", "عميل CUST-1009", "أُرشف ملف عميل موقوف"],
    ["تصدير", "تسوية 2026-11", "صُدّرت دفعة التسوية للمحاسبة"],
    ["تسجيل دخول", "حساب demo", "دخول ناجح من المتصفح"],
    ["إسناد", "تعميد ASG-3105", "أُسندت الحاويات لشاحنة 11"],
    ["رفع ملف", "استيراد مصروفات", "رُفع ملف expenses-2026-12.xlsx"],
  ];
  auditActions.forEach(([action, entity, details], i) => add("audit-log", {
    time: `${dstr(i - 7)} ${String(8 + i)}:${String(12 + i * 6)}`,
    user: i === 5 ? "demo" : `مستخدم ${pick([2, 3, 4], i)}`, action, entity, details,
  }));

  // ربط ZATCA — فواتير مبيعات تجريبية
  for (let i = 1; i <= 6; i++) {
    const amount = 4200 + i * 1850;
    add("zatca", {
      invoice: `INV-2026-${1040 + i}`, customer: custName(pick([1, 2, 3, 4, 5], i)),
      amount: money(amount), vat: money(Math.round(amount * 0.15)),
      status: i === 5 ? "بانتظار الاعتماد" : i === 6 ? "مرفوضة" : "معتمدة",
      date: dstr(i - 7),
    });
  }
  // ربط GPS — أجهزة تتبع تجريبية
  [
    ["شاحنة 3", "سواق 3", "الرياض — طريق الملك فهد", "82 كم/س", "متصل", "قبل دقيقة"],
    ["شاحنة 7", "سواق 7", "جدة — طريق الميناء", "64 كم/س", "متصل", "قبل دقيقتين"],
    ["شاحنة 11", "سواق 11", "الدمام — المنطقة الصناعية", "0 كم/س", "متصل", "قبل 14 دقيقة"],
    ["شاحنة 15", "سواق 5", "ينبع — الطريق السريع", "91 كم/س", "متصل", "قبل 3 دقائق"],
    ["شاحنة 21", "سواق 8", "مكة المكرمة — آخر موقع معروف", "0 كم/س", "غير متصل", "قبل 96 دقيقة"],
    ["شاحنة 28", "سواق 12", "الخبر — طريق الملك عبدالعزيز", "57 كم/س", "متصل", "قبل دقيقة"],
  ].forEach(([vehicle, driver, place, speed, st, updated]) =>
    add("gps-link", { vehicle: vehicle!, driver: driver!, place: place!, speed: speed!, status: st!, updated: updated! }));
  // ربط PetroApp — عمليات تزويد وقود تجريبية
  for (let i = 1; i <= 6; i++) {
    const liters = 180 + i * 45;
    add("petroapp", {
      vehicle: `شاحنة ${pick([3, 7, 11, 15, 21, 28], i)}`,
      station: `محطة تجريبية ${pick([1, 2, 3], i)} — ${pick(cities, i)}`,
      liters: `${liters} لتر`, cost: money(liters * 2),
      status: i === 6 ? "بانتظار المزامنة" : "تمت المزامنة",
      date: dstr(i - 6),
    });
  }

  return rows;
}

// Live-tracking demo vehicles (generic coordinates around Saudi cities).
export interface TrackVehicle {
  id: string; name: string; driver: string; status: "متحرك" | "متوقف" | "غير متصل";
  speed: number; lat: number; lng: number; place: string; updatedMin: number;
}
export const TRACK_VEHICLES: TrackVehicle[] = [
  { id: "v1", name: "شاحنة 3", driver: "سواق 3", status: "متحرك", speed: 82, lat: 24.7136, lng: 46.6753, place: "الرياض — طريق الملك فهد", updatedMin: 1 },
  { id: "v2", name: "شاحنة 7", driver: "سواق 7", status: "متحرك", speed: 64, lat: 21.4858, lng: 39.1925, place: "جدة — طريق الميناء", updatedMin: 2 },
  { id: "v3", name: "شاحنة 11", driver: "سواق 11", status: "متوقف", speed: 0, lat: 26.4207, lng: 50.0888, place: "الدمام — المنطقة الصناعية", updatedMin: 14 },
  { id: "v4", name: "شاحنة 15", driver: "سواق 5", status: "متحرك", speed: 91, lat: 24.0889, lng: 38.0638, place: "ينبع — الطريق السريع", updatedMin: 3 },
  { id: "v5", name: "شاحنة 21", driver: "سواق 8", status: "غير متصل", speed: 0, lat: 21.3891, lng: 39.8579, place: "مكة المكرمة — آخر موقع معروف", updatedMin: 96 },
  { id: "v6", name: "شاحنة 28", driver: "سواق 12", status: "متحرك", speed: 57, lat: 26.2794, lng: 50.2083, place: "الخبر — طريق الملك عبدالعزيز", updatedMin: 1 },
  { id: "v7", name: "شاحنة 34", driver: "سواق 2", status: "متوقف", speed: 0, lat: 24.4672, lng: 39.6111, place: "المدينة المنورة — محطة وقود", updatedMin: 22 },
  { id: "v8", name: "شاحنة 40", driver: "سواق 17", status: "متحرك", speed: 74, lat: 27.0174, lng: 49.6225, place: "الجبيل — طريق الميناء", updatedMin: 4 },
];

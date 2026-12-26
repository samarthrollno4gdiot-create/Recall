export type LanguageCode =
  | "en"
  | "es"
  | "fr"
  | "de"
  | "hi"
  | "ja"
  | "ko"
  | "zh"
  | "ar"
  | "pt";

export type CurrencyCode =
  | "USD"
  | "EUR"
  | "GBP"
  | "INR"
  | "JPY"
  | "CNY"
  | "KRW"
  | "BRL"
  | "AED"
  | "AUD"
  | "CAD"
  | "SGD"
  | "MXN";

export type MapProvider =
  | "google"
  | "apple"
  | "openstreetmap"
  | "waze"
  | "naver"
  | "amap";

export interface CountryPreset {
  code: string;
  name: string;
  flag: string;
  intlLocale: string;
  language: LanguageCode;
  currency: CurrencyCode;
  mapProvider: MapProvider;
  callingCode: string; // digits only, e.g. "1", "91", "81"
}

export const COUNTRIES: CountryPreset[] = [
  { code: "US", name: "United States", flag: "🇺🇸", intlLocale: "en-US", language: "en", currency: "USD", mapProvider: "google", callingCode: "1" },
  { code: "GB", name: "United Kingdom", flag: "🇬🇧", intlLocale: "en-GB", language: "en", currency: "GBP", mapProvider: "google", callingCode: "44" },
  { code: "IN", name: "India", flag: "🇮🇳", intlLocale: "en-IN", language: "hi", currency: "INR", mapProvider: "google", callingCode: "91" },
  { code: "JP", name: "Japan", flag: "🇯🇵", intlLocale: "ja-JP", language: "ja", currency: "JPY", mapProvider: "google", callingCode: "81" },
  { code: "DE", name: "Germany", flag: "🇩🇪", intlLocale: "de-DE", language: "de", currency: "EUR", mapProvider: "openstreetmap", callingCode: "49" },
  { code: "FR", name: "France", flag: "🇫🇷", intlLocale: "fr-FR", language: "fr", currency: "EUR", mapProvider: "google", callingCode: "33" },
  { code: "ES", name: "Spain", flag: "🇪🇸", intlLocale: "es-ES", language: "es", currency: "EUR", mapProvider: "google", callingCode: "34" },
  { code: "BR", name: "Brazil", flag: "🇧🇷", intlLocale: "pt-BR", language: "pt", currency: "BRL", mapProvider: "waze", callingCode: "55" },
  { code: "AE", name: "United Arab Emirates", flag: "🇦🇪", intlLocale: "ar-AE", language: "ar", currency: "AED", mapProvider: "google", callingCode: "971" },
  { code: "CN", name: "China", flag: "🇨🇳", intlLocale: "zh-CN", language: "zh", currency: "CNY", mapProvider: "amap", callingCode: "86" },
  { code: "KR", name: "South Korea", flag: "🇰🇷", intlLocale: "ko-KR", language: "ko", currency: "KRW", mapProvider: "naver", callingCode: "82" },
  { code: "AU", name: "Australia", flag: "🇦🇺", intlLocale: "en-AU", language: "en", currency: "AUD", mapProvider: "google", callingCode: "61" },
  { code: "CA", name: "Canada", flag: "🇨🇦", intlLocale: "en-CA", language: "en", currency: "CAD", mapProvider: "google", callingCode: "1" },
  { code: "SG", name: "Singapore", flag: "🇸🇬", intlLocale: "en-SG", language: "en", currency: "SGD", mapProvider: "google", callingCode: "65" },
  { code: "MX", name: "Mexico", flag: "🇲🇽", intlLocale: "es-MX", language: "es", currency: "MXN", mapProvider: "waze", callingCode: "52" },
];

export const LANGUAGES: Array<{ code: LanguageCode; name: string; nativeName: string; dir?: "rtl" }> = [
  { code: "en", name: "English", nativeName: "English" },
  { code: "es", name: "Spanish", nativeName: "Español" },
  { code: "fr", name: "French", nativeName: "Français" },
  { code: "de", name: "German", nativeName: "Deutsch" },
  { code: "hi", name: "Hindi", nativeName: "हिन्दी" },
  { code: "ja", name: "Japanese", nativeName: "日本語" },
  { code: "ko", name: "Korean", nativeName: "한국어" },
  { code: "zh", name: "Chinese", nativeName: "中文" },
  { code: "ar", name: "Arabic", nativeName: "العربية", dir: "rtl" },
  { code: "pt", name: "Portuguese", nativeName: "Português" },
];

export const CURRENCIES: Array<{ code: CurrencyCode; name: string; symbol: string; rateFromUsd: number }> = [
  { code: "USD", name: "US Dollar", symbol: "$", rateFromUsd: 1 },
  { code: "EUR", name: "Euro", symbol: "€", rateFromUsd: 0.92 },
  { code: "GBP", name: "British Pound", symbol: "£", rateFromUsd: 0.79 },
  { code: "INR", name: "Indian Rupee", symbol: "₹", rateFromUsd: 84.5 },
  { code: "JPY", name: "Japanese Yen", symbol: "¥", rateFromUsd: 154 },
  { code: "CNY", name: "Chinese Yuan", symbol: "¥", rateFromUsd: 7.25 },
  { code: "KRW", name: "South Korean Won", symbol: "₩", rateFromUsd: 1410 },
  { code: "BRL", name: "Brazilian Real", symbol: "R$", rateFromUsd: 5.85 },
  { code: "AED", name: "UAE Dirham", symbol: "د.إ", rateFromUsd: 3.67 },
  { code: "AUD", name: "Australian Dollar", symbol: "A$", rateFromUsd: 1.54 },
  { code: "CAD", name: "Canadian Dollar", symbol: "C$", rateFromUsd: 1.4 },
  { code: "SGD", name: "Singapore Dollar", symbol: "S$", rateFromUsd: 1.34 },
  { code: "MXN", name: "Mexican Peso", symbol: "MX$", rateFromUsd: 20.1 },
];

export const MAP_PROVIDERS: Array<{ id: MapProvider; name: string; regionNote: string }> = [
  { id: "google", name: "Google Maps", regionNote: "Global" },
  { id: "apple", name: "Apple Maps", regionNote: "iOS / macOS" },
  { id: "openstreetmap", name: "OpenStreetMap", regionNote: "Open / Europe" },
  { id: "waze", name: "Waze", regionNote: "Live traffic" },
  { id: "naver", name: "Naver Map", regionNote: "South Korea" },
  { id: "amap", name: "Amap (Gaode)", regionNote: "China" },
];

export function getCountryPreset(code: string): CountryPreset {
  return COUNTRIES.find((c) => c.code === code) || COUNTRIES[0];
}

export function getLanguageInfo(code: LanguageCode) {
  return LANGUAGES.find((l) => l.code === code) || LANGUAGES[0];
}

export function getCurrencyInfo(code: CurrencyCode) {
  return CURRENCIES.find((c) => c.code === code) || CURRENCIES[0];
}

export function getMapProviderName(provider: MapProvider): string {
  return MAP_PROVIDERS.find((m) => m.id === provider)?.name || "Google Maps";
}

export function formatMoney(
  amount: number,
  currency: CurrencyCode,
  intlLocale: string
): string {
  try {
    const noDecimals = currency === "JPY" || currency === "KRW";
    return new Intl.NumberFormat(intlLocale, {
      style: "currency",
      currency,
      maximumFractionDigits: noDecimals ? 0 : 2,
      minimumFractionDigits: noDecimals ? 0 : 2,
    }).format(amount);
  } catch {
    const info = getCurrencyInfo(currency);
    return `${info.symbol}${amount.toFixed(2)}`;
  }
}

export function detectCurrencyFromString(raw: string): CurrencyCode {
  if (/₹|INR/i.test(raw)) return "INR";
  if (/£|GBP/i.test(raw)) return "GBP";
  if (/€|EUR/i.test(raw)) return "EUR";
  if (/₩|KRW/i.test(raw)) return "KRW";
  if (/R\$|BRL/i.test(raw)) return "BRL";
  if (/AED|د\.إ/i.test(raw)) return "AED";
  if (/CNY|RMB/i.test(raw)) return "CNY";
  if (/¥|JPY/i.test(raw)) return "JPY";
  if (/A\$|AUD/i.test(raw)) return "AUD";
  if (/C\$|CAD/i.test(raw)) return "CAD";
  if (/S\$|SGD/i.test(raw)) return "SGD";
  if (/MX\$|MXN/i.test(raw)) return "MXN";
  return "USD";
}

export function convertCurrency(
  amount: number,
  from: CurrencyCode,
  to: CurrencyCode
): number {
  if (from === to) return amount;
  const fromRate = getCurrencyInfo(from).rateFromUsd || 1;
  const toRate = getCurrencyInfo(to).rateFromUsd || 1;
  const usd = amount / fromRate;
  return usd * toRate;
}

export function buildRegionalMapUrl(address: string, provider: MapProvider): string {
  const q = encodeURIComponent(address);
  switch (provider) {
    case "apple":
      return `https://maps.apple.com/?q=${q}`;
    case "openstreetmap":
      return `https://www.openstreetmap.org/search?query=${q}`;
    case "waze":
      return `https://waze.com/ul?q=${q}&navigate=yes`;
    case "naver":
      return `https://map.naver.com/p/search/${q}`;
    case "amap":
      return `https://uri.amap.com/search?keyword=${q}`;
    case "google":
    default:
      return `https://www.google.com/maps/search/?api=1&query=${q}`;
  }
}

export interface UiStrings {
  tagline: string;
  morning: string;
  afternoon: string;
  evening: string;
  navStream: string;
  navSoon: string;
  navArchive: string;
  searchPlaceholder: string;
  capturePlaceholder: string;
  yourStream: string;
  results: string;
  happeningSoon: string;
  saved: string;
  inBills: string;
  comingUp: string;
  temporary: string;
  all: string;
  bills: string;
  contacts: string;
  codes: string;
  links: string;
  events: string;
  ideas: string;
  call: string;
  openLink: string;
  openMaps: string;
  saveIcs: string;
  askHeyo: string;
  copyNumber: string;
  copied: string;
  settings: string;
  regionTitle: string;
  country: string;
  language: string;
  currency: string;
  mapApp: string;
  appearance: string;
  bigText: string;
  directAnswer: string;
  tryLabel: string;
  addIcs: string;
  seeAll: string;
}

const UI_TRANSLATIONS: Record<LanguageCode, UiStrings> = {
  en: {
    tagline: "Zero folders. Just dump it in — find anything in seconds.",
    morning: "Good morning",
    afternoon: "Good afternoon",
    evening: "Good evening",
    navStream: "Stream",
    navSoon: "Soon",
    navArchive: "Archive",
    searchPlaceholder: "Ask anything — “Wi-Fi password”, “electricity bill”, “plumber number”",
    capturePlaceholder: "Dump anything — note, link, password, or drop a file",
    yourStream: "Your stream",
    results: "Results",
    happeningSoon: "Happening soon",
    saved: "saved",
    inBills: "in bills",
    comingUp: "coming up",
    temporary: "temporary",
    all: "All",
    bills: "Bills",
    contacts: "Contacts",
    codes: "Codes",
    links: "Links",
    events: "Events",
    ideas: "Ideas",
    call: "Call",
    openLink: "Open link",
    openMaps: "Open in Maps",
    saveIcs: "Save .ics",
    askHeyo: "Ask heyo",
    copyNumber: "Copy number",
    copied: "Copied",
    settings: "Settings",
    regionTitle: "Country, language & maps",
    country: "Country / Region",
    language: "Language",
    currency: "Currency",
    mapApp: "Map provider",
    appearance: "Appearance",
    bigText: "Big Text / Senior Mode",
    directAnswer: "Direct answer",
    tryLabel: "Try:",
    addIcs: "Add .ics",
    seeAll: "See all",
  },
  es: {
    tagline: "Sin carpetas. Guárdalo todo y encuéntralo en segundos.",
    morning: "Buenos días",
    afternoon: "Buenas tardes",
    evening: "Buenas noches",
    navStream: "Inicio",
    navSoon: "Pronto",
    navArchive: "Archivo",
    searchPlaceholder: "Pregunta lo que sea — “clave Wi-Fi”, “factura de luz”, “fontanero”",
    capturePlaceholder: "Escribe o suelta una captura, PDF o nota de voz",
    yourStream: "Tu flujo",
    results: "Resultados",
    happeningSoon: "Próximamente",
    saved: "guardados",
    inBills: "en facturas",
    comingUp: "próximos",
    temporary: "temporales",
    all: "Todo",
    bills: "Facturas",
    contacts: "Contactos",
    codes: "Claves",
    links: "Enlaces",
    events: "Eventos",
    ideas: "Ideas",
    call: "Llamar",
    openLink: "Abrir enlace",
    openMaps: "Abrir mapa",
    saveIcs: "Guardar .ics",
    askHeyo: "Preguntar a heyo",
    copyNumber: "Copiar número",
    copied: "Copiado",
    settings: "Ajustes",
    regionTitle: "País, idioma y mapas",
    country: "País / Región",
    language: "Idioma",
    currency: "Moneda",
    mapApp: "App de mapas",
    appearance: "Apariencia",
    bigText: "Texto grande / Modo sénior",
    directAnswer: "Respuesta directa",
    tryLabel: "Prueba:",
    addIcs: "Añadir .ics",
    seeAll: "Ver todo",
  },
  fr: {
    tagline: "Zéro dossier. Déposez tout ici, retrouvez-le en secondes.",
    morning: "Bonjour",
    afternoon: "Bon après-midi",
    evening: "Bonsoir",
    navStream: "Flux",
    navSoon: "Bientôt",
    navArchive: "Archives",
    searchPlaceholder: "Demandez tout — « mot de passe Wi-Fi », « facture », « plombier »",
    capturePlaceholder: "Note, lien, mot de passe ou déposez un fichier",
    yourStream: "Votre flux",
    results: "Résultats",
    happeningSoon: "Bientôt",
    saved: "enregistrés",
    inBills: "en factures",
    comingUp: "à venir",
    temporary: "temporaires",
    all: "Tout",
    bills: "Factures",
    contacts: "Contacts",
    codes: "Codes",
    links: "Liens",
    events: "Événements",
    ideas: "Idées",
    call: "Appeler",
    openLink: "Ouvrir le lien",
    openMaps: "Ouvrir la carte",
    saveIcs: "Ajouter .ics",
    askHeyo: "Demander à heyo",
    copyNumber: "Copier",
    copied: "Copié",
    settings: "Paramètres",
    regionTitle: "Pays, langue et cartes",
    country: "Pays / Région",
    language: "Langue",
    currency: "Devise",
    mapApp: "Service de cartes",
    appearance: "Apparence",
    bigText: "Grand texte / Mode senior",
    directAnswer: "Réponse directe",
    tryLabel: "Essayez :",
    addIcs: "Ajouter .ics",
    seeAll: "Tout voir",
  },
  de: {
    tagline: "Keine Ordner. Einfach reinwerfen — in Sekunden finden.",
    morning: "Guten Morgen",
    afternoon: "Guten Tag",
    evening: "Guten Abend",
    navStream: "Stream",
    navSoon: "Bald",
    navArchive: "Archiv",
    searchPlaceholder: "Frag einfach — „WLAN-Passwort“, „Stromrechnung“, „Klempner“",
    capturePlaceholder: "Notiz, Link, Code oder Datei hier ablegen",
    yourStream: "Dein Stream",
    results: "Ergebnisse",
    happeningSoon: "Steht bald an",
    saved: "gespeichert",
    inBills: "an Belegen",
    comingUp: "bald",
    temporary: "temporär",
    all: "Alle",
    bills: "Belege",
    contacts: "Kontakte",
    codes: "Codes",
    links: "Links",
    events: "Termine",
    ideas: "Ideen",
    call: "Anrufen",
    openLink: "Link öffnen",
    openMaps: "In Karte öffnen",
    saveIcs: ".ics speichern",
    askHeyo: "heyo fragen",
    copyNumber: "Kopieren",
    copied: "Kopiert",
    settings: "Einstellungen",
    regionTitle: "Land, Sprache & Karten",
    country: "Land / Region",
    language: "Sprache",
    currency: "Währung",
    mapApp: "Kartenanbieter",
    appearance: "Darstellung",
    bigText: "Große Schrift",
    directAnswer: "Direkte Antwort",
    tryLabel: "Teste:",
    addIcs: ".ics laden",
    seeAll: "Alle zeigen",
  },
  hi: {
    tagline: "कोई फ़ोल्डर नहीं। बस यहाँ डालें — सेकंडों में खोजें।",
    morning: "सुप्रभात",
    afternoon: "नमस्कार",
    evening: "शुभ संध्या",
    navStream: "स्ट्रीम",
    navSoon: "जल्द",
    navArchive: "आर्काइव",
    searchPlaceholder: "कुछ भी पूछें — “Wi-Fi पासवर्ड”, “बिजली बिल”, “प्लंबर नंबर”",
    capturePlaceholder: "नोट, लिंक, पासवर्ड लिखें या फ़ाइल ड्रॉप करें",
    yourStream: "आपकी स्ट्रीम",
    results: "परिणाम",
    happeningSoon: "जल्द आने वाला",
    saved: "सेव",
    inBills: "बिल कुल",
    comingUp: "आगामी",
    temporary: "अस्थायी",
    all: "सभी",
    bills: "बिल",
    contacts: "संपर्क",
    codes: "कोड",
    links: "लिंक",
    events: "इवेंट",
    ideas: "विचार",
    call: "कॉल",
    openLink: "लिंक खोलें",
    openMaps: "मैप में खोलें",
    saveIcs: ".ics सेव",
    askHeyo: "heyo से पूछें",
    copyNumber: "नंबर कॉपी",
    copied: "कॉपी हुआ",
    settings: "सेटिंग्स",
    regionTitle: "देश, भाषा और मैप्स",
    country: "देश / क्षेत्र",
    language: "भाषा",
    currency: "मुद्रा",
    mapApp: "मैप प्रदाता",
    appearance: "थीम",
    bigText: "बड़ा टेक्स्ट / सीनियर मोड",
    directAnswer: "सीधा उत्तर",
    tryLabel: "कोशिश करें:",
    addIcs: ".ics जोड़ें",
    seeAll: "सभी देखें",
  },
  ja: {
    tagline: "フォルダ不要。何でも入れて、数秒で自然に見つける。",
    morning: "おはようございます",
    afternoon: "こんにちは",
    evening: "こんばんは",
    navStream: "ストリーム",
    navSoon: "まもなく",
    navArchive: "アーカイブ",
    searchPlaceholder: "何でも検索 — 「Wi-Fiパスワード」「電気代」「水道業者」",
    capturePlaceholder: "メモ・リンク・コード、またはファイルをドロップ",
    yourStream: "タイムライン",
    results: "検索結果",
    happeningSoon: "もうすぐ予定",
    saved: "件保存",
    inBills: "請求合計",
    comingUp: "近日予定",
    temporary: "一時メモ",
    all: "すべて",
    bills: "領収書",
    contacts: "連絡先",
    codes: "コード",
    links: "リンク",
    events: "予定",
    ideas: "アイデア",
    call: "電話",
    openLink: "開く",
    openMaps: "地図で開く",
    saveIcs: ".ics保存",
    askHeyo: "heyoに聞く",
    copyNumber: "コピー",
    copied: "コピー済",
    settings: "設定",
    regionTitle: "国・言語・マップ",
    country: "国 / 地域",
    language: "言語",
    currency: "通貨",
    mapApp: "地図アプリ",
    appearance: "外観",
    bigText: "大きな文字モード",
    directAnswer: "ダイレクト回答",
    tryLabel: "例:",
    addIcs: ".ics追加",
    seeAll: "すべて見る",
  },
  ko: {
    tagline: "폴더 없이 바로 저장하고, 몇 초 만에 찾아보세요.",
    morning: "좋은 아침이에요",
    afternoon: "안녕하세요",
    evening: "좋은 저녁이에요",
    navStream: "스트림",
    navSoon: "예정",
    navArchive: "보관함",
    searchPlaceholder: "무엇이든 질문하세요 — “와이파이 비밀번호”, “전기요금”, “수리공”",
    capturePlaceholder: "메모, 링크, 비밀번호 입력 또는 파일 드롭",
    yourStream: "내 스트림",
    results: "검색 결과",
    happeningSoon: "곧 다가오는 일정",
    saved: "개 저장",
    inBills: "청구 합계",
    comingUp: "예정",
    temporary: "임시",
    all: "전체",
    bills: "영수증",
    contacts: "연락처",
    codes: "코드",
    links: "링크",
    events: "일정",
    ideas: "아이디어",
    call: "전화",
    openLink: "링크 열기",
    openMaps: "지도 열기",
    saveIcs: ".ics 저장",
    askHeyo: "heyo에게 묻기",
    copyNumber: "번호 복사",
    copied: "복사됨",
    settings: "설정",
    regionTitle: "국가, 언어 및 지도",
    country: "국가 / 지역",
    language: "언어",
    currency: "통화",
    mapApp: "지도 서비스",
    appearance: "테마",
    bigText: "큰 글씨 모드",
    directAnswer: "바로 답변",
    tryLabel: "예시:",
    addIcs: ".ics 추가",
    seeAll: "전체 보기",
  },
  zh: {
    tagline: "无需文件夹。随手保存，几秒内用自然语言找回。",
    morning: "早上好",
    afternoon: "下午好",
    evening: "晚上好",
    navStream: "信息流",
    navSoon: "即将到来",
    navArchive: "归档",
    searchPlaceholder: "随便问 — “Wi-Fi 密码”、“电费”、“水管工电话”",
    capturePlaceholder: "输入文字、链接、密码或拖入文件",
    yourStream: "我的记录",
    results: "搜索结果",
    happeningSoon: "即将到来",
    saved: "条已存",
    inBills: "账单合计",
    comingUp: "待办日程",
    temporary: "临时",
    all: "全部",
    bills: "账单",
    contacts: "联系人",
    codes: "密码",
    links: "链接",
    events: "日程",
    ideas: "想法",
    call: "拨打",
    openLink: "打开链接",
    openMaps: "打开地图",
    saveIcs: "导出 .ics",
    askHeyo: "问 heyo",
    copyNumber: "复制号码",
    copied: "已复制",
    settings: "设置",
    regionTitle: "国家、语言与地图",
    country: "国家 / 地区",
    language: "语言",
    currency: "货币",
    mapApp: "地图服务",
    appearance: "外观",
    bigText: "大字体模式",
    directAnswer: "直接回答",
    tryLabel: "试试：",
    addIcs: "添加 .ics",
    seeAll: "查看全部",
  },
  ar: {
    tagline: "بلا مجلدات. احفظ كل شيء وابحث عنه باللغة الطبيعية في ثوانٍ.",
    morning: "صباح الخير",
    afternoon: "مساء الخير",
    evening: "مساء الخير",
    navStream: "الرئيسية",
    navSoon: "قريباً",
    navArchive: "الأرشيف",
    searchPlaceholder: "اسأل أي شيء — “كلمة سر الواي فاي”، “فاتورة الكهرباء”",
    capturePlaceholder: "اكتب ملاحظة أو رابط أو أسقط ملفاً",
    yourStream: "سجلك",
    results: "النتائج",
    happeningSoon: "قريباً",
    saved: "محفوظ",
    inBills: "إجمالي الفواتير",
    comingUp: "قادم",
    temporary: "مؤقت",
    all: "الكل",
    bills: "الفواتير",
    contacts: "جهات الاتصال",
    codes: "الرموز",
    links: "الروابط",
    events: "المواعيد",
    ideas: "الأفكار",
    call: "اتصال",
    openLink: "فتح الرابط",
    openMaps: "فتح الخريطة",
    saveIcs: "حفظ .ics",
    askHeyo: "اسأل heyo",
    copyNumber: "نسخ الرقم",
    copied: "تم النسخ",
    settings: "الإعدادات",
    regionTitle: "البلد واللغة والخرائط",
    country: "البلد / المنطقة",
    language: "اللغة",
    currency: "العملة",
    mapApp: "تطبيق الخرائط",
    appearance: "المظهر",
    bigText: "خط كبير / وضع مريح",
    directAnswer: "إجابة مباشرة",
    tryLabel: "جرّب:",
    addIcs: "إضافة .ics",
    seeAll: "عرض الكل",
  },
  pt: {
    tagline: "Sem pastas. Salve tudo aqui e encontre em segundos.",
    morning: "Bom dia",
    afternoon: "Boa tarde",
    evening: "Boa noite",
    navStream: "Feed",
    navSoon: "Em breve",
    navArchive: "Arquivo",
    searchPlaceholder: "Pergunte qualquer coisa — “senha Wi-Fi”, “conta de luz”, “encanador”",
    capturePlaceholder: "Anote, cole um link ou solte um arquivo",
    yourStream: "Seu feed",
    results: "Resultados",
    happeningSoon: "Acontecendo em breve",
    saved: "salvos",
    inBills: "em contas",
    comingUp: "próximos",
    temporary: "temporários",
    all: "Tudo",
    bills: "Contas",
    contacts: "Contatos",
    codes: "Códigos",
    links: "Links",
    events: "Eventos",
    ideas: "Ideias",
    call: "Ligar",
    openLink: "Abrir link",
    openMaps: "Abrir mapa",
    saveIcs: "Salvar .ics",
    askHeyo: "Perguntar ao heyo",
    copyNumber: "Copiar número",
    copied: "Copiado",
    settings: "Ajustes",
    regionTitle: "País, idioma e mapas",
    country: "País / Região",
    language: "Idioma",
    currency: "Moeda",
    mapApp: "Mapa",
    appearance: "Aparência",
    bigText: "Texto grande",
    directAnswer: "Resposta direta",
    tryLabel: "Tente:",
    addIcs: "Add .ics",
    seeAll: "Ver tudo",
  },
};

export function getUiStrings(lang: LanguageCode): UiStrings {
  return UI_TRANSLATIONS[lang] || UI_TRANSLATIONS.en;
}

export function getLocalizedGreeting(lang: LanguageCode): string {
  const s = getUiStrings(lang);
  const hour = new Date().getHours();
  if (hour < 12) return s.morning;
  if (hour < 18) return s.afternoon;
  return s.evening;
}

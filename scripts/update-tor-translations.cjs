const fs = require('fs');
const locales = ['ar', 'de', 'es', 'fr', 'hi', 'id', 'it', 'ja', 'ko', 'nl', 'pl', 'pt', 'ru', 'sv', 'th', 'tr', 'uk', 'vi', 'zh'];
const translations = {
  ar: { torTesting: 'جاري اختبار اتصال Tor…', torConnecting: 'جاري الاتصال بـ Tor…', torConnected: 'Tor متصل', torError: 'فشل اتصال Tor', torNotConnected: 'Tor غير متصل' },
  de: { torTesting: 'Teste Tor-Verbindung…', torConnecting: 'Verbinde mit Tor…', torConnected: 'Tor verbunden', torError: 'Tor-Verbindung fehlgeschlagen', torNotConnected: 'Tor nicht verbunden' },
  es: { torTesting: 'Probando conexión Tor…', torConnecting: 'Conectando a Tor…', torConnected: 'Tor conectado', torError: 'Falló la conexión Tor', torNotConnected: 'Tor no conectado' },
  fr: { torTesting: 'Test de connexion Tor…', torConnecting: 'Connexion à Tor…', torConnected: 'Tor connecté', torError: 'Échec de la connexion Tor', torNotConnected: 'Tor non connecté' },
  hi: { torTesting: 'Tor कनेक्शन जांच रहे हैं…', torConnecting: 'Tor से कनेक्ट हो रहे हैं…', torConnected: 'Tor जुड़ा हुआ', torError: 'Tor कनेक्शन विफल', torNotConnected: 'Tor कनेक्ट नहीं' },
  id: { torTesting: 'Menguji koneksi Tor…', torConnecting: 'Menghubungkan ke Tor…', torConnected: 'Tor terhubung', torError: 'Koneksi Tor gagal', torNotConnected: 'Tor tidak terhubung' },
  it: { torTesting: 'Test connessione Tor…', torConnecting: 'Connessione a Tor…', torConnected: 'Tor connesso', torError: 'Connessione Tor fallita', torNotConnected: 'Tor non connesso' },
  ja: { torTesting: 'Tor接続をテスト中…', torConnecting: 'Torに接続中…', torConnected: 'Tor接続済み', torError: 'Tor接続失敗', torNotConnected: 'Tor未接続' },
  ko: { torTesting: 'Tor 연결 테스트 중…', torConnecting: 'Tor에 연결 중…', torConnected: 'Tor 연결됨', torError: 'Tor 연결 실패', torNotConnected: 'Tor 연결 안 됨' },
  nl: { torTesting: 'Tor-verbinding testen…', torConnecting: 'Verbinden met Tor…', torConnected: 'Tor verbonden', torError: 'Tor-verbinding mislukt', torNotConnected: 'Tor niet verbonden' },
  pl: { torTesting: 'Testowanie połączenia Tor…', torConnecting: 'Łączenie z Tor…', torConnected: 'Tor połączony', torError: 'Połączenie Tor nieudane', torNotConnected: 'Tor niepołączony' },
  pt: { torTesting: 'Testando conexão Tor…', torConnecting: 'Conectando ao Tor…', torConnected: 'Tor conectado', torError: 'Falha na conexão Tor', torNotConnected: 'Tor não conectado' },
  ru: { torTesting: 'Проверка соединения с Tor…', torConnecting: 'Подключение к Tor…', torConnected: 'Tor подключён', torError: 'Ошибка подключения к Tor', torNotConnected: 'Tor недоступен' },
  sv: { torTesting: 'Testar Tor-anslutning…', torConnecting: 'Ansluter till Tor…', torConnected: 'Tor ansluten', torError: 'Tor-anslutning misslyckades', torNotConnected: 'Tor inte ansluten' },
  th: { torTesting: 'กำลังทดสอบการเชื่อมต่อ Tor…', torConnecting: 'กำลังเชื่อมต่อ Tor…', torConnected: 'Tor เชื่อมต่อแล้ว', torError: 'การเชื่อมต่อ Tor ล้มเหลว', torNotConnected: 'Tor ไม่ได้เชื่อมต่อ' },
  tr: { torTesting: 'Tor bağlantısı test ediliyor…', torConnecting: "Tor'a bağlanıyor…", torConnected: 'Tor bağlı', torError: 'Tor bağlantısı başarısız', torNotConnected: 'Tor bağlı değil' },
  uk: { torTesting: "Перевірка з'єднання з Tor…", torConnecting: "Підключення до Tor…", torConnected: "Tor під'єднано", torError: "Помилка підключення до Tor", torNotConnected: 'Tor недоступний' },
  vi: { torTesting: 'Đang kiểm tra kết nối Tor…', torConnecting: 'Đang kết nối Tor…', torConnected: 'Tor đã kết nối', torError: 'Kết nối Tor thất bại', torNotConnected: 'Tor chưa kết nối' },
  zh: { torTesting: '正在测试 Tor 连接…', torConnecting: '正在连接 Tor…', torConnected: 'Tor 已连接', torError: 'Tor 连接失败', torNotConnected: 'Tor 未连接' },
};

for (const locale of locales) {
  const path = `src/locales/${locale}.json`;
  const content = fs.readFileSync(path, 'utf-8');
  const obj = JSON.parse(content);
  obj.settings.torTesting = translations[locale].torTesting;
  obj.settings.torConnecting = translations[locale].torConnecting;
  obj.settings.torConnected = translations[locale].torConnected;
  obj.settings.torError = translations[locale].torError;
  obj.settings.torNotConnected = translations[locale].torNotConnected;
  fs.writeFileSync(path, JSON.stringify(obj, null, 2));
  console.log('Updated ' + locale + '.json');
}
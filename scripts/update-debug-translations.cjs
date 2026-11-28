const fs = require('fs');
const locales = ['ar', 'de', 'es', 'fr', 'hi', 'id', 'it', 'ja', 'ko', 'nl', 'pl', 'pt', 'ru', 'sv', 'th', 'tr', 'uk', 'vi', 'zh'];
const translations = {
  ar: { debug: "تصحيح الأخطاء", debugPerformance: "الأداء", debugNetwork: "الشبكة", debugStorage: "التخزين", debugBots: "البوتات", debugCrypto: "التشفير", debugSectionDesc: "تفاصيل لتصحيح أخطاء {section}", debugLogs: "السجلات", logAll: "الكل", logDebug: "تصحيح", logInfo: "معلومات", logWarn: "تحذير", logError: "خطأ", copyLogs: "نسخ السجلات", clearLogs: "مسح السجلات" },
  de: { debug: "Debug", debugPerformance: "Leistung", debugNetwork: "Netzwerk", debugStorage: "Speicher", debugBots: "Bots", debugCrypto: "Kryptografie", debugSectionDesc: "Details für {section} Debugging", debugLogs: "Logs", logAll: "Alle", logDebug: "Debug", logInfo: "Info", logWarn: "Warnung", logError: "Fehler", copyLogs: "Logs kopieren", clearLogs: "Logs löschen" },
  es: { debug: "Depuración", debugPerformance: "Rendimiento", debugNetwork: "Red", debugStorage: "Almacenamiento", debugBots: "Bots", debugCrypto: "Criptografía", debugSectionDesc: "Detalles para depuración de {section}", debugLogs: "Registros", logAll: "Todos", logDebug: "Depuración", logInfo: "Info", logWarn: "Advertencia", logError: "Error", copyLogs: "Copiar registros", clearLogs: "Limpiar registros" },
  fr: { debug: "Débogage", debugPerformance: "Performance", debugNetwork: "Réseau", debugStorage: "Stockage", debugBots: "Bots", debugCrypto: "Cryptographie", debugSectionDesc: "Détails pour le débogage de {section}", debugLogs: "Journaux", logAll: "Tous", logDebug: "Débogage", logInfo: "Info", logWarn: "Avertissement", logError: "Erreur", copyLogs: "Copier les journaux", clearLogs: "Effacer les journaux" },
  hi: { debug: "डिबग", debugPerformance: "प्रदर्शन", debugNetwork: "नेटवर्क", debugStorage: "स्टोरेज", debugBots: "बॉट्स", debugCrypto: "क्रिप्टोग्राफी", debugSectionDesc: "{section} डीबगिंग के लिए विवरण", debugLogs: "लॉग्स", logAll: "सभी", logDebug: "डिबग", logInfo: "जानकारी", logWarn: "चेतावनी", logError: "त्रुटि", copyLogs: "लॉग्स कॉपी करें", clearLogs: "लॉग्स साफ़ करें" },
  id: { debug: "Debug", debugPerformance: "Performa", debugNetwork: "Jaringan", debugStorage: "Penyimpanan", debugBots: "Bot", debugCrypto: "Kriptografi", debugSectionDesc: "Detail untuk debug {section}", debugLogs: "Log", logAll: "Semua", logDebug: "Debug", logInfo: "Info", logWarn: "Peringatan", logError: "Error", copyLogs: "Salin log", clearLogs: "Hapus log" },
  it: { debug: "Debug", debugPerformance: "Prestazioni", debugNetwork: "Rete", debugStorage: "Archiviazione", debugBots: "Bot", debugCrypto: "Crittografia", debugSectionDesc: "Dettagli per debug {section}", debugLogs: "Log", logAll: "Tutti", logDebug: "Debug", logInfo: "Info", logWarn: "Avviso", logError: "Errore", copyLogs: "Copia log", clearLogs: "Cancella log" },
  ja: { debug: "デバッグ", debugPerformance: "パフォーマンス", debugNetwork: "ネットワーク", debugStorage: "ストレージ", debugBots: "ボット", debugCrypto: "暗号", debugSectionDesc: "{section} のデバッグ詳細", debugLogs: "ログ", logAll: "すべて", logDebug: "デバッグ", logInfo: "情報", logWarn: "警告", logError: "エラー", copyLogs: "ログをコピー", clearLogs: "ログをクリア" },
  ko: { debug: "디버그", debugPerformance: "성능", debugNetwork: "네트워크", debugStorage: "스토리지", debugBots: "봇", debugCrypto: "암호화", debugSectionDesc: "{section} 디버깅 세부정보", debugLogs: "로그", logAll: "전체", logDebug: "디버그", logInfo: "정보", logWarn: "경고", logError: "오류", copyLogs: "로그 복사", clearLogs: "로그 지우기" },
  nl: { debug: "Debug", debugPerformance: "Prestaties", debugNetwork: "Netwerk", debugStorage: "Opslag", debugBots: "Bots", debugCrypto: "Cryptografie", debugSectionDesc: "Details voor {section} debugging", debugLogs: "Logboeken", logAll: "Alles", logDebug: "Debug", logInfo: "Info", logWarn: "Waarschuwing", logError: "Fout", copyLogs: "Logboeken kopiëren", clearLogs: "Logboeken wissen" },
  pl: { debug: "Debug", debugPerformance: "Wydajność", debugNetwork: "Sieć", debugStorage: "Przechowywanie", debugBots: "Bot", debugCrypto: "Kryptografia", debugSectionDesc: "Szczegóły debugowania {section}", debugLogs: "Logi", logAll: "Wszystkie", logDebug: "Debug", logInfo: "Info", logWarn: "Ostrzeżenie", logError: "Błąd", copyLogs: "Kopiuj logi", clearLogs: "Wyczyść logi" },
  pt: { debug: "Depuração", debugPerformance: "Desempenho", debugNetwork: "Rede", debugStorage: "Armazenamento", debugBots: "Bots", debugCrypto: "Criptografia", debugSectionDesc: "Detalhes para depuração de {section}", debugLogs: "Logs", logAll: "Todos", logDebug: "Depuração", logInfo: "Info", logWarn: "Aviso", logError: "Erro", copyLogs: "Copiar logs", clearLogs: "Limpar logs" },
  ru: { debug: "Отладка", debugPerformance: "Производительность", debugNetwork: "Сеть", debugStorage: "Хранилище", debugBots: "Боты", debugCrypto: "Криптография", debugSectionDesc: "Детали для отладки {section}", debugLogs: "Логи", logAll: "Все", logDebug: "Отладка", logInfo: "Инфо", logWarn: "Предупреждение", logError: "Ошибка", copyLogs: "Копировать логи", clearLogs: "Очистить логи" },
  sv: { debug: "Felsökning", debugPerformance: "Prestanda", debugNetwork: "Nätverk", debugStorage: "Lagring", debugBots: "Bots", debugCrypto: "Kryptografi", debugSectionDesc: "Detaljer för felsökning av {section}", debugLogs: "Loggar", logAll: "Alla", logDebug: "Felsökning", logInfo: "Info", logWarn: "Varning", logError: "Fel", copyLogs: "Kopiera loggar", clearLogs: "Rensa loggar" },
  th: { debug: "ดีบั๊ก", debugPerformance: "ประสิทธิภาพ", debugNetwork: "เครือข่าย", debugStorage: "ที่เก็บข้อมูล", debugBots: "บอท", debugCrypto: "เข้ารหัส", debugSectionDesc: "รายละเอียดสำหรับการดีบั๊ก {section}", debugLogs: "บันทึก", logAll: "ทั้งหมด", logDebug: "ดีบั๊ก", logInfo: "ข้อมูล", logWarn: "คำเตือน", logError: "ข้อผิดพลาด", copyLogs: "คัดลอกบันทึก", clearLogs: "ล้างบันทึก" },
  tr: { debug: "Hata Ayıklama", debugPerformance: "Performans", debugNetwork: "Ağ", debugStorage: "Depolama", debugBots: "Botlar", debugCrypto: "Kriptografi", debugSectionDesc: "{section} hata ayıklama detayları", debugLogs: "Günlükler", logAll: "Tümü", logDebug: "Hata Ayıklama", logInfo: "Bilgi", logWarn: "Uyarı", logError: "Hata", copyLogs: "Günlükleri Kopyala", clearLogs: "Günlükleri Temizle" },
  uk: { debug: "Налагодження", debugPerformance: "Продуктивність", debugNetwork: "Мережа", debugStorage: "Сховище", debugBots: "Боти", debugCrypto: "Криптографія", debugSectionDesc: "Деталі для налагодження {section}", debugLogs: "Логи", logAll: "Усі", logDebug: "Налагодження", logInfo: "Інфо", logWarn: "Попередження", logError: "Помилка", copyLogs: "Копіювати логи", clearLogs: "Очистити логи" },
  vi: { debug: "Gỡ lỗi", debugPerformance: "Hiệu suất", debugNetwork: "Mạng", debugStorage: "Bộ nhớ", debugBots: "Bot", debugCrypto: "Mã hóa", debugSectionDesc: "Chi tiết gỡ lỗi {section}", debugLogs: "Nhật ký", logAll: "Tất cả", logDebug: "Gỡ lỗi", logInfo: "Thông tin", logWarn: "Cảnh báo", logError: "Lỗi", copyLogs: "Sao chép nhật ký", clearLogs: "Xóa nhật ký" },
  zh: { debug: "调试", debugPerformance: "性能", debugNetwork: "网络", debugStorage: "存储", debugBots: "机器人", debugCrypto: "加密", debugSectionDesc: "{section} 调试详情", debugLogs: "日志", logAll: "全部", logDebug: "调试", logInfo: "信息", logWarn: "警告", logError: "错误", copyLogs: "复制日志", clearLogs: "清除日志" },
};

for (const locale of locales) {
  const path = `src/locales/${locale}.json`;
  const content = fs.readFileSync(path, 'utf-8');
  const obj = JSON.parse(content);
  obj.settings.debug = translations[locale].debug;
  obj.settings.debugPerformance = translations[locale].debugPerformance;
  obj.settings.debugNetwork = translations[locale].debugNetwork;
  obj.settings.debugStorage = translations[locale].debugStorage;
  obj.settings.debugBots = translations[locale].debugBots;
  obj.settings.debugCrypto = translations[locale].debugCrypto;
  obj.settings.debugSectionDesc = translations[locale].debugSectionDesc;
  obj.settings.debugLogs = translations[locale].debugLogs;
  obj.settings.logAll = translations[locale].logAll;
  obj.settings.logDebug = translations[locale].logDebug;
  obj.settings.logInfo = translations[locale].logInfo;
  obj.settings.logWarn = translations[locale].logWarn;
  obj.settings.logError = translations[locale].logError;
  obj.settings.copyLogs = translations[locale].copyLogs;
  obj.settings.clearLogs = translations[locale].clearLogs;
  fs.writeFileSync(path, JSON.stringify(obj, null, 2));
  console.log('Updated ' + locale + '.json');
}
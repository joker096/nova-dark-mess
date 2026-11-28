const fs = require('fs');
const locales = ['ar', 'de', 'es', 'fr', 'hi', 'id', 'it', 'ja', 'ko', 'nl', 'pl', 'pt', 'ru', 'sv', 'th', 'tr', 'uk', 'vi', 'zh'];

const translations = {
  ar: { copyFingerprint: "نسخ البصمة", fingerprintCopied: "تم نسخ البصمة إلى الحافظة", checkUpdates: "التحقق من التحديثات", checkingUpdates: "جاري التحقق من التحديثات…", updateAvailable: "يتوفر تحديث", latestVersion: "أحدث إصدار" },
  de: { copyFingerprint: "Fingerprint kopieren", fingerprintCopied: "Fingerprint in Zwischenablage kopiert", checkUpdates: "Nach Updates suchen", checkingUpdates: "Suche nach Updates…", updateAvailable: "Update verfügbar", latestVersion: "Neueste Version" },
  es: { copyFingerprint: "Copiar huella digital", fingerprintCopied: "Huella digital copiada al portapapeles", checkUpdates: "Buscar actualizaciones", checkingUpdates: "Buscando actualizaciones…", updateAvailable: "Actualización disponible", latestVersion: "Última versión" },
  fr: { copyFingerprint: "Copier l'empreinte", fingerprintCopied: "Empreinte copiée dans le presse-papiers", checkUpdates: "Vérifier les mises à jour", checkingUpdates: "Vérification des mises à jour…", updateAvailable: "Mise à jour disponible", latestVersion: "Dernière version" },
  hi: { copyFingerprint: "फिंगरप्रिंट कॉपी करें", fingerprintCopied: "फिंगरप्रिंट क्लिपबोर्ड पर कॉपी किया गया", checkUpdates: "अपडेट जांचें", checkingUpdates: "अपडेट जांच रहे हैं…", updateAvailable: "अपडेट उपलब्ध", latestVersion: "नवीनतम संस्करण" },
  id: { copyFingerprint: "Salin Sidik Jari", fingerprintCopied: "Sidik jari disalin ke papan klip", checkUpdates: "Periksa Pembaruan", checkingUpdates: "Memeriksa pembaruan…", updateAvailable: "Pembaruan tersedia", latestVersion: "Versi terbaru" },
  it: { copyFingerprint: "Copia impronta", fingerprintCopied: "Impronta copiata negli appunti", checkUpdates: "Controlla aggiornamenti", checkingUpdates: "Controllo aggiornamenti…", updateAvailable: "Aggiornamento disponibile", latestVersion: "Ultima versione" },
  ja: { copyFingerprint: "フィンガープリントをコピー", fingerprintCopied: "フィンガープリントをクリップボードにコピーしました", checkUpdates: "更新を確認", checkingUpdates: "更新を確認中…", updateAvailable: "更新があります", latestVersion: "最新バージョン" },
  ko: { copyFingerprint: "지문 복사", fingerprintCopied: "지문이 클립보드에 복사됨", checkUpdates: "업데이트 확인", checkingUpdates: "업데이트 확인 중…", updateAvailable: "업데이트 사용 가능", latestVersion: "최신 버전" },
  nl: { copyFingerprint: "Vingerafdruk kopiëren", fingerprintCopied: "Vingerafdruk gekopieerd naar klembord", checkUpdates: "Controleren op updates", checkingUpdates: "Controleren op updates…", updateAvailable: "Update beschikbaar", latestVersion: "Laatste versie" },
  pl: { copyFingerprint: "Kopiuj odcisk palca", fingerprintCopied: "Odcisk palca skopiowany do schowka", checkUpdates: "Sprawdź aktualizacje", checkingUpdates: "Sprawdzanie aktualizacji…", updateAvailable: "Dostępna aktualizacja", latestVersion: "Najnowsza wersja" },
  pt: { copyFingerprint: "Copiar impressão digital", fingerprintCopied: "Impressão digital copiada para a área de transferência", checkUpdates: "Verificar atualizações", checkingUpdates: "Verificando atualizações…", updateAvailable: "Atualização disponível", latestVersion: "Versão mais recente" },
  ru: { copyFingerprint: "Копировать отпечаток", fingerprintCopied: "Отпечаток скопирован в буфер обмена", checkUpdates: "Проверить обновления", checkingUpdates: "Проверка обновлений…", updateAvailable: "Доступно обновление", latestVersion: "Последняя версия" },
  sv: { copyFingerprint: "Kopiera fingeravtryck", fingerprintCopied: "Fingeravtryck kopierat till urklipp", checkUpdates: "Sök efter uppdateringar", checkingUpdates: "Söker efter uppdateringar…", updateAvailable: "Uppdatering tillgänglig", latestVersion: "Senaste version" },
  th: { copyFingerprint: "คัดลอกลายนิ้วมือ", fingerprintCopied: "คัดลอกลายนิ้วมือไปที่คลิปบอร์ดแล้ว", checkUpdates: "ตรวจสอบการอัปเดต", checkingUpdates: "กำลังตรวจสอบการอัปเดต…", updateAvailable: "มีการอัปเดต", latestVersion: "เวอร์ชันล่าสุด" },
  tr: { copyFingerprint: "Parmak İzi Kopyala", fingerprintCopied: "Parmak izi panoya kopyalandı", checkUpdates: "Güncellemeleri Kontrol Et", checkingUpdates: "Güncellemeler kontrol ediliyor…", updateAvailable: "Güncelleme mevcut", latestVersion: "En son sürüm" },
  uk: { copyFingerprint: "Копіювати відбиток", fingerprintCopied: "Відбиток скопійовано в буфер обміну", checkUpdates: "Перевірити оновлення", checkingUpdates: "Перевірка оновлень…", updateAvailable: "Доступне оновлення", latestVersion: "Остання версія" },
  vi: { copyFingerprint: "Sao chép vân tay", fingerprintCopied: "Đã sao chép vân tay vào bộ nhớ tạm", checkUpdates: "Kiểm tra cập nhật", checkingUpdates: "Đang kiểm tra cập nhật…", updateAvailable: "Có cập nhật", latestVersion: "Phiên bản mới nhất" },
  zh: { copyFingerprint: "复制指纹", fingerprintCopied: "指纹已复制到剪贴板", checkUpdates: "检查更新", checkingUpdates: "正在检查更新…", updateAvailable: "有可用更新", latestVersion: "最新版本" },
};

for (const locale of locales) {
  const path = `src/locales/${locale}.json`;
  const content = fs.readFileSync(path, 'utf-8');
  const obj = JSON.parse(content);
  obj.about.copyFingerprint = translations[locale].copyFingerprint;
  obj.about.fingerprintCopied = translations[locale].fingerprintCopied;
  obj.about.checkUpdates = translations[locale].checkUpdates;
  obj.about.checkingUpdates = translations[locale].checkingUpdates;
  obj.about.updateAvailable = translations[locale].updateAvailable;
  obj.about.latestVersion = translations[locale].latestVersion;
  fs.writeFileSync(path, JSON.stringify(obj, null, 2));
  console.log('Updated ' + locale + '.json');
}
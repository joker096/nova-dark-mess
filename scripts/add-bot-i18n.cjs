// Adds bot.* chat keys after "scheduledCount" in every locale except en.
// Translations follow the project's localized-strings convention.
const fs = require('fs');
const path = require('path');

const TRANSLATIONS = {
  ru: { botBadge: 'БОТ', startBot: 'Запустить', botCommands: 'Команды бота', callbackToast: 'Бот: {{text}}' },
  uk: { botBadge: 'БОТ', startBot: 'Запустити', botCommands: 'Команди бота', callbackToast: 'Бот: {{text}}' },
  de: { botBadge: 'BOT', startBot: 'Starten', botCommands: 'Bot-Befehle', callbackToast: 'Bot: {{text}}' },
  es: { botBadge: 'BOT', startBot: 'Iniciar', botCommands: 'Comandos del bot', callbackToast: 'Bot: {{text}}' },
  tr: { botBadge: 'BOT', startBot: 'Başlat', botCommands: 'Bot komutları', callbackToast: 'Bot: {{text}}' },
  id: { botBadge: 'BOT', startBot: 'Mulai', botCommands: 'Perintah bot', callbackToast: 'Bot: {{text}}' },
  vi: { botBadge: 'BOT', startBot: 'Bắt đầu', botCommands: 'Lệnh của bot', callbackToast: 'Bot: {{text}}' },
  ar: { botBadge: 'بوت', startBot: 'ابدأ', botCommands: 'أوامر البوت', callbackToast: 'البوت: {{text}}' },
  th: { botBadge: 'บอท', startBot: 'เริ่ม', botCommands: 'คำสั่งของบอท', callbackToast: 'บอท: {{text}}' },
  fr: { botBadge: 'BOT', startBot: 'Démarrer', botCommands: 'Commandes du bot', callbackToast: 'Bot : {{text}}' },
  pt: { botBadge: 'BOT', startBot: 'Iniciar', botCommands: 'Comandos do bot', callbackToast: 'Bot: {{text}}' },
  it: { botBadge: 'BOT', startBot: 'Avvia', botCommands: 'Comandi del bot', callbackToast: 'Bot: {{text}}' },
  pl: { botBadge: 'BOT', startBot: 'Uruchom', botCommands: 'Komendy bota', callbackToast: 'Bot: {{text}}' },
  nl: { botBadge: 'BOT', startBot: 'Start', botCommands: 'Bot-opdrachten', callbackToast: 'Bot: {{text}}' },
  sv: { botBadge: 'BOT', startBot: 'Starta', botCommands: 'Botkommandon', callbackToast: 'Bot: {{text}}' },
  zh: { botBadge: '机器人', startBot: '启动', botCommands: '机器人命令', callbackToast: '机器人：{{text}}' },
  ja: { botBadge: 'ボット', startBot: '開始', botCommands: 'ボットのコマンド', callbackToast: 'ボット: {{text}}' },
  ko: { botBadge: '봇', startBot: '시작', botCommands: '봇 명령어', callbackToast: '봇: {{text}}' },
  hi: { botBadge: 'बॉट', startBot: 'शुरू करें', botCommands: 'बॉट कमांड', callbackToast: 'बॉट: {{text}}' },
};

const dir = path.join(__dirname, '..', 'src', 'locales');
let updated = 0;
for (const [code, tr] of Object.entries(TRANSLATIONS)) {
  const file = path.join(dir, `${code}.json`);
  const data = JSON.parse(fs.readFileSync(file, 'utf8'));
  if (!data.chat || data.chat.scheduledCount === undefined) {
    console.error(`${code}: chat.scheduledCount not found, skipped`);
    continue;
  }
  if (data.chat.botBadge !== undefined) {
    console.log(`${code}: already has bot keys`);
    continue;
  }
  const out = {};
  for (const [k, v] of Object.entries(data.chat)) {
    out[k] = v;
    if (k === 'scheduledCount') {
      out.botBadge = tr.botBadge;
      out.startBot = tr.startBot;
      out.botCommands = tr.botCommands;
      out.callbackToast = tr.callbackToast;
    }
  }
  data.chat = out;
  fs.writeFileSync(file, JSON.stringify(data, null, 2) + '\n', 'utf8');
  updated += 1;
}
console.log(`updated ${updated} locales`);

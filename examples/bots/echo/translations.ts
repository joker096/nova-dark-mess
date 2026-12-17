export type EchoCopyKey = 'welcome' | 'ping' | 'docs' | 'help' | 'pressed' | 'lastPressed';

type EchoCopy = Record<EchoCopyKey, string>;

const ECHO_COPY: Record<string, EchoCopy> = {
  en: { welcome: "Press a button — I'll echo it back.", ping: 'Ping', docs: 'Nova docs', help: 'I echo messages and respond to button presses. Try /start.', pressed: 'You pressed: {{value}}', lastPressed: 'Last pressed: {{value}}' },
  ru: { welcome: 'Нажмите кнопку — я повторю её нажатие.', ping: 'Пинг', docs: 'Документация Nova', help: 'Я повторяю сообщения и отвечаю на нажатия кнопок. Попробуйте /start.', pressed: 'Вы нажали: {{value}}', lastPressed: 'Последнее нажатие: {{value}}' },
  uk: { welcome: 'Натисніть кнопку — я повторю її натискання.', ping: 'Пінг', docs: 'Документація Nova', help: 'Я повторюю повідомлення та реагую на натискання кнопок. Спробуйте /start.', pressed: 'Ви натиснули: {{value}}', lastPressed: 'Останнє натискання: {{value}}' },
  de: { welcome: 'Drücke eine Taste — ich gebe die Aktion zurück.', ping: 'Ping', docs: 'Nova-Dokumentation', help: 'Ich gebe Nachrichten zurück und reagiere auf Tastendrücke. Probiere /start.', pressed: 'Du hast gedrückt: {{value}}', lastPressed: 'Zuletzt gedrückt: {{value}}' },
  es: { welcome: 'Pulsa un botón y repetiré la acción.', ping: 'Ping', docs: 'Documentación de Nova', help: 'Repito los mensajes y respondo a los botones. Prueba /start.', pressed: 'Has pulsado: {{value}}', lastPressed: 'Último botón pulsado: {{value}}' },
  tr: { welcome: 'Bir düğmeye bas; işlemi sana geri yansıtayım.', ping: 'Ping', docs: 'Nova belgeleri', help: 'Mesajları tekrarlar ve düğme basışlarına yanıt veririm. /start komutunu dene.', pressed: 'Bastığın düğme: {{value}}', lastPressed: 'Son basılan düğme: {{value}}' },
  id: { welcome: 'Tekan tombol dan saya akan mengulanginya.', ping: 'Ping', docs: 'Dokumentasi Nova', help: 'Saya mengulang pesan dan merespons tombol. Coba /start.', pressed: 'Anda menekan: {{value}}', lastPressed: 'Terakhir ditekan: {{value}}' },
  vi: { welcome: 'Hãy nhấn một nút, tôi sẽ phản hồi lại thao tác đó.', ping: 'Ping', docs: 'Tài liệu Nova', help: 'Tôi lặp lại tin nhắn và phản hồi khi bạn nhấn nút. Hãy thử /start.', pressed: 'Bạn đã nhấn: {{value}}', lastPressed: 'Nút được nhấn gần nhất: {{value}}' },
  ar: { welcome: 'اضغط على زر وسأعيد إليك الاستجابة.', ping: 'اختبار الاتصال', docs: 'وثائق Nova', help: 'أكرر الرسائل وأستجيب للضغط على الأزرار. جرّب /start.', pressed: 'لقد ضغطت: {{value}}', lastPressed: 'آخر زر تم ضغطه: {{value}}' },
  th: { welcome: 'กดปุ่ม แล้วฉันจะตอบกลับการกดนั้น', ping: 'ทดสอบการเชื่อมต่อ', docs: 'เอกสาร Nova', help: 'ฉันจะสะท้อนข้อความและตอบสนองต่อการกดปุ่ม ลองใช้ /start', pressed: 'คุณกด: {{value}}', lastPressed: 'ปุ่มที่กดล่าสุด: {{value}}' },
  fr: { welcome: 'Appuyez sur un bouton et je reproduirai l’action.', ping: 'Ping', docs: 'Documentation Nova', help: 'Je répète les messages et réagis aux boutons. Essayez /start.', pressed: 'Vous avez appuyé sur : {{value}}', lastPressed: 'Dernier bouton utilisé : {{value}}' },
  pt: { welcome: 'Pressione um botão e eu repetirei a ação.', ping: 'Ping', docs: 'Documentação do Nova', help: 'Repito mensagens e respondo aos botões. Experimente /start.', pressed: 'Você pressionou: {{value}}', lastPressed: 'Último botão pressionado: {{value}}' },
  it: { welcome: "Premi un pulsante e ripeterò l'azione.", ping: 'Ping', docs: 'Documentazione Nova', help: 'Ripeto i messaggi e rispondo alla pressione dei pulsanti. Prova /start.', pressed: 'Hai premuto: {{value}}', lastPressed: 'Ultimo pulsante premuto: {{value}}' },
  pl: { welcome: 'Naciśnij przycisk, a powtórzę tę czynność.', ping: 'Ping', docs: 'Dokumentacja Nova', help: 'Powtarzam wiadomości i reaguję na naciśnięcia przycisków. Wypróbuj /start.', pressed: 'Naciśnięto: {{value}}', lastPressed: 'Ostatnio naciśnięty przycisk: {{value}}' },
  nl: { welcome: 'Druk op een knop en ik herhaal de actie.', ping: 'Ping', docs: 'Nova-documentatie', help: 'Ik herhaal berichten en reageer op knopacties. Probeer /start.', pressed: 'Je hebt gedrukt op: {{value}}', lastPressed: 'Laatst ingedrukt: {{value}}' },
  sv: { welcome: 'Tryck på en knapp så upprepar jag åtgärden.', ping: 'Ping', docs: 'Nova-dokumentation', help: 'Jag upprepar meddelanden och svarar på knapptryckningar. Prova /start.', pressed: 'Du tryckte på: {{value}}', lastPressed: 'Senast tryckt: {{value}}' },
  zh: { welcome: '点击一个按钮，我会重复这项操作。', ping: '连通性测试', docs: 'Nova 文档', help: '我会复述消息并响应按钮操作。试试 /start。', pressed: '你点击了：{{value}}', lastPressed: '上次点击：{{value}}' },
  ja: { welcome: 'ボタンを押すと、その操作を返します。', ping: '接続テスト', docs: 'Nova ドキュメント', help: 'メッセージをそのまま返し、ボタン操作にも応答します。/start を試してください。', pressed: '押した項目: {{value}}', lastPressed: '最後に押した項目: {{value}}' },
  ko: { welcome: '버튼을 누르면 해당 동작을 그대로 응답할게요.', ping: '연결 테스트', docs: 'Nova 문서', help: '메시지를 그대로 돌려주고 버튼 누름에도 응답합니다. /start를 사용해 보세요.', pressed: '누른 항목: {{value}}', lastPressed: '마지막으로 누른 항목: {{value}}' },
  hi: { welcome: 'कोई बटन दबाएँ — मैं उसी क्रिया का जवाब दूँगा।', ping: 'कनेक्शन जाँच', docs: 'Nova दस्तावेज़', help: 'मैं संदेशों को दोहराता हूँ और बटन दबाने पर जवाब देता हूँ। /start आज़माएँ।', pressed: 'आपने दबाया: {{value}}', lastPressed: 'आख़िरी बार दबाया गया: {{value}}' },
};

export function getEchoCopyLanguages(): string[] {
  return Object.keys(ECHO_COPY);
}

export function getEchoCopy(key: EchoCopyKey, language: string, values: Record<string, string> = {}): string {
  const locale = (language || 'en').split('-')[0].toLowerCase();
  const template = (ECHO_COPY[locale] ?? ECHO_COPY.en)[key];
  return template.replace(/{{(\w+)}}/g, (_match, name: string) => values[name] ?? '');
}

/** Resolve internal callback identifiers to the localized labels users saw. */
export function getEchoCallbackLabel(callbackData: string, language: string): string {
  if (callbackData === 'echo:ping') return getEchoCopy('ping', language);
  return callbackData;
}

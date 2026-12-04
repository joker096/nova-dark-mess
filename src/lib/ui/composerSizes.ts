/**
 * Адаптивные размеры кнопок компоузера по аналогии с Telegram.
 * Минимальная зона касания ≥44×44px (wcag).
 *
 * - mobile (<768px):  w-10 h-10  = 40×40 (с padding ≈ 44×44 зоной касания)
 * - desktop (≥768px): w-11 h-11  = 44×44
 */
export const COMPOSER_BUTTON = {
  // Базовый размер кнопки (w/h)
  base: 'w-10 h-10 sm:w-11 sm:h-11',
  // Кнопка отправки (акцент)
  send: 'w-10 h-10 sm:w-11 sm:h-11',
  // Микрофон / вложения / эмодзи / часы
  secondary: 'w-10 h-10 sm:w-11 sm:h-11',
  // Зона касания для тач-устройств (минимальная 44×44)
  touchTarget: 'min-w-[44px] min-h-[44px]',
} as const;

/**
 * z-index слои для компоузера, чтобы элементы не перекрывали друг друга.
 * Nižше — дальше, выше — ближе к пользователю.
 */
export const COMPOSER_ZINDEX = {
  composerRow: 0,          // сама строка компоузера
  attachmentMenu: 10,      // лента вложений над строкой
  emojiPicker: 10,         // эмодзи-бар над строкой
  sendOptionsBackdrop: 20, // затемнение фона для send options
  sendOptionsPanel: 30,    // лист send options
  recordingPanel: 40,      // панель записи голоса (inline, не полноэкранный overlay)
  stagingTooltip: 50,      // подсказки над панелью записи
} as const;

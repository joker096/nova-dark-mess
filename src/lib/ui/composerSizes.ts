import { TOUCH_TARGET, ICON_SIZE } from './designTokens';

/**
 * Адаптивные размеры кнопок компоузера по аналогии с Telegram.
 * Минимальная зона касания ≥44×44px (wcag).
 *
 * - mobile (<768px):  w-10 h-10  = 40×40 (с padding ≈ 44×44 зоной касания)
 * - desktop (≥768px): w-11 h-11  = 44×44
 */
export const COMPOSER_BUTTON = {
  // Базовый размер кнопки (w/h)
  base: TOUCH_TARGET.base,
  // Кнопка отправки (акцент)
  send: TOUCH_TARGET.base,
  // Микрофон / вложения / эмодзи / часы
  secondary: TOUCH_TARGET.base,
  // Зона касания для тач-устройств (минимальная 44×44)
  touchTarget: 'min-w-[44px] min-h-[44px]',
  // Размеры иконок
  icon: ICON_SIZE.base,
  iconLg: ICON_SIZE.lg,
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

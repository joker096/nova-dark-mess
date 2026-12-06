import { TOUCH_TARGET, ICON_SIZE, COMPOSER_ZINDEX as DESIGN_COMPOSER_ZINDEX } from './designTokens';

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
 * Унифицировано с Z_INDEX из designTokens.ts.
 * Ниже — дальше, выше — ближе к пользователю.
 */
export const COMPOSER_ZINDEX = {
  composerRow: DESIGN_COMPOSER_ZINDEX.base,        // сама строка компоузера
  attachmentMenu: DESIGN_COMPOSER_ZINDEX.attachments, // лента вложений над строкой
  emojiPicker: DESIGN_COMPOSER_ZINDEX.emoji,       // эмодзи-бар над строкой
  sendOptionsBackdrop: DESIGN_COMPOSER_ZINDEX.preview, // затемнение фона для send options
  sendOptionsPanel: DESIGN_COMPOSER_ZINDEX.modal,  // лист send options
  recordingPanel: DESIGN_COMPOSER_ZINDEX.preview,  // панель записи голоса (inline, не полноэкранный overlay)
  stagingTooltip: DESIGN_COMPOSER_ZINDEX.modal,  // подсказки над панелью записи
} as const;

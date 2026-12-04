/**
 * Design Tokens - Centralized design system values
 * 
 * All component sizing, spacing, and visual tokens should reference these
 * instead of hardcoded values. This enables consistent theming and
 * easy global adjustments.
 */

// ============================================================================
// SIZING TOKENS
// ============================================================================

/**
 * Touch target sizes - minimum 44x44 CSS px per accessibility guidelines
 * Mobile: 40px (w-10/h-10), Desktop: 44px (w-11/h-11)
 */
export const TOUCH_TARGET = {
  /** Standard button size: 40px mobile / 44px desktop */
  base: 'w-10 h-10 sm:w-11 sm:h-11',
  /** Large button/FAB: 48px */
  lg: 'w-12 h-12',
  /** Extra large: 56px */
  xl: 'w-14 h-14',
  /** Small: 32px */
  sm: 'w-8 h-8',
  /** Extra small: 24px (icon-only buttons) */
  xs: 'w-6 h-6',
} as const;

/**
 * Icon sizes within buttons and standalone
 * Mobile: 20px (w-5/h-5), Desktop: 24px (w-6/h-6)
 */
export const ICON_SIZE = {
  /** Standard icon in button: 20px / 24px */
  base: 'w-5 h-5 sm:w-6 sm:h-6',
  /** Large icon: 24px / 28px */
  lg: 'w-6 h-6 sm:w-7 sm:h-7',
  /** Extra large: 28px / 32px */
  xl: 'w-7 h-7 sm:w-8 sm:h-8',
  /** Small: 16px / 18px */
  sm: 'w-4 h-4 sm:w-[18px] sm:h-[18px]',
  /** Extra small: 14px */
  xs: 'w-3.5 h-3.5',
} as const;

/**
 * Avatar sizes
 */
export const AVATAR_SIZE = {
  xs: 'w-6 h-6',           // 24px - compact lists
  sm: 'w-8 h-8',           // 32px - small
  base: 'w-10 h-10',       // 40px - standard
  lg: 'w-12 h-12',         // 48px - large
  xl: 'w-14 h-14',         // 56px - header/profile
  xxl: 'w-20 h-20',        // 80px - profile screen
  xxxl: 'w-24 h-24',       // 96px - large profile
} as const;

/**
 * Component-specific sizing
 */
export const COMPONENT_SIZE = {
  /** Composer action buttons */
  composer: {
    button: TOUCH_TARGET.base,
    icon: ICON_SIZE.base,
    inputHeight: 'min-h-[44px]',
    textareaMinHeight: 'min-h-[48px]',
    textareaMaxHeight: 'max-h-[200px]',
  },
  /** Header/profile action buttons */
  header: {
    button: TOUCH_TARGET.base,
    icon: ICON_SIZE.base,
    avatar: AVATAR_SIZE.xl,
  },
  /** Settings tiles */
  settings: {
    tileMinHeight: 'min-h-[56px]',
    tileMinWidth: 'min-w-[56px]',
    icon: ICON_SIZE.lg,
  },
  /** List items */
  list: {
    itemMinHeight: 'min-h-[44px]',
    itemPaddingX: 'px-3 sm:px-4',
    itemPaddingY: 'py-2.5 sm:py-3',
  },
  /** Cards */
  card: {
    borderRadius: 'rounded-2xl',
    padding: 'p-4 sm:p-5',
    gap: 'gap-3 sm:gap-4',
  },
  /** Modals */
  modal: {
    borderRadius: 'rounded-3xl',
    maxWidth: 'max-w-[90vw] sm:max-w-md lg:max-w-lg',
    padding: 'p-6',
  },
  /** Dropdowns/menus */
  dropdown: {
    minWidth: 'min-w-[180px]',
    maxWidth: 'max-w-[90vw]',
    itemMinHeight: 'min-h-[44px]',
    borderRadius: 'rounded-xl',
  },
  /** Tooltips */
  tooltip: {
    maxWidth: 'max-w-[280px]',
    padding: 'px-3 py-2',
    borderRadius: 'rounded-lg',
  },
} as const;

// ============================================================================
// SPACING TOKENS
// ============================================================================

export const SPACING = {
  /** Base unit: 4px */
  unit: '0.25rem', // 4px
  
  /** Component gaps */
  gap: {
    xs: 'gap-1',      // 4px
    sm: 'gap-2',      // 8px
    base: 'gap-3',    // 12px
    lg: 'gap-4',      // 16px
    xl: 'gap-6',      // 24px
  },
  
  /** Container padding */
  container: {
    sm: 'px-2 py-2',
    base: 'px-3 sm:px-4 py-3',
    lg: 'px-4 sm:px-6 py-4',
    xl: 'px-6 sm:px-8 py-6',
  },
  
  /** Section spacing */
  section: {
    sm: 'space-y-3',
    base: 'space-y-4',
    lg: 'space-y-6',
  },
} as const;

// ============================================================================
// BORDER RADIUS TOKENS
// ============================================================================

export const BORDER_RADIUS = {
  none: 'rounded-none',
  xs: 'rounded',
  sm: 'rounded-md',      // 6px
  base: 'rounded-lg',    // 8px
  lg: 'rounded-xl',      // 12px
  xl: 'rounded-2xl',     // 16px
  xxl: 'rounded-3xl',    // 24px
  full: 'rounded-full',
  pill: 'rounded-full',
} as const;

// ============================================================================
// SHADOW TOKENS
// ============================================================================

export const SHADOW = {
  none: 'shadow-none',
  xs: 'shadow-sm',
  sm: 'shadow',
  base: 'shadow-md',
  lg: 'shadow-lg',
  xl: 'shadow-xl',
  xxl: 'shadow-2xl',
  inner: 'shadow-inner',
  // Colored shadows for accent elements
  accent: 'shadow-[var(--nova-accent-color)]/50',
  accentLg: 'shadow-lg shadow-[var(--nova-accent-color)]/40',
} as const;

// ============================================================================
// TRANSITION TOKENS
// ============================================================================

export const TRANSITION = {
  none: 'transition-none',
  fast: 'transition-all duration-100 ease-out',
  base: 'transition-all duration-200 ease-out',
  slow: 'transition-all duration-300 ease-out',
  spring: 'transition-all duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)]',
  colors: 'transition-colors duration-200 ease-out',
  transform: 'transition-transform duration-150 ease-out',
  opacity: 'transition-opacity duration-150 ease-out',
} as const;

// ============================================================================
// Z-INDEX TOKENS
// ============================================================================

export const Z_INDEX = {
  base: 'z-0',
  dropdown: 'z-10',
  sticky: 'z-20',
  header: 'z-30',
  overlay: 'z-40',
  modal: 'z-50',
  toast: 'z-60',
  tooltip: 'z-70',
  max: 'z-[9999]',
} as const;

// ============================================================================
// COMPOSER Z-INDEX (specialized for chat composer layers)
// ============================================================================

export const COMPOSER_ZINDEX = {
  base: 10,        // Composer base
  attachments: 20, // Attachment previews
  emoji: 30,       // Emoji picker
  sendOptions: 40, // Send options menu
  preview: 50,     // Link/media preview
  modal: 60,       // Full-screen modals
} as const;

// ============================================================================
// BREAKPOINTS (Tailwind defaults, documented for reference)
// ============================================================================

export const BREAKPOINTS = {
  sm: '640px',   // Small tablets / large phones landscape
  md: '768px',   // Tablets portrait
  lg: '1024px',  // Desktop
  xl: '1280px',  // Large desktop
  '2xl': '1536px', // Extra large
} as const;

// ============================================================================
// ANIMATION DURATIONS
// ============================================================================

export const ANIMATION_DURATION = {
  instant: '0ms',
  fast: '100ms',
  base: '200ms',
  slow: '300ms',
  slower: '400ms',
  slowest: '500ms',
} as const;

// ============================================================================
// EASING FUNCTIONS
// ============================================================================

export const EASING = {
  linear: 'linear',
  easeIn: 'ease-in',
  easeOut: 'ease-out',
  easeInOut: 'ease-in-out',
  // Custom cubic-bezier for spring-like feel
  spring: 'cubic-bezier(0.34, 1.56, 0.64, 1)',
  // Material Design standard
  standard: 'cubic-bezier(0.4, 0, 0.2, 1)',
  decelerate: 'cubic-bezier(0, 0, 0.2, 1)',
  accelerate: 'cubic-bezier(0.4, 0, 1, 1)',
} as const;

// ============================================================================
// TYPE EXPORTS
// ============================================================================

export type TouchTargetSize = keyof typeof TOUCH_TARGET;
export type IconSize = keyof typeof ICON_SIZE;
export type AvatarSize = keyof typeof AVATAR_SIZE;
export type BorderRadiusSize = keyof typeof BORDER_RADIUS;
export type ShadowSize = keyof typeof SHADOW;
export type TransitionSpeed = keyof typeof TRANSITION;
export type ZIndexLayer = keyof typeof Z_INDEX;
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
  xs: 'rounded',         // 4px — tiny badges, dots
  sm: 'rounded-md',      // 6px — pills, tags, small chips
  base: 'rounded-lg',    // 8px — buttons, fields, inputs
  lg: 'rounded-xl',      // 12px — cards, chat bubbles, sheets
  xl: 'rounded-2xl',     // 16px — modals, larger containers
  xxl: 'rounded-3xl',    // 24px — only very large surfaces
  full: 'rounded-full',  // avatars, online dots
  pill: 'rounded-full',  // deprecated: use 'full' only for truly circular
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
// COLOR TOKENS (Semantic)
// ============================================================================
// These reference CSS custom properties defined in index.css
// Dark theme is default; light theme overrides via [data-theme="light"]

export const COLOR = {
  // Canvas / Background layers
  canvas: {
    base: 'var(--nova-canvas)',           // #0b0c10 - main background
    raised: 'var(--nova-surface-raised)', // #12131c - elevated surfaces
    overlay: 'var(--nova-overlay-weak)',  // #1a1b24 - subtle overlays
    overlayStrong: 'var(--nova-overlay-medium)', // #222330 - stronger overlays
  },

  // Text hierarchy
  text: {
    primary: 'var(--nova-text-primary)',       // #f1f2f6 - main text
    secondary: 'var(--nova-text-secondary)',   // #b0b3c6 - secondary text
    tertiary: 'var(--nova-text-tertiary)',     // #868b98 - tertiary/muted
    muted: 'var(--nova-text-muted)',           // #6b6e80 - disabled/placeholder
    inverse: 'var(--nova-on-accent)',          // #0b0c10 - on accent backgrounds
    onSurface: 'var(--nova-text-primary)',     // on surface backgrounds
  },

  // Border / Divider
  border: {
    subtle: 'var(--nova-border-subtle)',       // #1e2029 - hairline borders
    base: 'var(--nova-border)',                // #2a2d3e - standard borders
    strong: 'var(--nova-border-color)',        // #3a3d50 - strong borders
    focus: 'var(--nova-accent-color)',         // accent color for focus rings
  },

  // Accent / Brand
  accent: {
    base: 'var(--nova-accent-color)',          // #ff4e18 - primary accent
    hover: 'var(--nova-accent-hover)',         // #e64a16 - hover state
    active: 'var(--nova-accent-active)',       // #cc4213 - active/pressed
    muted: 'var(--nova-accent-color)/15',      // 15% opacity for backgrounds
    glow: 'var(--nova-accent-color)/40',       // 40% for shadows/glows
  },

  // Semantic status colors
  status: {
    success: 'var(--nova-success, #00e676)',
    successBg: 'var(--nova-success)/15',
    warning: 'var(--nova-warning, #ffd600)',
    warningBg: 'var(--nova-warning)/15',
    error: 'var(--nova-error, #ff4e18)',
    errorBg: 'var(--nova-error)/15',
    info: 'var(--nova-info, #00b8d4)',
    infoBg: 'var(--nova-info)/15',
  },

  // Interactive states
  interactive: {
    hover: 'var(--nova-overlay-weak)',         // default hover
    active: 'var(--nova-overlay-medium)',      // pressed/active
    focus: 'var(--nova-accent-color)',         // focus ring
    disabled: 'var(--nova-text-muted)',        // disabled text
    disabledBg: 'var(--nova-overlay-weak)',    // disabled background
  },

  // Chat-specific
  chat: {
    sentBg: 'var(--nova-chat-sent-bg, linear-gradient(135deg, #ff4e18 0%, #ff3b00 100%))',
    receivedBg: 'var(--nova-chat-received-bg, #1a1b24)',
    systemBg: 'var(--nova-chat-system-bg, #1e2029)',
    bubbleBorder: 'var(--nova-chat-bubble-border, #2a2d3e)',
    timestamp: 'var(--nova-chat-timestamp, #6b6e80)',
  },

  // Overlay / Modal
  overlay: {
    backdrop: 'rgba(11, 12, 16, 0.95)',        // modal backdrop
    sheet: 'rgba(18, 19, 28, 0.98)',           // bottom sheet
    tooltip: 'rgba(26, 27, 36, 0.95)',         // tooltip background
  },
} as const;

// ============================================================================
// MOTION TOKENS
// ============================================================================

export const MOTION = {
  // Duration
  duration: {
    instant: '0ms',
    fast: '100ms',      // micro-interactions, hover
    base: '200ms',      // standard transitions
    slow: '300ms',      // modals, drawers
    slower: '400ms',    // complex animations
    slowest: '500ms',   // page transitions
  },

  // Easing
  easing: {
    linear: 'linear',
    standard: 'cubic-bezier(0.4, 0, 0.2, 1)',      // Material standard
    decelerate: 'cubic-bezier(0, 0, 0.2, 1)',      // entrance
    accelerate: 'cubic-bezier(0.4, 0, 1, 1)',      // exit
    spring: 'cubic-bezier(0.34, 1.56, 0.64, 1)',   // bouncy
    sharp: 'cubic-bezier(0.4, 0, 0.6, 1)',         // quick interactions
  },

  // Presets for common patterns
  presets: {
    // Fade in/out
    fadeIn: 'animate-in fade-in duration-200 ease-out',
    fadeOut: 'animate-out fade-out duration-150 ease-in',
    
    // Slide from directions
    slideInFromTop: 'animate-in slide-in-from-top-4 duration-200 ease-out',
    slideInFromBottom: 'animate-in slide-in-from-bottom-4 duration-200 ease-out',
    slideInFromLeft: 'animate-in slide-in-from-left-4 duration-200 ease-out',
    slideInFromRight: 'animate-in slide-in-from-right-4 duration-200 ease-out',
    slideOutToTop: 'animate-out slide-out-to-top-4 duration-150 ease-in',
    slideOutToBottom: 'animate-out slide-out-to-bottom-4 duration-150 ease-in',
    
    // Scale/zoom
    zoomIn: 'animate-in zoom-in-95 duration-200 ease-out',
    zoomOut: 'animate-out zoom-out-95 duration-150 ease-in',
    zoomInBounce: 'animate-in zoom-in-105 duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)]',
    
    // Combined
    modalEnter: 'animate-in fade-in zoom-in-95 duration-200 ease-out',
    modalExit: 'animate-out fade-out zoom-out-95 duration-150 ease-in',
    sheetEnter: 'animate-in slide-in-from-bottom-4 duration-300 ease-out',
    sheetExit: 'animate-out slide-out-to-bottom-4 duration-200 ease-in',
    popoverEnter: 'animate-in fade-in zoom-in-95 duration-150 ease-out',
    popoverExit: 'animate-out fade-out zoom-out-95 duration-100 ease-in',
    
    // Micro-interactions
    buttonPress: 'active:scale-[0.96] transition-transform duration-75 ease-out',
    buttonHover: 'hover:scale-[1.02] transition-transform duration-100 ease-out',
    ripple: 'animate-ripple',
    pulse: 'animate-pulse',
    spin: 'animate-spin',
  },
} as const;

// ============================================================================
// TYPOGRAPHY SCALE
// ============================================================================

export const TYPOGRAPHY = {
  // Font families
  fontFamily: {
    sans: 'var(--font-sans, "Inter", system-ui, -apple-system, sans-serif)',
    mono: 'var(--font-mono, "JetBrains Mono", "Fira Code", monospace)',
    display: 'var(--font-display, "Inter", system-ui, sans-serif)',
  },

  // Font weights
  fontWeight: {
    light: '300',
    normal: '400',
    medium: '500',
    semibold: '600',
    bold: '700',
    extrabold: '800',
  },

  // Line heights
  lineHeight: {
    none: '1',
    tight: '1.1',
    snug: '1.375',
    normal: '1.5',
    relaxed: '1.625',
    loose: '2',
  },

  // Type scale using clamp() for fluid typography
  // Each step: size / line-height / letter-spacing
  scale: {
    // Display - for hero/landing
    display: {
      xl: 'clamp(2.5rem, 5vw + 1rem, 4rem) / 1.1 / -0.02em',    // 40-64px
      lg: 'clamp(2rem, 4vw + 0.5rem, 3rem) / 1.1 / -0.01em',     // 32-48px
      base: 'clamp(1.75rem, 3vw + 0.5rem, 2.5rem) / 1.2 / -0.01em', // 28-40px
      sm: 'clamp(1.5rem, 2.5vw + 0.5rem, 2rem) / 1.2 / 0',       // 24-32px
    },
    
    // Headline - for section titles
    headline: {
      lg: 'clamp(1.5rem, 2vw + 0.5rem, 2rem) / 1.3 / 0',         // 24-32px
      base: 'clamp(1.25rem, 1.5vw + 0.5rem, 1.5rem) / 1.3 / 0',  // 20-24px
      sm: 'clamp(1.125rem, 1vw + 0.5rem, 1.25rem) / 1.4 / 0',    // 18-20px
    },
    
    // Title - for card titles, list items
    title: {
      lg: 'clamp(1.125rem, 1vw + 0.5rem, 1.25rem) / 1.4 / 0',    // 18-20px
      base: 'clamp(1rem, 0.8vw + 0.5rem, 1.125rem) / 1.5 / 0',   // 16-18px
      sm: 'clamp(0.875rem, 0.6vw + 0.5rem, 1rem) / 1.5 / 0',     // 14-16px
    },
    
    // Body - for paragraph text
    body: {
      lg: 'clamp(1rem, 0.5vw + 0.5rem, 1.125rem) / 1.6 / 0',     // 16-18px
      base: 'clamp(0.875rem, 0.4vw + 0.5rem, 1rem) / 1.6 / 0',   // 14-16px
      sm: 'clamp(0.8125rem, 0.3vw + 0.5rem, 0.875rem) / 1.5 / 0', // 13-14px
      xs: 'clamp(0.75rem, 0.2vw + 0.5rem, 0.8125rem) / 1.5 / 0',  // 12-13px
    },
    
    // Caption - for labels, metadata
    caption: {
      base: 'clamp(0.75rem, 0.2vw + 0.5rem, 0.8125rem) / 1.5 / 0.02em', // 12-13px
      sm: 'clamp(0.6875rem, 0.1vw + 0.5rem, 0.75rem) / 1.4 / 0.03em',   // 11-12px
    },
    
    // Overline - for categories, tags
    overline: {
      base: 'clamp(0.6875rem, 0.1vw + 0.5rem, 0.75rem) / 1.4 / 0.05em', // 11-12px
    },
    
    // Button / Interactive
    button: {
      lg: 'clamp(0.875rem, 0.3vw + 0.5rem, 1rem) / 1.4 / 0',     // 14-16px
      base: 'clamp(0.8125rem, 0.2vw + 0.5rem, 0.875rem) / 1.4 / 0', // 13-14px
      sm: 'clamp(0.75rem, 0.1vw + 0.5rem, 0.8125rem) / 1.4 / 0',   // 12-13px
    },
  },

  // Utility classes (Tailwind-compatible)
  utilities: {
    // Text sizes
    'text-display-xl': 'text-[clamp(2.5rem,5vw+1rem,4rem)] leading-[1.1] tracking-[-0.02em]',
    'text-display-lg': 'text-[clamp(2rem,4vw+0.5rem,3rem)] leading-[1.1] tracking-[-0.01em]',
    'text-display-base': 'text-[clamp(1.75rem,3vw+0.5rem,2.5rem)] leading-[1.2] tracking-[-0.01em]',
    'text-display-sm': 'text-[clamp(1.5rem,2.5vw+0.5rem,2rem)] leading-[1.2]',
    'text-headline-lg': 'text-[clamp(1.5rem,2vw+0.5rem,2rem)] leading-[1.3]',
    'text-headline-base': 'text-[clamp(1.25rem,1.5vw+0.5rem,1.5rem)] leading-[1.3]',
    'text-headline-sm': 'text-[clamp(1.125rem,1vw+0.5rem,1.25rem)] leading-[1.4]',
    'text-title-lg': 'text-[clamp(1.125rem,1vw+0.5rem,1.25rem)] leading-[1.4]',
    'text-title-base': 'text-[clamp(1rem,0.8vw+0.5rem,1.125rem)] leading-[1.5]',
    'text-title-sm': 'text-[clamp(0.875rem,0.6vw+0.5rem,1rem)] leading-[1.5]',
    'text-body-lg': 'text-[clamp(1rem,0.5vw+0.5rem,1.125rem)] leading-[1.6]',
    'text-body-base': 'text-[clamp(0.875rem,0.4vw+0.5rem,1rem)] leading-[1.6]',
    'text-body-sm': 'text-[clamp(0.8125rem,0.3vw+0.5rem,0.875rem)] leading-[1.5]',
    'text-body-xs': 'text-[clamp(0.75rem,0.2vw+0.5rem,0.8125rem)] leading-[1.5]',
    'text-caption-base': 'text-[clamp(0.75rem,0.2vw+0.5rem,0.8125rem)] leading-[1.5] tracking-[0.02em]',
    'text-caption-sm': 'text-[clamp(0.6875rem,0.1vw+0.5rem,0.75rem)] leading-[1.4] tracking-[0.03em]',
    'text-overline-base': 'text-[clamp(0.6875rem,0.1vw+0.5rem,0.75rem)] leading-[1.4] tracking-[0.05em] uppercase',
    'text-button-lg': 'text-[clamp(0.875rem,0.3vw+0.5rem,1rem)] leading-[1.4]',
    'text-button-base': 'text-[clamp(0.8125rem,0.2vw+0.5rem,0.875rem)] leading-[1.4]',
    'text-button-sm': 'text-[clamp(0.75rem,0.1vw+0.5rem,0.8125rem)] leading-[1.4]',
  },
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
export type ColorCategory = keyof typeof COLOR;
export type MotionDuration = keyof typeof MOTION.duration;
export type MotionEasing = keyof typeof MOTION.easing;
export type TypographyScale = keyof typeof TYPOGRAPHY.scale;
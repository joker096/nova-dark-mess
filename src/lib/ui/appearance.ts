export type AppTheme = 'light' | 'dark' | 'system';
export type FontSize = 'small' | 'medium' | 'large' | 'xlarge' | 'xxlarge';

export const APP_THEME_KEY = 'nova_app_theme';
export const ACCENT_COLOR_KEY = 'nova_accent_color';
export const FONT_SIZE_KEY = 'nova_font_size';
/** Which side the floating action button sits on (one-handed/left-handed use). */
export const FAB_SIDE_KEY = 'nova_fab_side';

export type FabSide = 'left' | 'right';

export function isFabSide(value: unknown): value is FabSide {
  return value === 'left' || value === 'right';
}

/** Persisted FAB side; defaults to the right edge. */
export function readFabSide(): FabSide {
  try {
    const saved = localStorage.getItem(FAB_SIDE_KEY);
    return isFabSide(saved) ? saved : 'right';
  } catch {
    return 'right';
  }
}

/** Same-tab notification: `storage` events do not fire in the tab that wrote. */
export const FAB_SIDE_EVENT = 'nova:fab-side';

export function saveFabSide(side: FabSide): void {
  try {
    localStorage.setItem(FAB_SIDE_KEY, side);
  } catch {
    void 0;
  }
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent<FabSide>(FAB_SIDE_EVENT, { detail: side }));
  }
}

export const ACCENT_COLORS: Record<'default' | 'sapphire' | 'amethyst' | 'emerald', string> = {
  default: '#ff4e18',
  sapphire: '#22d3ee',
  amethyst: '#f472b6',
  emerald: '#10B981',
};

/**
 * Light theme accent colors - darker/more saturated versions for WCAG AA contrast on light backgrounds
 * These are used for filled buttons, badges, and other accent elements in light mode
 */
const LIGHT_ACCENT_COLORS: Record<string, string> = {
  '#ff4e18': '#e8450d',   // Default (orange-red) - darker for light theme
  '#22d3ee': '#0891b2',   // Sapphire (cyan) - darker for light theme
  '#f472b6': '#c026d3',   // Amethyst (pink) - darker for light theme
  '#10b981': '#059669',   // Emerald (green) - darker for light theme
};

/**
 * Dark theme accent text colors - lighter versions for text/icons on dark backgrounds
 * These ensure WCAG AA contrast when used as text on dark surfaces
 */
const DARK_ACCENT_TEXT_COLORS: Record<string, string> = {
  '#ff4e18': '#ff8a5c',   // Default - lighter for dark theme text
  '#22d3ee': '#67e8f9',   // Sapphire - lighter for dark theme text
  '#f472b6': '#f9a8d4',   // Amethyst - lighter for dark theme text
  '#10b981': '#4ade9f',   // Emerald - lighter for dark theme text
};

/**
 * Light theme accent text colors - for text/icons on light backgrounds
 * These are darker to ensure WCAG AA contrast on light surfaces
 */
const LIGHT_ACCENT_TEXT_COLORS: Record<string, string> = {
  '#ff4e18': '#c4360b',   // Default - darker for light theme text
  '#22d3ee': '#067c9e',   // Sapphire - darker for light theme text
  '#f472b6': '#a01ab8',   // Amethyst - darker for light theme text
  '#10b981': '#047857',   // Emerald - darker for light theme text
};

let selectedTheme: AppTheme = 'dark';
let systemThemeQuery: MediaQueryList | null = null;

const FONT_SIZE_PX: Record<FontSize, string> = {
  small: '14px',
  medium: '16px',
  large: '18px',
  xlarge: '20px',
  xxlarge: '22px',
};

export function isAppTheme(value: unknown): value is AppTheme {
  return value === 'light' || value === 'dark' || value === 'system';
}

export function isFontSize(value: unknown): value is FontSize {
  return value === 'small' || value === 'medium' || value === 'large' || value === 'xlarge' || value === 'xxlarge';
}

export function readAppTheme(): AppTheme {
  try {
    const saved = localStorage.getItem(APP_THEME_KEY);
    return saved === 'light' || saved === 'dark' ? saved : 'system';
  } catch {
    return 'system';
  }
}

export function readFontSize(): FontSize {
  try {
    const saved = localStorage.getItem(FONT_SIZE_KEY);
    return isFontSize(saved) ? saved : 'medium';
  } catch {
    return 'medium';
  }
}

export function resolveTheme(theme: AppTheme): 'light' | 'dark' {
  if (theme !== 'system') return theme;
  return typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-color-scheme: light)').matches
    ? 'light'
    : 'dark';
}

function setAccentColorVariable(color: string): void {
  const isLight = document.documentElement.getAttribute('data-theme') === 'light';
  const key = color.toLowerCase();
  const resolvedColor = isLight ? LIGHT_ACCENT_COLORS[key] ?? color : color;
  const textColor = isLight
    ? LIGHT_ACCENT_TEXT_COLORS[key] ?? color
    : DARK_ACCENT_TEXT_COLORS[key] ?? color;
  document.documentElement.style.setProperty('--nova-accent-color', resolvedColor);
  document.documentElement.style.setProperty('--nova-accent-text', textColor);
}

export function applyAppTheme(theme: AppTheme): void {
  selectedTheme = theme;
  if (typeof window !== 'undefined' && !systemThemeQuery && window.matchMedia) {
    systemThemeQuery = window.matchMedia('(prefers-color-scheme: light)');
    systemThemeQuery.addEventListener('change', () => {
      if (selectedTheme === 'system') applyAppTheme('system');
    });
  }

  const effectiveTheme = resolveTheme(theme);
  const root = document.documentElement;
  const body = document.body;
  root.setAttribute('data-theme', effectiveTheme);
  root.style.colorScheme = effectiveTheme;
  body.className =
    'antialiased selection:bg-[var(--nova-accent-color)]/30 selection:text-white';
  body.style.backgroundColor = 'var(--nova-canvas)';
  body.style.color = 'var(--nova-text-primary)';
  try {
    setAccentColorVariable(
      localStorage.getItem(ACCENT_COLOR_KEY) ?? ACCENT_COLORS.default,
    );
  } catch {
    setAccentColorVariable(ACCENT_COLORS.default);
  }
}

export function applyFontSize(fontSize: FontSize): void {
  document.documentElement.style.fontSize = FONT_SIZE_PX[fontSize];
}

export function applyAccentColor(color: string): void {
  setAccentColorVariable(color);
  try {
    localStorage.setItem(ACCENT_COLOR_KEY, color);
  } catch {
    void 0;
  }
}

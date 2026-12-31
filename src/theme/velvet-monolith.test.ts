import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

function normalizeLineEndings(source: string): string {
  return source.replace(/\r\n?/g, '\n');
}

function readSource(path: string): string {
  return normalizeLineEndings(readFileSync(resolve(process.cwd(), path), 'utf8'));
}

const css = readSource('src/theme/velvet-monolith.css');
const cascadeGuard = readSource('src/theme/velvet-cascade-guard.css');
const legacyTokens = readSource('src/theme/tokens.css');
const main = readSource('src/main.tsx');

const indexCss = readSource('src/index.css');
const indexHtml = readSource('index.html');
const tauriConfig = JSON.parse(readSource('src-tauri/tauri.conf.json')) as {
  app: { windows: Array<{ backgroundColor?: string }> };
};
const vowCompatibilityCss = readSource('src/styles/vow-design-system.css');

function getRuleValue(selector: string, property: string): string {
  const selectorIndex = css.indexOf(selector);
  if (selectorIndex < 0) throw new Error('CSS selector not found: ' + selector);
  const openBrace = css.indexOf('{', selectorIndex);
  const closeBrace = css.indexOf('}', openBrace);
  if (openBrace < 0 || closeBrace < 0) throw new Error('Invalid CSS rule: ' + selector);
  const rule = css.slice(openBrace + 1, closeBrace);
  const match = rule.match(new RegExp(property + '\\s*:\\s*([^;]+);'));
  if (!match) throw new Error('CSS property ' + property + ' not found in ' + selector);
  return match[1].trim();
}

function parseHex(value: string): [number, number, number] {
  const match = value.match(/^#([0-9a-f]{6})$/i);
  if (!match) throw new Error(`Expected six-digit hex color, received: ${value}`);
  return [
    Number.parseInt(match[1].slice(0, 2), 16),
    Number.parseInt(match[1].slice(2, 4), 16),
    Number.parseInt(match[1].slice(4, 6), 16),
  ];
}

function parseTransparentColorMix(value: string): { color: string; opacity: number } {
  const match = value.match(/^color-mix\(in srgb,\s*(#[0-9a-f]{6})\s+([\d.]+)%\s*,\s*transparent\)$/i);
  if (!match) throw new Error('Unsupported color-mix token: ' + value);
  return { color: match[1], opacity: Number(match[2]) / 100 };
}

function compositeHex(foreground: string, background: string, opacity: number): string {
  const [fr, fg, fb] = parseHex(foreground);
  const [br, bg, bb] = parseHex(background);
  const channels = [
    Math.round(fr * opacity + br * (1 - opacity)),
    Math.round(fg * opacity + bg * (1 - opacity)),
    Math.round(fb * opacity + bb * (1 - opacity)),
  ];
  return '#' + channels.map((channel) => channel.toString(16).padStart(2, '0')).join('');
}

function linearize(channel: number): number {
  const srgb = channel / 255;
  return srgb <= 0.04045 ? srgb / 12.92 : ((srgb + 0.055) / 1.055) ** 2.4;
}

function relativeLuminance(color: string): number {
  const [red, green, blue] = parseHex(color);
  return 0.2126 * linearize(red) + 0.7152 * linearize(green) + 0.0722 * linearize(blue);
}

function contrastRatio(first: string, second: string): number {
  const firstLuminance = relativeLuminance(first);
  const secondLuminance = relativeLuminance(second);
  const lighter = Math.max(firstLuminance, secondLuminance);
  const darker = Math.min(firstLuminance, secondLuminance);
  return (lighter + 0.05) / (darker + 0.05);
}

const presetRules = [
  {
    name: 'crimson',
    dark: ':root,' + String.fromCharCode(10) + '[data-preset="crimson"]',
    light: 'html[data-theme="light"][data-preset="crimson"],' + String.fromCharCode(10) + 'html[data-theme="light"]:not([data-preset])',
  },
  { name: 'sapphire', dark: 'html[data-preset="sapphire"]', light: 'html[data-theme="light"][data-preset="sapphire"]' },
  { name: 'amethyst', dark: 'html[data-preset="amethyst"]', light: 'html[data-theme="light"][data-preset="amethyst"]' },
  { name: 'emerald', dark: 'html[data-preset="emerald"]', light: 'html[data-theme="light"][data-preset="emerald"]' },
] as const;

describe('Velvet Monolith canonical design tokens', () => {
  it('normalizes Windows and legacy line endings before structural CSS assertions', () => {
    expect(normalizeLineEndings('one\r\ntwo\rthree\n')).toBe('one\ntwo\nthree\n');
    expect(css).not.toContain('\r');
    expect(indexCss).not.toContain('\r');
  });
  it('defines warm obsidian and ivory surfaces without external font dependencies', () => {
    expect(css).toContain('--nova-font-sans: -apple-system');
    expect(css).toContain('--nova-bg: #0c0a09');
    expect(css).toContain('--nova-bg: #fafaf9');
    expect(css).toContain('--nova-surface-glass-fallback');
    expect(css).toContain('--nova-text-on-accent');
  });

  it('keeps browser and native startup backgrounds aligned with the dark default canvas', () => {
    expect(indexHtml).toContain('<meta name="theme-color" content="#0c0a09" />');
    expect(indexHtml).toContain("t === 'light' ? '#fafaf9' : '#0c0a09'");
    expect(tauriConfig.app.windows[0]?.backgroundColor).toBe('#0c0a09');
  });

  it('uses the canonical ambient background in both themes instead of legacy hard-coded gradients', () => {
    expect(indexCss).toContain('background-image: var(--nova-bg-ambient)');
    expect(css).toContain('--nova-bg: #0c0a09');
    expect(css).toContain('--nova-bg: #fafaf9');
  });

  it('preserves all four accent presets and their outgoing bubble colors', () => {
    for (const preset of ['crimson', 'sapphire', 'amethyst', 'emerald']) {
      expect(css).toContain(`[data-preset="${preset}"]`);
    }
    expect(css).toContain('--nova-bubble-out-bg');
    expect(css).toContain('--nova-focus-ring');
  });

  it('defines outgoing chat gradients for all four presets in the canonical sheet for both themes', () => {
    for (const value of [
      '--chat-theme-default-from: #b61b45;',
      '--chat-theme-default-to: #881337;',
      '--chat-theme-sapphire-from: #1E3E70;',
      '--chat-theme-sapphire-to: #122647;',
      '--chat-theme-amethyst-from: #4B2C78;',
      '--chat-theme-amethyst-to: #2D194A;',
      '--chat-theme-emerald-from: #165941;',
      '--chat-theme-emerald-to: #0D3828;',
      '--chat-theme-default-from: #b61b45;',
      '--chat-theme-default-to: #881337;',
      '--chat-theme-sapphire-from: #27569C;',
      '--chat-theme-sapphire-to: #193A6E;',
      '--chat-theme-amethyst-from: #7042AD;',
      '--chat-theme-amethyst-to: #4C2A7A;',
      '--chat-theme-emerald-from: #1B7A57;',
      '--chat-theme-emerald-to: #11523A;',
    ]) {
      expect(css).toContain(value);
    }
    expect(legacyTokens).not.toContain('--chat-theme-');
  });

  it('prevents legacy app CSS from overriding crimson outgoing message bubbles', () => {
    expect(indexCss).toContain('--chat-theme-default-from: #b61b45;');
    expect(indexCss).toContain('--chat-theme-default-to: #881337;');
    expect(indexCss).not.toContain('--chat-theme-default-from: #f4a135;');
    expect(indexCss).not.toContain('--chat-theme-default-to: #e8942a;');
    expect(indexCss).toContain('background: linear-gradient(135deg, #b61b45, #881337);');
    expect(indexCss).toContain('--nova-text-primary: #ffffff;');
    expect(indexCss).not.toContain('/* Message bubbles: flat #474747 incoming, amber outgoing. */');
  });

  it('uses Crimson semantic tokens for legacy messenger UI accents', () => {
    expect(indexCss).toContain('background: var(--nova-accent) !important;');
    expect(indexCss).toContain('color: var(--nova-accent-bright) !important;');
    expect(indexCss).toContain('outline: 2px solid var(--nova-accent-bright);');
    expect(indexCss).not.toContain('outline: 2px solid #f4a135;');
    expect(indexCss).toContain('border-bottom-color: var(--nova-accent-bright) !important;');
    expect(indexCss).not.toContain('/* Mobile dock: dark #1a1a1a bar, amber active icon. */');
    expect(indexCss).not.toContain('/* Profile tabs: underlined segments like Chat | Call | Files in the kit. */');
  });

  it('keeps relay amber independent from the P2P accent', () => {
    expect(css).toContain('--nova-relay-accent: #C7923E');
    expect(css).toContain('--nova-relay-accent: #966619');
  });

  it('keeps the default preset on the crimson brand accent', () => {
    expect(css).toContain('--nova-accent: #9f1239;');
    expect(css).toContain('--nova-accent-bright: #f24646;');
    expect(css).toContain('--nova-focus-ring: color-mix(in srgb, #f24646 82%, transparent);');
  });

  it('uses compact motion and accessible touch/safe-area tokens', () => {
    expect(css).toContain('--nova-touch-min: 44px');
    expect(css).toContain('--nova-safe-bottom: env(safe-area-inset-bottom, 0px)');
    expect(css).toContain('--nova-dur-modal: 280ms');
  });

  it('loads after legacy app CSS and component compatibility styles', () => {
    const legacyIndex = main.indexOf("import './index.css';");
    const compatibility = main.indexOf("import './styles/vow-design-system.css';");
    const canonical = main.indexOf("import './theme/velvet-monolith.css';");
    expect(legacyIndex).toBeGreaterThanOrEqual(0);
    expect(compatibility).toBeGreaterThan(legacyIndex);
    expect(canonical).toBeGreaterThan(compatibility);
  });

  it('applies compatibility aliases at theme specificity so legacy theme blocks cannot override presets', () => {
    expect(css).toContain(':root,\nhtml[data-theme="dark"],\nhtml[data-theme="light"] {');
    expect(css).toContain('--nova-accent-color: var(--nova-accent)');
    expect(css).toContain('--nova-accent-text: var(--nova-accent-bright)');
    expect(css).toContain('--color-primary: var(--nova-accent)');
  });

  it('maps old component variables to the canonical tokens instead of duplicating palettes', () => {
    expect(css).toContain('--nova-canvas: var(--nova-bg)');
    expect(css).toContain('--nova-accent-color: var(--nova-accent)');
    expect(css).toContain('--nova-surface-raised: var(--nova-surface-elevated)');
    expect(css).toContain('--nova-field-bg: var(--nova-surface-elevated)');
    expect(css).toContain('--nova-chat-header-bg: var(--nova-surface-glass)');
  });

  it('routes legacy palette variables through the canonical theme and semantic status tokens', () => {
    for (const alias of [
      '--color-primary: var(--nova-accent)',
      '--color-accent: var(--nova-accent)',
      '--color-info: var(--nova-accent)',
      '--text-strong: var(--nova-text-primary)',
      '--text-soft: var(--nova-text-secondary)',
      '--bg-white: var(--nova-surface)',
      '--bg-weak: var(--nova-surface-elevated)',
      '--bg-screen: var(--nova-bg)',
      '--stroke-soft: var(--nova-border)',
      '--c-badge: var(--nova-accent)',
      '--c-online: var(--nova-status-online)',
      '--c-danger: var(--nova-status-danger)',
      '--warning: var(--nova-relay-accent)',
    ]) {
      expect(css).toContain(alias);
    }
  });

  it('maps legacy app, chat and bubble variables to the canonical token sheet', () => {
    for (const alias of [
      '--bg-app: var(--nova-bg)',
      '--bg-card: var(--nova-surface)',
      '--text-primary: var(--nova-text-primary)',
      '--border: var(--nova-border)',
      '--accent: var(--nova-accent)',
      '--bubble-in-bg: var(--nova-bubble-in-bg)',
      '--bubble-out-bg: var(--nova-bubble-out-bg)',
      '--bubble-out-text: var(--nova-text-on-accent)',
      '--c-forward: var(--nova-relay-accent)',
    ]) {
      expect(css).toContain(alias);
    }
  });
});


  it('loads the final cascade guard after legacy, compatibility and canonical token styles', () => {
    const legacyIndex = main.indexOf("import './index.css';");
    const compatibility = main.indexOf("import './styles/vow-design-system.css';");
    const canonical = main.indexOf("import './theme/velvet-monolith.css';");
    const finalGuard = main.indexOf("import './theme/velvet-cascade-guard.css';");
    expect(legacyIndex).toBeGreaterThanOrEqual(0);
    expect(compatibility).toBeGreaterThan(legacyIndex);
    expect(canonical).toBeGreaterThan(compatibility);
    expect(finalGuard).toBeGreaterThan(canonical);
  });

  it('restores the canonical Obsidian and Ivory canvases after legacy UI-kit overrides', () => {
    expect(cascadeGuard).toContain("html[data-theme='dark'] body");
    expect(cascadeGuard).toContain('background-color: var(--nova-bg);');
    expect(cascadeGuard).toContain("html[data-theme='light'] body");
    expect(cascadeGuard).not.toContain('#3f3f3f');
    expect(cascadeGuard).not.toContain('#404040');
    expect(cascadeGuard).toContain('background: var(--nova-chat-canvas-bg);');
  });

  it('keeps compact card geometry and restores the 72px chat row / 44px avatar spec', () => {
    expect(cascadeGuard).toContain('min-height: 72px;');
    expect(cascadeGuard).toContain('width: 44px;');
    expect(cascadeGuard).toContain('height: 44px;');
    expect(cascadeGuard).toContain('border-radius: var(--nova-radius-md)');
    expect(cascadeGuard).toContain('border-radius: var(--nova-radius-xl)');
    expect(cascadeGuard).not.toContain('border-radius: 999px');
    expect(cascadeGuard).not.toContain('border-radius: 9999px');
  });


  it('preserves selected-chat styling when neutral row surfaces are restored', () => {
    const chatsScreen = readSource('src/components/ChatsScreen.tsx');
    expect(chatsScreen.match(/data-selected=\{isSelected \? 'true' : undefined\}/g)).toHaveLength(2);
    expect(cascadeGuard).toContain("[data-selected='true']");
    expect(cascadeGuard).toContain('background: var(--nova-accent-soft)');
  });

  it('uses token-driven search, composer and call-picker surfaces in both themes', () => {
    expect(cascadeGuard).toContain('background: var(--nova-surface-elevated) !important;');
    expect(cascadeGuard).toContain('background: var(--nova-field-bg) !important;');
    expect(cascadeGuard).toContain('background: var(--nova-chat-footer-bg);');
    expect(cascadeGuard).toContain('.nova-call-picker {\n  background: var(--nova-bg);');
    expect(cascadeGuard).not.toContain('#595959');
    expect(cascadeGuard).not.toContain('border-radius: 999px');
  });




  it('keeps channel reply-preview accents on the canonical Velvet preset token', () => {
    const channelScreen = readSource('src/components/ChannelScreen.tsx');
    expect(channelScreen).toContain('border-[var(--nova-accent)]/40');
    expect(channelScreen).toContain('bg-[var(--nova-accent)]/20');
    expect(channelScreen).toContain('text-[var(--nova-accent)]');
    expect(channelScreen).not.toContain('#ff4e18');
  });

  it('uses the active preset for the Chat/Call segment and new-chat FAB', () => {
    expect(cascadeGuard).toContain("button[aria-selected='true']");
    expect(cascadeGuard).toContain('color: var(--nova-accent-bright);');
    expect(cascadeGuard).toContain('background: var(--nova-accent) !important;');
    expect(cascadeGuard).toContain('color: var(--nova-text-on-accent) !important;');
    expect(cascadeGuard).toContain('border-radius: 50% !important;');
  });

  it('uses the semantic on-accent foreground for Crimson-filled action icons', () => {
    expect(cascadeGuard).toContain('.nova-call-new-icon {\n  color: var(--nova-text-on-accent);');
    expect(cascadeGuard).toContain('.nova-profile-edit .nova-avatar-pencil {\n  color: var(--nova-text-on-accent) !important;');
    expect(cascadeGuard).not.toContain('color: #1a1a1a');
  });

  it('disables GPU backdrop filters on Android native WebView while preserving translucent fills', () => {
    expect(cascadeGuard).toContain('html.native-safe-insets :is(');
    expect(cascadeGuard).toContain('backdrop-filter: none !important;');
    expect(cascadeGuard).toContain('background: var(--nova-surface-glass);');
  });

describe('Velvet Monolith geometry and density', () => {
  it('keeps compact radii in fixed CSS pixels without shrinking touch targets', () => {
    expect(css).toContain('--nova-radius-xs: 4px;');
    expect(css).toContain('--nova-radius-sm: 8px;');
    expect(css).toContain('--nova-radius-md: 10px;');
    expect(css).toContain('--nova-radius-lg: 12px;');
    expect(css).toContain('--nova-radius-xl: 14px;');
    expect(css).not.toContain('--nova-radius-xs: 0.25rem;');
    expect(css).not.toContain('--nova-radius-sm: 0.5rem;');
    expect(css).not.toContain('--nova-radius-md: 0.625rem;');
    expect(css).not.toContain('--nova-radius-lg: 0.75rem;');
    expect(css).not.toContain('--nova-radius-xl: 0.875rem;');
    expect(css).toContain(".nova-chat-surface .nova-message-bubble-in, .nova-chat-surface .nova-message-bubble-out { border-radius: 14px; }");
    expect(css).toContain(".nova-chat-surface .nova-message-bubble-in { border-end-start-radius: 4px; }");
    expect(indexCss).toContain('border-radius: var(--nova-radius-xl);');
    expect(indexCss).toContain('.nova-primary-nav button { border-radius: var(--nova-radius-sm); }');
    expect(css).toContain('.nova-icon-btn, .vow-icon-btn { border-radius: var(--nova-radius-sm); }');
    expect(css).toContain('--nova-touch-min: 44px');
    expect(css).toContain('min-height: 72px;');
  });
  it('loads the canonical Velvet layer after compatibility styles', () => {
    const compatibility = main.indexOf("import './styles/vow-design-system.css';");
    const canonical = main.indexOf("import './theme/velvet-monolith.css';");
    expect(canonical).toBeGreaterThan(compatibility);
  });
  it('keeps chat list chrome, mobile dock and composer within the compact geometry scale', () => {
    expect(indexCss).toContain('.nova-chat-list-screen > .nova-chats-header {');
    expect(indexCss).toContain('border-bottom: 1px solid var(--nova-border-subtle);');
    expect(indexCss).toContain('.nova-chat-list-screen .nova-primary-nav {');
    expect(indexCss).toContain('background: color-mix(in srgb, var(--nova-surface) 86%, transparent);');
    expect(indexCss).toContain('--nova-list-row-radius: var(--nova-radius-md);');
    expect(indexCss).toContain('.nova-chat-surface .nova-chat-input {\n  min-height: 44px;\n  border-radius: var(--nova-radius-md);');
    expect(indexCss).toContain('.nova-chat-surface .nova-message-bubble-in {');
    expect(indexCss).toContain('border-end-start-radius: var(--nova-radius-xs);');
    expect(indexCss).not.toContain('border-radius: 1.375rem;');
    expect(indexCss).not.toContain('border-radius: 1.2rem;');
  });

  it('uses compact theme-scoped search and low-elevation chat row styles', () => {
    const searchStart = indexCss.indexOf('.nova-chat-list-screen [data-testid="chats-search-bar-container"] > .group');
    const searchEnd = indexCss.indexOf('}', searchStart);
    const searchRule = indexCss.slice(searchStart, searchEnd);
    expect(searchStart).toBeGreaterThanOrEqual(0);
    expect(searchRule).toContain('height: 48px;');
    expect(searchRule).toContain('min-height: 48px;');
    expect(searchRule).toContain('border-radius: var(--nova-radius-md);');
    expect(indexCss).toContain('box-shadow: 0 2px 8px rgb(0 0 0 / 14%);');
  });

  it('normalizes legacy radii with selectors that can override Tailwind utilities', () => {
    expect(css).toContain('[class~="rounded-2xl"] { border-radius: var(--nova-radius-lg); }');
    expect(css).toContain('[class~="rounded-xl"] { border-radius: var(--nova-radius-md); }');
    expect(css).toContain('button[class~="rounded-full"]:not');
    expect(css).not.toContain(':where([class~="rounded-2xl"])');
  });

  it('keeps compatibility layer surfaces and controls on the compact radius scale', () => {
    const compatibilityCss = readSource('src/styles/vow-design-system.css');
    expect(compatibilityCss).toContain('--vow-card-radius: var(--nova-radius-lg);');
    expect(compatibilityCss).toContain('--vow-control-radius: var(--nova-radius-sm);');
    expect(compatibilityCss).toContain('border-radius: var(--vow-card-radius);');
    expect(compatibilityCss).toContain('border-radius: var(--nova-radius-xl);');
    expect(compatibilityCss).toContain('min-height: var(--nova-touch-min, 44px);');
    expect(compatibilityCss).not.toContain('border-radius: 1.35rem;');
    expect(compatibilityCss).not.toContain('border-radius: 1.25rem;');
    expect(compatibilityCss).not.toContain('border-radius: 1.125rem;');
    expect(compatibilityCss).not.toContain('border-radius: 1.2rem;');
    expect(compatibilityCss).not.toContain('border-radius: 1.4rem');
  });

  it('uses semantic theme tokens for the language selector in both themes', () => {
    const languageSwitcher = readSource('src/components/LanguageSwitcher.tsx');
    expect(languageSwitcher).toContain('var(--nova-field-bg)');
    expect(languageSwitcher).toContain('var(--nova-surface)');
    expect(languageSwitcher).not.toContain('bg-[#14151d]');
    expect(languageSwitcher).not.toContain('fixed-white');
  });
  it('maps every compatibility-layer token back to the canonical Velvet palette', () => {
    const compatibilityTokens = [...new Set(
      [...vowCompatibilityCss.matchAll(/--vow-[a-z0-9-]+/g)].map(([token]) => token),
    )];
    expect(compatibilityTokens.length).toBeGreaterThan(30);
    for (const token of compatibilityTokens) {
      expect(css, `Missing canonical alias for ${token}`).toMatch(new RegExp(token + '\\s*:'));
    }
    for (const selector of [
      '.vow-btn-primary {',
      'html[data-theme] .vow-btn-secondary',
      'html[data-theme] .vow-icon-btn',
      'html[data-theme="light"] .vow-btn-danger',
      '.vow-chat-composer-shell:focus-within {',
      '.vow-app-bg {',
      '.vow-screen:hover {',
      '.vow-segmented-btn[aria-pressed="true"]',
      '.vow-bottom-nav [aria-current="page"]',
    ]) {
      expect(css).toContain(selector);
    }
    expect(css).toContain('background-image: var(--nova-bubble-out-bg);');
    expect(css).toContain('background-image: var(--nova-bg-ambient);');
    expect(css).toContain('color: var(--nova-accent-bright);');
  });
  it('meets WCAG AA contrast for accent labels on default and selected surfaces in every preset', () => {
    const darkSurface = getRuleValue(':root,' + String.fromCharCode(10) + 'html[data-theme="dark"]', '--nova-surface');
    const lightSurface = getRuleValue('html[data-theme="light"] {', '--nova-surface');

    for (const preset of presetRules) {
      for (const theme of ['dark', 'light'] as const) {
        const selector = preset[theme];
        const surface = theme === 'dark' ? darkSurface : lightSurface;
        const accentBright = getRuleValue(selector, '--nova-accent-bright');
        const accentSoft = parseTransparentColorMix(getRuleValue(preset.dark, '--nova-accent-soft'));
        const selectedSurface = compositeHex(accentSoft.color, surface, accentSoft.opacity);

        expect(
          contrastRatio(accentBright, surface),
          `${theme}/${preset.name} accent text on normal surface`,
        ).toBeGreaterThanOrEqual(4.5);
        expect(
          contrastRatio(accentBright, selectedSurface),
          `${theme}/${preset.name} accent text on selected surface`,
        ).toBeGreaterThanOrEqual(4.5);
      }
    }
  });

  it('keeps visible focus rings at or above 3:1 against both themes’ input surfaces', () => {
    const darkField = getRuleValue(':root,' + String.fromCharCode(10) + 'html[data-theme="dark"]', '--nova-surface-elevated');
    const lightField = getRuleValue('html[data-theme="light"] {', '--nova-surface-elevated');

    for (const preset of presetRules) {
      for (const theme of ['dark', 'light'] as const) {
        const ring = parseTransparentColorMix(getRuleValue(preset[theme], '--nova-focus-ring'));
        const field = theme === 'dark' ? darkField : lightField;
        const visibleRing = compositeHex(ring.color, field, ring.opacity);
        expect(
          contrastRatio(visibleRing, field),
          `${theme}/${preset.name} focus indicator`,
        ).toBeGreaterThanOrEqual(3);
      }
    }
  });

  it('keeps semantic success and danger text at WCAG AA contrast in both themes', () => {
    const darkSelector = ':root,' + String.fromCharCode(10) + 'html[data-theme="dark"]';
    const lightSelector = 'html[data-theme="light"] {';
    const cases = [
      {
        theme: 'dark',
        selector: darkSelector,
        surface: getRuleValue(darkSelector, '--nova-surface'),
      },
      {
        theme: 'light',
        selector: lightSelector,
        surface: getRuleValue(lightSelector, '--nova-surface'),
      },
    ];

    for (const entry of cases) {
      for (const token of ['--nova-status-online', '--nova-status-danger']) {
        expect(
          contrastRatio(getRuleValue(entry.selector, token), entry.surface),
          entry.theme + ' ' + token + ' on its semantic surface',
        ).toBeGreaterThanOrEqual(4.5);
      }
    }
  });

  it('routes legacy Messenger UI Kit accents through semantic Velvet tokens', () => {
    const legacyBlockStart = indexCss.indexOf('Messenger UI Kit (Community)');
    const legacyBlockEnd = indexCss.indexOf('Flat graphite canvas instead', legacyBlockStart);
    expect(legacyBlockStart).toBeGreaterThanOrEqual(0);
    expect(legacyBlockEnd).toBeGreaterThan(legacyBlockStart);
    const legacyBlock = indexCss.slice(legacyBlockStart, legacyBlockEnd);
    for (const declaration of [
      '--nova-accent-color: var(--nova-accent);',
      '--nova-accent-gradient-from: var(--nova-accent-bright);',
      '--color-primary: var(--nova-accent);',
      '--c-primary: var(--nova-accent);',
      '--focus-ring: var(--nova-focus-ring);',
      '--unread-badge-bg: var(--nova-accent);',
      '--warning: var(--nova-relay-accent);',
    ]) {
      expect(legacyBlock).toContain(declaration);
    }
    expect(legacyBlock).not.toMatch(/--(?:nova-accent-color|nova-accent-text|nova-accent-gradient-from|nova-accent-gradient-to|color-primary|color-accent|color-info|c-primary|c-forward|c-badge|c-bubble-own|text-link|focus-ring|accent|accent-hover|accent-soft|unread-badge-bg):\s*#(?:f4a135|f15223)/i);
  });

});

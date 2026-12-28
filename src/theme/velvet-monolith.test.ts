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
const legacyTokens = readSource('src/theme/tokens.css');
const main = readSource('src/main.tsx');

const indexCss = readSource('src/index.css');
const chatHeaderSource = readSource('src/components/chat/ChatHeader.tsx');
const profileScreenSource = readSource('src/components/ProfileScreen.tsx');
const privacyCenterSource = readSource('src/components/PrivacyCenter.tsx');
const legalModalSource = readSource('src/components/LegalModal.tsx');
const contactShareModalSource = readSource('src/components/ContactShareModal.tsx');
const groupModalSource = readSource('src/components/GroupModal.tsx');
const scheduleMessageModalSource = readSource('src/components/ScheduleMessageModal.tsx');
const wallpaperModalSource = readSource('src/components/WallpaperSettingsModal.tsx');
const forwardRecipientModalSource = readSource('src/components/chat/ChatForwardRecipientModal.tsx');
const reportBotModalSource = readSource('src/components/chat/ChatReportBotModal.tsx');
const chatsScreenSource = readSource('src/components/ChatsScreen.tsx');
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
  it('defines warm dark and light surfaces without external font dependencies', () => {
    expect(css).toContain('--nova-font-sans: -apple-system');
    expect(css).toContain('--nova-bg: #0c0a09');
    expect(css).toContain('--nova-bg: #fafaf9');
    expect(css).toContain('--nova-surface-glass-fallback');
    expect(css).toContain('--nova-text-on-accent');
  });

  it('keeps redesigned Profile tabs at the canonical touch target minimum', () => {
    const selector = '[data-testid="profile-tabs"] button {';
    const start = indexCss.indexOf(selector);
    const end = start < 0 ? -1 : indexCss.indexOf('}', start);
    expect(start).toBeGreaterThanOrEqual(0);
    expect(end).toBeGreaterThan(start);
    const rule = indexCss.slice(start, end + 1);
    expect(rule).toContain('min-height: var(--nova-touch-min, 44px) !important;');
    expect(rule).toContain('min-width: var(--nova-touch-min, 44px) !important;');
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
      '--chat-theme-default-from: #9f1239;',
      '--chat-theme-default-to: #4c0519;',
      '--chat-theme-sapphire-from: #1E3E70;',
      '--chat-theme-sapphire-to: #122647;',
      '--chat-theme-amethyst-from: #4B2C78;',
      '--chat-theme-amethyst-to: #2D194A;',
      '--chat-theme-emerald-from: #165941;',
      '--chat-theme-emerald-to: #0D3828;',
      '--chat-theme-default-from: #9f1239;',
      '--chat-theme-default-to: #4c0519;',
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

  it('keeps relay amber independent from the P2P accent', () => {
    expect(css).toContain('--nova-relay-accent: #C7923E');
    expect(css).toContain('--nova-relay-accent: #966619');
  });

  it('keeps the dark default preset on the Obsidian-Crimson accent', () => {
    expect(css).toContain('--nova-accent: #881337;');
    expect(css).toContain('--nova-accent-bright: #FF5252;');
    expect(css).toContain('--nova-focus-ring: color-mix(in srgb, #ff5252 78%, transparent);');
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
  it('keeps the message composer input compact instead of using an oversized pill radius', () => {
    expect(css).toContain('.nova-chat-composer .nova-chat-input {');
    expect(css).toContain('border-radius: var(--nova-radius-md) !important;');
    expect(css).not.toContain('.nova-chat-composer .nova-chat-input {\n  border: 1px solid var(--nova-card-outline) !important;\n  border-radius: var(--nova-radius-lg) !important;');
    expect(indexCss).toContain(`html[data-theme='dark'] .nova-chat-input,
html[data-theme='dark'] .nova-chat-surface .nova-chat-input,
html[data-theme='light'] .nova-chat-input,
html[data-theme='light'] .nova-chat-surface .nova-chat-input {
  background: var(--nova-surface-raised) !important;
  border: 1px solid var(--nova-border-subtle) !important;
  border-radius: var(--nova-radius-md) !important;`);
  });

  it('applies the raised Trackizer card to primary chat rows, not only search results', () => {
    expect(chatsScreenSource).toContain('data-testid={`chat-row-${chat.id}`}');
    expect(chatsScreenSource).toContain('className={`nova-chat-list-row group relative z-10 overflow-hidden border rounded-[10px] p-3');
    expect(css).toContain('html[data-theme="dark"] .nova-chat-list-screen [data-testid^="chat-row-"]:not([data-testid^="chat-row-actions"]).nova-chat-list-row,');
    expect(css).toContain('html[data-theme="light"] .nova-chat-list-screen [data-testid^="chat-row-"]:not([data-testid^="chat-row-actions"]).nova-chat-list-row {');
    expect(css).toContain('min-height: 72px !important;');
    expect(css).toContain('background: var(--nova-card-gradient) !important;');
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

  it('overrides legacy graphite and amber chat chrome with Obsidian-Crimson surfaces', () => {
    const finalSweep = indexCss.slice(indexCss.lastIndexOf('/* Final Obsidian-Crimson component sweep.'));
    expect(finalSweep).toContain('.nova-chat-header [data-testid="chat-header-name"]');
    expect(finalSweep).toContain('color: var(--nova-text-primary) !important;');
    expect(finalSweep).toContain('background: var(--nova-surface-raised) !important;');
    expect(finalSweep).toContain('[data-testid="chat-composer-row"] > button:nth-of-type(2)');
    expect(finalSweep).toContain('linear-gradient(135deg, var(--nova-accent-gradient-from');
    expect(finalSweep).toContain('border-bottom-color: var(--nova-accent-color) !important;');
    expect(finalSweep).not.toContain('#f4a135');
  });

  it('uses one compact 10px Chats search surface instead of a nested pill', () => {
    const outerStart = indexCss.indexOf("html[data-theme='dark'] [data-testid='chats-search-bar-container'],");
    const outerEnd = indexCss.indexOf('}', outerStart);
    const outerRule = indexCss.slice(outerStart, outerEnd);
    expect(outerStart).toBeGreaterThanOrEqual(0);
    expect(outerRule).toContain('border-radius: var(--nova-radius-md);');

    const innerStart = indexCss.indexOf('.nova-chat-list-screen [data-testid="chats-search-bar-container"] > .group {');
    const innerEnd = indexCss.indexOf('}', innerStart);
    const innerRule = indexCss.slice(innerStart, innerEnd);
    expect(innerStart).toBeGreaterThanOrEqual(0);
    expect(innerRule).toContain('border: 0;');
    expect(innerRule).toContain('border-radius: 0;');
    expect(innerRule).toContain('background: transparent;');

    const themeSelectors = [
      "html[data-theme='dark'] .nova-chat-list-screen [data-testid=\"chats-search-bar-container\"] > div,",
      "html[data-theme='light'] .nova-chat-list-screen [data-testid=\"chats-search-bar-container\"] > div {"
    ];
    const themedStart = indexCss.indexOf(themeSelectors[0]);
    const themedEnd = indexCss.indexOf('}', themedStart);
    const themedRule = indexCss.slice(themedStart, themedEnd);
    expect(themedStart).toBeGreaterThanOrEqual(0);
    expect(themedRule).toContain('border-radius: 0;');
    expect(themedRule).toContain('background: transparent;');
    expect(themedRule).not.toContain('999px');

    const velvetStart = css.indexOf('.nova-chat-list-screen [data-testid="chats-search-bar-container"] > .group {');
    const velvetEnd = css.indexOf('}', velvetStart);
    const velvetRule = css.slice(velvetStart, velvetEnd);
    expect(velvetStart).toBeGreaterThanOrEqual(0);
    expect(velvetRule).toContain('border-radius: 0;');
    expect(velvetRule).toContain('background: transparent;');
  });

  it('uses the in-chat search input as the only framed surface', () => {
    expect(chatHeaderSource).toContain("data-search-mode={isSearchOpen ? 'active' : 'idle'}");
    expect(chatHeaderSource).toContain('data-testid="chat-search-input"');

    const selector = "html[data-theme='dark'] .nova-chat-header > .nova-glass-surface[data-search-mode='active'],";
    const ruleStart = indexCss.lastIndexOf(selector);
    const ruleEnd = indexCss.indexOf('}', ruleStart);
    const rule = indexCss.slice(ruleStart, ruleEnd);
    expect(ruleStart).toBeGreaterThanOrEqual(0);
    expect(rule).toContain("html[data-theme='light'] .nova-chat-header > .nova-glass-surface[data-search-mode='active']");
    expect(rule).toContain('background: transparent !important;');
    expect(rule).toContain('border: 0 !important;');
    expect(rule).toContain('box-shadow: none !important;');
    expect(rule).toContain('-webkit-backdrop-filter: none !important;');
    expect(rule).toContain('backdrop-filter: none !important;');
  });

  it('uses compact theme-scoped search and low-elevation chat row styles', () => {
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

});


describe('Trackizer-inspired messenger surface system', () => {
  it('adds dimensional, theme-aware card surfaces without replacing Nova brand tokens', () => {
    expect(css).toContain('--nova-card-outline:');
    expect(css).toContain('--nova-card-gradient:');
    expect(css).toContain('--nova-card-shadow-depth:');
    expect(css).toContain('--nova-nav-gradient:');
    expect(css).toContain('color-mix(in srgb, var(--nova-accent) 13%, transparent) 0%');
    expect(css).toContain('--nova-accent: #881337;');
    expect(css).toContain('--nova-accent: #2C5EA8;');
    expect(css).toContain('--nova-accent: #7A4BB8;');
    expect(css).toContain('--nova-accent: #1E825E;');
  });

  it('uses the raised-card treatment for chat rows and floating primary navigation', () => {
    expect(css).toContain('.nova-chat-list-row {');
    expect(css).toContain('background: var(--nova-card-gradient) !important;');
    expect(css).toContain('.nova-primary-nav,');
    expect(css).toContain('.nova-primary-nav button[aria-current="page"]');
    expect(css).toContain('box-shadow: var(--nova-card-shadow-depth) !important;');
  });

  it('keeps high-frequency WebView surfaces free of backdrop blur', () => {
    const rowStart = css.lastIndexOf('.nova-chat-list-row {');
    const navStart = css.lastIndexOf('.nova-primary-nav,');
    const inputStart = css.lastIndexOf('.nova-chat-input {');
    const rowRule = css.slice(rowStart, css.indexOf('}', rowStart));
    const navRule = css.slice(navStart, css.indexOf('}', navStart));
    const inputRule = css.slice(inputStart, css.indexOf('}', inputStart));
    expect(rowRule).not.toContain('backdrop-filter');
    expect(navRule).toContain('backdrop-filter: none;');
    expect(inputRule).not.toContain('backdrop-filter');
  });

  it('preserves compact messenger geometry while introducing layered elevation', () => {
    expect(css).toContain('min-height: 72px;');
    expect(css).toContain('border-radius: var(--nova-radius-lg) !important;');
    expect(css).toContain('border-radius: var(--nova-radius-xl) !important;');
    expect(css).toContain('--nova-card-shadow-depth:');
  });
});


describe('Trackizer-inspired secondary screen surfaces', () => {
  it('uses shared raised chrome for chats, profile and settings headers', () => {
    expect(css).toContain('.nova-chats-header,');
    expect(css).toContain('[data-testid="profile-header"],');
    expect(css).toContain('[data-testid="settings-dialog"] > :first-child');
    expect(css).toContain('background: var(--nova-nav-gradient) !important;');
    expect(css).toContain('backdrop-filter: none !important;');
  });

  it('keeps profile icon actions as compact raised tiles without changing avatar geometry', () => {
    expect(css).toContain('[data-testid="profile-quick-actions"] > button > div:first-child');
    expect(css).toContain('border-radius: var(--nova-radius-lg) !important;');
    expect(css).toContain('background: var(--nova-card-gradient) !important;');
  });

  it('styles active chat folders and settings sections through semantic theme tokens', () => {
    expect(css).toContain('[data-testid="folder-tabs"] > div > button:first-child[aria-current="page"]');
    expect(css).toContain('[data-testid="settings-search-results"]');
    expect(css).toContain('[data-testid="settings-section-header"] > div:first-child');
    expect(css).toContain('color-mix(in srgb, var(--nova-accent) 14%, var(--nova-surface-elevated))');
  });
});


describe('Trackizer-inspired channel and call surfaces', () => {
  it('keeps the channel-list search on the compact field radius', () => {
    const searchStart = indexCss.indexOf('.nova-search-pill {');
    const searchRule = indexCss.slice(searchStart, indexCss.indexOf('}', searchStart));
    expect(searchStart).toBeGreaterThanOrEqual(0);
    expect(searchRule).toContain('border-radius: var(--nova-radius-md, 10px) !important;');
    expect(searchRule).not.toContain('border-radius: 999px !important;');
  });

  it('gives channel rows and channel search the shared raised surface', () => {
    const channel = readSource('src/components/ChannelScreen.tsx');
    const channelSearchStart = indexCss.indexOf('.nova-channel-search {');
    const channelSearchRule = indexCss.slice(channelSearchStart, indexCss.indexOf('}', channelSearchStart));
    expect(channel).toContain('nova-channel-search flex min-w-0 flex-1 items-center gap-2 rounded-xl border');
    expect(channelSearchRule).toContain('border-radius: var(--nova-radius-md, 10px) !important;');
    expect(channelSearchRule).not.toContain('border-radius: 14px !important;');
    expect(css).toContain('[data-testid^="channel-list-row-"]');
    expect(css).toContain('[data-testid="channel-list-screen"] .nova-search-pill');
    expect(css).toContain('background: var(--nova-card-gradient) !important;');
    expect(css).toContain('[aria-current="page"] {');
  });

  it('uses compact cards for calls without losing the semantic call-state colors', () => {
    expect(css).toContain('.nova-call-list-rows {');
    expect(css).toContain('.nova-call-row {');
    expect(css).toContain('.nova-call-new-icon {');
    expect(readSource('src/index.css')).toContain('.nova-call-row-meta.is-missed');
    expect(css).toContain('--nova-status-danger');
    expect(css).toContain('--nova-status-online');
  });
});


describe('Trackizer-inspired auxiliary screens', () => {
  it('styles analytics and communities as compact, theme-aware surfaces', () => {
    expect(css).toContain('.nova-analytics-screen [class*="rounded-2xl"]');
    expect(css).toContain('[data-testid="communities-panel"]');
    expect(css).toContain('[data-testid="communities-panel"] li[data-testid^="community-"]');
    expect(css).toContain('background: var(--nova-card-gradient) !important;');
  });

  it('keeps the anonymous relay amber identity independent from the main chat accent', () => {
    expect(css).toContain('.relay-shell .relay-header');
    expect(css).toContain('var(--relay-accent)');
    expect(css).toContain('var(--relay-surface)');
    expect(css).toContain('--nova-relay-accent: #C7923E');
    expect(css).toContain('var(--nova-accent)');
  });

  it('adds only a visual class to the reusable mesh map legend', () => {
    const meshMap = readSource('src/components/MeshMap.tsx');
    expect(meshMap).toContain('nova-mesh-map');
    expect(meshMap).toContain('nova-mesh-map-legend');
    expect(css).toContain('.nova-mesh-map-legend');
    expect(meshMap).toContain('onClick={hasPreciseLocalLocation ? clearLocation : locate}');
    expect(meshMap).toContain('t(\'meshMap.localOnly\')');
  });
});


describe('Trackizer-inspired movie, channel-post and relay card styling', () => {
  it('keeps movie posters primary while adding framed catalog cards and detail sheets', () => {
    expect(css).toContain('[data-testid^="movie-card-"]');
    expect(css).toContain('[data-testid="movies-screen"] > header');
    expect(css).toContain('[data-testid="movie-detail"]');
    expect(css).toContain('background: var(--nova-card-gradient) !important;');
  });

  it('uses compact raised cards for channel posts and preserves scheduled dashed state', () => {
    const channel = readSource('src/components/ChannelScreen.tsx');
    expect(channel).toContain('nova-channel-post-card');
    expect(css).toContain('.nova-channel-post-card {');
    expect(css).toContain('.nova-channel-post-card.border-dashed');
    expect(css).toContain('border-style: dashed !important;');
  });

  it('defines Relay-local palette tokens before using them in raised surfaces', () => {
    expect(css).toContain('.relay-shell {');
    expect(css).toContain('--relay-bg: #1a1712;');
    expect(css).toContain('--relay-surface: #241f18;');
    expect(css).toContain('--relay-accent: #C7923E;');
    expect(css).toContain('--relay-border: #8C682F;');
  });

  it('replaces anonymous relay navy panels with warm graphite while retaining amber status tokens', () => {
    expect(css).toContain('.relay-shell [class*="bg-[#0d0f15]"]');
    expect(css).toContain('.relay-shell [class*="bg-[#11131a]"]');
    expect(css).toContain('background: var(--relay-surface, #241f18) !important;');
    expect(css).toContain('var(--relay-accent)');
    expect(css).toContain('--nova-relay-accent: #C7923E');
  });
});


describe('Trackizer-inspired everyday messenger controls', () => {
  it('gives chat search and profile tabs a consistent layered segmented surface', () => {
    expect(css).toContain('[data-testid="chats-search-bar-container"] > .group');
    expect(css).toContain('[data-testid="profile-tabs"]');
    expect(css).toContain('[data-testid="profile-tabs"] button[aria-pressed="true"]');
    expect(css).toContain('min-height: 48px;');
    expect(css).toContain('min-height: 40px !important;');
  });

  it('adds subtle depth to the composer and message bubbles without changing geometry', () => {
    expect(css).toContain('.nova-chat-composer .nova-chat-input');
    expect(css).toContain('.nova-chat-surface .nova-message-bubble-in');
    expect(css).toContain('.nova-chat-surface .nova-message-bubble-out');
    expect(css).toContain('prefers-reduced-motion: reduce');
    expect(css).toContain('--nova-radius-lg');
  });
});


describe('Trackizer surface gradient composition', () => {
  it('layers translucent accent tints over card surfaces instead of nesting gradients as color stops', () => {
    expect(css).toContain('color-mix(in srgb, var(--nova-accent) 13%, transparent) 0%');
    expect(css).toContain('color-mix(in srgb, var(--nova-accent) 12%, transparent) 0%');
    expect(css).toContain('color-mix(in srgb, var(--nova-accent) 11%, transparent) 0%');
    expect(css).toContain('color-mix(in srgb, var(--nova-accent) 8%, transparent) 0%');
    expect(css).toContain('),\n    var(--nova-card-gradient) !important;');
    expect(css).not.toContain('var(--nova-card-gradient) 76%');
    expect(css).not.toContain('var(--nova-card-gradient) 80%');
  });
});

describe('Trackizer mobile Chats action', () => {
  it('uses the selected accent for the closed FAB and preserves the open-menu state', () => {
    const closedSelector = `html[data-theme='dark'] .nova-chat-list-screen [data-testid="chats-mobile-fab"][aria-expanded="false"],
html[data-theme='light'] .nova-chat-list-screen [data-testid="chats-mobile-fab"][aria-expanded="false"]`;
    const closedStart = indexCss.lastIndexOf(closedSelector);
    const closedEnd = indexCss.indexOf('}', closedStart);
    const closedRule = indexCss.slice(closedStart, closedEnd);
    const legacyStart = indexCss.indexOf(
      `html[data-theme='dark'] .nova-chat-list-screen [data-testid="chats-mobile-fab"] {`,
    );

    expect(legacyStart).toBeGreaterThanOrEqual(0);
    expect(closedStart).toBeGreaterThan(legacyStart);
    expect(closedRule).toContain('background: var(--nova-accent-color) !important;');
    expect(closedRule).toContain(
      'background-image: linear-gradient(135deg, var(--nova-accent-gradient-from, #b61b45)',
    );
    expect(closedRule).toContain('color: var(--nova-text-on-accent, #fff1f2) !important;');
    expect(closedRule).not.toContain('#d9d9d9');
    expect(closedRule).not.toContain('#ffffff');

    const openSelector = `html[data-theme='dark'] .nova-chat-list-screen [data-testid="chats-mobile-fab"][aria-expanded="true"],
html[data-theme='light'] .nova-chat-list-screen [data-testid="chats-mobile-fab"][aria-expanded="true"]`;
    const openStart = indexCss.lastIndexOf(openSelector);
    const openEnd = indexCss.indexOf('}', openStart);
    const openRule = indexCss.slice(openStart, openEnd);

    expect(openStart).toBeGreaterThan(closedStart);
    expect(openRule).toContain('background: var(--nova-overlay-medium) !important;');
    expect(openRule).toContain('background-image: none !important;');
    expect(openRule).toContain('color: var(--nova-text-primary) !important;');
  });
});



describe('Trackizer active in-chat search surface', () => {
  it('keeps the search input transparent inside the single raised field in both themes', () => {
    const selector = `.nova-chat-header [data-search-mode='active'] input[data-testid="chat-search-input"]`;
    const selectorStart = indexCss.lastIndexOf(selector);
    const ruleStart = indexCss.lastIndexOf('{', selectorStart);
    const ruleEnd = indexCss.indexOf('}', selectorStart);
    const rule = indexCss.slice(ruleStart, ruleEnd);

    expect(selectorStart).toBeGreaterThan(indexCss.lastIndexOf(
      `.nova-chat-header > .nova-glass-surface[data-search-mode='active']`,
    ));
    expect(rule).toContain('background: transparent !important;');
    expect(rule).toContain('border: 0 !important;');
    expect(rule).toContain('border-radius: 0 !important;');
    expect(rule).toContain('box-shadow: none !important;');
    expect(rule).toContain('outline: none !important;');
    expect(indexCss).toContain(`html[data-theme='dark'] .nova-chat-header [data-search-mode='active'] input[data-testid="chat-search-input"]`);
    expect(indexCss).toContain(`html[data-theme='light'] .nova-chat-header [data-search-mode='active'] input[data-testid="chat-search-input"]`);
  });
});


describe('Profile density at large system font scales', () => {
  it('keeps profile avatar and action geometry compact without clamping text scale', () => {
    expect(profileScreenSource).toContain('data-testid="profile-hero"');
    expect(profileScreenSource).toContain('data-testid="profile-avatar-frame"');
    expect(css).toContain('.nova-profile-hero [data-testid="profile-avatar-frame"]');
    expect(css).toContain('width: 96px !important;');
    expect(css).toContain('.nova-profile-hero [data-testid="profile-quick-actions"] > button > div:first-child');
    expect(css).toContain('[data-testid="profile-tabs"] button');
    expect(css).toContain('min-height: 44px !important;');
  });
});


describe('New conversation sheet density at large system font scales', () => {
  it('uses fixed pixel geometry for its surfaces while leaving text scalable', () => {
    expect(css).toContain('.nova-new-conversation-dialog {');
    expect(css).toContain('max-height: calc(100dvh - 32px) !important;');
    expect(css).toContain('padding: 20px !important;');
    expect(css).toContain('.nova-new-conversation-dialog .nova-new-conversation-option {');
    expect(css).toContain('min-height: 64px;');
    expect(css).toContain('.nova-new-conversation-option-icon {');
    expect(css).toContain('width: 40px !important;');
    expect(css).not.toContain('font-size: 12px !important;');
  });
});


describe('Bot registry compact Trackizer surfaces', () => {
  it('uses compact fixed geometry for rows, icon tiles and footer controls', () => {
    expect(css).toContain('.nova-bots-registry-dialog {');
    expect(css).toContain('.nova-bots-registry-header {');
    expect(css).toContain('.nova-bots-registry-content [data-testid^="installed-bot-"]');
    expect(css).toContain('width: 36px !important;');
    expect(css).toContain('.nova-bots-registry-dialog .nova-bot-row-action');
    expect(css).toContain('min-height: 44px !important;');
    expect(css).toContain('.nova-bots-registry-footer > button');
    expect(css).not.toContain('.nova-bots-registry-dialog { font-size:');
  });
});


describe('Bot permission consent density', () => {
  it('keeps permission rows and actions accessible with compact fixed geometry', () => {
    expect(css).toContain('.nova-bot-consent-dialog {');
    expect(css).toContain('max-height: calc(100dvh - 32px) !important;');
    expect(css).toContain('.nova-bot-consent-content {');
    expect(css).toContain('.nova-bot-permission-list {');
    expect(css).toContain('min-height: 44px !important;');
    expect(css).toContain('.nova-bot-consent-footer {');
    expect(css).not.toContain('.nova-bot-consent-dialog { font-size:');
  });
});


describe('Settings geometry at large Android font scales', () => {
  it('keeps settings chrome and decorative controls compact without limiting text', () => {
    expect(css).toContain('.nova-settings-dialog-header {');
    expect(css).toContain('.nova-settings-title-icon {');
    expect(css).toContain('.nova-settings-scroll-content {');
    expect(css).toContain('.nova-settings-section-icon {');
    expect(css).toContain('width: 40px !important;');
    expect(css).toContain('.nova-settings-theme-option,');
    expect(css).toContain('.nova-settings-toggle-row {');
    expect(css).not.toContain('.nova-settings-scroll-content { font-size:');
  });
});


describe('Warm ivory light selection surfaces', () => {
  it('keeps light-theme selected controls neutral with Crimson used as an outline and text accent', () => {
    expect(css).toContain('html[data-theme="light"] .nova-settings-title-icon');
    expect(css).toContain('html[data-theme="light"] .nova-settings-theme-option[data-selected="true"]');
    expect(css).toContain('html[data-theme="light"] .nova-settings-font-size-option[data-selected="true"]');
    expect(css).toContain('background: var(--nova-surface-elevated) !important;');
    expect(css).toContain('color: var(--nova-accent-color) !important;');
  });
});


describe('Account switcher density at large system font scales', () => {
  it('keeps the account list bounded and icon actions at accessible fixed sizes', () => {
    expect(css).toContain('.nova-account-list {');
    expect(css).toContain('max-height: min(320px, calc(100dvh - 260px)) !important;');
    expect(css).toContain('.nova-account-row {');
    expect(css).toContain('grid-template-columns: 40px minmax(0, 1fr) auto;');
    expect(css).toContain('.nova-account-action {');
    expect(css).toContain('width: 44px !important;');
    expect(css).toContain('.nova-account-add-button {');
    expect(css).not.toContain('.nova-account-row { font-size:');
  });
});


describe('NovaModal compact shared shell', () => {
  it('uses fixed modal chrome and accessible close-button geometry', () => {
    expect(css).toContain('.nova-modal-surface {');
    expect(css).toContain('max-height: calc(100dvh - 32px) !important;');
    expect(css).toContain('.nova-modal-header {');
    expect(css).toContain('.nova-modal-close {');
    expect(css).toContain('width: 44px !important;');
    expect(css).toContain('.nova-modal-body {');
    expect(css).not.toContain('.nova-modal-body { font-size:');
  });
});


describe('Privacy Center responsive modal geometry', () => {
  it('provides compact, wrapping tabs and fixed-size security toggles without clamping text', () => {
    expect(privacyCenterSource).toContain('data-testid="privacy-center-layout"');
    expect(privacyCenterSource).toContain('className="nova-privacy-tabs');
    expect(privacyCenterSource).toContain('className="nova-privacy-tab-panel');
    expect(privacyCenterSource).toContain('nova-privacy-toggle-track');
    expect(css).toContain('.nova-privacy-tabs {');
    expect(css).toContain('grid-template-columns: repeat(2, minmax(0, 1fr));');
    expect(css).toContain('.nova-privacy-toggle-track {');
    expect(css).toContain('width: 44px !important;');
    expect(css).not.toContain('.nova-privacy-tab-panel { font-size:');
  });
});


describe('Theme-aware legal and contact sharing dialogs', () => {
  it('uses semantic surfaces instead of fixed dark colors for legal and contact content', () => {
    expect(legalModalSource).toContain('nova-legal-modal');
    expect(legalModalSource).toContain('var(--nova-text-secondary)');
    expect(legalModalSource).not.toContain('#151621');
    expect(legalModalSource).not.toContain('var(--fixed-white-100)');
    expect(contactShareModalSource).toContain('nova-contact-share-id-card');
    expect(css).toContain('.nova-contact-share-value {');
    expect(css).toContain('background: var(--nova-surface-elevated) !important;');
    expect(contactShareModalSource).not.toContain('#171820');
    expect(contactShareModalSource).not.toContain('#101118');
    expect(css).toContain('.nova-legal-modal {');
    expect(css).toContain('.nova-contact-share-copy {');
  });
});


describe('Group and schedule modal compact shells', () => {
  it('keeps the custom group dialog and schedule dialog bounded at large text scales', () => {
    expect(groupModalSource).toContain('className="nova-group-dialog');
    expect(groupModalSource).toContain('className="nova-group-tabs');
    expect(groupModalSource).toContain('data-testid="group-member-list"');
    expect(scheduleMessageModalSource).toContain('className="nova-schedule-dialog');
    expect(scheduleMessageModalSource).toContain('className="nova-schedule-preset-grid');
    expect(scheduleMessageModalSource).toContain('nova-schedule-custom-panel');
    expect(css).toContain('.nova-group-dialog {');
    expect(css).toContain('.nova-schedule-dialog {');
    expect(css).toContain('max-height: calc(100dvh - 32px) !important;');
  });
});


describe('Direct chat actions and forwarding entry point', () => {
  it('keeps the chat actions menu available for direct conversations', () => {
    expect(chatHeaderSource).toContain('data-testid="chat-header-more-menu"');
    expect(chatHeaderSource).not.toContain('(isGroupChat || Boolean(botId) || pendingJoinRequests.length > 0) && (');
  });
});

describe('Wallpaper, forwarding and bot report modal geometry', () => {
  it('keeps wallpaper controls, forwarding recipients and report actions compact and scrollable', () => {
    expect(wallpaperModalSource).toContain('data-testid="wallpaper-modal-dialog"');
    expect(wallpaperModalSource).toContain('data-testid="wallpaper-category-tabs"');
    expect(wallpaperModalSource).toContain('data-testid="wallpaper-intensity-slider"');
    expect(forwardRecipientModalSource).toContain('data-testid="forward-recipient-list"');
    expect(forwardRecipientModalSource).toContain('nova-forward-close');
    expect(reportBotModalSource).toContain('data-testid="report-bot-dialog"');
    expect(reportBotModalSource).toContain('nova-report-bot-reason');
    expect(css).toContain('.nova-wallpaper-dialog {');
    expect(css).toContain('.nova-forward-dialog {');
    expect(css).toContain('.nova-report-bot-dialog {');
    expect(css).toContain('width: 44px !important;');
    expect(css).toContain('min-height: 44px !important;');
  });
});


describe('Warm messenger accents for modal selection controls', () => {
  it('uses Crimson for group member checks and neutral privacy icon surfaces', () => {
    expect(css).toContain('.nova-group-dialog input[type="checkbox"]');
    expect(css).toContain('accent-color: var(--nova-accent-color) !important;');
    expect(css).toContain('.nova-privacy-tab-panel [class~="w-10"][class~="h-10"]');
    expect(css).toContain('background: var(--nova-surface-elevated) !important;');
  });
});


describe('Privacy Center feature icon accent', () => {
  it('overrides per-icon utility colors with the active Messenger accent', () => {
    expect(css).toContain('.nova-privacy-tab-panel [class~="w-10"][class~="h-10"] svg {');
    expect(css).toContain('color: var(--nova-accent-color) !important;');
    expect(css).toContain('stroke: currentColor !important;');
  });
});


describe('ChatMoreMenu modal transition timing', () => {
  it('defers full-screen modal activation until after the menu tap dispatch completes', () => {
    const menu = readSource('src/components/chat/ChatMoreMenu.tsx');
    expect(menu).toContain('setIsWallpaperModalOpen(true);\n                  closeMenu();');
    expect(menu).toContain('window.setTimeout(() => setIsReportBotOpen(true), 0);');
  });
});

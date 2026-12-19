import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const css = readFileSync(resolve(process.cwd(), 'src/theme/velvet-monolith.css'), 'utf8');
const legacyTokens = readFileSync(resolve(process.cwd(), 'src/theme/tokens.css'), 'utf8');
const main = readFileSync(resolve(process.cwd(), 'src/main.tsx'), 'utf8');

const indexCss = readFileSync(resolve(process.cwd(), 'src/index.css'), 'utf8');

describe('Velvet Monolith canonical design tokens', () => {
  it('defines warm dark and light surfaces without external font dependencies', () => {
    expect(css).toContain('--nova-font-sans: -apple-system');
    expect(css).toContain('--nova-bg: #090708');
    expect(css).toContain('--nova-bg: #F3EEE8');
    expect(css).toContain('--nova-surface-glass-fallback');
    expect(css).toContain('--nova-text-on-accent');
  });

  it('uses the canonical ambient background in both themes instead of legacy hard-coded gradients', () => {
    expect(indexCss).toContain('background-image: var(--nova-bg-ambient)');
    expect(css).toContain('--nova-bg: #090708');
    expect(css).toContain('--nova-bg: #F3EEE8');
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
      '--chat-theme-default-from: #6E1324;',
      '--chat-theme-default-to: #440B16;',
      '--chat-theme-sapphire-from: #1E3E70;',
      '--chat-theme-sapphire-to: #122647;',
      '--chat-theme-amethyst-from: #4B2C78;',
      '--chat-theme-amethyst-to: #2D194A;',
      '--chat-theme-emerald-from: #165941;',
      '--chat-theme-emerald-to: #0D3828;',
      '--chat-theme-default-from: #98182E;',
      '--chat-theme-default-to: #6B0E1E;',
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
    expect(css).toContain('html[data-theme="dark"],\nhtml[data-theme="light"] {');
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
  it('uses a compact shared shape scale without shrinking touch targets', () => {
    expect(css).toContain('--nova-radius-sm: 0.5rem;');
    expect(css).toContain('--nova-radius-md: 0.625rem;');
    expect(css).toContain('--nova-radius-lg: 0.75rem;');
    expect(css).toContain('--nova-radius-xl: 0.875rem;');
    expect(css).toContain('--nova-touch-min: 44px');
    expect(css).toContain('min-height: 72px;');
  });
  it('loads the canonical Velvet layer after compatibility styles', () => {
    const compatibility = main.indexOf("import './styles/vow-design-system.css';");
    const canonical = main.indexOf("import './theme/velvet-monolith.css';");
    expect(canonical).toBeGreaterThan(compatibility);
  });
  it('uses compact theme-scoped search and low-elevation chat row styles', () => {
    const searchStart = indexCss.indexOf("html[data-theme='dark'] [data-testid='chats-search-bar']");
    const searchEnd = indexCss.indexOf('}', searchStart);
    const searchRule = indexCss.slice(searchStart, searchEnd);
    expect(searchStart).toBeGreaterThanOrEqual(0);
    expect(searchRule).toContain('height: 48px;');
    expect(searchRule).toContain('min-height: 48px;');
    expect(searchRule).toContain('border-radius: 10px;');
    expect(indexCss).toContain('box-shadow: 0 2px 8px rgba(0, 0, 0, 0.14);');
  });

  it('normalizes legacy radii with selectors that can override Tailwind utilities', () => {
    expect(css).toContain('[class~="rounded-2xl"] { border-radius: var(--nova-radius-lg); }');
    expect(css).toContain('[class~="rounded-xl"] { border-radius: var(--nova-radius-md); }');
    expect(css).toContain('button[class~="rounded-full"]:not');
    expect(css).not.toContain(':where([class~="rounded-2xl"])');
  });

  it('keeps compatibility layer surfaces and controls on the compact radius scale', () => {
    const compatibilityCss = readFileSync(resolve(process.cwd(), 'src/styles/vow-design-system.css'), 'utf8');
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
    const languageSwitcher = readFileSync(resolve(process.cwd(), 'src/components/LanguageSwitcher.tsx'), 'utf8');
    expect(languageSwitcher).toContain('var(--nova-field-bg)');
    expect(languageSwitcher).toContain('var(--nova-surface)');
    expect(languageSwitcher).not.toContain('bg-[#14151d]');
    expect(languageSwitcher).not.toContain('fixed-white');
  });
});

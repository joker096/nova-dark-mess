import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const css = readFileSync(resolve(process.cwd(), 'src/theme/velvet-monolith.css'), 'utf8');
const main = readFileSync(resolve(process.cwd(), 'src/main.tsx'), 'utf8');

describe('Velvet Monolith canonical design tokens', () => {
  it('defines warm dark and light surfaces without external font dependencies', () => {
    expect(css).toContain('--nova-font-sans: -apple-system');
    expect(css).toContain('--nova-bg: #090708');
    expect(css).toContain('--nova-bg: #F3EEE8');
    expect(css).toContain('--nova-surface-glass-fallback');
    expect(css).toContain('--nova-text-on-accent');
  });

  it('preserves all four accent presets and their outgoing bubble colors', () => {
    for (const preset of ['crimson', 'sapphire', 'amethyst', 'emerald']) {
      expect(css).toContain(`[data-preset="${preset}"]`);
    }
    expect(css).toContain('--nova-bubble-out-bg');
    expect(css).toContain('--nova-focus-ring');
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

  it('loads after legacy app CSS and before the component compatibility layer', () => {
    const legacyIndex = main.indexOf("import './index.css';");
    const canonical = main.indexOf("import './theme/velvet-monolith.css';");
    const compatibility = main.indexOf("import './styles/vow-design-system.css';");
    expect(legacyIndex).toBeGreaterThanOrEqual(0);
    expect(canonical).toBeGreaterThan(legacyIndex);
    expect(compatibility).toBeGreaterThan(canonical);
  });

  it('maps old component variables to the canonical tokens instead of duplicating palettes', () => {
    expect(css).toContain('--nova-canvas: var(--nova-bg)');
    expect(css).toContain('--nova-accent-color: var(--nova-accent)');
    expect(css).toContain('--nova-surface-raised: var(--nova-surface-elevated)');
    expect(css).toContain('--nova-field-bg: var(--nova-surface-elevated)');
    expect(css).toContain('--nova-chat-header-bg: var(--nova-surface-glass)');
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

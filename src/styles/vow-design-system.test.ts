import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const css = readFileSync(resolve(process.cwd(), 'src/styles/vow-design-system.css'), 'utf8');

describe('Vow-compatible design system stylesheet', () => {
  it('reads the complete stylesheet from disk', () => {
    expect(css.length).toBeGreaterThan(10_000);
  });

  it('is a standalone CSS layer without Tailwind directives', () => {
    expect(css).not.toMatch(/@import\s+["']tailwindcss["']/i);
    expect(css).not.toMatch(/@custom-variant/i);
    expect(css).toContain('@layer base');
  });

  it('exposes the complete component class API used by the migration guide', () => {
    for (const selector of [
      '.vow-app-bg',
      '.vow-screen',
      '.glass-dark',
      '.glass-red',
      '.vow-app-header',
      '.vow-bottom-nav',
      '.vow-motion-button',
      '.vow-btn-primary',
      '.vow-btn-secondary',
      '.vow-btn-tonal',
      '.vow-btn-ghost',
      '.vow-btn-danger',
      '.vow-icon-btn',
      '.vow-segmented',
      '.vow-segmented-btn',
      '.vow-field-control',
      '.vow-chat-layout',
      '.vow-chat-bubble--sender',
      '.vow-chat-bubble--receiver',
      '.vow-chat-composer-shell',
      '.vow-chat-composer-input',
      '.vow-card-enter',
      '.vow-surface-enter',
      '.vow-message-enter',
      '.vow-score-pulse',
      '.vow-typing-dots > .vow-typing-dot',
    ]) {
      expect(css).toContain(selector);
    }
  });

  it('provides dark and light tokens plus reduced-motion fallbacks', () => {
    expect(css).toContain('html[data-theme="light"]');
    expect(css).toContain('--vow-btn-tonal-bg');
    expect(css).toContain('--vow-btn-ghost-hover-bg');
    expect(css).toContain('--vow-segmented-active-bg');
    expect(css).toContain('--vow-focus-ring');
    expect(css).toContain('@media (prefers-reduced-motion: reduce)');
  });

  it('keeps global element resets out of the unlayered component rules', () => {
    expect(css).toContain('@layer base');
    expect(css).toContain('.vow-design-system :where(button');
    expect(css).not.toMatch(/(^|\n)\s*button\s*\{/);
    expect(css).not.toMatch(/(^|\n)\s*body\s*\{/);
  });
});

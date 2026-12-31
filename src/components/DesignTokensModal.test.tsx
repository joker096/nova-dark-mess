/// <reference types="vitest/globals" />

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { DesignTokensModal } from './DesignTokensModal';

vi.mock('../context/LanguageContext', () => ({
  useLanguage: () => ({
    t: (key: string) => key,
    language: 'en',
    changeLanguage: vi.fn(),
    languages: [],
  }),
}));

describe('DesignTokensModal - horizontal lists hide scrollbar', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('tokens tabs list uses no-scrollbar (no visible slider)', () => {
    render(<DesignTokensModal isOpen onClose={vi.fn()} />);
    const list = screen.getByTestId('tokens-tabs');
    expect(list.className).toContain('no-scrollbar');
    expect(list.className).not.toContain('scrollbar-x');
  });

  it('documents the canonical Velvet palette and current surface tokens', () => {
    render(<DesignTokensModal isOpen onClose={vi.fn()} />);
    fireEvent.click(screen.getByRole('button', { name: 'designTokens.tabTokens' }));

    for (const [label, hex] of [
      ['Crimson — Default Accent', '#9f1239'],
      ['Sapphire — User Preset', '#2C5EA8'],
      ['Amethyst — User Preset', '#7A4BB8'],
      ['Emerald — User Preset', '#1E825E'],
      ['Smoked Obsidian Canvas', '#0c0a09'],
      ['Warm Ivory Canvas', '#fafaf9'],
      ['Graphite Surface', '#1c1917'],
      ['Raised Graphite Surface', '#292524'],
      ['Porcelain Surface', '#ffffff'],
      ['Raised Ivory Surface', '#f5f5f4'],
      ['Relay Utility Accent — Dark', '#C7923E'],
      ['Relay Utility Accent — Light', '#966619'],
    ]) {
      expect(screen.getByText(label)).toBeInTheDocument();
      expect(screen.getByText(hex)).toBeInTheDocument();
    }

    expect(screen.getByText(/dark highlight #f24646, light accent #881337/)).toBeInTheDocument();
    expect(screen.queryByText('#A81B33')).not.toBeInTheDocument();
    expect(screen.queryByText('#090708')).not.toBeInTheDocument();
    expect(screen.queryByText('#F3EEE8')).not.toBeInTheDocument();
    expect(screen.queryByText('#131012')).not.toBeInTheDocument();
    expect(screen.queryByText('#FAF7F3')).not.toBeInTheDocument();
  });

  it('keeps the copy-ready integration guidance aligned with compact Velvet tokens', () => {
    const { container } = render(<DesignTokensModal isOpen onClose={vi.fn()} />);
    const dialog = screen.getByRole('dialog');
    expect(dialog.className).toContain('rounded-2xl');
    expect(dialog.className).not.toContain('rounded-3xl');
    expect((container.firstChild as HTMLElement).className).toContain('backdrop-blur-sm');
    expect(container).toHaveTextContent('--msg-glass-blur: 8px;');
    expect(container).toHaveTextContent('--msg-glass-saturate: 120%;');
    expect(container).toHaveTextContent('--msg-radius-sm: 4px;');
    expect(container).toHaveTextContent('--msg-radius-md: 8px;');
    expect(container).toHaveTextContent('--msg-radius-lg: 10px;');
    expect(container).toHaveTextContent('--msg-radius-xl: 14px;');
    expect(container).toHaveTextContent('--msg-radius-msg: 12px;');
    expect(container).toHaveTextContent('border-radius: 12px 12px 12px 4px;');
    expect(container).not.toHaveTextContent('--msg-radius-msg: 22px;');
    expect(container).not.toHaveTextContent('--msg-glass-blur: 24px;');
    fireEvent.click(screen.getByRole('button', { name: 'designTokens.tabPatch' }));
    expect(container.textContent).toMatch(/\+\s*--msg-radius-msg: 12px;/);
    expect(container.textContent).toMatch(/-\s*--msg-radius-msg: 22px;/);
  });

  it('renders nothing when closed', () => {
    const { container } = render(<DesignTokensModal isOpen={false} onClose={vi.fn()} />);
    expect(container.firstChild).toBeNull();
  });
});

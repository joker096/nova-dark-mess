/// <reference types="vitest/globals" />
/// <reference types="@testing-library/jest-dom" />

import { describe, it, expect, vi, beforeEach } from 'vitest';
import '@testing-library/jest-dom/vitest';
import { render, screen } from '@testing-library/react';
import { NovaButton } from '../NovaButton';
import { NovaCard } from '../NovaCard';
import { NovaAvatar } from '../NovaAvatar';
import { NovaToggle } from '../NovaToggle';
import { NovaInput } from '../NovaInput';
import { NovaColorChip } from '../NovaColorChip';
import { NovaSelectableButton } from '../NovaSelectableButton';
import { NovaNavButton } from '../NovaNavButton';
import { NovaModal } from '../NovaModal';
import { ScrollableRow } from '../ScrollableRow';
import { renderWithLanguage } from '../../../test/renderWithLanguage';
import { useOfflineFetch } from '../../../test/offlineFetch';

describe('UI visual snapshot - NovaButton', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('matches default ghost visual snapshot', () => {
    const { container } = renderWithLanguage(<NovaButton onClick={vi.fn()}>Click</NovaButton>);
    expect(container.innerHTML).toMatchInlineSnapshot(`"<button type="button" class="flex items-center justify-center cursor-pointer select-none transition-[background-color,border-color,color,box-shadow,filter,transform] duration-150 ease-out active:scale-95 disabled:opacity-50 disabled:pointer-events-none disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--nova-accent-color,#ff4e18)]/70 focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--nova-canvas,#0c0d11)] h-11 min-w-[44px] min-h-[44px] px-4 gap-2 rounded-lg bg-white/5 hover:bg-[var(--nova-accent-color,#ff4e18)]/20 border border-white/10 hover:border-[var(--nova-accent-color,#ff4e18)]/40 text-white/70 hover:text-[var(--nova-accent-color,#ff4e18)]"><span class="flex-1 truncate">Click</span></button>"`);
    const btn = screen.getByRole('button');
    expect(btn.className).toContain('h-11 min-w-[44px] min-h-[44px]');
    expect(btn.className).toContain('bg-white/5');
    expect(btn.className).toContain('rounded-lg');
  });

  it('matches accent variant visual snapshot', () => {
    const { container } = renderWithLanguage(
      <NovaButton variant="accent" size="lg" onClick={vi.fn()}>
        Accent
      </NovaButton>,
    );
    expect(container.innerHTML).toMatchInlineSnapshot(`"<button type="button" class="flex items-center justify-center cursor-pointer select-none transition-[background-color,border-color,color,box-shadow,filter,transform] duration-150 ease-out active:scale-95 disabled:opacity-50 disabled:pointer-events-none disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--nova-accent-color,#ff4e18)]/70 focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--nova-canvas,#0c0d11)] h-12 min-w-[48px] min-h-[48px] px-5 gap-2 rounded-lg bg-[var(--nova-accent-color,#ff4e18)] text-[#ffffff] border border-[var(--nova-accent-color,#ff4e18)] shadow-md shadow-[var(--nova-accent-color,#ff4e18)]/30 hover:brightness-110 hover:shadow-lg active:brightness-95"><span class="flex-1 truncate">Accent</span></button>"`);
    const btn = screen.getByRole('button');
    expect(btn.className).toContain('bg-[var(--nova-accent-color,#ff4e18)]');
    expect(btn.className).toContain('h-12 min-w-[48px] min-h-[48px]');
  });

  it('matches disabled visual snapshot', () => {
    const { container } = renderWithLanguage(<NovaButton disabled onClick={vi.fn()}>Disabled</NovaButton>);
    expect(container.innerHTML).toMatchInlineSnapshot(`"<button type="button" disabled="" aria-disabled="true" class="flex items-center justify-center cursor-pointer select-none transition-[background-color,border-color,color,box-shadow,filter,transform] duration-150 ease-out active:scale-95 disabled:opacity-50 disabled:pointer-events-none disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--nova-accent-color,#ff4e18)]/70 focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--nova-canvas,#0c0d11)] h-11 min-w-[44px] min-h-[44px] px-4 gap-2 rounded-lg bg-white/5 hover:bg-[var(--nova-accent-color,#ff4e18)]/20 border border-white/10 hover:border-[var(--nova-accent-color,#ff4e18)]/40 text-white/70 hover:text-[var(--nova-accent-color,#ff4e18)]"><span class="flex-1 truncate">Disabled</span></button>"`);
    expect(screen.getByRole('button')).toBeDisabled();
    expect(screen.getByRole('button').className).toContain('disabled:opacity-50');
  });
});

describe('UI visual snapshot - NovaCard', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('matches default card visual snapshot', () => {
    const { container } = renderWithLanguage(<NovaCard>Content</NovaCard>);
    expect(container.innerHTML).toMatchInlineSnapshot(`"<div class="rounded-xl transition-colors duration-200 bg-[var(--nova-surface)] border border-[var(--nova-border)] p-5">Content</div>"`);
    const card = container.firstChild as HTMLElement;
    expect(card.className).toContain('rounded-xl');
    expect(card.className).toContain('bg-[var(--nova-surface)]');
    expect(card.className).toContain('border-[var(--nova-border)]');
    expect(card.className).toContain('p-5');
  });

  it('matches accent variant visual snapshot', () => {
    const { container } = renderWithLanguage(<NovaCard variant="accent" padding="lg">Accent</NovaCard>);
    expect(container.innerHTML).toMatchInlineSnapshot(`"<div class="rounded-xl transition-colors duration-200 bg-[var(--nova-accent-soft)] border border-[var(--nova-accent)] p-6">Accent</div>"`);
    const card = container.firstChild as HTMLElement;
    expect(card.className).toContain('bg-[var(--nova-accent-soft)]');
    expect(card.className).toContain('p-6');
  });

  it('matches hover visual snapshot', () => {
    const { container } = renderWithLanguage(<NovaCard hover>Hover</NovaCard>);
    expect(container.innerHTML).toMatchInlineSnapshot(`"<div class="rounded-xl transition-colors duration-200 bg-[var(--nova-surface)] border border-[var(--nova-border)] p-5 hover:bg-[var(--nova-surface-hover)] hover:border-[var(--nova-border-strong)]">Hover</div>"`);
    const card = container.firstChild as HTMLElement;
    expect(card.className).toContain('hover:bg-[var(--nova-surface-hover)]');
    expect(card.className).toContain('hover:border-[var(--nova-border-strong)]');
  });
});

useOfflineFetch();

describe('UI visual snapshot - NovaAvatar', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('matches initials avatar visual snapshot', () => {
    const { container } = renderWithLanguage(<NovaAvatar name="Katie Rogers" size="xl" />);
    expect(container.innerHTML).toMatchInlineSnapshot(`"<div data-testid="avatar-wrapper" class="relative inline-flex shrink-0 w-14 h-14 "><div class="relative w-full h-full rounded-full overflow-hidden "><div class="w-full h-full rounded-full flex items-center justify-center font-semibold select-none" style="background-color: var(--nova-name-3); color: var(--nova-text-on-accent); font-size: 30.4px;">KR</div></div></div>"`);
    expect(screen.getByText('KR')).toBeInTheDocument();
    const avatar = screen.getByTestId('avatar-wrapper');
    expect(avatar).toHaveStyle({ width: '56px', height: '56px' });
  });

  it('matches image avatar visual snapshot', async () => {
    const { container } = renderWithLanguage(
      <NovaAvatar src="https://example.com/a.jpg" name="Katie" size="sm" status="online" showStatus />,
    );
    expect(container.innerHTML).toMatchInlineSnapshot(`"<div data-testid="avatar-wrapper" class="relative inline-flex shrink-0 w-8 h-8 "><div class="relative w-full h-full rounded-full overflow-hidden "><div class="w-full h-full rounded-full object-cover" style="position: relative; overflow: hidden;"><img alt="Katie" style="opacity: 0; transition: opacity 300ms ease-out; width: 100%; height: auto; display: block; z-index: 1;" class="w-full h-full rounded-full object-cover" loading="eager" decoding="async" fetchpriority="auto" src="https://example.com/a.jpg?format=webp"></div></div><span class="absolute bottom-0 right-0 rounded-full border-2 border-[var(--nova-surface)] flex items-center justify-center" style="width: 9px; height: 9px; background-color: var(--nova-online);" aria-label="Status: online"></span></div>"`);
    expect(screen.getByAltText('Katie')).toHaveAttribute('src', 'https://example.com/a.jpg');
    expect(screen.getByLabelText('Status: online').className).toContain('border-[var(--nova-surface)]');
  });
});

describe('UI visual snapshot - NovaToggle', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('matches off toggle visual snapshot', () => {
    const { container } = renderWithLanguage(<NovaToggle checked={false} onChange={vi.fn()} />);
    expect(container.innerHTML).toMatchInlineSnapshot(`"<button type="button" role="switch" aria-checked="false" class="min-h-11 w-full flex items-center justify-between gap-3 rounded-xl px-2 py-2 transition-colors group cursor-pointer hover:bg-[var(--nova-overlay-medium)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--nova-accent-color)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--nova-canvas,#0c0d11)] motion-reduce:transition-none disabled:cursor-not-allowed disabled:opacity-50 disabled:pointer-events-none"><span aria-hidden="true" class="relative w-9 h-5 shrink-0 rounded-full transition-colors duration-200 motion-reduce:transition-none flex items-center px-0.5 bg-[var(--nova-border-strong)]"><span class="w-4 h-4 rounded-full bg-[var(--nova-text-on-accent)] shadow-md transition-transform duration-200 motion-reduce:transition-none translate-x-0"></span></span></button>"`);
    const switchEl = screen.getByRole('switch');
    const track = switchEl.querySelector('span')!;
    expect(track.className).toContain('bg-[var(--nova-border-strong)]');
    expect(switchEl.getAttribute('aria-checked')).toBe('false');
  });

  it('matches on toggle visual snapshot', () => {
    const { container } = renderWithLanguage(<NovaToggle checked={true} onChange={vi.fn()} />);
    expect(container.innerHTML).toMatchInlineSnapshot(`"<button type="button" role="switch" aria-checked="true" class="min-h-11 w-full flex items-center justify-between gap-3 rounded-xl px-2 py-2 transition-colors group cursor-pointer hover:bg-[var(--nova-overlay-medium)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--nova-accent-color)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--nova-canvas,#0c0d11)] motion-reduce:transition-none disabled:cursor-not-allowed disabled:opacity-50 disabled:pointer-events-none"><span aria-hidden="true" class="relative w-9 h-5 shrink-0 rounded-full transition-colors duration-200 motion-reduce:transition-none flex items-center px-0.5 bg-[var(--nova-accent)]"><span class="w-4 h-4 rounded-full bg-[var(--nova-text-on-accent)] shadow-md transition-transform duration-200 motion-reduce:transition-none translate-x-full"></span></span></button>"`);
    const switchEl = screen.getByRole('switch');
    const track = switchEl.querySelector('span')!;
    expect(track.className).toContain('bg-[var(--nova-accent)]');
    expect(switchEl.getAttribute('aria-checked')).toBe('true');
  });
});

describe('UI visual snapshot - NovaInput', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('matches default input visual snapshot', () => {
    const { container } = renderWithLanguage(<NovaInput id="nova-input-test" placeholder="Enter text" />);
    expect(container.innerHTML).toMatchInlineSnapshot(`"<div class="flex flex-col gap-1"><div class="flex items-center gap-2 rounded-lg border px-3 h-11 transition-[border-color,background-color] duration-150 hover:border-[var(--nova-focus-ring)]/35 focus-within:border-[var(--nova-focus-ring)]/60 focus-within:bg-[var(--nova-accent-soft)]/20 border-[var(--nova-border)]"><input id="nova-input-test" placeholder="Enter text" data-inline-focus="true" class="w-full bg-transparent text-[var(--nova-text-primary)] placeholder-[var(--nova-text-tertiary)] focus:outline-none py-1.5 min-w-0 text-base" aria-invalid="false"></div></div>"`);
    const input = screen.getByRole('textbox');
    expect(input).toHaveAttribute('placeholder', 'Enter text');
    expect(input.className).toContain('bg-transparent');
    expect(input.className).toContain('text-[var(--nova-text-primary)]');
  });

  it('matches error input visual snapshot', () => {
    const { container } = renderWithLanguage(<NovaInput id="nova-input-test" error="Error" placeholder="Error" />);
    expect(container.innerHTML).toMatchInlineSnapshot(`"<div class="flex flex-col gap-1"><div class="flex items-center gap-2 rounded-lg border px-3 h-11 transition-[border-color,background-color] duration-150 hover:border-[var(--nova-focus-ring)]/35 focus-within:border-[var(--nova-focus-ring)]/60 focus-within:bg-[var(--nova-accent-soft)]/20 border-[var(--nova-danger)] focus-within:border-[var(--nova-danger)]/70"><input id="nova-input-test" placeholder="Error" data-inline-focus="true" class="w-full bg-transparent text-[var(--nova-text-primary)] placeholder-[var(--nova-text-tertiary)] focus:outline-none py-1.5 min-w-0 text-base" aria-invalid="true" aria-describedby="nova-input-test-error"></div><span id="nova-input-test-error" class="text-xs text-[var(--nova-danger)]">Error</span></div>"`);
    const wrapper = screen.getByRole('textbox').closest('div')!;
    expect(wrapper.className).toContain('border-[var(--nova-danger)]');
    const input = screen.getByRole('textbox');
    expect(input.getAttribute('aria-invalid')).toBe('true');
  });
});

describe('UI visual snapshot - NovaColorChip', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('matches selected color chip visual snapshot', () => {
    const { container } = renderWithLanguage(<NovaColorChip selected onSelect={vi.fn()}>Blue</NovaColorChip>);
    expect(container.innerHTML).toMatchInlineSnapshot(`"<button type="button" aria-pressed="true" class="flex flex-col items-center gap-1 py-2 px-2 rounded-xl border border-[var(--nova-border-strong)] transition cursor-pointer relative overflow-hidden disabled:opacity-60 disabled:pointer-events-none bg-[var(--nova-accent-color,#ff4e18)]/10 border-[var(--nova-accent-color,#ff4e18)]/40 shadow-sm shadow-[var(--nova-accent-color,#ff4e18)]/25"><div class="relative w-6 h-6 rounded-full border border-[var(--nova-border-strong)] shadow-sm overflow-hidden"><div class="absolute inset-1 rounded-full bg-[var(--nova-surface)]"></div></div><span class="text-[11px] font-medium "></span>Blue</button>"`);
    const chip = screen.getByRole('button');
    expect(chip.className).toContain('bg-[var(--nova-accent-color,#ff4e18)]/10');
    expect(chip.className).toContain('border-[var(--nova-accent-color,#ff4e18)]/40');
    expect(chip.getAttribute('aria-pressed')).toBe('true');
  });

  it('matches unselected color chip visual snapshot', () => {
    const { container } = renderWithLanguage(
      <NovaColorChip selected={false} onSelect={vi.fn()}>Blue</NovaColorChip>,
    );
    expect(container.innerHTML).toMatchInlineSnapshot(`"<button type="button" aria-pressed="false" class="flex flex-col items-center gap-1 py-2 px-2 rounded-xl border border-[var(--nova-border-strong)] transition cursor-pointer relative overflow-hidden disabled:opacity-60 disabled:pointer-events-none bg-[var(--nova-surface)] border-transparent hover:bg-[var(--nova-overlay-medium)]"><div class="relative w-6 h-6 rounded-full border border-[var(--nova-border-strong)] shadow-sm overflow-hidden"><div class="absolute inset-1 rounded-full bg-[var(--nova-surface)]"></div></div><span class="text-[11px] font-medium "></span>Blue</button>"`);
    const chip = screen.getByRole('button');
    expect(chip.className).toContain('bg-[var(--nova-surface)]');
    expect(chip.className).toContain('border-[var(--nova-border-strong)]');
    expect(chip.getAttribute('aria-pressed')).toBe('false');
  });
});

describe('UI visual snapshot - NovaSelectableButton', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('matches selected selectable button visual snapshot', () => {
    const { container } = renderWithLanguage(
      <NovaSelectableButton selected onSelect={vi.fn()}>Selected</NovaSelectableButton>,
    );
    expect(container.innerHTML).toMatchInlineSnapshot(`"<button type="button" aria-pressed="true" class="relative flex min-h-11 min-w-0 flex-1 flex-col items-center justify-center gap-1 rounded-xl border px-2.5 py-2 text-xs font-medium transition-[background-color,border-color,color,box-shadow,transform] duration-150 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--nova-accent-color)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--nova-canvas,#0c0d11)] motion-reduce:transition-none active:scale-[0.98] disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-45 border-[var(--nova-accent-color)]/40 bg-[var(--nova-accent-color)]/12 text-[var(--nova-text-primary)] shadow-sm shadow-[var(--nova-accent-color)]/10">Selected</button>"`);
    const btn = screen.getByRole('button');
    expect(btn.className).toContain('bg-[var(--nova-accent-color)]/12');
    expect(btn.className).toContain('text-[var(--nova-text-primary)]');
    expect(btn.getAttribute('aria-pressed')).toBe('true');
  });

  it('matches unselected selectable button visual snapshot', () => {
    const { container } = renderWithLanguage(
      <NovaSelectableButton selected={false} onSelect={vi.fn()}>Unselected</NovaSelectableButton>,
    );
    expect(container.innerHTML).toMatchInlineSnapshot(`"<button type="button" aria-pressed="false" class="relative flex min-h-11 min-w-0 flex-1 flex-col items-center justify-center gap-1 rounded-xl border px-2.5 py-2 text-xs font-medium transition-[background-color,border-color,color,box-shadow,transform] duration-150 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--nova-accent-color)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--nova-canvas,#0c0d11)] motion-reduce:transition-none active:scale-[0.98] disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-45 border-[var(--nova-border)] bg-[var(--nova-surface)]/45 text-[var(--nova-text-secondary)] hover:border-[var(--nova-border-strong)] hover:bg-[var(--nova-surface)] hover:text-[var(--nova-text-primary)]">Unselected</button>"`);
    const btn = screen.getByRole('button');
    expect(btn.className).toContain('bg-[var(--nova-surface)]/45');
    expect(btn.className).toContain('text-[var(--nova-text-secondary)]');
    expect(btn.getAttribute('aria-pressed')).toBe('false');
  });
});

describe('UI visual snapshot - NovaNavButton', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('matches active nav button visual snapshot', () => {
    const { container } = renderWithLanguage(<NovaNavButton active icon="msg" label="Chats" />);
    expect(container.innerHTML).toMatchInlineSnapshot(`"<button type="button" aria-pressed="true" aria-label="Chats" class="flex min-h-11 min-w-11 flex-col items-center justify-center gap-1 rounded-xl px-2 py-1.5 cursor-pointer active:scale-[0.97] transition-[background-color,color,transform] duration-150 motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--nova-accent-color)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--nova-canvas,#0c0d11)] bg-[var(--nova-accent-color)]/10 text-[var(--nova-accent-color)] font-semibold"><span aria-hidden="true" class="flex h-5 w-5 items-center justify-center">msg</span><span class="max-w-full truncate text-[11px] font-medium leading-4">Chats</span></button>"`);
    const btn = screen.getByRole('button');
    expect(btn.className).toContain('text-[var(--nova-accent-color)]');
    expect(btn.className).toContain('font-semibold');
    expect(btn.getAttribute('aria-pressed')).toBe('true');
  });

  it('matches inactive nav button visual snapshot', () => {
    const { container } = renderWithLanguage(<NovaNavButton active={false} icon="msg" label="Chats" />);
    expect(container.innerHTML).toMatchInlineSnapshot(`"<button type="button" aria-pressed="false" aria-label="Chats" class="flex min-h-11 min-w-11 flex-col items-center justify-center gap-1 rounded-xl px-2 py-1.5 cursor-pointer active:scale-[0.97] transition-[background-color,color,transform] duration-150 motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--nova-accent-color)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--nova-canvas,#0c0d11)] text-[var(--nova-text-secondary)] hover:bg-[var(--nova-surface)] hover:text-[var(--nova-text-primary)]"><span aria-hidden="true" class="flex h-5 w-5 items-center justify-center">msg</span><span class="max-w-full truncate text-[11px] font-medium leading-4">Chats</span></button>"`);
    const btn = screen.getByRole('button');
    expect(btn.className).toContain('text-[var(--nova-text-secondary)]');
    expect(btn.className).toContain('hover:text-[var(--nova-text-primary)]');
    expect(btn.getAttribute('aria-pressed')).toBe('false');
  });
});

describe('UI visual snapshot - NovaModal', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('matches open modal visual snapshot', () => {
    const { container } = renderWithLanguage(
      <NovaModal isOpen onClose={vi.fn()}>
        <div data-testid="modal-content">Modal content</div>
      </NovaModal>,
    );
    // Modals portal to document.body so no ancestor stacking context can cover them.
    expect(screen.getByRole('dialog').outerHTML).toMatchInlineSnapshot(`"<div tabindex="-1" class="fixed inset-0 z-50 bg-black/95 backdrop-blur-xl flex items-center justify-center animate-in fade-in duration-[var(--motion-enter)] will-change-transform will-change-opacity " role="dialog" aria-modal="true" aria-label="Menu"><div class="relative w-full h-full max-w-[90vw] max-h-[90vh] flex items-center justify-center p-4"><div class="w-full bg-[var(--nova-surface)]/[0.95] backdrop-blur-xl border border-[var(--nova-border)] rounded-xl shadow-[var(--nova-shadow-2)] flex flex-col max-h-[90dvh] overflow-hidden animate-in zoom-in-95 duration-[var(--motion-enter)] will-change-transform will-change-opacity max-w-[700px]"><div class="flex items-center justify-between px-4 py-3 sm:px-6 sm:py-4 border-b border-[var(--nova-border-strong)] shrink-0"><span aria-hidden="true"></span><button type="button" title="Close modal" aria-label="Close modal" class="relative shrink-0 inline-flex items-center justify-center gap-1.5 rounded-lg cursor-pointer active:scale-95 transition-colors duration-200 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--nova-accent-color)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--nova-canvas,#0c0d11)] disabled:opacity-50 disabled:cursor-not-allowed disabled:active:scale-100 w-10 h-10 sm:w-11 sm:h-11 bg-transparent text-[var(--nova-text-secondary)] hover:text-[var(--nova-text-primary)] hover:bg-[var(--nova-overlay-medium)] active:bg-[var(--nova-overlay-strong)]"><div class="relative overflow-hidden " style="touch-action: manipulation;"><span class="inline-flex items-center justify-center [&amp;&gt;svg]:w-5 h-5 sm:w-6 sm:h-6 "><svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="tabler-icon tabler-icon-x"><path d="M18 6l-12 12"></path><path d="M6 6l12 12"></path></svg></span></div></button></div><div class="flex-1 overflow-y-auto p-4 sm:p-6"><div data-testid="modal-content">Modal content</div></div></div></div></div>"`);
    expect(screen.getByTestId('modal-content')).toBeInTheDocument();
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    const closeButton = screen.getByRole('button', { name: 'Close modal' });
    expect(closeButton.className).toContain('w-10');
    expect(closeButton.className).toContain('h-10');
  });

  it('matches closed modal visual snapshot', () => {
    const { container } = renderWithLanguage(<NovaModal isOpen={false} onClose={vi.fn()} />);
    expect(container.innerHTML).toMatchInlineSnapshot(`""`);
    expect(screen.queryByRole('dialog')).toBeNull();
  });
});

describe('UI visual snapshot - ScrollableRow', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('matches no-scrollbar visual snapshot', () => {
    const { container } = renderWithLanguage(
      <ScrollableRow data-testid="row">
        <div>Item 1</div>
        <div>Item 2</div>
      </ScrollableRow>,
    );
    expect(container.innerHTML).toMatchInlineSnapshot(`"<div class="flex items-center overflow-x-auto no-scrollbar gap-2" data-testid="row"><div>Item 1</div><div>Item 2</div></div>"`);
    const row = screen.getByTestId('row');
    expect(row.className).toContain('no-scrollbar');
  });
});
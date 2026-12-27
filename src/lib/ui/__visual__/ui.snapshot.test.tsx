    const backdrop = container.querySelector('.nova-modal-backdrop');
    const surface = container.querySelector('.nova-modal-surface');
    expect(backdrop).toBeTruthy();
    expect(backdrop?.className).toContain('backdrop-blur-[2px]');
    expect(backdrop?.className).toContain('motion-reduce:animate-none');
    expect(surface).toBeTruthy();
    expect(surface?.className).toContain('rounded-[14px]');
    expect(surface?.className).toContain('nova-modal-enter');
    expect(surface?.className).toContain('shadow-[var(--shadow-2)]');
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
    expect(container.innerHTML).toMatchInlineSnapshot(`"<button type="button" class="relative inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg cursor-pointer select-none transition-[background-color,border-color,color,box-shadow,filter,transform] duration-150 ease-out motion-reduce:transition-none motion-reduce:active:scale-100 active:scale-[0.98] disabled:opacity-45 disabled:pointer-events-none disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--nova-accent-color)]/70 focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--nova-canvas,#0c0d11)] min-h-11 min-w-11 px-4 py-2.5 text-sm bg-[var(--bg-surface-2)] border border-[var(--border)] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]">Click</button>"`);
    const btn = screen.getByRole('button');
    expect(btn.className).toContain('min-h-11 min-w-11');
    expect(btn.className).toContain('bg-[var(--bg-surface-2)]');
    expect(btn.className).toContain('rounded-lg');
  });

  it('matches accent variant visual snapshot', () => {
    const { container } = renderWithLanguage(
      <NovaButton variant="accent" size="lg" onClick={vi.fn()}>
        Accent
      </NovaButton>,
    );
    expect(container.innerHTML).toMatchInlineSnapshot(`"<button type="button" class="relative inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg cursor-pointer select-none transition-[background-color,border-color,color,box-shadow,filter,transform] duration-150 ease-out motion-reduce:transition-none motion-reduce:active:scale-100 active:scale-[0.98] disabled:opacity-45 disabled:pointer-events-none disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--nova-accent-color)]/70 focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--nova-canvas,#0c0d11)] min-h-12 min-w-12 px-5 py-2.5 text-base bg-[linear-gradient(115deg,var(--nova-accent-gradient-from),var(--nova-accent-color)_58%,var(--nova-accent-gradient-to))] text-[var(--text-on-accent)] border border-[var(--nova-accent-color)]/70 shadow-[0_5px_16px_color-mix(in_srgb,var(--nova-accent-color)_22%,transparent),inset_0_1px_0_rgba(255,255,255,0.16)] hover:brightness-110 hover:shadow-lg active:brightness-95 nova-action-cta">Accent</button>"`);
    const btn = screen.getByRole('button');
    expect(btn.className).toContain('bg-[linear-gradient');
    expect(btn.className).toContain('min-h-12 min-w-12');
  });

  it('matches disabled visual snapshot', () => {
    const { container } = renderWithLanguage(<NovaButton disabled onClick={vi.fn()}>Disabled</NovaButton>);
    expect(container.innerHTML).toMatchInlineSnapshot(`"<button type="button" disabled="" aria-disabled="true" class="relative inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg cursor-pointer select-none transition-[background-color,border-color,color,box-shadow,filter,transform] duration-150 ease-out motion-reduce:transition-none motion-reduce:active:scale-100 active:scale-[0.98] disabled:opacity-45 disabled:pointer-events-none disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--nova-accent-color)]/70 focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--nova-canvas,#0c0d11)] min-h-11 min-w-11 px-4 py-2.5 text-sm bg-[var(--bg-surface-2)] border border-[var(--border)] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]">Disabled</button>"`);
    expect(screen.getByRole('button')).toBeDisabled();
    expect(screen.getByRole('button').className).toContain('disabled:opacity-45');
  });
});

describe('UI visual snapshot - NovaCard', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('matches default card visual snapshot', () => {
    const { container } = renderWithLanguage(<NovaCard>Content</NovaCard>);
    expect(container.innerHTML).toMatchInlineSnapshot(`"<div class="rounded-2xl transition-colors duration-200 bg-[var(--bg-surface)] border border-[var(--border)] p-4">Content</div>"`);
    const card = container.firstChild as HTMLElement;
    expect(card.className).toContain('rounded-2xl');
    expect(card.className).toContain('bg-[var(--bg-surface)]');
    expect(card.className).toContain('border-[var(--border)]');
    expect(card.className).toContain('p-4');
  });

  it('matches accent variant visual snapshot', () => {
    const { container } = renderWithLanguage(<NovaCard variant="accent" padding="lg">Accent</NovaCard>);
    expect(container.innerHTML).toMatchInlineSnapshot(`"<div class="rounded-2xl transition-colors duration-200 bg-[var(--accent-soft)] border border-[var(--accent)] p-5">Accent</div>"`);
    const card = container.firstChild as HTMLElement;
    expect(card.className).toContain('bg-[var(--accent-soft)]');
    expect(card.className).toContain('p-5');
  });

  it('matches hover visual snapshot', () => {
    const { container } = renderWithLanguage(<NovaCard hover>Hover</NovaCard>);
    expect(container.innerHTML).toMatchInlineSnapshot(`"<div class="rounded-2xl transition-colors duration-200 bg-[var(--bg-surface)] border border-[var(--border)] p-4 hover:bg-[var(--bg-hover)] hover:border-[var(--border-strong)]">Hover</div>"`);
    const card = container.firstChild as HTMLElement;
    expect(card.className).toContain('hover:bg-[var(--bg-hover)]');
    expect(card.className).toContain('hover:border-[var(--border-strong)]');
  });
});

useOfflineFetch();

describe('UI visual snapshot - NovaAvatar', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('matches initials avatar visual snapshot', () => {
    const { container } = renderWithLanguage(<NovaAvatar name="Katie Rogers" size="xl" />);
    expect(container.innerHTML).toMatchInlineSnapshot(`"<div data-testid="avatar-wrapper" class="nova-avatar-ring relative inline-flex shrink-0 " style="width: 120px; height: 120px;"><div class="w-full h-full rounded-full flex items-center justify-center font-semibold select-none" style="background-color: var(--c-name-3); color: var(--c-on-primary); font-size: 48px;">KR</div></div>"`);
    expect(screen.getByText('KR')).toBeInTheDocument();
    const avatar = screen.getByTestId('avatar-wrapper');
    expect(avatar).toHaveStyle({ width: '120px', height: '120px' });
  });

  it('matches image avatar visual snapshot', async () => {
    const { container } = renderWithLanguage(
      <NovaAvatar src="https://example.com/a.jpg" name="Katie" size="sm" status="online" showStatus />,
    );
    expect(container.innerHTML).toMatchInlineSnapshot(`"<div data-testid="avatar-wrapper" class="nova-avatar-ring relative inline-flex shrink-0 " style="width: 36px; height: 36px;"><div class="w-full h-full rounded-full object-cover" role="img" aria-label="Katie"></div><span class="absolute bottom-0 right-0 rounded-full border-2 border-[var(--bg-surface)] flex items-center justify-center" style="width: 10px; height: 10px; background-color: var(--online);" aria-label="Status: online"></span></div>"`);
    expect(screen.getByRole('img', { name: 'Katie' })).toBeInTheDocument();
    expect(screen.getByLabelText('Status: online').className).toContain('border-[var(--bg-surface)]');
  });
});

describe('UI visual snapshot - NovaToggle', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('matches off toggle visual snapshot', () => {
    const { container } = renderWithLanguage(<NovaToggle checked={false} onChange={vi.fn()} />);
    expect(container.innerHTML).toMatchInlineSnapshot(`"<button type="button" role="switch" aria-checked="false" class="min-h-11 w-full flex items-center justify-between gap-3 rounded-xl px-2 py-2 transition-colors group cursor-pointer hover:bg-[var(--bg-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--nova-accent-color)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--nova-canvas,#0c0d11)] motion-reduce:transition-none disabled:cursor-not-allowed disabled:opacity-50 disabled:pointer-events-none"><span aria-hidden="true" class="relative w-9 h-5 shrink-0 rounded-full transition-colors duration-200 motion-reduce:transition-none flex items-center px-0.5 bg-[var(--border-strong)]"><span class="w-4 h-4 rounded-full bg-[var(--text-on-accent)] shadow-md transition-transform duration-200 motion-reduce:transition-none translate-x-0"></span></span></button>"`);
    const switchEl = screen.getByRole('switch');
    const track = switchEl.querySelector('span')!;
    expect(track.className).toContain('bg-[var(--border-strong)]');
    expect(switchEl.getAttribute('aria-checked')).toBe('false');
  });

  it('matches on toggle visual snapshot', () => {
    const { container } = renderWithLanguage(<NovaToggle checked={true} onChange={vi.fn()} />);
    expect(container.innerHTML).toMatchInlineSnapshot(`"<button type="button" role="switch" aria-checked="true" class="min-h-11 w-full flex items-center justify-between gap-3 rounded-xl px-2 py-2 transition-colors group cursor-pointer hover:bg-[var(--bg-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--nova-accent-color)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--nova-canvas,#0c0d11)] motion-reduce:transition-none disabled:cursor-not-allowed disabled:opacity-50 disabled:pointer-events-none"><span aria-hidden="true" class="relative w-9 h-5 shrink-0 rounded-full transition-colors duration-200 motion-reduce:transition-none flex items-center px-0.5 bg-[var(--accent)]"><span class="w-4 h-4 rounded-full bg-[var(--text-on-accent)] shadow-md transition-transform duration-200 motion-reduce:transition-none translate-x-full"></span></span></button>"`);
    const switchEl = screen.getByRole('switch');
    const track = switchEl.querySelector('span')!;
    expect(track.className).toContain('bg-[var(--accent)]');
    expect(switchEl.getAttribute('aria-checked')).toBe('true');
  });
});

describe('UI visual snapshot - NovaInput', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('matches default input visual snapshot', () => {
    const { container } = renderWithLanguage(<NovaInput id="nova-input-test" placeholder="Enter text" />);
    expect(container.innerHTML).toMatchInlineSnapshot(`"<div class="flex flex-col gap-1.5"><div class="flex min-h-11 items-center gap-2 rounded-xl border px-3 py-2 transition-[border-color,background-color,box-shadow] duration-150 hover:border-[var(--focus-ring)]/35 focus-within:border-[var(--focus-ring)]/60 focus-within:bg-[var(--accent-soft)]/20 focus-within:ring-2 focus-within:ring-[var(--focus-ring)]/20 border-[var(--border)]"><input id="nova-input-test" placeholder="Enter text" data-inline-focus="true" class="w-full min-h-11 bg-transparent text-[var(--text-primary)] placeholder-[var(--text-tertiary)] focus:outline-none py-1 min-w-0" aria-invalid="false"></div></div>"`);
    const input = screen.getByRole('textbox');
    expect(input).toHaveAttribute('placeholder', 'Enter text');
    expect(input.className).toContain('bg-transparent');
    expect(input.className).toContain('text-[var(--text-primary)]');
  });

  it('matches error input visual snapshot', () => {
    const { container } = renderWithLanguage(<NovaInput id="nova-input-test" error="Error" placeholder="Error" />);
    expect(container.innerHTML).toMatchInlineSnapshot(`"<div class="flex flex-col gap-1.5"><div class="flex min-h-11 items-center gap-2 rounded-xl border px-3 py-2 transition-[border-color,background-color,box-shadow] duration-150 hover:border-[var(--focus-ring)]/35 focus-within:border-[var(--focus-ring)]/60 focus-within:bg-[var(--accent-soft)]/20 focus-within:ring-2 focus-within:ring-[var(--focus-ring)]/20 border-[var(--danger)] focus-within:border-[var(--danger)]/70 focus-within:ring-[var(--danger)]/15"><input id="nova-input-test" placeholder="Error" data-inline-focus="true" class="w-full min-h-11 bg-transparent text-[var(--text-primary)] placeholder-[var(--text-tertiary)] focus:outline-none py-1 min-w-0" aria-invalid="true" aria-describedby="nova-input-test-error"></div><span id="nova-input-test-error" role="alert" class="text-xs text-[var(--danger)]">Error</span></div>"`);
    const wrapper = screen.getByRole('textbox').closest('div')!;
    expect(wrapper.className).toContain('border-[var(--danger)]');
    const input = screen.getByRole('textbox');
    expect(input.getAttribute('aria-invalid')).toBe('true');
  });
});

describe('UI visual snapshot - NovaColorChip', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('matches selected color chip visual snapshot', () => {
    const { container } = render(<NovaColorChip selected onSelect={vi.fn()}>Blue</NovaColorChip>);
    expect(container.innerHTML).toMatchInlineSnapshot(`"<button type="button" aria-pressed="true" class="flex flex-col items-center gap-1 py-2 px-2 rounded-xl border border-[var(--border-strong)] transition cursor-pointer relative overflow-hidden disabled:opacity-60 disabled:pointer-events-none bg-[var(--nova-accent-color,#9f1239)]/10 border-[var(--nova-accent-color,#9f1239)]/40 shadow-sm shadow-[var(--nova-accent-color,#9f1239)]/25"><div class="relative w-6 h-6 rounded-full border border-[var(--border-strong)] shadow-sm overflow-hidden"><div class="absolute inset-1 rounded-full bg-[var(--bg-surface-2)]"></div></div><span class="text-[11px] font-medium "></span>Blue</button>"`);
    const chip = screen.getByRole('button');
    expect(chip.className).toContain('bg-[var(--nova-accent-color,#9f1239)]/10');
    expect(chip.className).toContain('border-[var(--nova-accent-color,#9f1239)]/40');
    expect(chip.getAttribute('aria-pressed')).toBe('true');
  });

  it('matches unselected color chip visual snapshot', () => {
    const { container } = renderWithLanguage(
      <NovaColorChip selected={false} onSelect={vi.fn()}>Blue</NovaColorChip>,
    );
    expect(container.innerHTML).toMatchInlineSnapshot(`"<button type="button" aria-pressed="false" class="flex flex-col items-center gap-1 py-2 px-2 rounded-xl border border-[var(--border-strong)] transition cursor-pointer relative overflow-hidden disabled:opacity-60 disabled:pointer-events-none bg-[var(--bg-surface-2)] border-transparent hover:bg-[var(--bg-hover)]"><div class="relative w-6 h-6 rounded-full border border-[var(--border-strong)] shadow-sm overflow-hidden"><div class="absolute inset-1 rounded-full bg-[var(--bg-surface-2)]"></div></div><span class="text-[11px] font-medium "></span>Blue</button>"`);
    const chip = screen.getByRole('button');
    expect(chip.className).toContain('bg-[var(--bg-surface-2)]');
    expect(chip.className).toContain('border-[var(--border-strong)]');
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
    expect(container.innerHTML).toMatchInlineSnapshot(`"<button type="button" aria-pressed="true" class="relative flex min-h-11 min-w-0 flex-1 flex-col items-center justify-center gap-1 rounded-xl border px-2.5 py-2 text-xs font-medium transition-[background-color,border-color,color,box-shadow,transform] duration-150 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--nova-accent-color)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--nova-canvas,#0c0d11)] motion-reduce:transition-none active:scale-[0.98] disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-45 border-[var(--nova-accent-color)]/40 bg-[var(--nova-accent-color)]/12 text-[var(--text-primary)] shadow-sm shadow-[var(--nova-accent-color)]/10">Selected</button>"`);
    const btn = screen.getByRole('button');
    expect(btn.className).toContain('bg-[var(--nova-accent-color)]/12');
    expect(btn.className).toContain('text-[var(--text-primary)]');
    expect(btn.getAttribute('aria-pressed')).toBe('true');
  });

  it('matches unselected selectable button visual snapshot', () => {
    const { container } = renderWithLanguage(
      <NovaSelectableButton selected={false} onSelect={vi.fn()}>Unselected</NovaSelectableButton>,
    );
    expect(container.innerHTML).toMatchInlineSnapshot(`"<button type="button" aria-pressed="false" class="relative flex min-h-11 min-w-0 flex-1 flex-col items-center justify-center gap-1 rounded-xl border px-2.5 py-2 text-xs font-medium transition-[background-color,border-color,color,box-shadow,transform] duration-150 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--nova-accent-color)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--nova-canvas,#0c0d11)] motion-reduce:transition-none active:scale-[0.98] disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-45 border-[var(--border)] bg-[var(--bg-surface-2)]/45 text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-surface-2)] hover:text-[var(--text-primary)]">Unselected</button>"`);
    const btn = screen.getByRole('button');
    expect(btn.className).toContain('bg-[var(--bg-surface-2)]/45');
    expect(btn.className).toContain('text-[var(--text-secondary)]');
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
    expect(container.innerHTML).toMatchInlineSnapshot(`"<button type="button" aria-pressed="false" aria-label="Chats" class="flex min-h-11 min-w-11 flex-col items-center justify-center gap-1 rounded-xl px-2 py-1.5 cursor-pointer active:scale-[0.97] transition-[background-color,color,transform] duration-150 motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--nova-accent-color)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--nova-canvas,#0c0d11)] text-[var(--text-secondary)] hover:bg-[var(--bg-surface-2)] hover:text-[var(--text-primary)]"><span aria-hidden="true" class="flex h-5 w-5 items-center justify-center">msg</span><span class="max-w-full truncate text-[11px] font-medium leading-4">Chats</span></button>"`);
    const btn = screen.getByRole('button');
    expect(btn.className).toContain('text-[var(--text-secondary)]');
    expect(btn.className).toContain('hover:text-[var(--text-primary)]');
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
    expect(container.innerHTML).toMatchInlineSnapshot(`"<div tabindex="-1" class="fixed inset-0 z-50 bg-black/95 backdrop-blur-xl flex items-center justify-center animate-in fade-in duration-200 nova-modal-backdrop" role="dialog" aria-modal="true" aria-label="Modal"><div class="relative w-full h-full max-w-[90vw] max-h-[90vh] flex items-center justify-center p-4"><div class="bg-[var(--bg-surface)]/[0.95] backdrop-blur-xl border border-[var(--border)] rounded-2xl shadow-[var(--shadow-2)] flex flex-col max-h-[90vh] max-h-[calc(100dvh-2rem)] overflow-hidden animate-in zoom-in-95 duration-200 max-w-[700px] flex flex-col nova-modal-surface"><div class="nova-modal-header flex items-center justify-between px-4 py-3 border-b border-[var(--border-strong)]"><span aria-hidden="true"></span><button type="button" class="nova-modal-close w-8 h-8 min-w-11 min-h-11 rounded-full bg-[var(--bg-surface-2)] flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition focus:outline-none focus:ring-2 focus:ring-[var(--nova-accent-color)]" aria-label="Close"><svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-x w-4 h-4" aria-hidden="true"><path d="M18 6 6 18"></path><path d="m6 6 12 12"></path></svg></button></div><div class="nova-modal-body min-h-0 flex-1 overflow-y-auto overscroll-contain p-4"><div data-testid="modal-content">Modal content</div></div></div></div></div>"`);
    expect(screen.getByTestId('modal-content')).toBeInTheDocument();
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    const closeButton = screen.getByRole('button', { name: 'Close' });
    expect(closeButton.className).toContain('w-11 h-11 min-w-11 min-h-11');
    expect(closeButton.className).toContain('rounded-[10px]');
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
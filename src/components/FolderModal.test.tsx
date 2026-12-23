import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
const motionPreference = vi.hoisted(() => ({ reduced: true }));
vi.mock('motion/react', () => ({ useReducedMotion: () => motionPreference.reduced }));

import { FolderModal } from './FolderModal';
import { ChatFolder, ChatItem } from '../types/messenger';

vi.mock('../context/LanguageContext', () => ({
  useLanguage: () => ({
    t: (key: string, options?: Record<string, unknown>) => {
      if (key === 'foldersObj.chatsIncluded') {
        return `${String(options?.count ?? '{{count}}')} chats included`;
      }
      return key;
    },
    language: 'en',
    changeLanguage: vi.fn(),
    languages: [],
  }),
}));

// FolderModal behavior tests do not need the premium lifecycle. Keeping this
// hook deterministic prevents its background checkout-resume effect from
// updating an unmounted test component.
vi.mock('../hooks/usePremium', () => ({
  usePremium: () => ({
    premium: false,
    loading: false,
    checkout: vi.fn(),
    canUse: () => false,
  }),
}));

const CHATS: ChatItem[] = [
  { id: 'katie', type: 'direct', name: 'Katie', avatar: '', snippet: '', time: '', isChannel: false },
  { id: 'kyiv-channel', type: 'channel', name: 'Kyiv', avatar: '', snippet: '', time: '', isChannel: true },
];

const FOLDERS: ChatFolder[] = [
  { id: 'all', name: 'All', icon: 'folder', chatIds: [], filterType: 'all', isDefault: true },
  { id: 'work', name: 'Work', icon: 'briefcase', chatIds: ['katie'], filterType: 'custom', isDefault: true },
  { id: 'custom', name: 'Crypto', icon: 'star', chatIds: [], filterType: 'custom', isDefault: false },
];

const renderModal = (props: Partial<Parameters<typeof FolderModal>[0]> = {}) =>
  render(
    <FolderModal
      isOpen
      folders={FOLDERS}
      chats={CHATS}
      editingFolder={null}
      onSave={vi.fn()}
      onDelete={vi.fn()}
      onClose={vi.fn()}
      {...props}
    />,
  );

describe('FolderModal - open/close', () => {
  beforeEach(() => {
    motionPreference.reduced = true;
  });
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders nothing when closed', () => {
    const { container } = render(
      <FolderModal isOpen={false} folders={[]} chats={[]} editingFolder={null} onSave={vi.fn()} onDelete={vi.fn()} onClose={vi.fn()} />,
    );
    expect(container.firstChild).toBeNull();
  });

  it('removes entrance animation and heavy blur when reduced motion is preferred', () => {
    renderModal();
    const dialog = screen.getByTestId('folder-modal-dialog');
    const overlay = dialog.parentElement as HTMLElement;
    const close = screen.getByRole('button', { name: 'common.close' });

    expect(overlay.className).toContain('backdrop-blur-sm');
    expect(overlay.className).not.toContain('animate-in');
    expect(dialog.className).not.toContain('animate-in');
    expect(close.className).not.toContain('transition');
  });

  it('keeps the standard entrance and control transitions when motion is allowed', () => {
    motionPreference.reduced = false;
    renderModal();
    const dialog = screen.getByTestId('folder-modal-dialog');
    const overlay = dialog.parentElement as HTMLElement;
    const close = screen.getByRole('button', { name: 'common.close' });

    expect(overlay.className).toContain('backdrop-blur-md');
    expect(overlay.className).toContain('animate-in fade-in duration-200');
    expect(dialog.className).toContain('animate-in zoom-in-95 duration-200');
    expect(close.className).toContain('transition');
  });

  it('renders title and subtitle when open', () => {
    renderModal();
    expect(screen.getByText('foldersObj.title')).toBeTruthy();
    expect(screen.getByText('foldersObj.subtitle')).toBeTruthy();
    expect(screen.getByTestId('folder-modal-dialog')).toBeInTheDocument();
    const closeButton = screen.getByRole('button', { name: 'common.close' });
    expect(closeButton.className).toContain('min-w-11');
    expect(closeButton.className).toContain('min-h-11');
  });

  it('calls onClose when X close button clicked', () => {
    const onClose = vi.fn();
    render(<FolderModal isOpen folders={[]} chats={[]} editingFolder={null} onSave={vi.fn()} onDelete={vi.fn()} onClose={onClose} />);
    fireEvent.click(screen.getByLabelText('common.close'));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('interpolates the selected chat count instead of showing a raw placeholder', () => {
    renderModal();
    expect(screen.getByText('0 chats included')).toBeInTheDocument();
    const katieRow = screen.getByRole('checkbox', { name: 'Katie' });
    expect(katieRow).toHaveAttribute('aria-checked', 'false');
    fireEvent.click(katieRow);
    expect(katieRow).toHaveAttribute('aria-checked', 'true');
    expect(screen.getByText('1 chats included')).toBeInTheDocument();
  });

  it('renders the icon picker as a horizontally scrollable list', () => {
    renderModal();
    const list = screen.getByTestId('folder-icon-list');
    expect(list.className).toContain('overflow-x-auto');
    expect(list.className).toContain('touch-pan-x');
    expect(list.className).toContain('no-scrollbar');
  });
});

describe('FolderModal - create folder save', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('shows error and does not call onSave when name is empty', () => {
    const onSave = vi.fn();
    render(<FolderModal isOpen folders={[]} chats={[]} editingFolder={null} onSave={onSave} onDelete={vi.fn()} onClose={vi.fn()} />);
    fireEvent.click(screen.getByRole('button', { name: 'foldersObj.createButton' }));
    expect(screen.getByText('foldersObj.nameError')).toBeTruthy();
    expect(onSave).not.toHaveBeenCalled();
  });

  it('calls onSave with folder object when name provided', () => {
    const onSave = vi.fn();
    render(<FolderModal isOpen folders={[]} chats={CHATS} editingFolder={null} onSave={onSave} onDelete={vi.fn()} onClose={vi.fn()} />);
    const nameInput = screen.getByPlaceholderText('foldersObj.namePlaceholder');
    fireEvent.change(nameInput, { target: { value: 'Crypto' } });
    fireEvent.click(screen.getByRole('button', { name: 'foldersObj.createButton' }));
    expect(onSave).toHaveBeenCalledTimes(1);
    const saved = onSave.mock.calls[0][0];
    expect(saved.name).toBe('Crypto');
    expect(saved.filterType).toBe('custom');
    expect(saved.isDefault).toBe(false);
    expect(saved.icon).toBe('folder');
  });
});

describe('FolderModal - manage tab', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('lists folders and shows default badge', () => {
    renderModal();
    fireEvent.click(screen.getByRole('button', { name: 'foldersObj.manageTab' }));
    expect(screen.getByText('Work')).toBeTruthy();
    expect(screen.getByText('Crypto')).toBeTruthy();
    expect(screen.getAllByText('foldersObj.defaultBadge').length).toBeGreaterThanOrEqual(1);
  });

  it('calls onDelete for non-default folder', () => {
    const onDelete = vi.fn();
    render(<FolderModal isOpen folders={FOLDERS} chats={[]} editingFolder={null} onSave={vi.fn()} onDelete={onDelete} onClose={vi.fn()} />);
    fireEvent.click(screen.getByRole('button', { name: 'foldersObj.manageTab' }));
    fireEvent.click(screen.getByTitle('foldersObj.deleteFolder'));
    expect(onDelete).toHaveBeenCalledTimes(1);
    expect(onDelete).toHaveBeenCalledWith('custom');
  });
});

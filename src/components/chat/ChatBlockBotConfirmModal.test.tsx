import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { ChatBlockBotConfirmModal } from './ChatBlockBotConfirmModal';
import type { BotSession } from '../../lib/bots/session';

vi.mock('../../context/LanguageContext', () => ({
  useLanguage: () => ({ t: (key: string) => key }),
}));

vi.mock('../../lib/ui/useFocusTrap', () => ({
  useFocusTrap: () => ({ current: null }),
}));

describe('ChatBlockBotConfirmModal', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('persists the block before reporting success', async () => {
    const session = { setBlocked: vi.fn().mockResolvedValue(undefined) };
    const getBotSession = vi.fn(() => session as unknown as BotSession);
    const onClose = vi.fn();
    const onBlocked = vi.fn();
    const showToast = vi.fn();

    render(
      <ChatBlockBotConfirmModal
        isOpen
        botId="movie_catalog"
        getBotSession={getBotSession}
        onClose={onClose}
        onBlocked={onBlocked}
        showToast={showToast}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'chat.block' }));

    expect(onClose).toHaveBeenCalledOnce();
    expect(getBotSession).toHaveBeenCalledOnce();
    await waitFor(() => {
      expect(session.setBlocked).toHaveBeenCalledWith('movie_catalog', true);
      expect(onBlocked).toHaveBeenCalledOnce();
      expect(showToast).toHaveBeenCalledWith('chat.botBlocked');
    });
  });

  it('does not report success when persistence fails', async () => {
    const session = { setBlocked: vi.fn().mockRejectedValue(new Error('storage unavailable')) };
    const getBotSession = vi.fn(() => session as unknown as BotSession);
    const onBlocked = vi.fn();
    const showToast = vi.fn();

    render(
      <ChatBlockBotConfirmModal
        isOpen
        botId="movie_catalog"
        getBotSession={getBotSession}
        onClose={vi.fn()}
        onBlocked={onBlocked}
        showToast={showToast}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'chat.block' }));

    await waitFor(() => {
      expect(session.setBlocked).toHaveBeenCalledWith('movie_catalog', true);
      expect(showToast).toHaveBeenCalledWith('chat.botBlockFailed');
    });
    expect(onBlocked).not.toHaveBeenCalled();
  });

  it('leaves the bot unchanged when the user cancels', () => {
    const session = { setBlocked: vi.fn().mockResolvedValue(undefined) };
    const onClose = vi.fn();

    render(
      <ChatBlockBotConfirmModal
        isOpen
        botId="movie_catalog"
        getBotSession={() => session as unknown as BotSession}
        onClose={onClose}
        onBlocked={vi.fn()}
        showToast={vi.fn()}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'common.cancel' }));

    expect(onClose).toHaveBeenCalledOnce();
    expect(session.setBlocked).not.toHaveBeenCalled();
  });
});

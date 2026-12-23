/// <reference types="vitest/globals" />
/// <reference types="@testing-library/jest-dom" />

import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { ChatBlockBotConfirmModal } from './ChatBlockBotConfirmModal';

vi.mock('../../context/LanguageContext', () => ({
  useLanguage: () => ({
    t: (key: string, options?: { defaultValue?: string }) => options?.defaultValue ?? key,
    language: 'en',
    changeLanguage: vi.fn(),
    languages: [],
  }),
}));

vi.mock('../../lib/ui/useFocusTrap', () => ({
  useFocusTrap: () => ({ current: null }),
}));

describe('ChatBlockBotConfirmModal', () => {
  it('stays hidden when closed', () => {
    render(
      <ChatBlockBotConfirmModal
        isOpen={false}
        botId="bot-1"
        onClose={vi.fn()}
        onBlocked={vi.fn()}
        showToast={vi.fn()}
      />,
    );

    expect(screen.queryByTestId('chat-block-bot-dialog')).not.toBeInTheDocument();
  });

  it('blocks the bot through the existing session action', async () => {
    const setBlocked = vi.fn().mockResolvedValue(undefined);
    const getBotSession = () => ({ setBlocked }) as never;
    const onClose = vi.fn();
    const onBlocked = vi.fn();
    const showToast = vi.fn();

    render(
      <ChatBlockBotConfirmModal
        isOpen
        botId="bot-1"
        getBotSession={getBotSession}
        onClose={onClose}
        onBlocked={onBlocked}
        showToast={showToast}
      />,
    );

    expect(screen.getByRole('dialog', { name: 'Block bot' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Block' }));

    expect(onClose).toHaveBeenCalledTimes(1);
    expect(setBlocked).toHaveBeenCalledWith('bot-1', true);
    await waitFor(() => {
      expect(onBlocked).toHaveBeenCalledTimes(1);
      expect(showToast).toHaveBeenCalledWith('Bot blocked');
    });
  });
});

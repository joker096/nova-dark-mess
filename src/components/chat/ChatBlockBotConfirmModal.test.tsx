/// <reference types="vitest/globals" />
/// <reference types="@testing-library/jest-dom" />

import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const motionPreference = vi.hoisted(() => ({ reduced: true }));
vi.mock('motion/react', async () => {
  const actual = await vi.importActual<typeof import('motion/react')>('motion/react');
  return { ...actual, useReducedMotion: () => motionPreference.reduced };
});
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
  beforeEach(() => { motionPreference.reduced = true; vi.clearAllMocks(); });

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

  it('keeps the block dialog static and light when reduced motion is preferred', () => {
    motionPreference.reduced = true;
    render(
      <ChatBlockBotConfirmModal
        isOpen
        botId="bot-1"
        onClose={vi.fn()}
        onBlocked={vi.fn()}
        showToast={vi.fn()}
      />,
    );

    const overlay = screen.getByTestId('chat-block-bot-overlay');
    expect(overlay.dataset.reducedMotion).toBe('true');
    expect(overlay.className).toContain('backdrop-blur-sm');
    expect(screen.getByRole('button', { name: 'common.close' }).className).not.toContain('transition');
    expect(screen.getByRole('button', { name: 'Block' }).className).not.toContain('transition');
    expect(screen.getByRole('button', { name: 'common.cancel' }).className).not.toContain('transition');
  });

  it('keeps the standard block dialog feedback when motion is allowed', () => {
    motionPreference.reduced = false;
    render(
      <ChatBlockBotConfirmModal
        isOpen
        botId="bot-1"
        onClose={vi.fn()}
        onBlocked={vi.fn()}
        showToast={vi.fn()}
      />,
    );

    const overlay = screen.getByTestId('chat-block-bot-overlay');
    expect(overlay.dataset.reducedMotion).toBe('false');
    expect(overlay.className).toContain('backdrop-blur-md');
    expect(screen.getByRole('button', { name: 'common.close' }).className).toContain('transition');
    expect(screen.getByRole('button', { name: 'Block' }).className).toContain('transition');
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

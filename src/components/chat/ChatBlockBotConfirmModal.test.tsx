/// <reference types="vitest/globals" />
/// <reference types="@testing-library/jest-dom" />

import React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { BotSession } from '../../lib/bots/session';

const motionPreference = vi.hoisted(() => ({ reduced: true }));

vi.mock('motion/react', () => ({
  useReducedMotion: () => motionPreference.reduced,
}));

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

import { ChatBlockBotConfirmModal } from './ChatBlockBotConfirmModal';

describe('ChatBlockBotConfirmModal reduced motion', () => {
  beforeEach(() => {
    motionPreference.reduced = true;
  });

  it('stays hidden while closed', () => {
    const { container } = render(
      <ChatBlockBotConfirmModal
        isOpen={false}
        botId="bot-1"
        onClose={vi.fn()}
        onBlocked={vi.fn()}
        showToast={vi.fn()}
      />,
    );
    expect(container).toBeEmptyDOMElement();
  });

  it('removes entrance animation, heavy blur and control transitions when reduced motion is preferred', () => {
    render(
      <ChatBlockBotConfirmModal
        isOpen
        botId="bot-1"
        onClose={vi.fn()}
        onBlocked={vi.fn()}
        showToast={vi.fn()}
      />,
    );

    const dialog = screen.getByRole('dialog', { name: 'Block bot' });
    const backdrop = dialog.parentElement as HTMLElement;
    const close = screen.getByRole('button', { name: 'common.close' });
    const block = screen.getByRole('button', { name: 'Block' });
    const cancel = screen.getByRole('button', { name: 'common.cancel' });

    expect(backdrop.className).toContain('backdrop-blur-sm');
    expect(backdrop.className).not.toContain('animate-in');
    expect(close.className).not.toContain('transition');
    expect(block.className).not.toContain('transition');
    expect(cancel.className).not.toContain('transition');
  });

  it('retains the standard entrance and control feedback when motion is allowed', () => {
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

    const dialog = screen.getByRole('dialog', { name: 'Block bot' });
    const backdrop = dialog.parentElement as HTMLElement;
    expect(backdrop.className).toContain('backdrop-blur-md');
    expect(backdrop.className).toContain('animate-in fade-in');
    expect(screen.getByRole('button', { name: 'common.close' }).className).toContain('transition');
    expect(screen.getByRole('button', { name: 'Block' }).className).toContain('transition');
  });

  it('closes immediately and then blocks the bot through the existing session API', async () => {
    const onClose = vi.fn();
    const onBlocked = vi.fn();
    const showToast = vi.fn();
    const setBlocked = vi.fn().mockResolvedValue(undefined);
    const getBotSession = () => ({ setBlocked } as unknown as BotSession);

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

    fireEvent.click(screen.getByRole('button', { name: 'Block' }));
    expect(onClose).toHaveBeenCalledOnce();
    await waitFor(() => expect(setBlocked).toHaveBeenCalledWith('bot-1', true));
    await waitFor(() => expect(onBlocked).toHaveBeenCalledOnce());
    expect(showToast).toHaveBeenCalledWith('Bot blocked');
  });
});

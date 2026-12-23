/// <reference types="vitest/globals" />
/// <reference types="@testing-library/jest-dom" />

import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const motionPreference = vi.hoisted(() => ({ reduced: true }));
vi.mock('motion/react', async () => {
  const actual = await vi.importActual<typeof import('motion/react')>('motion/react');
  return { ...actual, useReducedMotion: () => motionPreference.reduced };
});
import { recordBotReport } from '../../lib/bots/reports';
import { ChatReportBotModal } from './ChatReportBotModal';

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

vi.mock('../../lib/bots/reports', () => ({
  BOT_REPORT_REASONS: ['spam', 'abuse', 'malware', 'copyright', 'other'],
  recordBotReport: vi.fn(),
}));

describe('ChatReportBotModal', () => {
  beforeEach(() => { motionPreference.reduced = true; vi.clearAllMocks(); });

  it('stays hidden when closed', () => {
    render(
      <ChatReportBotModal
        isOpen={false}
        botId="bot-1"
        onClose={vi.fn()}
        showToast={vi.fn()}
      />,
    );

    expect(screen.queryByTestId('chat-report-bot-dialog')).not.toBeInTheDocument();
  });

  it('keeps the report dialog static and light when reduced motion is preferred', () => {
    motionPreference.reduced = true;
    render(
      <ChatReportBotModal isOpen botId="bot-1" onClose={vi.fn()} showToast={vi.fn()} />,
    );

    const overlay = screen.getByTestId('chat-report-bot-overlay');
    expect(overlay.dataset.reducedMotion).toBe('true');
    expect(overlay.className).toContain('backdrop-blur-sm');
    expect(screen.getByRole('button', { name: 'common.close' }).className).not.toContain('transition');
    expect(screen.getByRole('button', { name: 'Spam' }).className).not.toContain('transition');
    expect(screen.getByRole('button', { name: 'common.cancel' }).className).not.toContain('transition');
  });

  it('keeps the standard report dialog feedback when motion is allowed', () => {
    motionPreference.reduced = false;
    render(
      <ChatReportBotModal isOpen botId="bot-1" onClose={vi.fn()} showToast={vi.fn()} />,
    );

    const overlay = screen.getByTestId('chat-report-bot-overlay');
    expect(overlay.dataset.reducedMotion).toBe('false');
    expect(overlay.className).toContain('backdrop-blur-md');
    expect(screen.getByRole('button', { name: 'common.close' }).className).toContain('transition');
    expect(screen.getByRole('button', { name: 'Spam' }).className).toContain('transition');
  });

  it('records the chosen reason locally, shows confirmation, and closes', () => {
    const onClose = vi.fn();
    const showToast = vi.fn();
    render(
      <ChatReportBotModal
        isOpen
        botId="bot-1"
        onClose={onClose}
        showToast={showToast}
      />,
    );

    expect(screen.getByRole('dialog', { name: 'Report bot' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Spam' }));

    expect(recordBotReport).toHaveBeenCalledWith('bot-1', 'spam');
    expect(showToast).toHaveBeenCalledWith('Report submitted: spam');
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});

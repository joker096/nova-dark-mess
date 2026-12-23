/// <reference types="vitest/globals" />
/// <reference types="@testing-library/jest-dom" />

import React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';

const motionPreference = vi.hoisted(() => ({ reduced: true }));
const reportMock = vi.hoisted(() => ({ record: vi.fn() }));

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

vi.mock('../../lib/bots/reports', () => ({
  BOT_REPORT_REASONS: ['spam', 'abuse'],
  recordBotReport: reportMock.record,
}));

import { ChatReportBotModal } from './ChatReportBotModal';

describe('ChatReportBotModal reduced motion', () => {
  beforeEach(() => {
    motionPreference.reduced = true;
    reportMock.record.mockReset();
  });

  it('stays hidden while closed', () => {
    const { container } = render(
      <ChatReportBotModal isOpen={false} botId="bot-1" onClose={vi.fn()} showToast={vi.fn()} />,
    );
    expect(container).toBeEmptyDOMElement();
  });

  it('removes entrance animation, heavy blur and control transitions when reduced motion is preferred', () => {
    render(
      <ChatReportBotModal isOpen botId="bot-1" onClose={vi.fn()} showToast={vi.fn()} />,
    );

    const dialog = screen.getByRole('dialog', { name: 'Report bot' });
    const backdrop = dialog.parentElement as HTMLElement;
    const close = screen.getByRole('button', { name: 'common.close' });
    const reason = screen.getByRole('button', { name: 'Spam' });
    const cancel = screen.getByRole('button', { name: 'common.cancel' });

    expect(backdrop.className).toContain('backdrop-blur-sm');
    expect(backdrop.className).not.toContain('animate-in');
    expect(close.className).not.toContain('transition');
    expect(reason.className).not.toContain('transition');
    expect(cancel.className).not.toContain('transition');
  });

  it('retains the standard entrance and control feedback when motion is allowed', () => {
    motionPreference.reduced = false;
    render(
      <ChatReportBotModal isOpen botId="bot-1" onClose={vi.fn()} showToast={vi.fn()} />,
    );

    const dialog = screen.getByRole('dialog', { name: 'Report bot' });
    const backdrop = dialog.parentElement as HTMLElement;
    expect(backdrop.className).toContain('backdrop-blur-md');
    expect(backdrop.className).toContain('animate-in fade-in');
    expect(screen.getByRole('button', { name: 'common.close' }).className).toContain('transition');
    expect(screen.getByRole('button', { name: 'Spam' }).className).toContain('transition');
  });

  it('records the chosen reason, confirms locally and closes the dialog', () => {
    const onClose = vi.fn();
    const showToast = vi.fn();
    render(
      <ChatReportBotModal isOpen botId="bot-1" onClose={onClose} showToast={showToast} />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Spam' }));

    expect(reportMock.record).toHaveBeenCalledWith('bot-1', 'spam');
    expect(showToast).toHaveBeenCalledWith('Report submitted: spam');
    expect(onClose).toHaveBeenCalledOnce();
  });
});

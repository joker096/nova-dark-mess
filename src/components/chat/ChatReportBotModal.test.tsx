/// <reference types="vitest/globals" />
/// <reference types="@testing-library/jest-dom" />

import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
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

import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { ChatReportBotModal } from './ChatReportBotModal';
import { clearBotReports, listBotReports } from '../../lib/bots/reports';

vi.mock('../../context/LanguageContext', () => ({
  useLanguage: () => ({ t: (key: string) => key }),
}));

vi.mock('../../lib/ui/useFocusTrap', () => ({
  useFocusTrap: () => ({ current: null }),
}));

describe('ChatReportBotModal', () => {
  beforeEach(() => {
    clearBotReports();
    vi.clearAllMocks();
  });

  it('explains that reports stay local and records no message content', () => {
    const showToast = vi.fn();
    const onClose = vi.fn();
    render(
      <ChatReportBotModal
        isOpen
        botId="movie_catalog"
        onClose={onClose}
        showToast={showToast}
      />,
    );

    expect(screen.getByTestId('report-bot-dialog').className).toContain('nova-report-bot-dialog');
    expect(screen.getByTestId('report-bot-dialog').className).toContain('rounded-t-[14px]');
    expect(screen.getByTestId('report-bot-dialog').className).toContain('max-h-[min(82dvh,560px)]');
    expect(screen.getByRole('button', { name: 'chat.botReportReasonSpam' }).className).toContain('nova-report-bot-reason');
    expect(screen.getByRole('button', { name: 'chat.botReportReasonSpam' }).className).toContain('min-h-11');
    expect(screen.getByTestId('report-bot-close').className).toContain('nova-report-bot-close');
    expect(screen.getByTestId('report-bot-cancel').className).toContain('nova-report-bot-cancel');
    expect(screen.getByText('chat.reportBotDesc')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'chat.botReportReasonSpam' }));

    expect(listBotReports()).toEqual([
      expect.objectContaining({
        botId: 'movie_catalog',
        reason: 'spam',
        createdAt: expect.any(Number),
      }),
    ]);
    expect(localStorage.getItem('nova_bot_reports_v1')).not.toContain('message');
    expect(showToast).toHaveBeenCalledWith(
      'chat.reportSavedLocallychat.botReportReasonSpam',
    );
    expect(onClose).toHaveBeenCalledOnce();
  });
  it('reports when local storage refuses to save the report', () => {
    const showToast = vi.fn();
    const setItem = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('quota');
    });

    try {
      render(
        <ChatReportBotModal
          isOpen
          botId="movie_catalog"
          onClose={vi.fn()}
          showToast={showToast}
        />,
      );
      fireEvent.click(screen.getByRole('button', { name: 'chat.botReportReasonSpam' }));

      expect(listBotReports()).toEqual([]);
      expect(showToast).toHaveBeenCalledWith('chat.reportSaveFailed');
    } finally {
      setItem.mockRestore();
    }
  });

});

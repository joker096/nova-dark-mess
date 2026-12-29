import React from 'react';
import { X } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { useFocusTrap } from '../../lib/ui/useFocusTrap';
import { BOT_REPORT_REASONS, recordBotReport, type BotReportReason } from '../../lib/bots/reports';

const REASON_LABEL_KEYS: Record<BotReportReason, string> = {
  spam: 'chat.botReportReasonSpam',
  abuse: 'chat.botReportReasonAbuse',
  malware: 'chat.botReportReasonMalware',
  copyright: 'chat.botReportReasonCopyright',
  other: 'chat.botReportReasonOther',
};

interface ChatReportBotModalProps {
  isOpen: boolean;
  botId?: string;
  onClose: () => void;
  showToast: (message: string) => void;
}

export const ChatReportBotModal: React.FC<ChatReportBotModalProps> = ({
  isOpen,
  botId,
  onClose,
  showToast,
}) => {
  const { t } = useLanguage();
  const dialogRef = useFocusTrap<HTMLDivElement>(isOpen, onClose);

  if (!isOpen) return null;

  return (
    <div
      onClick={(e) => e.stopPropagation()}
      className="fixed inset-0 z-[90] flex items-end justify-center bg-black/65 p-0 backdrop-blur-[2px] animate-in fade-in motion-reduce:animate-none sm:items-center sm:p-4"
    >
      <div
        ref={dialogRef}
        role="dialog"
        data-testid="report-bot-dialog"
        aria-modal="true"
        aria-labelledby="chat-report-bot-title"
        tabIndex={-1}
        className="nova-report-bot-dialog flex max-h-[min(82dvh,560px)] w-full max-w-md flex-col overflow-hidden rounded-t-[14px] border border-[var(--nova-border-subtle)] bg-[var(--nova-surface)] shadow-2xl sm:max-h-[min(80vh,560px)] sm:rounded-[14px]"
      >
        <div className="nova-report-bot-header flex shrink-0 items-center justify-between gap-3 border-b border-[var(--nova-border-subtle)] px-3 py-2.5">
          <h3 id="chat-report-bot-title" className="font-bold text-sm text-[var(--nova-text-primary)]">{t('chat.reportBot', { defaultValue: 'Report bot' })}</h3>
          <button
            data-testid="report-bot-close"
            onClick={onClose}
            className="nova-report-bot-close h-11 w-11 min-h-11 min-w-11 rounded-full bg-[var(--nova-overlay-weak)] hover:bg-[var(--nova-overlay-medium)] flex items-center justify-center text-[var(--nova-text-secondary)] hover:text-[var(--nova-text-primary)] transition cursor-pointer"
            aria-label={t('common.close')}
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="nova-report-bot-content min-h-0 space-y-3 overflow-y-auto overscroll-contain px-3 pb-[calc(12px+env(safe-area-inset-bottom))] pt-3 sm:p-4">
          <p className="text-[13px] text-[var(--nova-text-secondary)]">
            {t('chat.reportBotDesc', { defaultValue: 'Reports are stored only on this device. Nova does not send them to a moderation team, and no one will review them.' })}
          </p>
          <div className="space-y-2">
            {BOT_REPORT_REASONS.map((reason: BotReportReason) => (
              <button
                key={reason}
                type="button"
                onClick={() => {
                  const saved = botId ? recordBotReport(botId, reason) : false;
                  if (saved) {
                    const reasonLabel = t(REASON_LABEL_KEYS[reason], { defaultValue: reason });
                    showToast(
                      `${t('chat.reportSavedLocally', { defaultValue: 'Saved only on this device: ' })}${reasonLabel}`,
                    );
                  } else {
                    showToast(
                      t('chat.reportSaveFailed', {
                        defaultValue: 'Could not save this report on this device. Nothing was sent.',
                      }),
                    );
                  }
                  onClose();
                }}
                className="nova-report-bot-reason min-h-11 w-full rounded-lg border border-[var(--nova-border-subtle)] bg-[var(--nova-overlay-weak)] px-3 py-2 text-left text-[12px] font-medium text-[var(--nova-text-secondary)] transition-colors hover:bg-[var(--nova-overlay-medium)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--nova-accent-color,#881337)] motion-reduce:transition-none cursor-pointer"
              >
                {t(REASON_LABEL_KEYS[reason], { defaultValue: reason })}
              </button>
            ))}
          </div>
          <div className="nova-report-bot-actions flex gap-2">
            <button
              type="button"
              data-testid="report-bot-cancel"
              onClick={onClose}
              className="nova-report-bot-cancel min-h-11 flex-1 rounded-lg border border-[var(--nova-border-subtle)] bg-[var(--nova-overlay-weak)] px-3 py-2 text-[12px] font-medium text-[var(--nova-text-secondary)] transition-colors hover:bg-[var(--fixed-white-10)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--nova-accent-color,#881337)] motion-reduce:transition-none cursor-pointer"
            >
              {t('common.cancel')}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

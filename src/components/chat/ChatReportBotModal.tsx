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
      className="fixed inset-0 z-[90] bg-black/80 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in"
    >
      <div
        ref={dialogRef}
        role="dialog"
        data-testid="report-bot-dialog"
        aria-modal="true"
        aria-labelledby="chat-report-bot-title"
        tabIndex={-1}
        className="nova-report-bot-dialog bg-[var(--nova-surface)] border border-[var(--nova-border-subtle)] rounded-3xl w-full max-w-md shadow-2xl flex flex-col overflow-hidden"
      >
        <div className="nova-report-bot-header flex items-center justify-between p-4 border-b border-[var(--nova-border-subtle)] shrink-0">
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
        <div className="nova-report-bot-content p-4 space-y-4">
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
                className="nova-report-bot-reason w-full py-2 rounded-lg bg-[var(--nova-overlay-weak)] border border-[var(--nova-border-subtle)] text-[12px] font-medium text-[var(--nova-text-secondary)] hover:bg-[var(--nova-overlay-medium)] transition cursor-pointer"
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
              className="nova-report-bot-cancel flex-1 py-2 rounded-xl bg-[var(--nova-overlay-weak)] border border-[var(--nova-border-subtle)] text-[12px] font-medium text-[var(--nova-text-secondary)] hover:bg-[var(--fixed-white-10)] transition cursor-pointer"
            >
              {t('common.cancel')}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

import React, { useState } from 'react';
import { Clock, Calendar, X, Check, Send } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useFocusTrap } from '../lib/ui/useFocusTrap';

interface ScheduleMessageModalProps {
  isOpen: boolean;
  messageText: string;
  onSchedule: (date: Date, formattedTime: string) => void;
  onClose: () => void;
}

export const ScheduleMessageModal: React.FC<ScheduleMessageModalProps> = ({
  isOpen,
  messageText,
  onSchedule,
  onClose,
}) => {
  const { t } = useLanguage();
  const dialogRef = useFocusTrap<HTMLDivElement>(isOpen, onClose);
  const [selectedPreset, setSelectedPreset] = useState<'5s' | '15m' | 'tonight' | 'tomorrow' | 'custom'>('5s');
  
  // Custom time inputs
  const now = new Date();
  const defaultDateStr = now.toISOString().split('T')[0];
  const defaultTimeStr = `${String((now.getHours() + 1) % 24).padStart(2, '0')}:00`;

  const [customDate, setCustomDate] = useState(defaultDateStr);
  const [customTime, setCustomTime] = useState(defaultTimeStr);

  const tonightPresetDate = new Date(now);
  tonightPresetDate.setHours(21, 0, 0, 0);
  const tonightPresetLabel =
    tonightPresetDate.getTime() <= now.getTime() ? t('common.tomorrow') : t('common.today');

  if (!isOpen) return null;

  const handleConfirmSchedule = () => {
    let targetDate: Date;
    let formattedLabel: string;

    if (selectedPreset === '5s') {
      targetDate = new Date(Date.now() + 5000);
      formattedLabel = t('schedule.inFiveSeconds');
    } else if (selectedPreset === '15m') {
      targetDate = new Date(Date.now() + 15 * 60 * 1000);
      formattedLabel = t('schedule.inFifteenMinutes');
    } else if (selectedPreset === 'tonight') {
      targetDate = new Date();
      targetDate.setHours(21, 0, 0, 0);
      if (targetDate.getTime() <= Date.now()) {
        targetDate.setDate(targetDate.getDate() + 1);
      }
      formattedLabel = `${targetDate.toDateString() === new Date().toDateString() ? t('common.today') : t('common.tomorrow')} · 21:00`;
    } else if (selectedPreset === 'tomorrow') {
      targetDate = new Date();
      targetDate.setDate(targetDate.getDate() + 1);
      targetDate.setHours(9, 0, 0, 0);
      formattedLabel = `${t('common.tomorrow')} · 09:00`;
    } else {
      const [year, month, day] = customDate.split('-').map(Number);
      const [hours, minutes] = customTime.split(':').map(Number);
      targetDate = new Date(year, month - 1, day, hours, minutes);
      formattedLabel = `${customDate} · ${customTime}`;
    }

    onSchedule(targetDate, formattedLabel);
    onClose();
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 bg-black/65 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-0 pt-[var(--nova-safe-top)] pb-[var(--nova-safe-bottom)] sm:p-3 sm:pt-[max(0.75rem,var(--nova-safe-top))] sm:pb-[max(0.75rem,var(--nova-safe-bottom))] animate-in fade-in duration-150 motion-reduce:animate-none"
    >
      <div
        ref={dialogRef}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="schedule-message-title"
        className="nova-schedule-dialog bg-[var(--nova-surface)] border border-[var(--nova-border-color)] rounded-t-[14px] rounded-b-none sm:rounded-[14px] w-full max-w-sm max-h-[calc(100dvh-var(--nova-safe-top)-var(--nova-safe-bottom))] overflow-y-auto overscroll-contain p-4 text-[var(--nova-text-primary)] shadow-xl space-y-4 animate-in slide-in-from-bottom-3 fade-in duration-180 motion-reduce:animate-none"
      >
        {/* Header */}
        <div className="nova-schedule-header flex items-center justify-between border-b border-[var(--nova-border-color)] pb-3">
          <div className="flex items-center gap-2">
            <div className="nova-schedule-title-icon w-8 h-8 rounded-full bg-[var(--nova-accent-color)]/20 flex items-center justify-center text-[var(--nova-accent-color)]">
              <Clock className="w-4 h-4" />
            </div>
            <div>
              <h3 id="schedule-message-title" className="font-bold text-sm text-[var(--nova-text-primary)] leading-tight">
                {t('chat.scheduleMessage')}
              </h3>
             </div>
          </div>

          <button
            onClick={onClose}
            className="nova-schedule-close min-h-11 min-w-11 rounded-[8px] bg-[var(--nova-overlay-weak)] hover:bg-[var(--nova-overlay-medium)] flex items-center justify-center text-[var(--nova-text-secondary)]/70 hover:text-[var(--nova-text-primary)] transition-colors duration-150 motion-reduce:transition-none cursor-pointer"
            aria-label={t('common.close')}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Message preview snippet */}
        <div className="nova-schedule-preview bg-[var(--nova-surface-high)] border border-[var(--nova-border-color)] rounded-[10px] p-3">
          <span className="text-[10px] font-semibold text-[var(--nova-accent-color)] uppercase tracking-wider block mb-1">
            {t('wallpaper.preview')}
          </span>
          <p className="text-xs text-[var(--nova-text-primary)]/90 italic truncate">
            "{messageText || t('chat.voiceMessage')}"
          </p>
        </div>

        {/* Quick Presets */}
        <div className="space-y-1.5">
          <label className="text-[11px] font-semibold text-[var(--nova-text-muted)] px-1">
            {t('schedule.futureTime')}
          </label>

          <div className="nova-schedule-preset-grid grid grid-cols-2 gap-2">
            {/* 5 Seconds (Quick Demo) */}
            <button
              type="button"
              onClick={() => setSelectedPreset('5s')}
              className={`nova-schedule-preset min-h-11 p-2.5 rounded-[8px] border text-left transition-colors duration-150 motion-reduce:transition-none cursor-pointer ${
                selectedPreset === '5s'
                  ? 'border-[var(--nova-accent-color)] bg-[var(--nova-accent-color)]/15 text-[var(--nova-text-primary)] shadow-sm'
                  : 'border-[var(--nova-border-color)] bg-[var(--nova-surface-high)] text-[var(--nova-text-secondary)]/70 hover:text-[var(--nova-text-primary)] hover:border-[var(--nova-border-color)]/40'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold">{t('schedule.inFiveSeconds')}</span>
              </div>
             </button>

            {/* 15 Minutes */}
            <button
              type="button"
              onClick={() => setSelectedPreset('15m')}
              className={`nova-schedule-preset min-h-11 p-2.5 rounded-[8px] border text-left transition-colors duration-150 motion-reduce:transition-none cursor-pointer ${
                selectedPreset === '15m'
                  ? 'border-[var(--nova-accent-color)] bg-[var(--nova-accent-color)]/15 text-[var(--nova-text-primary)] shadow-sm'
                  : 'border-[var(--nova-border-color)] bg-[var(--nova-surface-high)] text-[var(--nova-text-secondary)]/70 hover:text-[var(--nova-text-primary)] hover:border-[var(--nova-border-color)]/40'
              }`}
            >
              <span className="text-xs font-semibold block">{t('schedule.inFifteenMinutes')}</span>
            </button>

            {/* Tonight at 21:00 */}
            <button
              type="button"
              onClick={() => setSelectedPreset('tonight')}
              className={`nova-schedule-preset min-h-11 p-2.5 rounded-[8px] border text-left transition-colors duration-150 motion-reduce:transition-none cursor-pointer ${
                selectedPreset === 'tonight'
                  ? 'border-[var(--nova-accent-color)] bg-[var(--nova-accent-color)]/15 text-[var(--nova-text-primary)] shadow-sm'
                  : 'border-[var(--nova-border-color)] bg-[var(--nova-surface-high)] text-[var(--nova-text-secondary)]/70 hover:text-[var(--nova-text-primary)] hover:border-[var(--nova-border-color)]/40'
              }`}
            >
              <span className="text-xs font-semibold block">{tonightPresetLabel} · 21:00</span>
            </button>

            {/* Tomorrow at 09:00 */}
            <button
              type="button"
              onClick={() => setSelectedPreset('tomorrow')}
              className={`nova-schedule-preset min-h-11 p-2.5 rounded-[8px] border text-left transition-colors duration-150 motion-reduce:transition-none cursor-pointer ${
                selectedPreset === 'tomorrow'
                  ? 'border-[var(--nova-accent-color)] bg-[var(--nova-accent-color)]/15 text-[var(--nova-text-primary)] shadow-sm'
                  : 'border-[var(--nova-border-color)] bg-[var(--nova-surface-high)] text-[var(--nova-text-secondary)]/70 hover:text-[var(--nova-text-primary)] hover:border-[var(--nova-border-color)]/40'
              }`}
            >
              <span className="text-xs font-semibold block">{t('common.tomorrow')} · 09:00</span>
            </button>
          </div>
        </div>

        {/* Custom Date & Time Toggle */}
        <div className="pt-1">
          <button
            type="button"
            onClick={() => setSelectedPreset('custom')}
            className={`nova-schedule-custom-trigger w-full min-h-11 p-2.5 rounded-[8px] border text-left transition-colors duration-150 motion-reduce:transition-none cursor-pointer flex items-center justify-between ${
              selectedPreset === 'custom'
                ? 'border-[var(--nova-accent-color)] bg-[var(--nova-accent-color)]/15 text-[var(--nova-text-primary)]'
                : 'border-[var(--nova-border-color)] bg-[var(--nova-surface-high)] text-[var(--nova-text-secondary)]/70 hover:text-[var(--nova-text-primary)]'
            }`}
          >
            <div className="flex items-center gap-2">
              <Calendar className="w-4 h-4 text-[var(--nova-accent-color)]" />
              <span className="text-xs font-semibold">{t('wallpaper.custom')} · {t('schedule.time')}</span>
            </div>
            {selectedPreset === 'custom' && (
              <Check className="w-4 h-4 text-[var(--nova-accent-color)]" />
            )}
          </button>

          {selectedPreset === 'custom' && (
            <div
              data-testid="schedule-custom-panel"
              className="nova-schedule-custom-panel grid grid-cols-2 gap-2 mt-2 p-2 bg-[var(--nova-surface-high)] rounded-[10px] border border-[var(--nova-border-color)] animate-in fade-in motion-reduce:animate-none"
            >
              <div>
                <label htmlFor="schedule-message-date" id="schedule-message-date-label" className="text-[10px] text-[var(--nova-text-muted)] block mb-1">{t('schedule.date')}</label>
                <input
                  id="schedule-message-date"
                  type="date"
                  value={customDate}
                  onChange={(e) => setCustomDate(e.target.value)}
                  className="nova-schedule-custom-input w-full min-h-11 bg-[var(--nova-surface-high)] border border-[var(--nova-border-color)] rounded-[8px] px-2 py-2 text-xs text-[var(--nova-text-primary)] focus:outline-none focus:border-[var(--nova-accent-color)]"
                />
              </div>
              <div>
                <label htmlFor="schedule-message-time" id="schedule-message-time-label" className="text-[10px] text-[var(--nova-text-muted)] block mb-1">{t('schedule.time')}</label>
                <input
                  id="schedule-message-time"
                  type="time"
                  value={customTime}
                  onChange={(e) => setCustomTime(e.target.value)}
                  className="nova-schedule-custom-input w-full min-h-11 bg-[var(--nova-surface-high)] border border-[var(--nova-border-color)] rounded-[8px] px-2 py-2 text-xs text-[var(--nova-text-primary)] focus:outline-none focus:border-[var(--nova-accent-color)]"
                />
              </div>
            </div>
          )}
        </div>

        {/* Confirm Actions */}
        <div className="nova-schedule-actions pt-2 flex items-center gap-2">
          <button
            type="button"
            onClick={handleConfirmSchedule}
            className="nova-schedule-action flex-1 min-h-11 px-3 py-2 rounded-[8px] bg-[var(--nova-accent-color)] hover:bg-[var(--nova-accent-color, ff5d2b)] text-[var(--fixed-white-100)] font-semibold text-xs transition-all duration-150 motion-reduce:transition-none cursor-pointer shadow-md shadow-[var(--nova-accent-color)]/20 flex items-center justify-center gap-1.5 active:scale-95 motion-reduce:active:scale-100"
          >
            <Send className="w-3.5 h-3.5" />
            <span>{t('chat.scheduleMessage')}</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="nova-schedule-action min-h-11 px-4 py-2 rounded-[8px] bg-[var(--nova-overlay-weak)] hover:bg-[var(--nova-overlay-medium)] text-[var(--nova-text-secondary)]/70 hover:text-[var(--nova-text-primary)] font-semibold text-xs transition-colors duration-150 motion-reduce:transition-none cursor-pointer"
          >
            {t('common.cancel')}
          </button>
        </div>
      </div>
    </div>
  );
};

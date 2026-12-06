import React from 'react';
import { IconX as X, IconClock as Clock, IconRotate as Rotate } from '@tabler/icons-react';
import type { TFunction } from 'i18next';
import type { ScheduledMessageItem } from '../../../types/messenger';

interface ScheduledMessagesBannerProps {
  scheduledMessages: ScheduledMessageItem[];
  onSendNow: () => void;
  onCancel: () => void;
  t: TFunction<'translation', undefined>;
}

export const ScheduledMessagesBanner: React.FC<ScheduledMessagesBannerProps> = ({
  scheduledMessages,
  onSendNow,
  onCancel,
  t,
}) => {
  if (scheduledMessages.length === 0) return null;

  const firstItem = scheduledMessages[0];

  return (
    <div className="px-4 py-1.5 bg-[var(--nova-surface-raised)]/95 backdrop-blur-md border-t border-[var(--nova-accent-color,#ff4e18)]/30 flex items-center justify-between text-xs z-20 animate-in fade-in slide-in-from-bottom-1">
      <div className="flex items-center gap-2 truncate">
        <Clock className="w-3.5 h-3.5 text-[var(--nova-accent-color,#ff4e18)] shrink-0 animate-pulse" />
        <span className="text-[var(--nova-text-secondary)] truncate nova-caption">
          <strong className="text-[var(--nova-accent-color,#ff4e18)] font-semibold">
            {scheduledMessages.length}
          </strong>{' '}
          {t('chat.scheduled', { count: scheduledMessages.length })} (
          {firstItem.formattedTime}
          {firstItem.repeat && firstItem.repeat !== 'none' && (
            <>
              {' '}
              <Rotate className="w-3 h-3 inline-block text-[var(--nova-accent-color,#ff4e18)] animate-spin" />
              {t('schedule.repeat.' + firstItem.repeat, { defaultValue: firstItem.repeat })}
            </>
          )}
          )
        </span>
      </div>

      <div className="flex items-center gap-2.5">
        <button
          onClick={onSendNow}
          className="nova-caption text-[var(--nova-accent-color,#ff4e18)] hover:text-[var(--nova-accent-text)] font-semibold hover:underline cursor-pointer"
        >
          {t('chat.sendNow')}
        </button>
        <button
          onClick={onCancel}
          className="text-[var(--nova-text-muted)] hover:text-[var(--nova-text-primary)] p-0.5 cursor-pointer text-xs"
          title={t('common.cancel')}
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
};
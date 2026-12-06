import React from 'react';
import { MessageBubble } from './MessageBubble';
import { Typography } from '../../lib/ui';
import type { TFunction } from 'i18next';

interface MessageListProps {
  selectedContact: any;
  selectedContactRateLimited: boolean;
  onUnblockRateLimit: () => void;
  t: TFunction<'translation', undefined>;
}

export const MessageList: React.FC<MessageListProps> = ({
  selectedContact,
  selectedContactRateLimited,
  onUnblockRateLimit,
  t,
}) => {
  if (!selectedContact) return null;

  return (
    <div className="flex-1 space-y-2 overflow-y-auto p-3">
      {selectedContact.messages.map((message: any) => (
        <MessageBubble key={message.id} message={message} fromMe={message.fromMe} t={t} />
      ))}
      {selectedContactRateLimited && (
        <Typography.Label className="flex items-center justify-between gap-2 border-t border-amber-300/30 bg-amber-300/10 px-3 py-2 text-amber-200">
          <span>
            {t(
              'anonymous.senderRateLimitedNotice',
              'Incoming messages from this contact are paused: they exceeded the spam limit.',
            )}
          </span>
          <Typography.Label
            as="button"
            onClick={onUnblockRateLimit}
            className="shrink-0 rounded-lg border border-amber-300/40 px-2 py-1 hover:bg-amber-300/10"
          >
            {t('anonymous.rateLimitUnblock', 'Resume messages')}
          </Typography.Label>
        </Typography.Label>
      )}
    </div>
  );
};
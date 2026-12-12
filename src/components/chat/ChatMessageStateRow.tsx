import React from 'react';
import type { ChatMessage } from '../../types/messenger';

interface ChatMessageStateRowProps {
  message: Pick<ChatMessage, 'id' | 'system' | 'deleted' | 'text' | 'time' | 'senderId'>;
  isDeleting: boolean;
  deletedLabel: string;
}

export const ChatMessageStateRow: React.FC<ChatMessageStateRowProps> = ({
  message,
  isDeleting,
  deletedLabel,
}) => {
  const isMine = message.senderId === 'me';

  if (message.system) {
    return (
      <div
        id={`msg-${message.id}`}
        data-testid="system-message"
        className={`flex justify-center my-1 ${isDeleting ? 'msg-deleting' : ''}`}
      >
        <span className="px-2.5 py-1 rounded-full bg-[var(--nova-overlay-weak)] border border-[var(--nova-border-subtle)] text-[11px] text-[var(--nova-text-muted)] text-center max-w-[85%]">
          {message.text}
        </span>
      </div>
    );
  }

  if (message.deleted) {
    return (
      <div
        id={`msg-${message.id}`}
        className={`flex flex-col relative transition-all duration-300 ${
          isMine ? 'items-end' : 'items-start'
        } ${isDeleting ? 'msg-deleting' : ''}`}
      >
        <div className="px-3.5 py-2 rounded-2xl bg-[var(--nova-overlay-weak)] border border-[var(--nova-border-subtle)] text-[var(--nova-text-muted)] italic text-[13px] max-w-[80%]">
          {deletedLabel}
          <span className="ml-2 text-[11px] not-italic text-[var(--nova-text-muted)]">{message.time}</span>
        </div>
      </div>
    );
  }

  return null;
};

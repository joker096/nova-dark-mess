import React from 'react';
import { IconPaperclip as Paperclip } from '@tabler/icons-react';
import { Typography } from '@/lib/ui';
import { LazyMedia } from '@/components/LazyMedia';
import { GiftBubble } from '../chat/GiftBubble';
import { sanitizeDownloadMime } from '@/lib/security/safeUrl';
import type { TFunction } from 'i18next';

interface MessageBubbleProps {
  message: any;
  fromMe: boolean;
  t: TFunction<'translation', undefined>;
}

export const MessageBubble: React.FC<MessageBubbleProps> = ({
  message,
  fromMe,
  t,
}) => {
  return (
    <div
      className={`max-w-[85%] rounded-2xl px-3 py-2 text-sm ${
        fromMe
          ? 'ml-auto bg-[var(--nova-accent-color)] text-white'
          : 'mr-auto bg-white/10 text-white/90'
      }`}
    >
      {message.file ? (
        <a
          href={`data:${sanitizeDownloadMime(message.file.mime)};base64,${message.file.data}`}
          download={message.file.name}
          className="flex items-center gap-2 break-all underline decoration-white/40"
        >
          <Paperclip className="h-4 w-4 shrink-0" />
          <span>{message.file.name}</span>
          <Typography.Caption className="shrink-0 opacity-70">
            {Math.max(1, Math.ceil(message.file.size / 1024))} KB
          </Typography.Caption>
        </a>
      ) : message.gift ? (
        <GiftBubble
          gift={message.gift}
          isMine={fromMe}
          busy={false}
          onOpen={() => {}}
        />
      ) : (
        <p className="whitespace-pre-wrap break-words">{message.body}</p>
      )}
      <Typography.Caption className="mt-1 text-right opacity-60">
        {new Date(message.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
        {message.status === 'error' ? ' · error' : ''}
      </Typography.Caption>
    </div>
  );
};
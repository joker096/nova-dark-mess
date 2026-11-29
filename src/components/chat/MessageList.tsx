import React from 'react';


import { useLanguage } from '../../context/LanguageContext';


import type { BotManifest } from '../../lib/bots/types';























import { movieCatalogBotManifest } from '../../../examples/bots/movie-catalog/manifest';
import { novafatherManifest } from '../../../examples/bots/novafather/manifest';
import { echoBotManifest } from '../../../examples/bots/echo/manifest';

const _AVAILABLE_BUILTIN_BOTS: BotManifest[] = [
  movieCatalogBotManifest,
  novafatherManifest,
  echoBotManifest,
];


interface MessageListProps {
  messages: any[];
  activeThreadRootId: string | null;
  onOpenThread: (messageId: string) => void;
  onCloseThread: () => void;
  searchQuery: string;
  highlightMatch: (text: string, query: string) => React.ReactNode;
  getThreadMessages: (messages: any[], rootId: string) => any[];
  mediaLightbox: any;
  setMediaLightbox: (value: any) => void;
}

export const MessageList: React.FC<MessageListProps> = ({
  messages,
  activeThreadRootId: _activeThreadRootId,
  onOpenThread: _onOpenThread,
  onCloseThread: _onCloseThread,
  searchQuery,
  highlightMatch,
  getThreadMessages: _getThreadMessages,
  mediaLightbox: _mediaLightbox,
  setMediaLightbox: _setMediaLightbox,
}) => {
  const { t: _t } = useLanguage();

  // Message list rendering logic would go here
  return (
    <div className="flex-1 overflow-y-auto p-4 space-y-3">
      {messages.map((message) => (
        <div key={message.id} className="max-w-[75%]">
          <div className="text-sm text-[var(--nova-text-primary)]">
            {highlightMatch(message.text || '', searchQuery)}
          </div>
        </div>
      ))}
    </div>
  );
};

export default MessageList;

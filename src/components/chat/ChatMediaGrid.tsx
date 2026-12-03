import React from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { LazyMedia } from '../../components/LazyMedia';
import { isVideoMediaUrl } from '../../components/ChatScreen';

interface ChatMediaGridProps {
  urls: string[];
  onOpenLightbox: (urls: string[], index: number) => void;
  className?: string;
  /** Message ID prefix for test IDs (e.g., "m2") */
  msgId?: string;
}

export const ChatMediaGrid: React.FC<ChatMediaGridProps> = ({
  urls,
  onOpenLightbox,
  className = '',
  msgId,
}) => {
  const { t } = useLanguage();
  if (!urls?.length) return null;

  const _columns = urls.length === 1 ? 1 : urls.length === 2 ? 2 : urls.length === 4 ? 2 : 3;

  return (
    <div
      className={`nova-media-grid ${className}`}
      role="list"
      aria-label={t('chat.mediaGrid', 'Message media')}
    >
      {urls.map((url, index) => {
        const isVideo = isVideoMediaUrl(url);
        const testId = msgId ? `chat-media-${msgId}-${index}` : `chat-media-${index}`;
        return (
          <button
            key={`${url}-${index}`}
            type="button"
            onClick={() => onOpenLightbox(urls, index)}
            onPointerDown={(e) => e.stopPropagation()}
            className="relative group overflow-hidden rounded-xl bg-[var(--nova-overlay-medium)] border border-[var(--nova-border-subtle)] shadow-sm hover:shadow-md transition-all duration-200"
            aria-label={`Open media ${index + 1}`}
            data-testid={testId}
          >
            <div className="h-full w-full object-cover">
              {isVideo ? (
                <>
                  <video
                    src={url}
                    muted
                    preload="metadata"
                    className="h-full w-full object-cover"
                  />
                  <div className="absolute inset-0 bg-black/30 group-hover:bg-black/40 transition-colors flex items-center justify-center">
                    <svg className="h-7 w-7 text-white drop-shadow-[0_2px_4px_rgba(0,0,0,0.6)]" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                      <path d="M8 5v14l11-7z" />
                    </svg>
                  </div>
                  <span className="absolute bottom-2 right-2 z-10 flex items-center gap-1 px-2 py-0.5 rounded-full bg-black/60 backdrop-blur-sm border border-white/10 nova-caption text-white font-medium">
                    <svg className="w-3 h-3 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 5v14l11-7z"></path></svg>
                  </span>
                </>
              ) : (
                <LazyMedia
                  src={url}
                  alt=""
                  className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                />
              )}
            </div>
          </button>
        );
      })}
    </div>
  );
};

export default ChatMediaGrid;
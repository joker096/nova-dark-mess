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
            className="nova-media-grid-item relative group"
            aria-label={`Open media ${index + 1}`}
            data-testid={testId}
          >
            {isVideo ? (
              <>
                <video
                  src={url}
                  muted
                  preload="metadata"
                  className="h-full w-full object-cover"
                />
                <span className="absolute inset-0 flex items-center justify-center bg-black/20 text-[var(--nova-text-primary)]">
                  <svg className="h-7 w-7 drop-shadow" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                    <path d="M8 5v14l11-7z" />
                  </svg>
                </span>
              </>
            ) : (
              <LazyMedia
                src={url}
                alt=""
                className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
              />
            )}
          </button>
        );
      })}
    </div>
  );
};

export default ChatMediaGrid;
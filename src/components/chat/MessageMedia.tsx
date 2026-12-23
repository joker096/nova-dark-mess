import { Video } from 'lucide-react';
import { LazyMedia } from '../LazyMedia';
import { isVideoMediaUrl } from './constants';

interface MessageMediaProps {
  messageId: string;
  urls?: readonly string[];
  onOpen: (urls: readonly string[], index: number) => void;
}

/** Lazy image/video thumbnails attached to a chat message. */
export function MessageMedia({ messageId, urls, onOpen }: MessageMediaProps) {
  if (!urls?.length) return null;

  return (
    <div className="grid grid-cols-2 gap-2 mb-2.5">
      {urls.map((url, index) => {
        const isVideo = isVideoMediaUrl(url);
        return (
          <button
            key={`${messageId}-${index}`}
            type="button"
            data-testid={`chat-media-${messageId}-${index}`}
            aria-label={`Open media ${index + 1}`}
            onPointerDown={(event) => event.stopPropagation()}
            onClick={(event) => {
              event.stopPropagation();
              onOpen(urls, index);
            }}
            className="relative h-36 overflow-hidden rounded-[16px] border border-[var(--nova-border-subtle)] bg-[var(--nova-surface-high)] p-0 text-left cursor-zoom-in"
          >
            {isVideo ? (
              <>
                <video src={url} muted preload="metadata" className="h-full w-full object-cover" />
                <span className="absolute inset-0 flex items-center justify-center bg-black/20 text-[var(--nova-text-primary)]">
                  <Video className="h-7 w-7 drop-shadow" />
                </span>
              </>
            ) : (
              <LazyMedia
                src={url}
                alt=""
                className="h-full w-full object-cover transition duration-300 motion-reduce:transition-none hover:scale-105 motion-reduce:hover:scale-100"
              />
            )}
          </button>
        );
      })}
    </div>
  );
}

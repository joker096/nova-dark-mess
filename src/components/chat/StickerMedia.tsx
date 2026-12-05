import React from 'react';
import { StickerData } from '../../types/messenger';
import { LazyMedia } from '../LazyMedia';

export function isVideoStickerSource(url?: string): boolean {
  if (!url) return false;
  if (url.startsWith('data:video/')) return true;
  return /\.(mp4|webm|mov|ogv)(?:[?#].*)?$/i.test(url);
}

interface StickerMediaProps {
  sticker: StickerData;
  className?: string;
  emojiClassName?: string;
}

/**
 * Renders a sticker from an animated/video source when available, falling back
 * to the static image and then to the emoji. Video stickers are always muted
 * and looped so they behave like a regular sticker in the picker and bubbles.
 */
export const StickerMedia: React.FC<StickerMediaProps> = React.memo(({
  sticker,
  className = '',
  emojiClassName = '',
}) => {
  if (sticker.animationUrl && isVideoStickerSource(sticker.animationUrl)) {
    return (
      <div className={`relative overflow-hidden rounded-lg bg-black/20 border border-white/10 ${className}`}>
        <video
          src={sticker.animationUrl}
          autoPlay
          loop
          muted
          playsInline
          className="h-full w-full object-cover"
          aria-label={sticker.name}
          data-testid={`sticker-video-${sticker.id}`}
        />
        <span className="absolute top-1 right-1 z-10 flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-black/60 backdrop-blur-sm border border-white/10 nova-caption text-white font-medium">
          <svg className="w-2.5 h-2.5 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 5v14l11-7z"></path></svg>
        </span>
      </div>
    );
  }

  const source = sticker.animationUrl || sticker.imageUrl || sticker.thumbUrl;
  if (source) {
    return (
      <div className={`relative overflow-hidden rounded-lg bg-black/10 border border-white/10 ${className}`}>
        <LazyMedia
          src={source}
          alt={sticker.name}
          className="h-full w-full object-cover"
          draggable={false}
          data-testid={`sticker-image-${sticker.id}`}
          eager
        />
      </div>
    );
  }

  return (
    <span
      className={`relative rounded-lg bg-black/10 border border-white/10 p-2 flex items-center justify-center ${emojiClassName}`}
    >
      {sticker.emoji}
    </span>
  );
});

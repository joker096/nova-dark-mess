import React, { useState, useRef, useEffect } from 'react';
import { mediaCache } from '../lib/media/mediaCache';

export interface LazyMediaProps {
  src: string;
  alt?: string;
  className?: string;
  style?: React.CSSProperties;
  placeholder?: React.ReactNode;
  /** Force eager loading for above-the-fold / critical images. Defaults to false. */
  eager?: boolean;
  onError?: () => void;
  onClick?: (e: React.MouseEvent<HTMLImageElement>) => void;
  draggable?: boolean;
  'data-testid'?: string;
  imgRef?: React.RefObject<HTMLImageElement | null>;
}

/**
 * Loads media when its placeholder enters the viewport. Keeping a real
 * placeholder element mounted gives IntersectionObserver a stable target.
 * Failed or missing sources render the supplied fallback instead of a broken
 * browser image icon. Source changes reset the previous failure state.
 */
export function LazyMedia({
  src,
  alt,
  className,
  eager,
  placeholder,
  onError,
  onClick,
  draggable,
  'data-testid': dataTestid,
  imgRef,
  style,
}: LazyMediaProps) {
  const imageRef = useRef<HTMLImageElement>(null);
  const placeholderRef = useRef<HTMLDivElement>(null);
  const [visibleSrc, setVisibleSrc] = useState<string | null>(eager ? src : null);
  const [errorSrc, setErrorSrc] = useState<string | null>(null);

  const hasSource = Boolean(src && src.trim());
  const hasError = errorSrc === src;
  const isVisible = eager || visibleSrc === src;

  useEffect(() => {
    if (!hasSource || eager || isVisible || hasError) return;
    const target = placeholderRef.current;
    if (!target) return;

    if (typeof IntersectionObserver === 'undefined') {
      setVisibleSrc(src);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setVisibleSrc(src);
          observer.disconnect();
        }
      },
      { rootMargin: '200px' },
    );
    observer.observe(target);
    return () => observer.disconnect();
  }, [src, hasSource, eager, isVisible, hasError]);

  const renderPlaceholder = (observe: boolean) => (
    <div
      ref={observe ? placeholderRef : undefined}
      className={className}
      style={style}
      data-testid={dataTestid}
      role={alt ? 'img' : undefined}
      aria-label={alt}
      aria-hidden={alt ? undefined : true}
    >
      {placeholder}
    </div>
  );

  if (!hasSource || hasError) return renderPlaceholder(false);
  if (!isVisible) return renderPlaceholder(true);

  const cached = mediaCache.get(src);

  const handleLoad = async () => {
    if (cached || src.startsWith('data:')) return;
    const element = imageRef.current;
    if (!element?.complete) return;
    try {
      const response = await fetch(src);
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const blob = await response.blob();
      const bytes = new Uint8Array(await blob.arrayBuffer());
      mediaCache.set(src, bytes, blob.type);
    } catch {
      // Cache failures are non-fatal; the browser-rendered image remains usable.
    }
  };

  const handleError = () => {
    setErrorSrc(src);
    onError?.();
  };

  return (
    <img
      ref={(element) => {
        imageRef.current = element;
        if (imgRef && typeof imgRef === 'object') imgRef.current = element;
      }}
      src={src}
      alt={alt}
      style={style}
      className={className}
      loading={eager ? 'eager' : 'lazy'}
      decoding="async"
      onLoad={handleLoad}
      onError={handleError}
      onClick={onClick}
      draggable={draggable}
      data-testid={dataTestid}
    />
  );
}

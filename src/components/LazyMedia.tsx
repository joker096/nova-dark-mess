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
 * Loads media when its placeholder enters the viewport. Cache fills are
 * cancellable and never outlive the source that initiated them.
 */
export function LazyMedia({
  src,
  alt,
  className,
  style,
  eager,
  placeholder,
  onError,
  onClick,
  draggable,
  'data-testid': dataTestid,
  imgRef,
}: LazyMediaProps) {
  const imageRef = useRef<HTMLImageElement>(null);
  const placeholderRef = useRef<HTMLDivElement>(null);
  const [visibleSrc, setVisibleSrc] = useState<string | null>(eager ? src : null);
  const [errorSrc, setErrorSrc] = useState<string | null>(null);
  const [loadedMedia, setLoadedMedia] = useState<{ source: string; url: string } | null>(null);
  const [retryVersion, setRetryVersion] = useState(0);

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

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const retryWhenOnline = () => {
      setErrorSrc(null);
      setRetryVersion((version) => version + 1);
    };
    window.addEventListener('online', retryWhenOnline);
    return () => window.removeEventListener('online', retryWhenOnline);
  }, []);

  // Fetch remote media once, then render its Blob URL. Loading the original
  // URL in <img> and fetching it again in onLoad doubled network traffic.
  // A source-scoped controller prevents stale responses from winning after a
  // rapid source switch or unmount.
  useEffect(() => {
    if (!hasSource || !isVisible) return;
    if (src.startsWith('blob:') || src.startsWith('data:')) {
      setLoadedMedia({ source: src, url: src });
      return;
    }

    const controller = new AbortController();
    let ownedObjectUrl: string | null = null;
    let active = true;

    const load = async () => {
      try {
        const cached = mediaCache.get(src);
        let blob: Blob;
        if (cached) {
          const buffer = cached.data.buffer.slice(
            cached.data.byteOffset,
            cached.data.byteOffset + cached.data.byteLength,
          ) as ArrayBuffer;
          blob = new Blob([buffer], { type: cached.mime });
        } else {
          const response = await fetch(src, {
            signal: controller.signal,
            credentials: 'omit',
          });
          if (!response.ok) throw new Error(`HTTP ${response.status}`);
          blob = await response.blob();
          if (controller.signal.aborted || !active) return;
          const bytes = new Uint8Array(await blob.arrayBuffer());
          if (controller.signal.aborted || !active) return;
          mediaCache.set(
            src,
            bytes,
            blob.type || response.headers.get('content-type') || 'application/octet-stream',
          );
        }

        if (controller.signal.aborted || !active) return;
        ownedObjectUrl = URL.createObjectURL(blob);
        setLoadedMedia({ source: src, url: ownedObjectUrl });
      } catch {
        if (!controller.signal.aborted && active) {
          // Preserve the browser's normal image loading path when fetch is
          // blocked by CORS or a transient network error.
          setLoadedMedia({ source: src, url: src });
        }
      }
    };

    setLoadedMedia((current) => current?.source === src ? current : null);
    void load();
    return () => {
      active = false;
      controller.abort();
      if (ownedObjectUrl) URL.revokeObjectURL(ownedObjectUrl);
    };
  }, [src, hasSource, isVisible, retryVersion]);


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
  if (loadedMedia?.source !== src) return renderPlaceholder(false);


  const handleError = () => {
    // If the fetched Blob cannot be decoded (e.g. a proxy returned an HTML
    // error page with a 200 response), give the browser's native loader one
    // chance before showing the permanent fallback.
    if (loadedMedia.url !== src) {
      setLoadedMedia({ source: src, url: src });
      return;
    }
    setErrorSrc(src);
    onError?.();
  };

  return (
    <img
      ref={(element) => {
        imageRef.current = element;
        if (imgRef && typeof imgRef === 'object') imgRef.current = element;
      }}
      src={loadedMedia.url}
      alt={alt}
      style={style}
      className={className}
      loading={eager ? 'eager' : 'lazy'}
      decoding="async"
      onError={handleError}
      onClick={onClick}
      draggable={draggable}
      data-testid={dataTestid}
    />
  );
}

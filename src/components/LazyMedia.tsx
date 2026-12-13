import React, { useState, useRef, useEffect, useLayoutEffect } from 'react';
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
  const cacheAbortRef = useRef<AbortController | null>(null);
  const [visibleSrc, setVisibleSrc] = useState<string | null>(eager ? src : null);
  const [errorSrc, setErrorSrc] = useState<string | null>(null);
  const [cachedPreview, setCachedPreview] = useState<{ source: string; url: string } | null>(null);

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
    const controller = new AbortController();
    cacheAbortRef.current = controller;
    return () => {
      controller.abort();
      if (cacheAbortRef.current === controller) cacheAbortRef.current = null;
    };
  }, [src]);

  // Reuse cached bytes before asking the browser to fetch the original URL.
  // The object URL is scoped to this component/source and always revoked.
  useLayoutEffect(() => {
    if (!hasSource || !isVisible || src.startsWith('blob:') || src.startsWith('data:')) return;
    const cached = mediaCache.get(src);
    if (!cached) return;
    const buffer = cached.data.buffer.slice(
      cached.data.byteOffset,
      cached.data.byteOffset + cached.data.byteLength,
    ) as ArrayBuffer;
    const objectUrl = URL.createObjectURL(new Blob([buffer], { type: cached.mime }));
    setCachedPreview({ source: src, url: objectUrl });
    return () => URL.revokeObjectURL(objectUrl);
  }, [src, hasSource, isVisible]);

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

  const handleLoad = async () => {
    if (!/^https?:\\/\\//i.test(src) || mediaCache.has(src)) return;
    const controller = cacheAbortRef.current;
    const element = imageRef.current;
    if (!controller || controller.signal.aborted || !element?.complete || element.naturalWidth === 0) return;

    try {
      const response = await fetch(src, { signal: controller.signal, credentials: 'omit' });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const blob = await response.blob();
      const bytes = new Uint8Array(await blob.arrayBuffer());
      if (!controller.signal.aborted && imageRef.current === element) {
        mediaCache.set(src, bytes, blob.type || response.headers.get('content-type') || 'application/octet-stream');
      }
    } catch (error) {
      if (!(error instanceof DOMException && error.name === 'AbortError')) {
        // Cache failures are non-fatal; the browser-rendered image remains usable.
      }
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
      src={cachedPreview?.source === src ? cachedPreview.url : src}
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

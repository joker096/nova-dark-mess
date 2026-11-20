import React, { useState, useRef, useEffect, useCallback } from 'react';
import { mediaCache } from '../lib/media/mediaCache';

export interface LazyMediaProps {
  src: string;
  alt?: string;
  className?: string;
  placeholder?: React.ReactNode;
}

/**
 * Lazy-loads media only when it enters the viewport.
 *
 * Loaded images are fetched once and stored in the shared bounded LRU media
 * cache so repeated visits to the same gallery or chat serve from memory
 * instead of re-fetching. On load failure the component renders `placeholder`.
 * Falls back to eager loading when `IntersectionObserver` is unavailable (jsdom).
 */
export function LazyMedia({ src, alt, className, placeholder }: LazyMediaProps) {
  const ref = useRef<HTMLImageElement>(null);
  const [visible, setVisible] = useState(false);
  const [error, setError] = useState(false);
  const [srcUrl, setSrcUrl] = useState<string | undefined>(undefined);
  const objectUrlRef = useRef<string | null>(null);

  useEffect(() => {
    return () => {
      if (objectUrlRef.current) {
        URL.revokeObjectURL(objectUrlRef.current);
        objectUrlRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    const el = ref.current;
    if (!el || visible || error) return;
    if (typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setVisible(true);
            observer.disconnect();
          }
        }
      },
      { rootMargin: '200px' },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [visible, error]);

  const cached = mediaCache.get(src);
  const isCached = cached !== null;

  const resolveSource = useCallback(async () => {
    if (cached) {
      const blob = new Blob([cached.data as unknown as ArrayBuffer], {
        type: cached.mime,
      });
      const url = URL.createObjectURL(blob);
      objectUrlRef.current = url;
      setSrcUrl(url);
    } else {
      setSrcUrl(src);
    }
  }, [src, cached]);

  useEffect(() => {
    void resolveSource();
  }, [resolveSource]);

  const handleLoad = async () => {
    if (cached) return; // already cached, nothing to store
    const el = ref.current;
    if (!el || !el.complete) return;
    try {
      // Cross-origin images may taint the canvas; fetch directly instead.
      const response = await fetch(src);
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const blob = await response.blob();
      const arrayBuffer = await blob.arrayBuffer();
      const bytes = new Uint8Array(arrayBuffer as unknown as ArrayBuffer);
      mediaCache.set(src, bytes, blob.type);
    } catch {
      /* cache store failed, non-fatal */
    }
  };

  const handleError = () => setError(true);

  if (error) return <span className={className}>{placeholder ?? null}</span>;
  if (!srcUrl) return null;

  return (
    <img
      ref={ref}
      src={srcUrl}
      alt={alt}
      className={className}
      loading="lazy"
      decoding="async"
      onLoad={handleLoad}
      onError={handleError}
    />
  );
}

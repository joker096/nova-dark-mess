import React, { useState, useRef, useEffect, useMemo, useCallback } from 'react';
import { mediaCache } from '../lib/media/mediaCache';

export interface LazyMediaProps {
  src: string;
  alt?: string;
  className?: string;
  style?: React.CSSProperties;
  placeholder?: React.ReactNode;
  /** Force eager loading for above-the-fold / critical images. Defaults to false. */
  eager?: boolean;
  /** Image priority hint for browser scheduling. */
  priority?: 'high' | 'low' | 'auto';
  /** Blur placeholder data URL (LQIP) for smooth loading transition. */
  blurDataUrl?: string;
  /** Width descriptor for responsive images (e.g., "400w"). */
  width?: number;
  /** Height descriptor for responsive images (e.g., "300h"). */
  height?: number;
  /** Additional srcset entries for responsive images. */
  srcSet?: Array<{ url: string; width: number }>;
  /** Force specific format: 'avif' | 'webp' | 'auto' */
  format?: 'avif' | 'webp' | 'auto';
  onError?: () => void;
  onClick?: (e: React.MouseEvent<HTMLImageElement>) => void;
  draggable?: boolean;
  'data-testid'?: string;
  imgRef?: React.RefObject<HTMLImageElement | null>;
}

interface FormatSupport {
  avif: boolean;
  webp: boolean;
}

let formatSupportCache: FormatSupport | null = null;

async function detectFormatSupport(): Promise<FormatSupport> {
  if (formatSupportCache) return formatSupportCache;
  
  const testAvif = await new Promise<boolean>((resolve) => {
    const img = new Image();
    img.onload = () => resolve(true);
    img.onerror = () => resolve(false);
    img.src = 'data:image/avif;base64,AAAAIGZ0eXBpc29tAAACAGlzb21pc28yYXZpZm1wNDIAAAAuYXZpZgAAAAEAAAABAAAABQAAAAGQAAAAAAAACgAAAADsLwIA';
  });
  
  const testWebp = await new Promise<boolean>((resolve) => {
    const img = new Image();
    img.onload = () => resolve(true);
    img.onerror = () => resolve(false);
    img.src = 'data:image/webp;base64,UklGRhoAAABXRUJQVlA4TA0AAAAvAAAAEAcQERGIiP4HAA==';
  });
  
  formatSupportCache = { avif: testAvif, webp: testWebp };
  return formatSupportCache;
}

function getOptimizedUrl(src: string, format: 'avif' | 'webp' | 'auto'): string {
  if (format === 'auto') return src;
  if (src.startsWith('data:') || src.startsWith('blob:')) return src;
  
  // If the URL already has a format parameter, replace it
  const url = new URL(src, window.location.origin);
  url.searchParams.set('format', format);
  return url.toString();
}

function generateBlurDataUrl(src: string): Promise<string> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      if (!ctx) { resolve(''); return; }
      
      // Tiny 20x20 blur placeholder
      canvas.width = 20;
      canvas.height = 20;
      ctx.drawImage(img, 0, 0, 20, 20);
      ctx.filter = 'blur(10px)';
      ctx.drawImage(canvas, 0, 0);
      
      resolve(canvas.toDataURL('image/jpeg', 0.1));
    };
    img.onerror = () => resolve('');
    img.src = src;
  });
}

export function LazyMedia({ 
  src, 
  alt, 
  className, 
  style, 
  placeholder, 
  eager, 
  priority = 'auto',
  blurDataUrl,
  width,
  height,
  srcSet,
  format = 'auto',
  onError,
  onClick,
  draggable,
  'data-testid': dataTestid,
  imgRef,
  style: inlineStyle
}: LazyMediaProps) {
  const ref = useRef<HTMLImageElement>(null);
  const [visible, setVisible] = useState(!!eager);
  const [error, setError] = useState(false);
  const [srcUrl, setSrcUrl] = useState<string | undefined>(eager ? src : undefined);
  const [blurUrl, setBlurUrl] = useState<string | undefined>(blurDataUrl);
  const [formatSupport, setFormatSupport] = useState<FormatSupport | null>(null);
  const objectUrlRef = useRef<string | null>(null);
  const [isLoaded, setIsLoaded] = useState(false);

  // Detect format support once
  useEffect(() => {
    detectFormatSupport().then(setFormatSupport);
  }, []);

  // Determine optimal format
  const optimalFormat = useMemo(() => {
    if (format !== 'auto') return format;
    if (!formatSupport) return 'webp'; // default fallback
    if (formatSupport.avif) return 'avif';
    if (formatSupport.webp) return 'webp';
    return 'auto';
  }, [format, formatSupport]);

  // Generate blur placeholder if not provided
  useEffect(() => {
    if (!blurDataUrl && !blurUrl && src && !src.startsWith('data:')) {
      generateBlurDataUrl(src).then(setBlurUrl);
    }
  }, [src, blurDataUrl, blurUrl]);

  useEffect(() => {
    return () => {
      if (objectUrlRef.current) {
        URL.revokeObjectURL(objectUrlRef.current);
        objectUrlRef.current = null;
      }
    };
  }, []);

  // Intersection Observer for lazy loading
  const observeRef = useCallback((el: HTMLImageElement | null) => {
    if (!el || visible || error || eager) return;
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
      { 
        rootMargin: eager ? '0px' : '300px',
        threshold: 0.01,
      },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [visible, error, eager]);

  useEffect(() => {
    const el = ref.current;
    if (el) observeRef(el);
  }, [observeRef]);

  const hasSource = Boolean(src && src.trim());
  if (!hasSource) return placeholder ? <>{placeholder}</> : null;

  const cached = mediaCache.get(src);

  // Build optimized src with format negotiation
  const optimizedSrc = useMemo(() => {
    if (!visible && !eager) return undefined;
    if (src.startsWith('data:') || src.startsWith('blob:')) return src;
    return getOptimizedUrl(src, optimalFormat);
  }, [src, visible, eager, optimalFormat]);

  if (!eager && !visible && !optimizedSrc) return null;

  // Build srcset for responsive images
  const responsiveSrcSet = useMemo(() => {
    if (!srcSet || srcSet.length === 0) return undefined;
    return srcSet
      .map(({ url, width }) => `${getOptimizedUrl(url, optimalFormat)} ${width}w`)
      .join(', ');
  }, [srcSet, optimalFormat]);

  const handleLoad = useCallback(async () => {
    // Guard: only set loaded once to prevent infinite loops if image reloads
    setIsLoaded((prev) => {
      if (prev) return prev;
      return true;
    });
    if (cached) return;
    if (src.startsWith('data:') || src.startsWith('blob:')) return;
    const el = ref.current;
    if (!el || !el.complete) return;
    try {
      const response = await fetch(src);
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const blob = await response.blob();
      const arrayBuffer = await blob.arrayBuffer();
      const bytes = new Uint8Array(arrayBuffer as unknown as ArrayBuffer);
      mediaCache.set(src, bytes, blob.type);
    } catch {
      /* cache store failed, non-fatal */
    }
  }, [src, cached]);

  const handleError = useCallback(() => {
    setError(true);
    setVisible(true); // Show placeholder on error
    onError?.();
  }, [onError]);

  // Render blur placeholder while loading
  const showBlurPlaceholder = !isLoaded && !error && blurUrl && !eager;

  return (
    <div 
      className={className} 
      style={{ 
        position: 'relative', 
        overflow: 'hidden',
        ...style,
        ...inlineStyle,
      }}
    >
      {/* Blur placeholder (LQIP) */}
      {showBlurPlaceholder && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            backgroundImage: `url(${blurUrl})`,
            backgroundSize: 'cover',
            backgroundPosition: 'center',
            filter: 'blur(20px)',
            transform: 'scale(1.1)',
            transition: 'opacity 300ms ease-out, filter 300ms ease-out',
            opacity: isLoaded ? 0 : 1,
            pointerEvents: 'none',
            zIndex: 0,
          }}
          aria-hidden="true"
        />
      )}

      {/* Main image */}
      <img
        ref={(el) => {
          ref.current = el;
          if (imgRef && typeof imgRef === 'object') {
            imgRef.current = el;
          }
        }}
        src={optimizedSrc}
        srcSet={responsiveSrcSet}
        sizes={srcSet ? `(max-width: ${width || 400}px) 100vw, ${width || 400}px` : undefined}
        alt={alt}
        style={{
          opacity: isLoaded ? 1 : 0,
          transition: 'opacity 300ms ease-out',
          width: '100%',
          height: 'auto',
          display: 'block',
          zIndex: 1,
        }}
        className={className}
        loading={eager ? 'eager' : 'lazy'}
        decoding={priority === 'high' ? 'sync' : 'async'}
        fetchPriority={priority}
        onLoad={handleLoad}
        onError={handleError}
        onClick={onClick}
        draggable={draggable}
        data-testid={dataTestid}
        width={width}
        height={height}
      />
      
      {/* Fallback placeholder on error */}
      {error && placeholder && (
        <div 
          style={{ 
            position: 'absolute', 
            inset: 0, 
            display: 'flex', 
            alignItems: 'center', 
            justifyContent: 'center',
            zIndex: 2,
          }}
        >
          {placeholder}
        </div>
      )}
    </div>
  );
}

// Export a simpler variant for backward compatibility
export function SimpleLazyMedia({ 
  src, 
  alt, 
  className, 
  style, 
  placeholder, 
  eager, 
  onError, 
  onClick, 
  draggable, 
  'data-testid': dataTestid, 
  imgRef, 
  style: inlineStyle 
}: LazyMediaProps) {
  const mergedStyle = { ...style, ...inlineStyle };
  return (
    <LazyMedia
      src={src}
      alt={alt}
      className={className}
      style={mergedStyle}
      placeholder={placeholder}
      eager={eager}
      onError={onError}
      onClick={onClick}
      draggable={draggable}
      data-testid={dataTestid}
      imgRef={imgRef}
    />
  );
}
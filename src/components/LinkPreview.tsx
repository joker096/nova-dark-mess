import React, { useState, useEffect } from 'react';
import { LazyMedia } from './LazyMedia';
import { ExternalLink, X } from 'lucide-react';
import { cachedFetch } from '../lib/api';

interface LinkPreviewProps {
  url: string;
  onClose?: () => void;
}

interface LinkPreviewData {
  title: string;
  description: string;
  image?: string;
  siteName: string;
  favicon: string;
}

const FAVICON_CACHE = new Map<string, string>();

function getFaviconUrl(hostname: string): string {
  if (FAVICON_CACHE.has(hostname)) {
    return FAVICON_CACHE.get(hostname)!;
  }
  // Use Google's favicon service as fallback
  const faviconUrl = `https://www.google.com/s2/favicons?domain=${hostname}&sz=32`;
  FAVICON_CACHE.set(hostname, faviconUrl);
  return faviconUrl;
}

function extractDomain(url: string): string {
  try {
    return new URL(url).hostname.replace('www.', '');
  } catch {
    return url;
  }
}

export function LinkPreview({ url, onClose }: LinkPreviewProps) {
  const [data, setData] = useState<LinkPreviewData | null>(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    setLoading(true);
    setData(null);

    const fetchPreview = async () => {
      try {
        const cacheKey = `linkpreview:${url}`;
        
        const data = await cachedFetch<{
          title: string;
          description: string;
          image?: string;
          siteName: string;
          favicon: string;
        }>(
          cacheKey,
          async () => {
            // Try to fetch the page and parse OpenGraph tags
            // Use textise dot iitty or a CORS proxy for client-side fetching
            const corsProxy = 'https://r.jina.ai/http://';
            const response = await fetch(`${corsProxy}${url}`, { signal });
            if (!response.ok) throw new Error('Failed to fetch');
            const html = await response.text();

            // Parse OpenGraph tags from HTML
            const parser = new DOMParser();
            const doc = parser.parseFromString(html, 'text/html');

            const getMeta = (property: string) => {
              const meta = doc.querySelector(`meta[property="${property}"], meta[name="${property}"]`);
              return meta?.getAttribute('content') || '';
            };

            const title = getMeta('og:title') || doc.title || url;
            const description = getMeta('og:description') || getMeta('description') || '';
            const image = getMeta('og:image') || '';
            const siteName = getMeta('og:site_name') || extractDomain(url);
            const favicon = getFaviconUrl(extractDomain(url));

            return { title, description, image, siteName, favicon };
          },
          { ttl: 60_000, staleWhileRevalidate: true }
        );

        if (!signal.aborted) setData(data);
      } catch {
        if (!signal.aborted) {
          // Fallback: just show URL with favicon
          const hostname = extractDomain(url);
          setData({
            title: url,
            description: '',
            image: undefined,
            siteName: hostname,
            favicon: getFaviconUrl(hostname),
          });
        }
      } finally {
        if (!signal.aborted) setLoading(false);
      }
    };

    fetchPreview();

    return () => {
      controller.abort();
    };
  }, [url]);

  if (loading) {
    return (
      <div className="nova-link-preview w-full max-w-xs mx-auto my-2 rounded-xl border border-[var(--nova-border)] bg-[var(--nova-surface-raised)] overflow-hidden animate-pulse">
        <div className="aspect-video w-full bg-[var(--nova-overlay-weak)]" />
        <div className="p-3 space-y-2">
          <div className="h-3 w-1/3 bg-[var(--nova-overlay-weak)] rounded" />
          <div className="h-4 w-3/4 bg-[var(--nova-overlay-weak)] rounded" />
          <div className="h-3 w-full bg-[var(--nova-overlay-weak)] rounded" />
          <div className="h-3 w-1/2 bg-[var(--nova-overlay-weak)] rounded" />
        </div>
      </div>
    );
  }

  if (!data) {
    return null;
  }

  const { title, description, image, siteName, favicon } = data;

  return (
    <div className="nova-link-preview relative group w-full max-w-xs mx-auto my-2 rounded-xl border border-[var(--nova-border)] bg-[var(--nova-surface-raised)] overflow-hidden transition-shadow">
      {onClose && (
        <button
          type="button"
          data-testid="link-preview-close"
          onPointerDown={(event) => event.stopPropagation()}
          onClick={(event) => {
            event.stopPropagation();
            onClose?.();
          }}
          className="absolute right-2 top-2 z-10 h-11 w-11 min-h-11 min-w-11 inline-flex items-center justify-center rounded-full bg-black/65 text-[var(--fixed-white-100)] shadow-md cursor-pointer opacity-100 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--nova-accent-color,#881337)] sm:opacity-0 sm:group-hover:opacity-100 sm:focus-visible:opacity-100"
          aria-label="Remove link preview"
        >
          <X className="h-4 w-4" />
        </button>
      )}

      {image && (
        <div className="aspect-video w-full overflow-hidden">
          <LazyMedia
            src={image}
            alt={title}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
            eager
          />
        </div>
      )}

      <div className="p-3">
        <div className="flex items-center gap-2 text-[11px] text-[var(--nova-text-muted)] mb-1.5">
          <img src={favicon} alt="" className="w-3 h-3 rounded" onError={(e) => { e.currentTarget.src = `https://www.google.com/s2/favicons?domain=${siteName}&sz=32`; }} />
          <span className="font-medium truncate">{siteName}</span>
          <ExternalLink className="h-3 w-3 flex-shrink-0" />
        </div>
        <h4 className="font-semibold text-[var(--nova-text-primary)] text-[13px] line-clamp-2 mb-1">{title}</h4>
        {description && (
          <p className="text-[var(--nova-text-secondary)] text-[12px] line-clamp-3">{description}</p>
        )}
        <div className="mt-2 text-[10px] text-[var(--nova-text-muted)] font-mono truncate">{url}</div>
      </div>
    </div>
  );
}

export function LinkPreviewList({ urls, onRemove }: { urls: string[]; onRemove?: (url: string) => void }) {
  return (
    <div className="flex flex-col gap-2 max-h-60 overflow-y-auto">
      {urls.map((url) => (
        <LinkPreview key={url} url={url} onClose={() => onRemove?.(url)} />
      ))}
    </div>
  );
}

// Pure URL extraction helper; it does not use React state or hooks.
export function extractLinkPreviewUrls(text: string): string[] {
  const urlRegex = /https?:\/\/[^\s<>"{}|\\^`\[\]]+/g;
  const matches = text.match(urlRegex) || [];
  // Deduplicate
  return [...new Set(matches)];
}
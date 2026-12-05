/**
 * MiniAppIframe — Phase B7 (docs/bots-roadmap.md §B7).
 *
 * Renders a bot's Mini App (`web_app` URL) inside a sandboxed iframe.
 * Sandbox: `allow-scripts allow-forms` — deliberately NO `allow-same-origin`
 * (the old neumorphic-ui flaw). Host and app exchange `postMessage`:
 *   host → app: `mini_app.ready` (initData + themeParams), `mini_app.main_button`, `mini_app.close`
 *   app → host: `mini_app.ready`, `mini_app.close_requested`, `mini_app.main_button_clicked`, `mini_app.inline_query`
 *
 * initData is signed with the bot identity secret so the app can trust the host.
 */

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { IconX as X, IconMaximize as Maximize, IconSend as Send, IconRefresh as Refresh, IconAlertTriangle as AlertTriangle } from '@tabler/icons-react';
import { useLanguage } from '../context/LanguageContext';
import type { FromMiniAppMessage, ToMiniAppMessage } from '../lib/bots/miniApp';
import { createInitData, DEFAULT_THEME_PARAMS, iframeOrigin, serializeInitData } from '../lib/bots/miniApp';
import { isAllowedMiniAppUrl } from '../lib/bots/miniAppOrigins';
import { handleRewardedAdRequest } from '../lib/ads/rewardedAds';

interface MiniAppIframeProps {
  /** Bot id (used in initData). */
  botId: string;
  /** The Mini App URL from the bot manifest (must be HTTPS). */
  webAppUrl: string;
  /** Current user id (used in initData). */
  userId: string;
  /** Shared bot identity secret used to sign/verify initData. */
  secret: string;
  /** Fired when the app requests close or the user closes it manually. */
  onClose: () => void;
  /** Fired when the app sends an inline_query (to route to the bot runtime). */
  onInlineQuery?: (query: string) => void;
  /** Fired when the app clicks the main button. */
  onMainButtonClick?: () => void;
}

interface MiniAppIframeState {
  loaded: boolean;
  error: string | null;
  loadingProgress: number;
}

export const MiniAppIframe: React.FC<MiniAppIframeProps> = ({
  botId,
  webAppUrl,
  userId,
  secret,
  onClose,
  onInlineQuery,
  onMainButtonClick,
}) => {
  const { t } = useLanguage();
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const targetOriginRef = useRef<string | null>(null);
  const [state, setState] = useState<MiniAppIframeState>({ loaded: false, error: null, loadingProgress: 0 });
  const readyRef = useRef<boolean>(false);
  const loadTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const skeletonRef = useRef<HTMLDivElement | null>(null);

  const origin = iframeOrigin(webAppUrl);
  const allowed = origin !== null && isAllowedMiniAppUrl(webAppUrl);

  // Safe-area insets for notches/home indicators
  const [safeInsets, setSafeInsets] = useState({ top: 0, bottom: 0, left: 0, right: 0 });

  // Send a postMessage to the iframe once it is ready.
  const post = useCallback(
    (message: ToMiniAppMessage): boolean => {
      const iframe = iframeRef.current;
      const target = targetOriginRef.current;
      if (!iframe || !target || !readyRef.current) return false;
      try {
        // The sandbox has no `allow-same-origin`, so the document has an opaque
        // origin and only a `*` target is delivered. The receiving side is
        // still checked by the `event.source === iframe.contentWindow` guard.
        (iframe.contentWindow as Window).postMessage(message, '*');
        return true;
      } catch {
        return false;
      }
    },
    [],
  );

  // Handle messages coming FROM the iframe.
  const handleMessage = useCallback(
    (event: MessageEvent) => {
      const iframe = iframeRef.current;
      if (!iframe || event.source !== iframe.contentWindow) return;
      // A sandboxed frame reports origin "null"; the source identity above is
      // the real boundary. Any other origin must match the declared HTTPS URL.
      if (event.origin !== 'null' && event.origin !== targetOriginRef.current) return;

      const data = event.data as FromMiniAppMessage | null;
      if (!data || typeof data.type !== 'string') return;

      switch (data.type) {
        case 'mini_app.ready':
          readyRef.current = true;
          setState((s) => ({ ...s, loaded: true, error: null, loadingProgress: 100 }));
          if (loadTimeoutRef.current) {
            clearTimeout(loadTimeoutRef.current);
            loadTimeoutRef.current = null;
          }
          post({
            type: 'mini_app.ready',
            initData: serializeInitData(createInitData(botId, userId, secret)),
            themeParams: DEFAULT_THEME_PARAMS,
          });
          break;
        case 'mini_app.close_requested':
          onClose();
          break;
        case 'mini_app.main_button_clicked':
          onMainButtonClick?.();
          break;
        case 'mini_app.inline_query':
          onInlineQuery?.(data.query);
          break;
        case 'mini_app.request_rewarded_ad':
          handleRewardedAdRequest(post, data.config);
          break;
      }
    },
    [botId, onClose, onInlineQuery, onMainButtonClick, post, secret, userId],
  );

  useEffect(() => {
    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [handleMessage]);

  // Build initData + target origin when the URL changes.
  useEffect(() => {
    if (!origin) {
      setState({ loaded: false, error: t('miniApp.urlMustBeHttps'), loadingProgress: 0 });
      return;
    }
    if (!isAllowedMiniAppUrl(webAppUrl)) {
      targetOriginRef.current = null;
      setState({ loaded: false, error: t('miniApp.originNotAllowed'), loadingProgress: 0 });
      return;
    }
    targetOriginRef.current = origin;
    readyRef.current = false;
    setState({ loaded: false, error: null, loadingProgress: 0 });

    // Start loading progress simulation
    let progress = 0;
    const progressInterval = setInterval(() => {
      progress += Math.random() * 15;
      if (progress >= 90) progress = 90;
      setState((s) => ({ ...s, loadingProgress: Math.min(progress, 90) }));
    }, 200);

    // Timeout for load failure
    loadTimeoutRef.current = setTimeout(() => {
      if (!readyRef.current) {
        setState((s) => ({ ...s, error: t('miniApp.loadTimeout'), loadingProgress: 0 }));
      }
    }, 30000);

    return () => {
      clearInterval(progressInterval);
      if (loadTimeoutRef.current) {
        clearTimeout(loadTimeoutRef.current);
        loadTimeoutRef.current = null;
      }
    };
  }, [webAppUrl, origin, t]);

  // Safe-area insets (notch, home indicator)
  useEffect(() => {
    const updateSafeInsets = () => {
      const style = getComputedStyle(document.documentElement);
      setSafeInsets({
        top: parseInt(style.getPropertyValue('env(safe-area-inset-top)') || '0', 10),
        bottom: parseInt(style.getPropertyValue('env(safe-area-inset-bottom)') || '0', 10),
        left: parseInt(style.getPropertyValue('env(safe-area-inset-left)') || '0', 10),
        right: parseInt(style.getPropertyValue('env(safe-area-inset-right)') || '0', 10),
      });
    };

    updateSafeInsets();
    window.addEventListener('resize', updateSafeInsets);
    window.addEventListener('orientationchange', updateSafeInsets);
    return () => {
      window.removeEventListener('resize', updateSafeInsets);
      window.removeEventListener('orientationchange', updateSafeInsets);
    };
  }, []);

  // iOS keyboard handling via visualViewport API
  useEffect(() => {
    const viewport = window.visualViewport;
    if (!viewport) return;

    const handleViewportResize = () => {
      // The iframe will automatically resize with the viewport
      // We can trigger a re-render or post a message to the app if needed
      iframeRef.current?.contentWindow?.postMessage({
        type: 'mini_app.viewport_changed',
        height: viewport.height,
        width: viewport.width,
      }, '*');
    };

    viewport.addEventListener('resize', handleViewportResize);
    viewport.addEventListener('scroll', handleViewportResize);
    return () => {
      viewport.removeEventListener('resize', handleViewportResize);
      viewport.removeEventListener('scroll', handleViewportResize);
    };
  }, []);

  const retryLoad = useCallback(() => {
    setState({ loaded: false, error: null, loadingProgress: 0 });
    readyRef.current = false;
    // Force iframe reload by updating key
  }, []);

  // Expose main-button control to the parent (imperative handle not needed;
  // parent calls post() directly via a ref if desired). Keep simple: parent
  // re-renders when it wants to show/hide the button — we pass through via
  // a data attribute read by an effect. Simpler: parent calls post via ref.
  return (
    <div className="relative flex flex-col h-full w-full bg-[#0b0c10]">
      {/* Mini App header bar — the only chrome the app cannot remove. */}
      <div
        className="flex items-center justify-between px-4 py-2.5 border-b border-white/10 bg-[#0f1117]/80 backdrop-blur z-10 shrink-0"
        style={{ paddingTop: `max(2.5rem, ${safeInsets.top}px)` }}
      >
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 rounded-full bg-[#22c55e]" />
          <span className="text-xs font-medium text-[#f1f2f6]">
            {t('miniApp.header', { botId })}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => post({ type: 'mini_app.main_button', action: 'hide' })}
            className="p-1.5 rounded hover:bg-white/10 text-white/60 disabled:opacity-40"
            title={t('miniApp.hideMainButton')}
            disabled={!readyRef.current}
          >
            <Maximize size={16} strokeWidth={2} />
          </button>
          <button type="button" onClick={onClose} className="p-1.5 rounded hover:bg-white/10 text-white/60" aria-label={t('common.close')} title={t('common.close')}>
            <X size={16} strokeWidth={2} />
          </button>
        </div>
      </div>

      {/* Sandboxed iframe — no allow-same-origin. */}
      <div className="flex-1 min-h-0 relative overflow-hidden bg-[#0b0c10]">
        {origin && allowed ? (
          <>
            <iframe
              ref={iframeRef}
              key={webAppUrl} // Force reload on URL change
              className="w-full h-full block"
              src={`${webAppUrl}#${serializeInitData(createInitData(botId, userId, secret))}`}
              title={t('miniApp.iframeTitle', { botId })}
              sandbox="allow-scripts allow-forms"
              referrerPolicy="no-referrer"
              loading="eager"
              allow="camera; microphone; clipboard-read; clipboard-write"
            />
            {/* Skeleton loader */}
            {!state.loaded && !state.error && (
              <div
                ref={skeletonRef}
                className="absolute inset-0 flex flex-col items-center justify-center text-white/60 bg-[#0b0c10]"
                style={{ paddingBottom: `${safeInsets.bottom}px` }}
              >
                <div className="w-full max-w-md mx-auto space-y-4 p-4">
                  <div className="animate-pulse space-y-3">
                    <div className="h-4 bg-white/10 rounded w-3/4" />
                    <div className="h-4 bg-white/10 rounded w-1/2" />
                    <div className="h-4 bg-white/10 rounded w-5/6" />
                    <div className="h-32 bg-white/5 rounded-xl" />
                    <div className="h-4 bg-white/10 rounded w-4/5" />
                    <div className="h-4 bg-white/10 rounded w-3/5" />
                  </div>
                  <div className="flex items-center justify-center gap-2 text-xs text-white/40">
                    <div className="w-5 h-5 border-2 border-white/20 border-t-[var(--nova-accent-color)] rounded-full animate-spin" />
                    <span>{t('miniApp.loading')}</span>
                    <span className="text-[var(--nova-accent-color)] font-mono tabular-nums">{Math.round(state.loadingProgress)}%</span>
                  </div>
                </div>
              </div>
            )}
            {state.error && (
              <div className="absolute inset-0 flex flex-col items-center justify-center p-4 text-center text-white/60 bg-[#0b0c10]" style={{ paddingBottom: `${safeInsets.bottom}px` }}>
                <AlertTriangle className="w-10 h-10 text-[#ff4e18]/80 mb-3" />
                <span className="text-sm font-medium mb-2">{state.error}</span>
                <button
                  onClick={retryLoad}
                  className="px-4 py-2 rounded-lg bg-[#ff4e18] text-white font-medium hover:bg-[#e64a16] transition"
                >
                  <Refresh className="w-4 h-4 mr-1.5" />
                  {t('miniApp.retry')}
                </button>
              </div>
            )}
          </>
        ) : null}
      </div>

      {/* Main button bar — host-controlled, shown only when the app requests it. */}
      <div
        className="h-12 border-t border-white/10 bg-[#0f1117]/80 backdrop-blur shrink-0"
        style={{ paddingBottom: `${safeInsets.bottom}px` }}
      >
        <button
          type="button"
          onClick={() => {
            onMainButtonClick?.();
            post({ type: 'mini_app.main_button', action: 'hide' });
          }}
          className="w-full flex items-center justify-center gap-2 bg-[#ff4e18] text-white font-semibold px-4 py-2.5 rounded-none hover:bg-[#e64a16] active:scale-[0.98] transition"
          disabled={!readyRef.current}
        >
          <Send size={16} strokeWidth={2} />
          <span>{t('miniApp.mainButton')}</span>
        </button>
      </div>
    </div>
  );
};

export type { MiniAppIframeProps };



















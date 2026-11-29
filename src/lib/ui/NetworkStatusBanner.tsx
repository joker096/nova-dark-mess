import React, { useEffect, useState, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { useLanguage } from '../../context/LanguageContext';
import { IconWifiOff, IconRefresh, IconX } from '@tabler/icons-react';

interface NetworkStatusBannerProps {
  isOnline?: boolean;
  onRetry?: () => void;
  onDismiss?: () => void;
  className?: string;
  autoHide?: boolean;
  hideDelay?: number;
}

export function NetworkStatusBanner({
  isOnline: controlledIsOnline,
  onRetry,
  onDismiss,
  className = '',
  autoHide = true,
  hideDelay = 3000,
}: NetworkStatusBannerProps) {
  const { t } = useLanguage();
  const [isOnline, setIsOnline] = useState(true);
  const [wasOffline, setWasOffline] = useState(false);
  const [showBanner, setShowBanner] = useState(false);

  const handleOnline = useCallback(() => {
    setIsOnline(true);
    if (wasOffline) {
      setWasOffline(false);
      if (autoHide) {
        setShowBanner(true);
        setTimeout(() => setShowBanner(false), hideDelay);
      }
    }
    onRetry?.();
  }, [wasOffline, autoHide, hideDelay, onRetry]);

  const handleOffline = useCallback(() => {
    setIsOnline(false);
    setWasOffline(true);
    setShowBanner(true);
  }, []);

  useEffect(() => {
    const initialOnline = typeof navigator !== 'undefined' ? navigator.onLine : true;
    setIsOnline(initialOnline);
    if (!initialOnline) {
      setWasOffline(true);
      setShowBanner(true);
    }

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [handleOnline, handleOffline]);

  // If controlled externally, use that value
  const effectiveIsOnline = controlledIsOnline ?? isOnline;
  const effectiveShowBanner = !effectiveIsOnline || (wasOffline && showBanner);

  if (!effectiveShowBanner) return null;

  const banner = (
    <div
      className={`
        nova-network-banner fixed top-0 left-0 right-0 z-[60] flex items-center justify-between
        px-4 py-3 animate-in slide-down-200 duration-300
        bg-[var(--nova-danger-soft)] border-b border-[var(--nova-danger)]/30
        text-[var(--nova-danger-text)] ${className}
      `}
      role="status"
      aria-live="assertive"
      aria-atomic="true"
    >
      <div className="flex items-center gap-3 flex-1 min-w-0">
        <IconWifiOff className="w-5 h-5 flex-shrink-0" aria-hidden="true" />
        <span className="text-sm font-medium truncate">{t('errorState.network.message')}</span>
      </div>
      <div className="flex items-center gap-2 flex-shrink-0 ml-4">
        {onRetry && (
          <button
            type="button"
            onClick={onRetry}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-medium text-xs bg-[var(--nova-danger)] text-white hover:opacity-90 transition"
          >
            <IconRefresh className="w-3.5 h-3.5" />
            {t('common.retry')}
          </button>
        )}
        {onDismiss && (
          <button
            type="button"
            onClick={onDismiss}
            className="p-1.5 rounded-lg text-[var(--nova-danger-text)]/70 hover:text-[var(--nova-danger-text)] hover:bg-[var(--nova-danger)]/10 transition"
            aria-label={t('common.dismiss')}
          >
            <IconX className="w-4 h-4" />
          </button>
        )}
      </div>
    </div>
  );

  return createPortal(banner, document.body);
}

export function useNetworkStatus() {
  const [isOnline, setIsOnline] = useState(typeof navigator !== 'undefined' ? navigator.onLine : true);

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  return isOnline;
}

export default NetworkStatusBanner;
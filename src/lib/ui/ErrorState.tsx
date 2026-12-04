import React from 'react';
import { createPortal } from 'react-dom';
import { useLanguage } from '../../context/LanguageContext';
import { IconAlertCircle, IconX, IconRefresh, IconWifiOff, IconServerOff } from '@tabler/icons-react';

export type ErrorSeverity = 'inline' | 'fullscreen' | 'banner';
export type ErrorType = 'generic' | 'network' | 'permission' | 'not-found' | 'server' | 'auth';

interface ErrorStateProps {
  type?: ErrorType;
  severity?: ErrorSeverity;
  title?: string;
  message?: string;
  onRetry?: () => void;
  onDismiss?: () => void;
  onAction?: { label: string; onClick: () => void };
  className?: string;
  showIcon?: boolean;
}

const ERROR_DEFAULTS: Record<ErrorType, { icon: React.ReactNode; titleKey: string; messageKey: string }> = {
  generic: { icon: <IconAlertCircle className="w-10 h-10 sm:w-11 sm:h-11" />, titleKey: 'errorState.generic.title', messageKey: 'errorState.generic.message' },
  network: { icon: <IconWifiOff className="w-10 h-10 sm:w-11 sm:h-11" />, titleKey: 'errorState.network.title', messageKey: 'errorState.network.message' },
  permission: { icon: <IconAlertCircle className="w-10 h-10 sm:w-11 sm:h-11" />, titleKey: 'errorState.permission.title', messageKey: 'errorState.permission.message' },
  'not-found': { icon: <IconAlertCircle className="w-10 h-10 sm:w-11 sm:h-11" />, titleKey: 'errorState.notFound.title', messageKey: 'errorState.notFound.message' },
  server: { icon: <IconServerOff className="w-10 h-10 sm:w-11 sm:h-11" />, titleKey: 'errorState.server.title', messageKey: 'errorState.server.message' },
  auth: { icon: <IconAlertCircle className="w-10 h-10 sm:w-11 sm:h-11" />, titleKey: 'errorState.auth.title', messageKey: 'errorState.auth.message' },
};

export function ErrorState({
  type = 'generic',
  severity = 'inline',
  title,
  message,
  onRetry,
  onDismiss,
  onAction,
  className = '',
  showIcon = true,
}: ErrorStateProps) {
  const { t } = useLanguage();
  const defaults = ERROR_DEFAULTS[type];

  const renderContent = () => (
    <div
      className={`
        nova-error-state flex flex-col items-center gap-3
        ${severity === 'inline' ? 'py-4 px-4' : 'p-6'}
        ${severity === 'fullscreen' ? 'fixed inset-0 z-50 flex' : ''}
        ${severity === 'banner' ? 'fixed top-0 left-0 right-0 z-50 flex justify-center px-4 pt-4' : ''}
        ${className}
      `}
      role="alert"
      aria-live="assertive"
    >
      <div className={`nova-error-state-container flex flex-col items-center gap-3 text-center ${severity === 'fullscreen' ? 'w-full max-w-md mx-auto' : ''}`}>
        {showIcon && (
          <div className={`nova-error-state-icon text-[var(--nova-danger)] ${severity === 'banner' ? 'w-6 h-6' : 'w-12 h-12'}`}>
            {defaults.icon}
          </div>
        )}
        <div className="space-y-1">
          <h3 className="nova-error-state-title text-lg font-semibold text-[var(--nova-text-primary)]">
            {title ?? t(defaults.titleKey)}
          </h3>
          <p className="nova-error-state-message text-sm text-[var(--nova-text-secondary)] max-w-sm">
            {message ?? t(defaults.messageKey)}
          </p>
        </div>
        <div className="flex flex-col sm:flex-row items-center justify-center gap-2 mt-2 w-full">
          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="nova-error-state-retry flex items-center gap-2 px-4 py-2 rounded-xl font-medium text-sm bg-[var(--nova-accent-color)] text-white hover:opacity-90 transition"
            >
              <IconRefresh className="w-4 h-4" />
              {t('common.retry')}
            </button>
          )}
          {onAction && (
            <button
              type="button"
              onClick={onAction.onClick}
              className="nova-error-state-action flex items-center gap-2 px-4 py-2 rounded-xl font-medium text-sm bg-[var(--nova-overlay-medium)] text-[var(--nova-text-primary)] hover:bg-[var(--nova-overlay-strong)] transition"
            >
              {onAction.label}
            </button>
          )}
          {onDismiss && (
            <button
              type="button"
              onClick={onDismiss}
              className="nova-error-state-dismiss p-2 rounded-xl text-[var(--nova-text-tertiary)] hover:text-[var(--nova-text-secondary)] hover:bg-[var(--nova-overlay-medium)] transition"
              aria-label={t('common.dismiss')}
            >
              <IconX className="w-5 h-5" />
            </button>
          )}
        </div>
      </div>
    </div>
  );

  if (severity === 'fullscreen' || severity === 'banner') {
    return createPortal(renderContent(), document.body);
  }

  return renderContent();
}

export function InlineError({ ...props }: Omit<ErrorStateProps, 'severity'>) {
  return <ErrorState {...props} severity="inline" />;
}

export function FullscreenError({ ...props }: Omit<ErrorStateProps, 'severity'>) {
  return <ErrorState {...props} severity="fullscreen" />;
}

export function NetworkErrorBanner({ onRetry, onDismiss, className = '' }: { onRetry?: () => void; onDismiss?: () => void; className?: string }) {
  return <ErrorState type="network" severity="banner" onRetry={onRetry} onDismiss={onDismiss} className={className} />;
}

export function ErrorBoundary({ children, fallback, onError }: { children: React.ReactNode; fallback?: React.ReactNode; onError?: (error: Error) => void }) {
  const [error, setError] = React.useState<Error | null>(null);

  React.useEffect(() => {
    if (error && onError) onError(error);
  }, [error, onError]);

  if (error) {
    if (fallback) return fallback;
    return <FullscreenError type="generic" onRetry={() => setError(null)} />;
  }

  return <>{children}</>;
}

export class ErrorBoundaryClass extends React.Component<{ children: React.ReactNode; fallback?: React.ReactNode; onError?: (error: Error) => void }, { error: Error | null }> {
  state = { error: null as Error | null };

  static getDerivedStateFromError(error: Error) {
    return { error };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error('ErrorBoundary caught:', error, info.componentStack);
    if (this.props.onError) this.props.onError(error);
  }

  render() {
    if (this.state.error) {
      if (this.props.fallback) return this.props.fallback;
      return <FullscreenError type="generic" onRetry={() => this.setState({ error: null })} />;
    }
    return this.props.children;
  }
}

export default ErrorState;
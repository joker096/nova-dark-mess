import React, { Component, ErrorInfo, ReactNode } from 'react';
import { Typography } from '../lib/ui';
import { IconAlertTriangle as AlertTriangle, IconBug as Bug, IconRefresh as Refresh } from '@tabler/icons-react';
import { logger } from '../lib/logging/logger';

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
  onError?: (error: Error) => void;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    logger.error(error, { componentStack: errorInfo.componentStack });
    this.props.onError?.(error);
    (window as unknown as { __novaErrs?: string[] }).__novaErrs?.push(
      'BOUNDARY:' + String(error.stack || error) + '|' + String(errorInfo.componentStack || ''),
    );
  }

  handleRetry = () => {
    this.setState({ hasError: false, error: null });
  };

  render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback;
      }
      return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-8 bg-[var(--nova-canvas)]">
          <div className="w-full max-w-md bg-[var(--nova-surface)] border border-[var(--nova-border-color)] rounded-2xl p-8 text-center space-y-6 animate-in fade-in duration-200">
            <div className="w-16 h-16 rounded-full bg-red-500/15 flex items-center justify-center mx-auto">
              <Bug className="w-8 h-8 text-red-400" />
            </div>
            <div>
              <Typography.Title as="h1" className="text-xl">
                Something went wrong
              </Typography.Title>
              <Typography.Body className="text-[var(--nova-text-muted)] mt-2">
                An unexpected error occurred. Please try refreshing the page.
              </Typography.Body>
            </div>
            {this.state.error && (
              <details className="text-left p-4 rounded-xl bg-[var(--nova-surface-raised)] border border-[var(--nova-border-color)] text-xs font-mono text-[var(--nova-text-muted)]">
                <summary className="cursor-pointer select-none mb-2 text-[var(--nova-text-secondary)]">
                  Error details
                </summary>
                <pre className="whitespace-pre-wrap break-words">
                  {this.state.error.message}
                  {this.state.error.stack && '\n\n' + this.state.error.stack}
                </pre>
              </details>
            )}
            <button
              onClick={this.handleRetry}
              className="mx-auto px-6 py-3 rounded-xl bg-[var(--nova-accent-color)] text-[var(--nova-on-accent)] font-semibold hover:brightness-110 active:scale-[0.98] transition flex items-center gap-2"
            >
              <Refresh className="w-4 h-4" />
              <span>Try again</span>
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
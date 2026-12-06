import React from 'react';
import { logger } from '../../lib/logging/logger';

interface PanelErrorBoundaryProps {
  name: string;
  children: React.ReactNode;
}

interface PanelErrorBoundaryState {
  error: Error | null;
}

export class PanelErrorBoundary extends React.Component<PanelErrorBoundaryProps, PanelErrorBoundaryState> {
  state: PanelErrorBoundaryState = { error: null };

  static getDerivedStateFromError(error: Error): PanelErrorBoundaryState {
    return { error };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    logger.error(error, { panel: this.props.name, componentStack: info.componentStack });
  }

  render(): React.ReactNode {
    if (this.state.error) {
      return (
        <div
          role="alert"
          data-testid={`${this.props.name}-error`}
          className="fixed inset-0 z-[200] flex items-center justify-center bg-black/80 p-6 text-left"
        >
          <pre className="max-h-full max-w-2xl overflow-auto whitespace-pre-wrap rounded-xl bg-[var(--nova-surface)] p-4 text-xs text-red-400">
            {this.props.name}: {this.state.error.message}
            {'\n'}
            {this.state.error.stack}
          </pre>
        </div>
      );
    }
    return this.props.children;
  }
}
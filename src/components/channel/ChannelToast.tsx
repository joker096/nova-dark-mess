import React from 'react';

export interface ChannelToastProps {
  message: string | null;
}

export const ChannelToast: React.FC<ChannelToastProps> = ({ message }) => {
  if (!message) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed left-1/2 top-14 z-50 -translate-x-1/2 rounded-full border border-[var(--nova-accent-color)]/50 bg-[var(--nova-surface-high)]/95 px-3.5 py-1.5 text-xs text-[var(--nova-text-primary)] shadow-2xl backdrop-blur-md animate-in fade-in slide-in-from-top-2"
      data-testid="channel-toast"
    >
      {message}
    </div>
  );
};

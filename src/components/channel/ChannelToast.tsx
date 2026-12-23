import React from 'react';
import { useReducedMotion } from 'motion/react';

export interface ChannelToastProps {
  message: string | null;
}

export const ChannelToast: React.FC<ChannelToastProps> = ({ message }) => {
  const reduceMotion = useReducedMotion();
  if (!message) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className={`fixed left-1/2 top-14 z-50 -translate-x-1/2 rounded-full border border-[var(--nova-accent-color)]/50 bg-[var(--nova-surface-high)]/95 px-3.5 py-1.5 text-xs text-[var(--nova-text-primary)] shadow-2xl ${reduceMotion ? 'backdrop-blur-sm' : 'backdrop-blur-md'} ${reduceMotion ? '' : 'animate-in fade-in slide-in-from-top-2'}`}
      data-reduced-motion={reduceMotion ? 'true' : 'false'}
      data-testid="channel-toast"
    >
      {message}
    </div>
  );
};

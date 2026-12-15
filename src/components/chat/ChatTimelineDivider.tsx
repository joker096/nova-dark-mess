import React from 'react';

interface ChatTimelineDividerProps {
  kind: 'date' | 'unread';
  label: string;
}

export const ChatTimelineDivider: React.FC<ChatTimelineDividerProps> = ({ kind, label }) => {
  if (kind === 'date') {
    return (
      <div className="flex justify-center my-3">
        <span className="px-2.5 py-0.5 rounded-full bg-[var(--nova-overlay-weak)] border border-[var(--nova-border-subtle)] text-[11px] font-semibold text-[var(--nova-text-muted)]">
          {label}
        </span>
      </div>
    );
  }

  return (
    <div data-testid="unread-divider" className="flex items-center gap-3 my-2">
      <div className="flex-1 h-px bg-[var(--nova-accent-color,#ff4e18)]/50" />
      <span className="text-[11px] font-semibold text-[var(--nova-accent-color,#ff4e18)] tracking-wide uppercase">
        {label}
      </span>
      <div className="flex-1 h-px bg-[var(--nova-accent-color,#ff4e18)]/50" />
    </div>
  );
};

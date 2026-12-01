import React, { forwardRef, type TextareaHTMLAttributes, type Ref } from 'react';

export interface NovaTextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  className?: string;
  rows?: number;
}

export const NovaTextarea = forwardRef<HTMLTextAreaElement, NovaTextareaProps>(
  ({ className = '', rows = 4, ...props }, ref: Ref<HTMLTextAreaElement>) => {
    return (
      <textarea
        ref={ref}
        rows={rows}
        className={`
          w-full rounded-xl border border-[var(--nova-border-color)]
          bg-[var(--nova-surface-raised)] px-3 py-2
          text-sm text-[var(--nova-text-primary)]
          placeholder-[var(--nova-text-muted)]
          focus:outline-none focus:ring-2 focus:ring-[var(--nova-accent-color)]
          transition-colors
          resize-none
          font-mono
          ${className}
        `}
        {...props}
      />
    );
  }
);

NovaTextarea.displayName = 'NovaTextarea';
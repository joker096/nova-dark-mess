import React from 'react';

interface ActiveIndicatorProps {
  top: string;
}

export const ActiveIndicator = React.memo(
  ({ top }: ActiveIndicatorProps) => (
    <div
      className="absolute left-2 w-1 rounded-r-full bg-[var(--nova-accent-color)] transition-transform duration-300 ease-[var(--ease-spring)]"
      style={{
        top,
        height: '2.5rem',
      }}
      aria-hidden="true"
    />
  )
);

ActiveIndicator.displayName = 'ActiveIndicator';
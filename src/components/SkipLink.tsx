import React from 'react';

export const SkipLink: React.FC<{ mainId?: string }> = ({ mainId = 'main-content' }) => (
  <a
    href={`#${mainId}`}
    onClick={(e) => {
      const target = document.getElementById(mainId);
      if (target) {
        e.preventDefault();
        target.focus();
        target.scrollIntoView();
      }
    }}
    className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-1/2 focus:-translate-x-1/2 focus:z-[9999] focus:px-4 focus:py-2 focus:bg-[var(--nova-accent-color)] focus:text-white focus:font-semibold focus:rounded-xl focus:shadow-xl focus:outline-none focus:ring-2 focus:ring-[var(--nova-accent-color)] focus:ring-offset-2 focus:ring-offset-[var(--nova-canvas)]"
  >
    Skip to main content
  </a>
);

export default SkipLink;
import React, { useEffect, useRef, useCallback } from 'react';

interface LiveRegionProps {
  /** Politeness level */
  politeness?: 'polite' | 'assertive';
  /** Optional ID for the live region */
  id?: string;
  /** Custom className */
  className?: string;
}

/**
 * LiveRegion - A screen reader announcement region.
 * Renders a visually hidden element that announces changes to screen readers.
 */
export const LiveRegion: React.FC<LiveRegionProps> = ({
  politeness = 'polite',
  id,
  className = '',
}) => {
  const regionRef = useRef<HTMLDivElement>(null);

  const announce = useCallback(
    (message: string, overridePoliteness?: 'polite' | 'assertive') => {
      if (!regionRef.current) return;

      const region = regionRef.current;
      region.setAttribute('aria-live', overridePoliteness ?? politeness);
      // Clear and set to trigger announcement
      region.textContent = '';
      // Force reflow
      void region.offsetHeight;
      region.textContent = message;
    },
    [politeness]
  );

  // Expose announce method globally for non-React usage
  useEffect(() => {
    if (id && regionRef.current) {
      regionRef.current.id = id;
    }
  }, [id]);

  return (
    <div
      ref={regionRef}
      role="status"
      aria-live={politeness}
      aria-atomic="true"
      id={id}
      className={`sr-only ${className}`}
      style={{
        position: 'absolute',
        width: '1px',
        height: '1px',
        padding: '0',
        margin: '-1px',
        overflow: 'hidden',
        clip: 'rect(0, 0, 0, 0)',
        whiteSpace: 'nowrap',
        border: '0',
      }}
    />
  );
};

/**
 * LiveRegionProvider - Context provider for global announcements.
 * Allows any component to announce messages without direct LiveRegion access.
 */
interface LiveRegionContextValue {
  announce: (message: string, politeness?: 'polite' | 'assertive') => void;
}

const LiveRegionContext = React.createContext<LiveRegionContextValue | null>(null);

interface LiveRegionProviderProps {
  children: React.ReactNode;
}

export const LiveRegionProvider: React.FC<LiveRegionProviderProps> = ({ children }) => {
  const politeRegionRef = useRef<HTMLDivElement>(null);
  const assertiveRegionRef = useRef<HTMLDivElement>(null);

  const announce = useCallback(
    (message: string, politeness: 'polite' | 'assertive' = 'polite') => {
      const region = politeness === 'assertive' ? assertiveRegionRef.current : politeRegionRef.current;
      if (!region) return;

      region.textContent = '';
      void region.offsetHeight;
      region.textContent = message;
    },
    []
  );

  return (
    <LiveRegionContext.Provider value={{ announce }}>
      {children}
      <div
        ref={politeRegionRef}
        role="status"
        aria-live="polite"
        aria-atomic="true"
        className="sr-only"
        style={{
          position: 'absolute',
          width: '1px',
          height: '1px',
          padding: '0',
          margin: '-1px',
          overflow: 'hidden',
          clip: 'rect(0, 0, 0, 0)',
          whiteSpace: 'nowrap',
          border: '0',
        }}
      />
      <div
        ref={assertiveRegionRef}
        role="alert"
        aria-live="assertive"
        aria-atomic="true"
        className="sr-only"
        style={{
          position: 'absolute',
          width: '1px',
          height: '1px',
          padding: '0',
          margin: '-1px',
          overflow: 'hidden',
          clip: 'rect(0, 0, 0, 0)',
          whiteSpace: 'nowrap',
          border: '0',
        }}
      />
    </LiveRegionContext.Provider>
  );
};

/**
 * Hook to access global announcement functionality.
 * Must be used within a LiveRegionProvider.
 */
export function useLiveRegion() {
  const context = React.useContext(LiveRegionContext);
  if (!context) {
    throw new Error('useLiveRegion must be used within a LiveRegionProvider');
  }
  return context;
}

export default LiveRegion;
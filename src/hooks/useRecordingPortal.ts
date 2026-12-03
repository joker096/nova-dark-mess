import { useEffect, useState } from 'react';

/**
 * Creates a fixed, pointer-transparent portal host for a recording overlay.
 *
 * The overlay is rendered into `document.body` so the composer row keeps its
 * normal size underneath: no layout shift when capture starts or stops, and no
 * clipping by scrolling ancestors. The host is removed on unmount.
 */
export function useRecordingPortal(id: string): HTMLElement | null {
  const [container, setContainer] = useState<HTMLElement | null>(null);

  useEffect(() => {
    const node = document.createElement('div');
    node.id = id;
    node.style.position = 'fixed';
    node.style.inset = '0';
    node.style.zIndex = '100';
    node.style.pointerEvents = 'none';
    document.body.appendChild(node);
    setContainer(node);
    return () => {
      node.remove();
      setContainer(null);
    };
  }, [id]);

  return container;
}

export default useRecordingPortal;

/**
 * Critical Chunk Prefetching
 *
 * Prefetches critical JavaScript chunks based on:
 * - User navigation patterns
 * - Network quality
 * - Current screen context
 */

import { getNetworkQuality } from '../network/networkUtils';

interface PrefetchConfig {
  /** Chunk names to prefetch */
  chunks: readonly string[];
  /** Priority: 'high' for immediate, 'low' for idle */
  priority?: 'high' | 'low';
  /** Only prefetch on good connections */
  requireGoodConnection?: boolean;
  /** Delay before prefetching (ms) */
  delay?: number;
}

/**
 * Critical chunks that should be prefetched based on common navigation
 * These map to actual lazy-loaded component file names in src/components/
 * as defined in App.tsx
 */
export const CRITICAL_CHUNKS = {
  /** Chat screen - most commonly accessed */
  chat: ['ChatScreen'],
  /** Channel screen - second most common */
  channel: ['ChannelScreen'],
  /** Settings modal */
  settings: ['SettingsModalOptimized'],
  /** Profile screen */
  profile: ['ProfileScreen'],
  /** Analytics screen */
  analytics: ['AnalyticsScreen'],
  /** Mesh map screen */
  meshMap: ['MeshMapScreen'],
  /** Anonymous messenger screen */
  anonymous: ['AnonymousMessengerScreen'],
  /** Sites screen */
  sites: ['SitesScreen'],
  /** Saved messages screen */
  saved: ['SavedMessagesScreen'],
  /** Rewards screen */
  rewards: ['RewardsScreen'],
  /** Documents screen */
  documents: ['DocumentsScreen'],
  /** Crypto checkout modal */
  cryptoCheckout: ['CryptoCheckoutModal'],
  /** Video call */
  videoCall: ['VideoCallOverlay'],
  /** Photo editor */
  photoEditor: ['PhotoEditor'],
  /** Story viewer */
  storyViewer: ['StoryViewer'],
} as const;

/**
 * Prefetch a chunk by dynamically importing it
 */
async function prefetchChunk(chunkName: string): Promise<void> {
  try {
    // Use dynamic import to trigger chunk loading
    await import(`../components/${chunkName}.tsx`);
  } catch {
    // Silently ignore prefetch failures
  }
}

/**
 * Prefetch multiple chunks with network awareness
 */
export async function prefetchChunks(config: PrefetchConfig): Promise<void> {
  // Skip on slow connections if required
  if (config.requireGoodConnection) {
    const quality = getNetworkQuality();
    if (quality?.isSlow) return;
  }

  // Delay if specified
  if (config.delay) {
    await new Promise(resolve => setTimeout(resolve, config.delay));
  }

  const chunks = config.chunks;
  
  for (const chunk of chunks) {
    // Skip on slow connections for low priority
    if (config.priority === 'low') {
      const quality = getNetworkQuality();
      if (quality?.isSlow) continue;
    }

    await prefetchChunk(chunk);
    
    // Small delay between prefetches to avoid blocking
    if (config.priority === 'low') {
      await new Promise(resolve => setTimeout(resolve, 50));
    }
  }
}

/**
 * Prefetch based on current screen context
 */
export function prefetchForScreen(screen: keyof typeof CRITICAL_CHUNKS): void {
  const chunks = CRITICAL_CHUNKS[screen];
  if (!chunks) return;

  // High priority for current/next screen
  prefetchChunks({
    chunks,
    priority: 'high',
    requireGoodConnection: false,
    delay: 0,
  });
}

/**
 * Prefetch next likely screens based on current screen
 */
export function prefetchNextScreens(currentScreen: string): void {
  const nextScreens: Record<string, (keyof typeof CRITICAL_CHUNKS)[]> = {
    'chat': ['channel', 'settings', 'profile', 'analytics'],
    'channel': ['chat', 'profile', 'videoCall', 'rewards'],
    'settings': ['chat', 'profile', 'analytics', 'saved'],
    'profile': ['chat', 'settings', 'videoCall', 'saved'],
    'analytics': ['chat', 'settings', 'meshMap'],
    'meshMap': ['chat', 'channel', 'profile'],
    'anonymous': ['chat', 'settings', 'sites'],
    'sites': ['chat', 'profile', 'analytics'],
    'saved': ['chat', 'settings', 'documents'],
    'rewards': ['chat', 'channel', 'profile'],
    'documents': ['chat', 'settings', 'saved'],
    'cryptoCheckout': ['chat', 'settings'],
    'videoCall': ['chat', 'photoEditor', 'profile'],
    'photoEditor': ['chat', 'settings', 'videoCall'],
    'storyViewer': ['chat', 'settings', 'saved'],
  };

  const next = nextScreens[currentScreen];
  if (!next) return;

  // Low priority, delayed, requires good connection
  prefetchChunks({
    chunks: next.flatMap(s => CRITICAL_CHUNKS[s]),
    priority: 'low',
    requireGoodConnection: true,
    delay: 5000, // Wait 5s after initial load
  });
}

/**
 * Prefetch on hover/focus for instant navigation
 */
export function prefetchOnInteraction(
  targetScreen: keyof typeof CRITICAL_CHUNKS,
  element: HTMLElement
): () => void {
  const chunks = CRITICAL_CHUNKS[targetScreen];
  if (!chunks) return () => {};

  const handleEnter = () => {
    prefetchChunks({
      chunks,
      priority: 'high',
      requireGoodConnection: false,
      delay: 0,
    });
  };

  element.addEventListener('mouseenter', handleEnter, { once: true });
  element.addEventListener('focus', handleEnter, { once: true });

  return () => {
    element.removeEventListener('mouseenter', handleEnter);
    element.removeEventListener('focus', handleEnter);
  };
}

/**
 * Prefetch all critical chunks on idle
 */
export function prefetchAllOnIdle(): void {
  if ('requestIdleCallback' in window) {
    requestIdleCallback(() => {
      const allChunks = Object.values(CRITICAL_CHUNKS).flat();
      prefetchChunks({
        chunks: allChunks,
        priority: 'low',
        requireGoodConnection: true,
        delay: 2000,
      });
    }, { timeout: 5000 });
  } else {
    // Fallback for browsers without requestIdleCallback
    setTimeout(() => {
      const allChunks = Object.values(CRITICAL_CHUNKS).flat();
      prefetchChunks({
        chunks: allChunks,
        priority: 'low',
        requireGoodConnection: true,
        delay: 2000,
      });
    }, 3000);
  }
}

/**
 * Initialize prefetching based on current route
 */
export function initPrefetching(currentRoute: string): void {
  // Map routes to screen names
  const routeToScreen: Record<string, keyof typeof CRITICAL_CHUNKS> = {
    '/chat': 'chat',
    '/channel': 'channel',
    '/settings': 'settings',
    '/profile': 'profile',
    '/analytics': 'analytics',
    '/mesh-map': 'meshMap',
    '/anonymous': 'anonymous',
    '/sites': 'sites',
    '/saved': 'saved',
    '/rewards': 'rewards',
    '/documents': 'documents',
    '/crypto-checkout': 'cryptoCheckout',
    '/video-call': 'videoCall',
    '/photo-editor': 'photoEditor',
    '/stories': 'storyViewer',
  };

  const screen = routeToScreen[currentRoute];
  if (screen) {
    // Prefetch current screen immediately
    prefetchForScreen(screen);
    
    // Prefetch next likely screens after delay
    prefetchNextScreens(screen);
  }

  // Prefetch all on idle
  prefetchAllOnIdle();
}

/**
 * Prefetch using <link rel="prefetch"> for better browser support
 * Note: This uses the Vite dev server paths, not production asset paths
 */
export function prefetchViaLink(chunks: string[]): void {
  const quality = getNetworkQuality();
  if (quality?.isSlow) return;

  for (const chunk of chunks) {
    // Skip if already prefetched
    if (document.querySelector(`link[href*="${chunk}"][rel="prefetch"]`)) continue;

    const link = document.createElement('link');
    link.rel = 'prefetch';
    // Use the component path for dev server, Vite will handle the rest
    link.href = `/src/components/${chunk}.tsx`;
    link.as = 'script';
    document.head.appendChild(link);
  }
}

/**
 * Resource hints for critical chunks
 * Only adds preload hints for known entry points that exist
 */
export function addResourceHints(): void {
  const quality = getNetworkQuality();
  if (quality?.isSlow) return;

  // Only preload the main entry point and critical vendor chunks
  // In production, Vite generates proper hashed filenames
  if (import.meta.env.PROD) {
    // In production, we rely on the service worker and Vite's built-in preloading
    return;
  }

  // In development, we can prefetch via the dev server
  const criticalChunks = [
    'ChatScreen',
    'ChannelScreen',
  ];

  for (const chunk of criticalChunks) {
    // Prefetch via link for dev server
    if (!document.querySelector(`link[href*="${chunk}"][rel="prefetch"]`)) {
      const link = document.createElement('link');
      link.rel = 'prefetch';
      link.href = `/src/components/${chunk}.tsx`;
      link.as = 'script';
      document.head.appendChild(link);
    }
  }
}

export type {
  PrefetchConfig,
};
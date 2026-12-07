/**
 * Memory Pressure Management & Background Cache Cleanup
 *
 * Handles:
 * - Memory pressure detection and response
 * - Automatic cache cleanup on background/visibility change
 * - Configurable cache budgets per cache type
 * - Integration with browser Memory API (where available)
 * - Cross-tab coordination via BroadcastChannel
 */

import { mediaCache } from '../media/mediaCache';
import { getCacheStats, clearCache, invalidateCachePrefix } from '../api/cache';
import { getPersistentCacheStats, clearPersistentCache } from '../api/persistentCache';

export interface CacheBudget {
  maxEntries: number;
  maxBytes: number;
  currentEntries: number;
  currentBytes: number;
}

export interface CacheManager {
  name: string;
  getBudget: () => CacheBudget | Promise<CacheBudget>;
  cleanup: (targetReduction: number) => Promise<number>;
  clear: () => Promise<void>;
  lazy?: boolean;
}

const CACHE_MANAGERS = new Map<string, CacheManager>();
const MEMORY_PRESSURE_THRESHOLD = 0.85; // 85% of JS heap limit
const BACKGROUND_CLEANUP_DELAY = 2000; // 2 seconds after background

let memoryCheckInterval: ReturnType<typeof setInterval> | null = null;
let backgroundCleanupTimer: ReturnType<typeof setTimeout> | null = null;
let isBackground = false;
let broadcastChannel: BroadcastChannel | null = null;

export function registerCacheManager(manager: CacheManager): void {
  CACHE_MANAGERS.set(manager.name, manager);
}

export function unregisterCacheManager(name: string): void {
  CACHE_MANAGERS.delete(name);
}

async function getTotalCacheBudget(): Promise<{ entries: number; bytes: number }> {
  let totalEntries = 0;
  let totalBytes = 0;
  
  for (const manager of CACHE_MANAGERS.values()) {
    if (manager.lazy) continue; // Skip lazy caches
    const budget = await manager.getBudget();
    totalEntries += budget.currentEntries;
    totalBytes += budget.currentBytes;
  }
  
  return { entries: totalEntries, bytes: totalBytes };
}

async function performCleanup(targetReductionPercent: number): Promise<number> {
  let totalFreed = 0;
  const budget = await getTotalCacheBudget();
  const targetEntries = Math.floor(budget.entries * targetReductionPercent);
  const targetBytes = Math.floor(budget.bytes * targetReductionPercent);
  
  // Sort managers by size (largest first) for more effective cleanup
  const budgets = await Promise.all(
    Array.from(CACHE_MANAGERS.values())
      .filter(m => !m.lazy)
      .map(async m => ({ manager: m, budget: await m.getBudget() }))
  );
  const sortedManagers = budgets
    .sort((a, b) => b.budget.currentBytes - a.budget.currentBytes)
    .map(b => b.manager);
  
  for (const manager of sortedManagers) {
    const budget = await manager.getBudget();
    const freed = await manager.cleanup(
      Math.max(
        Math.floor(budget.currentEntries * targetReductionPercent),
        Math.floor(budget.currentBytes * targetReductionPercent / 1024)
      )
    );
    totalFreed += freed;
    
    if (totalFreed >= targetBytes) break;
  }
  
  return totalFreed;
}

/**
 * Initialize memory pressure monitoring
 */
export function initMemoryManager(): () => void {
  // Set up BroadcastChannel for cross-tab coordination
  try {
    broadcastChannel = new BroadcastChannel('nova-memory-pressure');
    broadcastChannel.onmessage = (event) => {
      if (event.data?.type === 'memory-pressure') {
        handleMemoryPressure(event.data.severity);
      }
    };
  } catch {
    // BroadcastChannel not supported
  }
  
  // Page Visibility API for background cleanup
  document.addEventListener('visibilitychange', handleVisibilityChange);
  
  // Page Lifecycle API (freeze/resume)
  if ('onfreeze' in document) {
    document.addEventListener('freeze', handleFreeze);
    document.addEventListener('resume', handleResume);
  }
  
  // Memory pressure detection (Chrome/Edge)
  if ('memory' in performance) {
    memoryCheckInterval = setInterval(checkMemoryPressure, 30000);
  }
  
  // Beforeunload cleanup
  window.addEventListener('beforeunload', handleBeforeUnload);
  
  return () => {
    if (memoryCheckInterval) clearInterval(memoryCheckInterval);
    if (backgroundCleanupTimer) clearTimeout(backgroundCleanupTimer);
    if (broadcastChannel) broadcastChannel.close();
    document.removeEventListener('visibilitychange', handleVisibilityChange);
    document.removeEventListener('freeze', handleFreeze);
    document.removeEventListener('resume', handleResume);
    window.removeEventListener('beforeunload', handleBeforeUnload);
  };
}

function handleVisibilityChange(): void {
  if (document.visibilityState === 'hidden') {
    isBackground = true;
    scheduleBackgroundCleanup();
  } else {
    isBackground = false;
    if (backgroundCleanupTimer) {
      clearTimeout(backgroundCleanupTimer);
      backgroundCleanupTimer = null;
    }
  }
}

function scheduleBackgroundCleanup(): void {
  if (backgroundCleanupTimer) clearTimeout(backgroundCleanupTimer);
  backgroundCleanupTimer = setTimeout(async () => {
    if (isBackground) {
      await performBackgroundCleanup();
    }
  }, BACKGROUND_CLEANUP_DELAY);
}

async function handleFreeze(): Promise<void> {
  // Page is about to be frozen - aggressive cleanup
  await performCleanup(0.5); // 50% reduction
  
  // Notify other tabs
  broadcastChannel?.postMessage({
    type: 'memory-pressure',
    severity: 'freeze',
  });
}

function handleResume(): void {
  // Page resumed - warm up critical caches
  isBackground = false;
  if (backgroundCleanupTimer) {
    clearTimeout(backgroundCleanupTimer);
    backgroundCleanupTimer = null;
  }
}

function handleBeforeUnload(): void {
  // Final cleanup on unload
  for (const manager of CACHE_MANAGERS.values()) {
    manager.clear().catch(() => {});
  }
}

function checkMemoryPressure(): void {
  const memory = (performance as any).memory;
  if (!memory) return;
  
  const used = memory.usedJSHeapSize;
  const limit = memory.jsHeapSizeLimit;
  const ratio = used / limit;
  
  if (ratio > MEMORY_PRESSURE_THRESHOLD) {
    handleMemoryPressure(ratio > 0.95 ? 'critical' : 'high');
  }
}

async function handleMemoryPressure(severity: 'high' | 'critical' | 'freeze'): Promise<void> {
  const reduction = severity === 'critical' ? 0.5 : severity === 'freeze' ? 0.6 : 0.3;
  await performCleanup(reduction);
  
  // Notify other tabs
  broadcastChannel?.postMessage({
    type: 'memory-pressure',
    severity,
  });
  
  console.warn(`[MemoryManager] ${severity} memory pressure detected, cleaned ${reduction * 100}%`);
}

async function performBackgroundCleanup(): Promise<void> {
  if (!isBackground) return;
  
  const budget = await getTotalCacheBudget();
  // Only clean if we have significant cache
  if (budget.entries > 100 || budget.bytes > 5 * 1024 * 1024) {
    await performCleanup(0.25); // 25% reduction on background
    console.log('[MemoryManager] Background cleanup completed');
  }
}

/**
 * Get current memory usage stats
 */
export function getMemoryStats(): {
  usedJSHeapSize: number;
  totalJSHeapSize: number;
  jsHeapSizeLimit: number;
  pressureRatio: number;
  cacheBudget: { entries: number; bytes: number } | null;
} | null {
  const memory = (performance as any).memory;
  if (!memory) return null;
  
  return {
    usedJSHeapSize: memory.usedJSHeapSize,
    totalJSHeapSize: memory.totalJSHeapSize,
    jsHeapSizeLimit: memory.jsHeapSizeLimit,
    pressureRatio: memory.usedJSHeapSize / memory.jsHeapSizeLimit,
    cacheBudget: null, // async, would need separate call
  };
}

/**
 * Force immediate cleanup (for testing or manual trigger)
 */
export async function forceCleanup(percent = 0.3): Promise<number> {
  return performCleanup(percent);
}

/**
 * Register the built-in media cache
 */
export function registerMediaCache(): void {
  registerCacheManager({
    name: 'media',
    getBudget: () => {
      return {
        maxEntries: mediaCache.maxEntries,
        maxBytes: mediaCache.maxBytes,
        currentEntries: mediaCache.size(),
        currentBytes: mediaCache.byteSize(),
      };
    },
    cleanup: async (targetCount: number) => {
      // Media cache doesn't have a direct cleanup API, we'd need to extend it
      // For now, return 0
      return 0;
    },
    clear: async () => {
      mediaCache.clear();
    },
  });
}

/**
 * Register the API cache
 */
export function registerApiCache(): void {
  registerCacheManager({
    name: 'api',
    getBudget: () => {
      const stats = getCacheStats();
      return {
        maxEntries: 1000,
        maxBytes: 10 * 1024 * 1024,
        currentEntries: stats.size,
        currentBytes: stats.keys.reduce((sum, key) => {
          // Approximate size - would need actual measurement
          return sum + 1024;
        }, 0),
      };
    },
    cleanup: async (targetCount: number) => {
      // Remove oldest entries
      const stats = getCacheStats();
      const keys = stats.keys.slice(0, targetCount);
      for (const key of keys) {
        invalidateCachePrefix(key);
      }
      return keys.length;
    },
    clear: async () => {
      clearCache();
    },
  });
}

/**
 * Register the persistent API cache
 */
export function registerPersistentApiCache(): void {
  registerCacheManager({
    name: 'persistent-api',
    getBudget: async () => {
      const stats = await getPersistentCacheStats();
      return {
        maxEntries: 500,
        maxBytes: 50 * 1024 * 1024,
        currentEntries: stats.size,
        currentBytes: stats.totalBytes,
      };
    },
    cleanup: async (targetCount: number) => {
      // Would need to implement LRU cleanup in persistentCache
      return 0;
    },
    clear: async () => {
      await clearPersistentCache();
    },
    // Lazy initialization - don't trigger IndexedDB at registration
    lazy: true,
  });
}

/**
 * Initialize all built-in cache managers
 */
export function initBuiltinCaches(): void {
  registerMediaCache();
  registerApiCache();
  registerPersistentApiCache();
}
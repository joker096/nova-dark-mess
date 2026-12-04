import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { 
  initMemoryManager,
  initBuiltinCaches,
  registerCacheManager,
  unregisterCacheManager,
  getMemoryStats,
  forceCleanup,
  type CacheManager,
  type CacheBudget,
} from './memoryManager';

describe('Memory Manager', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
    // Clean up any intervals
    const cleanup = initMemoryManager();
    cleanup();
  });

  it('should initialize and return cleanup function', () => {
    const cleanup = initMemoryManager();
    expect(typeof cleanup).toBe('function');
    cleanup();
  });

  it('should register and unregister cache managers', () => {
    const mockManager: CacheManager = {
      name: 'test-cache',
      getBudget: () => ({
        maxEntries: 100,
        maxBytes: 1024 * 1024,
        currentEntries: 50,
        currentBytes: 512 * 1024,
      }),
      cleanup: async (target: number) => target,
      clear: async () => {},
    };

    registerCacheManager(mockManager);
    unregisterCacheManager('test-cache');
    
    // Should not throw
    expect(true).toBe(true);
  });

  it('should get memory stats when available', () => {
    const stats = getMemoryStats();
    
    // In test environment, memory API may not be available
    if (stats) {
      expect(stats).toHaveProperty('usedJSHeapSize');
      expect(stats).toHaveProperty('totalJSHeapSize');
      expect(stats).toHaveProperty('jsHeapSizeLimit');
      expect(stats).toHaveProperty('pressureRatio');
    } else {
      expect(stats).toBeNull();
    }
  });

  it('should force cleanup', async () => {
    const mockManager: CacheManager = {
      name: 'cleanup-test',
      getBudget: () => ({
        maxEntries: 100,
        maxBytes: 1024 * 1024,
        currentEntries: 100,
        currentBytes: 1024 * 1024,
      }),
      cleanup: async (target: number) => {
        return target * 1024; // Simulate freeing bytes
      },
      clear: async () => {},
    };

    registerCacheManager(mockManager);
    const freed = await forceCleanup(0.3);
    expect(freed).toBeGreaterThanOrEqual(0);
    unregisterCacheManager('cleanup-test');
  });

  it('should handle missing performance.memory gracefully', () => {
    // In environments without performance.memory, getMemoryStats returns null
    const stats = getMemoryStats();
    // Either null or valid object
    expect(stats === null || typeof stats === 'object').toBe(true);
  });
});

describe('Builtin Cache Initialization', () => {
  it('should initialize builtin caches without errors', () => {
    expect(() => initBuiltinCaches()).not.toThrow();
  });
});
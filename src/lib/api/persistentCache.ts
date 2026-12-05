/**
 * Persistent API Cache Layer (IndexedDB)
 *
 * Provides persistent caching across sessions with:
 * - TTL-based expiration with stale-while-revalidate
 * - Background refetch on stale data
 * - Automatic cleanup of expired entries
 * - Size-limited LRU eviction
 * - Sync with in-memory cache for hot data
 */

import { openDB, DBSchema, IDBPDatabase } from 'idb';

interface PersistentCacheEntry<T> {
  key: string;
  data: T;
  timestamp: number;
  accessCount: number;
  lastAccessed: number;
  size: number;
}

interface PersistentCacheDB extends DBSchema {
  cache: {
    key: string;
    value: PersistentCacheEntry<unknown>;
    indexes: { 'by-timestamp': number; 'by-last-accessed': number };
  };
  meta: {
    key: string;
    value: { key: string; totalSize: number; entryCount: number; lastCleanup: number };
  };
}

const CACHE_DB_NAME = 'nova-api-cache';
const CACHE_DB_VERSION = 1;
const STORE_CACHE = 'cache';
const STORE_META = 'meta';
const META_KEY = 'cache-meta';

const DEFAULT_MAX_ENTRIES = 500;
const DEFAULT_MAX_BYTES = 50 * 1024 * 1024; // 50 MB
const DEFAULT_TTL = 30 * 60 * 1000; // 30 minutes
const CLEANUP_INTERVAL = 5 * 60 * 1000; // 5 minutes
const CLEANUP_BATCH_SIZE = 50;

let dbInstance: IDBPDatabase<PersistentCacheDB> | null = null;
let initPromise: Promise<IDBPDatabase<PersistentCacheDB>> | null = null;
let cleanupTimer: ReturnType<typeof setInterval> | null = null;

async function getDB(): Promise<IDBPDatabase<PersistentCacheDB>> {
  if (dbInstance) return dbInstance;
  
  if (!initPromise) {
    initPromise = openDB<PersistentCacheDB>(CACHE_DB_NAME, CACHE_DB_VERSION, {
      upgrade(db) {
        const cacheStore = db.createObjectStore(STORE_CACHE, { keyPath: 'key' });
        cacheStore.createIndex('by-timestamp', 'timestamp');
        cacheStore.createIndex('by-last-accessed', 'lastAccessed');
        
        db.createObjectStore(STORE_META, { keyPath: 'key' });
      },
    });
  }
  
  dbInstance = await initPromise;
  return dbInstance;
}

function estimateSize(data: unknown): number {
  return new TextEncoder().encode(JSON.stringify(data)).length;
}

async function getMeta(): Promise<{ key: string; totalSize: number; entryCount: number; lastCleanup: number }> {
  const db = await getDB();
  return (db.get(STORE_META, META_KEY) as unknown as { key: string; totalSize: number; entryCount: number; lastCleanup: number } | undefined) || { 
    key: META_KEY, 
    totalSize: 0, 
    entryCount: 0, 
    lastCleanup: Date.now() 
  };
}

async function updateMeta(meta: { totalSize: number; entryCount: number; lastCleanup: number }) {
  const db = await getDB();
  await db.put(STORE_META, { ...meta, key: META_KEY });
}

export interface PersistentCacheOptions {
  ttl?: number;
  staleWhileRevalidate?: boolean;
  dedupe?: boolean;
  maxEntries?: number;
  maxBytes?: number;
}

const DEFAULT_OPTIONS: Required<PersistentCacheOptions> = {
  ttl: DEFAULT_TTL,
  staleWhileRevalidate: true,
  dedupe: true,
  maxEntries: DEFAULT_MAX_ENTRIES,
  maxBytes: DEFAULT_MAX_BYTES,
};

const inflight = new Map<string, Promise<unknown>>();

/**
 * Core persistent cached fetch function
 */
export async function persistentCachedFetch<T>(
  key: string,
  fetcher: () => Promise<T>,
  options: PersistentCacheOptions = {}
): Promise<T> {
  const opts = { ...DEFAULT_OPTIONS, ...options };
  const now = Date.now();
  const db = await getDB();
  
  // Check in-memory inflight requests first (deduplication)
  if (opts.dedupe) {
    const existing = inflight.get(key);
    if (existing) {
      return existing as Promise<T>;
    }
  }
  
  // Check persistent cache
  const entry = await db.get(STORE_CACHE, key) as PersistentCacheEntry<T> | undefined;
  
  // Return fresh cached data
  if (entry && now - entry.timestamp < opts.ttl) {
    // Update access stats
    entry.accessCount++;
    entry.lastAccessed = now;
    await db.put(STORE_CACHE, entry);
    return entry.data;
  }
  
  // Return stale data immediately if enabled
  if (entry && opts.staleWhileRevalidate) {
    // Trigger background refetch
    if (!inflight.has(key)) {
      const promise = fetcher()
        .then(async (data) => {
          const newEntry: PersistentCacheEntry<T> = {
            key,
            data,
            timestamp: Date.now(),
            accessCount: 1,
            lastAccessed: Date.now(),
            size: estimateSize(data),
          };
          await db.put(STORE_CACHE, newEntry);
          await updateMetaStats(1, newEntry.size);
          inflight.delete(key);
          return data;
        })
        .catch(async (err) => {
          inflight.delete(key);
          // Keep stale value on error
          return entry.data;
        });
      
      inflight.set(key, promise);
    }
    return entry.data;
  }
  
  // No cached data or stale - fetch fresh
  if (opts.dedupe) {
    const existing = inflight.get(key);
    if (existing) {
      return existing as Promise<T>;
    }
  }
  
  const promise = fetcher()
    .then(async (data) => {
      const newEntry: PersistentCacheEntry<T> = {
        key,
        data,
        timestamp: Date.now(),
        accessCount: 1,
        lastAccessed: Date.now(),
        size: estimateSize(data),
      };
      await db.put(STORE_CACHE, newEntry);
      await updateMetaStats(1, newEntry.size);
      inflight.delete(key);
      return data;
    })
    .catch((err) => {
      inflight.delete(key);
      throw err;
    });
  
  if (opts.dedupe) {
    inflight.set(key, promise);
  }
  
  return promise;
}

async function updateMetaStats(entryDelta: number, sizeDelta: number) {
  const meta = await getMeta();
  meta.entryCount = Math.max(0, meta.entryCount + entryDelta);
  meta.totalSize = Math.max(0, meta.totalSize + sizeDelta);
  await updateMeta(meta);
}

/**
 * Invalidate a specific cache key
 */
export async function invalidatePersistentCache(key: string): Promise<void> {
  const db = await getDB();
  const entry = await db.get(STORE_CACHE, key);
  if (entry) {
    await db.delete(STORE_CACHE, key);
    await updateMetaStats(-1, -entry.size);
  }
  inflight.delete(key);
}

/**
 * Invalidate all keys matching a prefix
 */
export async function invalidatePersistentCachePrefix(prefix: string): Promise<void> {
  const db = await getDB();
  let deletedSize = 0;
  let deletedCount = 0;
  
  const tx = db.transaction(STORE_CACHE, 'readwrite');
  for await (const cursor of tx.store) {
    if (cursor.key.startsWith(prefix)) {
      deletedSize += cursor.value.size;
      deletedCount++;
      await cursor.delete();
    }
  }
  
  if (deletedCount > 0) {
    await updateMetaStats(-deletedCount, -deletedSize);
  }
}

/**
 * Clear entire persistent cache
 */
export async function clearPersistentCache(): Promise<void> {
  const db = await getDB();
  await db.clear(STORE_CACHE);
  await updateMeta({ totalSize: 0, entryCount: 0, lastCleanup: Date.now() });
  inflight.clear();
}

/**
 * Prefetch data without returning (fire-and-forget)
 */
export function persistentPrefetch<T>(
  key: string,
  fetcher: () => Promise<T>,
  options: PersistentCacheOptions = {}
): void {
  persistentCachedFetch(key, fetcher, options).catch(() => {
    // Silently ignore prefetch failures
  });
}

/**
 * Get cached data without fetching (synchronous - from memory if available)
 */
export async function getPersistentCached<T>(key: string): Promise<T | undefined> {
  const db = await getDB();
  const entry = await db.get(STORE_CACHE, key) as PersistentCacheEntry<T> | undefined;
  return entry?.data;
}

/**
 * Check if key has fresh data
 */
export async function hasPersistentFreshData(key: string, ttl = DEFAULT_TTL): Promise<boolean> {
  const db = await getDB();
  const entry = await db.get(STORE_CACHE, key) as PersistentCacheEntry<unknown> | undefined;
  if (!entry) return false;
  return Date.now() - entry.timestamp < ttl;
}

/**
 * Get cache statistics
 */
export async function getPersistentCacheStats() {
  const db = await getDB();
  const meta = await getMeta();
  return {
    size: meta.entryCount,
    totalBytes: meta.totalSize,
    maxEntries: DEFAULT_MAX_ENTRIES,
    maxBytes: DEFAULT_MAX_BYTES,
    lastCleanup: meta.lastCleanup,
    keys: await db.getAllKeys(STORE_CACHE),
  };
}

/**
 * Start automatic cleanup interval
 */
export function startPersistentCacheCleanup(intervalMs = CLEANUP_INTERVAL): () => void {
  if (cleanupTimer) return () => {};
  
  const cleanup = async () => {
    const db = await getDB();
    const now = Date.now();
    const meta = await getMeta();
    let deletedSize = 0;
    let deletedCount = 0;
    
    // Delete expired entries
    const tx2 = db.transaction(STORE_CACHE, 'readwrite');
    for await (const cursor of tx2.store) {
      if (now - cursor.value.timestamp > DEFAULT_TTL * 2) { // Double TTL for hard expiry
        deletedSize += cursor.value.size;
        deletedCount++;
        await cursor.delete();
      }
    }
    
    // LRU eviction if over limits
    if (meta.entryCount > DEFAULT_MAX_ENTRIES || meta.totalSize > DEFAULT_MAX_BYTES) {
      const entries = await db.getAllFromIndex(STORE_CACHE, 'by-last-accessed');
      let toDelete = 0;
      
      if (meta.entryCount > DEFAULT_MAX_ENTRIES) {
        toDelete = Math.max(toDelete, meta.entryCount - DEFAULT_MAX_ENTRIES + CLEANUP_BATCH_SIZE);
      }
      if (meta.totalSize > DEFAULT_MAX_BYTES) {
        let sizeToFree = meta.totalSize - DEFAULT_MAX_BYTES + 1024 * 1024; // 1MB buffer
        for (const entry of entries) {
          if (sizeToFree <= 0) break;
          sizeToFree -= entry.size;
          toDelete++;
        }
      }
      
      for (let i = 0; i < toDelete && i < entries.length; i++) {
        const entry = entries[i];
        await db.delete(STORE_CACHE, entry.key as string);
        deletedSize += entry.size;
        deletedCount++;
      }
    }
    
    if (deletedCount > 0) {
      await updateMetaStats(-deletedCount, -deletedSize);
      meta.lastCleanup = now;
      await updateMeta(meta);
    }
  };
  
  // Run initial cleanup
  cleanup();
  
  // Set up interval
  cleanupTimer = setInterval(cleanup, intervalMs);
  
  return () => {
    if (cleanupTimer) {
      clearInterval(cleanupTimer);
      cleanupTimer = null;
    }
  };
}

/**
 * Stop automatic cleanup
 */
export function stopPersistentCacheCleanup(): void {
  if (cleanupTimer) {
    clearInterval(cleanupTimer);
    cleanupTimer = null;
  }
}

/**
 * Warm up cache with critical keys
 */
export async function warmPersistentCache<T>(
  entries: Array<{ key: string; fetcher: () => Promise<T>; options?: PersistentCacheOptions }>
): Promise<void> {
  await Promise.all(
    entries.map(({ key, fetcher, options }) => 
      persistentCachedFetch(key, fetcher, options).catch(() => {})
    )
  );
}

/**
 * Sync in-memory cache with persistent cache (for hot data)
 */
export async function syncWithMemoryCache<T>(
  key: string,
  memoryCache: Map<string, { data: T; timestamp: number }>,
  ttl: number
): Promise<void> {
  const memEntry = memoryCache.get(key);
  if (!memEntry) return;
  
  if (Date.now() - memEntry.timestamp < ttl) {
    await persistentCachedFetch(key, async () => memEntry.data, { ttl });
  }
}

/**
 * Close database connection
 */
export async function closePersistentCache(): Promise<void> {
  if (dbInstance) {
    await dbInstance.close();
    dbInstance = null;
    initPromise = null;
  }
  stopPersistentCacheCleanup();
}
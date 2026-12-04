# Performance Optimizations Summary

## Overview
Comprehensive performance optimization suite for Nova Dark Messenger covering caching, data minimization, rendering speed, and resource loading.

---

## 1. Caching Strategy

### In-Memory API Cache (`src/lib/api/cache.ts`)
- **TTL-based expiration** with configurable defaults (30s)
- **Stale-while-revalidate** pattern for instant UI updates
- **Request deduplication** prevents duplicate network calls
- **Prefetch support** for anticipatory loading
- **React hook** (`useCachedFetch`) with loading/error states

### Persistent IndexedDB Cache (`src/lib/api/persistentCache.ts`)
- **Survives page reloads** and browser restarts
- **LRU eviction** with configurable entry (500) and byte (50MB) limits
- **Background cleanup** interval (5 min) removes expired entries
- **Automatic sync** with in-memory cache for hot data
- **Stats API** for monitoring cache health

### Media Cache (`src/lib/media/mediaCache.ts`)
- **Bounded LRU** (100 entries / 20MB default)
- **In-memory only** for predictable memory usage
- **Format-agnostic** storage (Uint8Array + MIME)
- **Automatic eviction** when caps exceeded

### Service Worker (`public/sw.js`)
- **Network-first** strategy for fresh content
- **Offline fallback** to cached assets
- **Font caching** (Google Fonts, gstatic) with 1-year TTL
- **Image caching** with 30-day TTL
- **Background sync** for offline messages
- **Push notification** handling

---

## 2. Data Minimization

### Database Optimizations (`src/lib/storage/db.ts`)
- **Composite indexes** for common query patterns:
  - `chatId_timestamp` (message ordering)
  - `chatId_expiresAt` (expiry filtering)
  - `chatId_timestamp_desc` (reverse pagination)
- **Paginated queries** (`getEncryptedMessagesPaginated`) with cursor-based navigation
- **Batch operations** (`batchGetEncryptedMessages`) for multi-chat loading
- **Batch writes** (`batchPutEncryptedRecords`) reduce transaction overhead

### Request Batching (`src/lib/performance/requestBatching.ts`)
- **Automatic batching** of similar requests (same domain/path prefix)
- **Configurable** batch size (10) and wait time (16ms)
- **Priority queue** for critical requests
- **Compression support** (gzip/deflate via CompressionStream API)
- **Adaptive fetching** based on Network Information API
- **Bandwidth-aware** quality selection (high/low quality fetchers)

### Image Optimization (`src/components/LazyMedia.tsx`)
- **Format negotiation** (AVIF → WebP → fallback)
- **Blur placeholder** (LQIP) with 20px blurred preview
- **Responsive images** with `srcset` and `sizes`
- **IntersectionObserver** lazy loading (300px root margin)
- **Priority hints** (`fetchPriority`, `decoding`)
- **Memory cache** integration for instant repeat views

---

## 3. Rendering Speed

### KeepAlive Pattern (`src/components/KeepAlive.tsx`)
- **Screens stay mounted** after first visit
- **Visibility toggle** instead of remount (aria-hidden + inert)
- **Frozen state** preserves last render for instant reactivation
- **Slide animations** with reduced motion support
- **Order tracking** (`useSeenScreens`) ensures first-frame readiness

### Virtualized Lists (`src/components/VirtualizedList.tsx`)
- **Windowed rendering** - only visible items + overscan (6)
- **Variable height support** with post-paint measurement
- **ResizeObserver** for dynamic viewport changes
- **RAF-throttled scroll** handler
- **ARIA roles** for accessibility (log, list, etc.)

### Lazy Component Loading (`src/App.tsx`)
- **All screens lazy-loaded** via `React.lazy`
- **Heavy modals** deferred until needed
- **Whisper WASM preload** on first voice note
- **Module preload disabled** in Vite config for lazy screens

### React Optimization Utilities (`src/lib/performance/reactOptimization.ts`)
- **Custom memo comparators** (shallow, deep, field-specific)
- **Stable callbacks/refs** that don't change across renders
- **Debounced/throttled state** for high-frequency updates
- **Batched state updates** coalesce multiple setState calls
- **Memoized selectors** for derived state
- **Render profiler** (dev only) for identifying slow renders
- **Optimized context** that only updates on actual value change

---

## 4. Resource Loading

### Resource Hints (`index.html`)
```html
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
<link rel="preconnect" href="https://mess.cvr.name" crossorigin />
<link rel="dns-prefetch" href="https://fonts.googleapis.com" />
<link rel="dns-prefetch" href="https://mess.cvr.name" />
<link rel="preload" as="font" type="font/woff2" crossorigin href="/fonts/inter-var.woff2" />
<link rel="preload" as="script" href="/src/main.tsx" />
<link rel="prefetch" href="/src/components/ChatScreen.tsx" />
<link rel="prefetch" href="/src/components/ChannelScreen.tsx" />
<link rel="prefetch" href="/src/components/ProfileScreen.tsx" />
```

### Vite Build Optimizations (`vite.config.ts`)
- **Manual chunk splitting** by feature (screens, crypto, p2p, bots, etc.)
- **Stable chunk names** with content hashes for long-term caching
- **Module preload disabled** to respect lazy loading
- **Gzip + Brotli compression** for all assets
- **CSS code splitting** per chunk
- **Console/debugger stripping** in production
- **Color-mix CSS stripping** reduces ~75KB
- **CSP nonce injection** for secure inline scripts

### PWA Configuration
- **Auto-update** service worker registration
- **Runtime caching** for fonts, images, API responses
- **Maximum file size** 5MB for cached assets
- **Cache-first** for static assets, **network-first** for API

---

## 5. Memory Management

### Memory Pressure Handler (`src/lib/performance/memoryManager.ts`)
- **Memory API monitoring** (Chrome/Edge) every 30s
- **Threshold-based cleanup** at 85% heap usage
- **Cross-tab coordination** via BroadcastChannel
- **Page Lifecycle integration** (freeze/resume/visibilitychange)
- **Background cleanup** (25% reduction after 2s hidden)
- **Cache manager registry** for unified cleanup

### Cache Budgets
| Cache | Max Entries | Max Bytes |
|-------|------------|-----------|
| Media | 100 | 20 MB |
| API (memory) | 1,000 | 10 MB |
| API (persistent) | 500 | 50 MB |

---

## 6. Network Optimization

### Compression
- **Request compression** via CompressionStream (gzip)
- **Response decompression** via DecompressionStream
- **Automatic** for POST/PUT/PATCH with JSON bodies

### Adaptive Fetching
- **Network Information API** detection (effectiveType, downlink, saveData)
- **Quality selection** based on connection:
  - Slow-2G/2G/Data Saver → Low quality fetcher
  - 4G (>5 Mbps) → High quality fetcher
  - 3G/Unknown → Standard fetcher

### Bandwidth Awareness
- **Connection monitoring** with cached results
- **Automatic fallback** when API unavailable
- **Save Data mode** detection for reduced payloads

---

## 7. Metrics & Monitoring

### Cache Statistics
```typescript
// In-memory API cache
getCacheStats() → { size, keys, inflight }

// Persistent cache
getPersistentCacheStats() → { size, totalBytes, maxEntries, maxBytes, lastCleanup, keys }

// Media cache
mediaCache.getStats() → { size, byteSize, maxEntries, maxBytes }
```

### Memory Statistics
```typescript
getMemoryStats() → {
  usedJSHeapSize,
  totalJSHeapSize,
  jsHeapSizeLimit,
  pressureRatio,
}
```

### Batch Statistics
```typescript
getBatchStats() → {
  queuedBatches,
  totalQueuedRequests,
  inflightBatches,
}
```

### Render Profiling (Dev)
```typescript
// Wrap any component
<RenderProfiler name="ChatScreen">
  <ChatScreen />
</RenderProfiler>

// Or use hook
const endTimer = useRenderTimer('ComponentName');
```

---

## 8. Usage Examples

### Using Persistent Cache
```typescript
import { persistentCachedFetch } from '@/lib/performance';

const messages = await persistentCachedFetch(
  `messages:${chatId}`,
  () => api.getMessages(chatId),
  { ttl: 60_000, staleWhileRevalidate: true }
);
```

### Using Batched Fetch
```typescript
import { batchedFetch } from '@/lib/performance';

const result = await batchedFetch(
  'https://api.example.com/user/123',
  () => fetch('/api/user/123').then(r => r.json()),
  { priority: 1 } // High priority bypasses batching
);
```

### Using Adaptive Fetch
```typescript
import { adaptiveFetch } from '@/lib/performance';

const image = await adaptiveFetch(
  '/image.jpg',
  () => fetch('/image.jpg').then(r => r.blob()),
  {
    lowQualityFetcher: () => fetch('/image-thumb.jpg').then(r => r.blob()),
    highQualityFetcher: () => fetch('/image-hd.jpg').then(r => r.blob()),
  }
);
```

### Using React Optimizations
```typescript
import { createMemoComponent, useStableCallback, useMemoized } from '@/lib/performance';

const MemoizedItem = createMemoComponent(ItemComponent, (prev, next) => 
  prev.id === next.id && prev.updatedAt === next.updatedAt
);

const handleClick = useStableCallback(() => doSomething(), [dependency]);

const expensiveValue = useMemoized(() => computeExpensive(data), [data], (a, b) => a.id === b.id);
```

---

## 9. Files Created/Modified

### New Files
```
src/lib/api/persistentCache.ts          # Persistent IndexedDB cache
src/lib/performance/memoryManager.ts    # Memory pressure handling
src/lib/performance/requestBatching.ts  # Request batching & compression
src/lib/performance/reactOptimization.ts # React rendering utilities
src/lib/performance/index.ts            # Centralized exports
PERFORMANCE_OPTIMIZATIONS_SUMMARY.md    # This document
```

### Modified Files
```
src/lib/api/cache.ts                    # Already existed, documented here
src/lib/media/mediaCache.ts             # Already existed, documented here
src/lib/storage/db.ts                   # Added indexes, paginated queries, batch ops
src/components/LazyMedia.tsx            # WebP/AVIF, blur placeholders, srcset
src/components/KeepAlive.tsx            # Already existed, documented here
src/components/VirtualizedList.tsx      # Already existed, documented here
src/App.tsx                             # Already existed, documented here
src/main.tsx                            # Added memory manager init
index.html                              # Added resource hints
vite.config.ts                          # Already optimized, documented here
public/sw.js                            # Already existed, documented here
package.json                            # Added 'idb' dependency
```

---

## 10. Performance Targets

| Metric | Target | Implementation |
|--------|--------|----------------|
| Cold start | <800ms | KeepAlive, lazy screens, modulePreload=false |
| Chat open | <200ms | VirtualizedList, KeepAlive, persistent cache |
| Message send | <50ms | Batched writes, in-memory cache |
| Image load (cached) | <10ms | Media cache, LQIP |
| Memory (idle) | <1%/hr | Memory manager, background cleanup |
| Bundle (gz) | <200KB | Chunk splitting, compression, tree shaking |

---

*Generated: 2026-12-04 | Nova Dark Messenger v1.0.75*
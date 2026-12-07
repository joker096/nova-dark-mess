/**
 * Request Batching & Compression Utilities
 *
 * Provides:
 * - Automatic request batching for similar API calls
 * - Response compression (gzip/deflate)
 * - Request deduplication
 * - Priority queue for critical requests
 * - Bandwidth-aware fetching
 */

type RequestId = string;
type BatchKey = string;

interface BatchedRequest<T = unknown> {
  id: RequestId;
  key: BatchKey;
  fetcher: () => Promise<T>;
  resolve: (value: T) => void;
  reject: (reason: Error) => void;
  priority: number;
  timestamp: number;
}

type QueuedRequest = BatchedRequest<unknown>;

interface BatchConfig {
  maxBatchSize: number;
  maxWaitMs: number;
  priorityThreshold: number;
}

const DEFAULT_CONFIG: BatchConfig = {
  maxBatchSize: 10,
  maxWaitMs: 16, // ~1 frame
  priorityThreshold: 5,
};

const batchQueues = new Map<BatchKey, QueuedRequest[]>();
const batchTimers = new Map<BatchKey, ReturnType<typeof setTimeout>>();
const inflightBatches = new Map<BatchKey, Promise<unknown>>();

function generateRequestId(): RequestId {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

function getBatchKey(url: string, method: string): BatchKey {
  // Group by domain + path prefix (first 2 segments)
  try {
    const u = new URL(url);
    const pathParts = u.pathname.split('/').filter(Boolean);
    const prefix = pathParts.slice(0, 2).join('/');
    return `${u.origin}/${prefix}`;
  } catch {
    return url;
  }
}

/**
 * Batch similar requests together to reduce network overhead
 */
export async function batchedFetch<T>(
  url: string,
  fetcher: () => Promise<T>,
  options: {
    method?: string;
    priority?: number;
    maxWaitMs?: number;
    maxBatchSize?: number;
  } = {}
): Promise<T> {
  const key = getBatchKey(url, options.method || 'GET');
  const config = { 
    ...DEFAULT_CONFIG, 
    maxWaitMs: options.maxWaitMs ?? DEFAULT_CONFIG.maxWaitMs,
    maxBatchSize: options.maxBatchSize ?? DEFAULT_CONFIG.maxBatchSize,
  };
  
  // High priority requests bypass batching
  if ((options.priority ?? 0) >= config.priorityThreshold) {
    return fetcher();
  }
  
  return new Promise((resolve, reject) => {
    const request: BatchedRequest<T> = {
      id: generateRequestId(),
      key,
      fetcher,
      resolve,
      reject,
      priority: options.priority ?? 0,
      timestamp: Date.now(),
    };
    
    const queue = batchQueues.get(key) || [];
    queue.push(request as QueuedRequest);
    batchQueues.set(key, queue);
    
    // Sort by priority (highest first), then by timestamp (oldest first)
    queue.sort((a, b) => b.priority - a.priority || a.timestamp - b.timestamp);
    
    // Limit queue size
    if (queue.length > config.maxBatchSize) {
      const removed = queue.splice(config.maxBatchSize);
      for (const req of removed) {
        req.reject(new Error('Batch queue full'));
      }
    }
    
    // Schedule batch execution
    if (!batchTimers.has(key)) {
      const timer = setTimeout(() => {
        batchTimers.delete(key);
        executeBatch(key, config);
      }, config.maxWaitMs);
      batchTimers.set(key, timer);
    }
  });
}

async function executeBatch(key: BatchKey, config: BatchConfig): Promise<void> {
  const queue = batchQueues.get(key);
  if (!queue || queue.length === 0) return;
  
  batchQueues.delete(key);
  
  // Check if there's already an inflight batch for this key
  if (inflightBatches.has(key)) {
    try {
      const results = await inflightBatches.get(key);
      // Distribute results to waiting requests
      for (let i = 0; i < queue.length; i++) {
        queue[i].resolve(results);
      }
    } catch (err) {
      for (const req of queue) {
        req.reject(err instanceof Error ? err : new Error(String(err)));
      }
    }
    return;
  }
  
  // Create batch promise
  const batchPromise = executeBatchInternal(queue);
  inflightBatches.set(key, batchPromise);
  
  try {
    const results = await batchPromise;
    for (let i = 0; i < queue.length; i++) {
      queue[i].resolve(results);
    }
  } catch (err) {
    for (const req of queue) {
      req.reject(err instanceof Error ? err : new Error(String(err)));
    }
  } finally {
    inflightBatches.delete(key);
  }
}

async function executeBatchInternal(queue: QueuedRequest[]): Promise<unknown> {
  // For GET requests, we can potentially combine them if they're to the same endpoint
  // For now, we execute them in parallel but limit concurrency
  const maxConcurrency = 6;
  const results: unknown[] = [];
  
  for (let i = 0; i < queue.length; i += maxConcurrency) {
    const chunk = queue.slice(i, i + maxConcurrency);
    const chunkResults = await Promise.all(
      chunk.map((req) => req.fetcher())
    );
    results.push(...chunkResults);
  }
  
  // Return first result for single-request batches, array for multi-request
  return queue.length === 1 ? results[0] : results;
}

/**
 * Compress request body using gzip/deflate
 */
export async function compressRequestBody(body: unknown): Promise<Blob> {
  const json = JSON.stringify(body);
  const encoder = new TextEncoder();
  const data = encoder.encode(json);
  
  // Use Compression Streams API (modern browsers)
  if ('CompressionStream' in window) {
    const stream = new CompressionStream('gzip');
    const writer = stream.writable.getWriter();
    writer.write(data);
    writer.close();
    
    const chunks: Uint8Array[] = [];
    const reader = stream.readable.getReader();
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (value) chunks.push(value);
    }
    
    const totalLength = chunks.reduce((sum, chunk) => sum + chunk.length, 0);
    const result = new Uint8Array(totalLength);
    let offset = 0;
    for (const chunk of chunks) {
      result.set(chunk, offset);
      offset += chunk.length;
    }
    
    return new Blob([result], { type: 'application/gzip' });
  }
  
  // Fallback: return uncompressed
  return new Blob([data], { type: 'application/json' });
}

/**
 * Decompress response body
 */
export async function decompressResponseBody(response: Response): Promise<unknown> {
  const contentEncoding = response.headers.get('content-encoding');
  
  if (contentEncoding?.includes('gzip') || contentEncoding?.includes('deflate')) {
    // Check for DecompressionStream support (not available in all environments)
    const DecompressionStreamCtor = typeof window !== 'undefined' ? (window as any).DecompressionStream : undefined;
    if (DecompressionStreamCtor && response.body) {
      const stream = new DecompressionStreamCtor(contentEncoding.includes('gzip') ? 'gzip' : 'deflate');
      const reader = response.body.pipeThrough(stream).getReader();
      
      const chunks: Uint8Array[] = [];
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        if (value) chunks.push(value as Uint8Array);
      }
      
      const totalLength = chunks.reduce((sum, chunk) => sum + chunk.length, 0);
      const result = new Uint8Array(totalLength);
      let offset = 0;
      for (const chunk of chunks) {
        result.set(chunk, offset);
        offset += chunk.length;
      }
      
      const decoder = new TextDecoder();
      return JSON.parse(decoder.decode(result));
    }
  }
  
  return response.json();
}

/**
 * Fetch with automatic compression
 */
export async function compressedFetch(
  url: string,
  options: RequestInit & { compress?: boolean } = {}
): Promise<Response> {
  const { compress = false, body, headers = {}, ...rest } = options;
  
  const fetchOptions: RequestInit = { ...rest, headers: { ...headers } };
  
  if (compress && body && (options.method === 'POST' || options.method === 'PUT' || options.method === 'PATCH')) {
    const compressedBody = await compressRequestBody(body);
    fetchOptions.body = compressedBody;
    (fetchOptions.headers as Record<string, string>)['Content-Encoding'] = 'gzip';
    (fetchOptions.headers as Record<string, string>)['Content-Type'] = 'application/json';
  }
  
  const response = await fetch(url, fetchOptions);
  
  return response;
}

/**
 * Bandwidth-aware fetch that adjusts quality based on connection
 */
export interface BandwidthInfo {
  effectiveType: 'slow-2g' | '2g' | '3g' | '4g' | 'unknown';
  downlink: number; // Mbps
  rtt: number; // ms
  saveData: boolean;
}

let bandwidthInfo: BandwidthInfo | null = null;
let bandwidthUpdatePromise: Promise<BandwidthInfo> | null = null;

export async function getBandwidthInfo(): Promise<BandwidthInfo> {
  if (bandwidthInfo) return bandwidthInfo;
  
  if (bandwidthUpdatePromise) return bandwidthUpdatePromise;
  
  bandwidthUpdatePromise = (async () => {
    const connection = (navigator as any).connection || (navigator as any).mozConnection || (navigator as any).webkitConnection;
    
    if (connection) {
      bandwidthInfo = {
        effectiveType: connection.effectiveType || 'unknown',
        downlink: connection.downlink || 0,
        rtt: connection.rtt || 0,
        saveData: connection.saveData || false,
      };
    } else {
      bandwidthInfo = {
        effectiveType: 'unknown',
        downlink: 0,
        rtt: 0,
        saveData: false,
      };
    }
    
    return bandwidthInfo;
  })();
  
  try {
    return await bandwidthUpdatePromise;
  } finally {
    bandwidthUpdatePromise = null;
  }
}

/**
 * Adaptive fetch that adjusts based on network conditions
 */
export async function adaptiveFetch<T>(
  url: string,
  fetcher: () => Promise<T>,
  options: {
    highQualityFetcher?: () => Promise<T>;
    lowQualityFetcher?: () => Promise<T>;
  } = {}
): Promise<T> {
  const bandwidth = await getBandwidthInfo();
  
  // Use low quality on slow connections or data saver mode
  if (bandwidth.saveData || 
      bandwidth.effectiveType === 'slow-2g' || 
      bandwidth.effectiveType === '2g' ||
      (bandwidth.effectiveType === '3g' && bandwidth.downlink < 1)) {
    if (options.lowQualityFetcher) {
      return options.lowQualityFetcher();
    }
  }
  
  // Use high quality on fast connections
  if (bandwidth.effectiveType === '4g' && bandwidth.downlink > 5 && options.highQualityFetcher) {
    return options.highQualityFetcher();
  }
  
  return fetcher();
}

/**
 * Clear all pending batches
 */
export function clearBatchedRequests(): void {
  for (const timer of batchTimers.values()) {
    clearTimeout(timer);
  }
  batchTimers.clear();
  batchQueues.clear();
  inflightBatches.clear();
}

/**
 * Clear bandwidth info cache (for testing)
 */
export function clearBandwidthInfoCache(): void {
  bandwidthInfo = null;
  bandwidthUpdatePromise = null;
}

/**
 * Get batch queue stats
 */
export function getBatchStats(): {
  queuedBatches: number;
  totalQueuedRequests: number;
  inflightBatches: number;
} {
  let totalQueued = 0;
  for (const queue of batchQueues.values()) {
    totalQueued += queue.length;
  }
  
  return {
    queuedBatches: batchQueues.size,
    totalQueuedRequests: totalQueued,
    inflightBatches: inflightBatches.size,
  };
}
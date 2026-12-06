/**
 * Network Optimization Utilities
 *
 * Provides:
 * - Request compression using CompressionStream (gzip/deflate)
 * - Adaptive loading based on Network Information API
 * - Connection quality detection
 * - Data saver mode detection
 */

// Background Fetch API types (not in standard TypeScript lib)
interface BackgroundFetchManager {
  fetch(id: string, requests: Request[], options: BackgroundFetchOptions): Promise<BackgroundFetchRegistration>;
  get(id: string): Promise<BackgroundFetchRegistration | undefined>;
  getIds(): Promise<string[]>;
}

interface BackgroundFetchRegistration {
  id: string;
  uploadTotal: number;
  uploaded: number;
  downloadTotal: number;
  downloaded: number;
  result: '' | 'success' | 'failure';
  failureReason: string;
  records: BackgroundFetchRecord[];
  matchAll(): Promise<BackgroundFetchRecord[]>;
  addEventListener(type: 'progress' | 'success' | 'error', listener: (event: BackgroundFetchEvent) => void): void;
  removeEventListener(type: 'progress' | 'success' | 'error', listener: (event: BackgroundFetchEvent) => void): void;
}

interface BackgroundFetchRecord {
  request: Request;
  response: Response | null;
}

interface BackgroundFetchEvent extends Event {
  registration: BackgroundFetchRegistration;
  updateUI(title: string): Promise<void>;
}

interface BackgroundFetchOptions {
  title: string;
  icons?: Array<{ src: string; sizes: string; type: string }>;
  downloadTotal?: number;
}

interface BackgroundFetchManager extends EventTarget {
  fetch(id: string, requests: Request[], options: BackgroundFetchOptions): Promise<BackgroundFetchRegistration>;
}

interface ServiceWorkerRegistration {
  backgroundFetch?: BackgroundFetchManager;
}

interface FetchWithCompressionOptions extends RequestInit {
  /** Enable request body compression (gzip) */
  compress?: boolean;
  /** Compression algorithm: 'gzip' | 'deflate' */
  compressionAlgorithm?: 'gzip' | 'deflate';
  /** Minimum body size to compress (bytes) */
  compressionThreshold?: number;
}

interface NetworkQualityInfo {
  /** Effective connection type: 'slow-2g' | '2g' | '3g' | '4g' | 'unknown' */
  effectiveType: string;
  /** Downlink speed in Mbps */
  downlink: number;
  /** Round-trip time in ms */
  rtt: number;
  /** Whether data saver mode is enabled */
  saveData: boolean;
  /** Whether connection is considered "slow" */
  isSlow: boolean;
}

/**
 * Compress request body using CompressionStream
 */
export async function compressRequestBody(
  body: BodyInit | null,
  algorithm: 'gzip' | 'deflate' = 'gzip'
): Promise<ReadableStream<Uint8Array> | null> {
  if (!body) return null;

  // Convert body to Uint8Array
  let data: Uint8Array;
  if (typeof body === 'string') {
    data = new TextEncoder().encode(body);
  } else if (body instanceof ArrayBuffer) {
    data = new Uint8Array(body);
  } else if (body instanceof Blob) {
    data = new Uint8Array(await body.arrayBuffer());
  } else if (body instanceof FormData) {
    // FormData cannot be easily compressed, return as-is
    return null;
  } else if (body instanceof URLSearchParams) {
    data = new TextEncoder().encode(body.toString());
  } else if (body instanceof ReadableStream) {
    // Stream - pipe through compression
    const compressionStream = new CompressionStream(algorithm);
    return body.pipeThrough(compressionStream);
  } else {
    return null;
  }

  // Skip compression for small payloads
  if (data.length < 1024) return null;

  try {
    const compressionStream = new CompressionStream(algorithm);
    const writer = compressionStream.writable.getWriter();
    await writer.write(data as BufferSource);
    await writer.close();
    return compressionStream.readable;
  } catch {
    return null;
  }
}

/**
 * Fetch with optional request compression
 */
export async function fetchWithCompression(
  input: RequestInfo | URL,
  options: FetchWithCompressionOptions = {}
): Promise<Response> {
  const {
    compress = false,
    compressionAlgorithm = 'gzip',
    compressionThreshold = 1024,
    ...fetchOptions
  } = options;

  // Don't compress if body is FormData or already compressed
  if (!compress || !fetchOptions.body) {
    return fetch(input, fetchOptions);
  }

  const body = fetchOptions.body;
  
  // Skip compression for certain body types
  if (
    body instanceof FormData ||
    body instanceof URLSearchParams ||
    (typeof body === 'string' && body.length < compressionThreshold) ||
    (body instanceof Blob && body.size < compressionThreshold) ||
    (body instanceof ArrayBuffer && body.byteLength < compressionThreshold)
  ) {
    return fetch(input, fetchOptions);
  }

  const compressedBody = await compressRequestBody(fetchOptions.body!, 'gzip');
  
  if (!compressedBody) {
    return fetch(input, fetchOptions);
  }

  const headers = new Headers(fetchOptions.headers);
  headers.set('Content-Encoding', 'gzip');
  // Remove Content-Length as it will change after compression
  headers.delete('Content-Length');

  return fetch(input, {
    ...fetchOptions,
    body: compressedBody,
    headers,
    // @ts-expect-error duplex is not in standard RequestInit but required for streaming
    duplex: 'half',
  });
}

/**
 * Get network quality information from Network Information API
 */
export function getNetworkQuality(): NetworkQualityInfo | null {
  if (typeof navigator === 'undefined' || !('connection' in navigator)) {
    return null;
  }

  const connection = (navigator as any).connection || (navigator as any).mozConnection || (navigator as any).webkitConnection;
  
  if (!connection) return null;

  const effectiveType = connection.effectiveType || 'unknown';
  const downlink = connection.downlink || 0;
  const rtt = connection.rtt || 0;
  const saveData = connection.saveData || false;

  // Determine if connection is "slow"
  const isSlow = 
    effectiveType === 'slow-2g' || 
    effectiveType === '2g' || 
    downlink < 1.5 || 
    rtt > 300 ||
    saveData;

  return {
    effectiveType,
    downlink,
    rtt,
    saveData,
    isSlow,
  };
}

/**
 * Hook to monitor network quality changes
 */
export function useNetworkQuality(
  _onChange?: (info: NetworkQualityInfo | null) => void
): NetworkQualityInfo | null {
  // This is a placeholder for a React hook implementation
  // In a real implementation, this would use useState/useEffect
  return getNetworkQuality();
}

/**
 * Check if we should use data-saving mode
 */
export function shouldUseDataSaver(): boolean {
  const quality = getNetworkQuality();
  return quality?.saveData === true || quality?.isSlow === true;
}

/**
 * Get recommended image quality based on network
 */
export function getRecommendedImageQuality(): number {
  const quality = getNetworkQuality();
  if (!quality) return 0.8;
  
  if (quality.isSlow || quality.saveData) return 0.4;
  if (quality.effectiveType === '3g') return 0.6;
  if (quality.effectiveType === '4g') return 0.8;
  return 0.8;
}

/**
 * Get recommended video quality based on network
 */
export function getRecommendedVideoQuality(): 'low' | 'medium' | 'high' {
  const quality = getNetworkQuality();
  if (!quality) return 'medium';
  
  if (quality.isSlow || quality.saveData) return 'low';
  if (quality.effectiveType === '3g') return 'low';
  if (quality.effectiveType === '4g') return 'high';
  return 'medium';
}

/**
 * Get recommended chunk size for streaming based on network
 */
export function getRecommendedChunkSize(): number {
  const quality = getNetworkQuality();
  if (!quality) return 64 * 1024; // 64KB default
  
  if (quality.isSlow || quality.saveData) return 16 * 1024; // 16KB
  if (quality.effectiveType === '3g') return 32 * 1024; // 32KB
  if (quality.effectiveType === '4g') return 128 * 1024; // 128KB
  return 64 * 1024;
}

/**
 * Prefetch critical resources with network awareness
 */
export async function prefetchCriticalResources(
  resources: string[],
  options: { priority?: 'high' | 'low' } = {}
): Promise<void> {
  const quality = getNetworkQuality();
  
  // Don't prefetch on slow connections unless explicitly high priority
  if (quality?.isSlow && options.priority !== 'high') {
    return;
  }

  const link = document.createElement('link');
  link.rel = options.priority === 'high' ? 'preload' : 'prefetch';
  
  for (const resource of resources) {
    const linkClone = link.cloneNode() as HTMLLinkElement;
    linkClone.href = resource;
    linkClone.as = getResourceType(resource);
    if (options.priority === 'high') {
      linkClone.setAttribute('fetchpriority', 'high');
    }
    document.head.appendChild(linkClone);
  }
}

function getResourceType(url: string): string {
  if (url.endsWith('.js')) return 'script';
  if (url.endsWith('.css')) return 'style';
  if (url.match(/\.(woff2?|ttf|eot)$/)) return 'font';
  if (url.match(/\.(png|jpg|jpeg|webp|avif|gif|svg)$/)) return 'image';
  return 'fetch';
}

export async function backgroundFetch(
  id: string,
  requests: RequestInfo[],
  options: BackgroundFetchOptions
): Promise<BackgroundFetchRegistration | null> {
  if (!('BackgroundFetchManager' in window)) {
    console.warn('Background Fetch API not supported');
    return null;
  }

  const registration = await navigator.serviceWorker.ready;
  const bgFetch = (registration as any).backgroundFetch;

  if (!bgFetch) {
    console.warn('Background Fetch not supported');
    return null;
  }

  try {
    const requestList = requests.map((req: RequestInfo) => 
      typeof req === 'string' ? new Request(req) : req
    );
    
    const registration = await bgFetch.fetch(id, requestList, {
      title: options.title,
      icons: options.icons,
      downloadTotal: options.downloadTotal,
    });
    
    return registration;
  } catch (error) {
    console.error('Background fetch failed:', error);
    return null;
  }
}

/**
 * Monitor background fetch progress
 */
export function monitorBackgroundFetch(
  registration: BackgroundFetchRegistration,
  onProgress: (progress: number) => void,
  onComplete: (records: BackgroundFetchRecord[]) => void
): () => void {
  const handleProgress = (event: BackgroundFetchEvent) => {
    const registration = event.registration;
    if (registration.result === 'success') {
      const progress = registration.downloaded / registration.downloadTotal;
      onProgress(progress);
    }
  };

  const handleSuccess = async (event: BackgroundFetchEvent) => {
    const records = await event.registration.matchAll();
    onComplete(records);
  };

  const handleError = (event: BackgroundFetchEvent) => {
    console.error('Background fetch failed:', event.registration.failureReason);
  };

  registration.addEventListener('progress', handleProgress);
  registration.addEventListener('success', handleSuccess);
  registration.addEventListener('error', handleError);

  return () => {
    registration.removeEventListener('progress', handleProgress);
    registration.removeEventListener('success', handleSuccess);
    registration.removeEventListener('error', handleError);
  };
}

export type {
  FetchWithCompressionOptions,
  NetworkQualityInfo,
  BackgroundFetchOptions,
};
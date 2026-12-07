/**
 * Performance Monitoring & Metrics Collection
 *
 * Provides:
 * - Core Web Vitals tracking (LCP, FID, CLS, FCP, TTFB)
 * - Custom metrics (navigation, resource timing, memory)
 * - React component render tracking
 * - Network request monitoring
 * - Battery/CPU awareness
 * - Privacy-preserving local analytics
 */

export interface MetricData {
  name: string;
  value: number;
  rating: 'good' | 'needs-improvement' | 'poor';
  timestamp: number;
  url: string;
  userAgent: string;
  connection?: {
    effectiveType: string;
    downlink: number;
    rtt: number;
  };
  metadata?: Record<string, unknown>;
}

export interface PerformanceConfig {
  enabled: boolean;
  sampleRate: number; // 0-1
  endpoint?: string;
  debug: boolean;
  trackCoreWebVitals: boolean;
  trackResources: boolean;
  trackNavigation: boolean;
  trackMemory: boolean;
  trackReactRenders: boolean;
}

const DEFAULT_CONFIG: PerformanceConfig = {
  enabled: true,
  sampleRate: 0.1, // 10% sampling
  debug: false,
  trackCoreWebVitals: true,
  trackResources: true,
  trackNavigation: true,
  trackMemory: true,
  trackReactRenders: true,
};

let config: PerformanceConfig = { ...DEFAULT_CONFIG };
const metricsBuffer: MetricData[] = [];
const observers = new Map<string, PerformanceObserver>();
let sendTimer: ReturnType<typeof setInterval> | null = null;
let sessionId = crypto.randomUUID();
let pageLoadTime = 0;

const VITAL_THRESHOLDS = {
  LCP: { good: 2500, poor: 4000 },
  FID: { good: 100, poor: 300 },
  CLS: { good: 0.1, poor: 0.25 },
  FCP: { good: 1800, poor: 3000 },
  TTFB: { good: 800, poor: 1800 },
  INP: { good: 200, poor: 500 },
};

function getRating(name: string, value: number): 'good' | 'needs-improvement' | 'poor' {
  const threshold = VITAL_THRESHOLDS[name as keyof typeof VITAL_THRESHOLDS];
  if (!threshold) return 'good';
  if (value <= threshold.good) return 'good';
  if (value >= threshold.poor) return 'poor';
  return 'needs-improvement';
}

function shouldSample(): boolean {
  return Math.random() < config.sampleRate;
}

function createMetric(name: string, value: number, metadata?: Record<string, unknown>): MetricData {
  return {
    name,
    value,
    rating: getRating(name, value),
    timestamp: Date.now(),
    url: window.location.href,
    userAgent: navigator.userAgent,
    connection: getConnectionInfo(),
    metadata,
  };
}

function getConnectionInfo(): MetricData['connection'] {
  const conn = (navigator as any).connection || (navigator as any).mozConnection || (navigator as any).webkitConnection;
  if (!conn) return undefined;
  return {
    effectiveType: conn.effectiveType || 'unknown',
    downlink: conn.downlink || 0,
    rtt: conn.rtt || 0,
  };
}

function bufferMetric(metric: MetricData): void {
  metricsBuffer.push(metric);
  
  // Limit buffer size
  if (metricsBuffer.length > 100) {
    metricsBuffer.shift();
  }
  
  if (config.debug) {
    console.log('[PerfMonitor]', metric.name, metric.value, metric.rating);
  }
}

function sendMetrics(): void {
  if (metricsBuffer.length === 0 || !config.endpoint) return;
  
  const payload = {
    sessionId,
    pageLoadTime,
    metrics: metricsBuffer.splice(0),
    timestamp: Date.now(),
  };
  
  // Use sendBeacon for reliability
  if (navigator.sendBeacon) {
    const blob = new Blob([JSON.stringify(payload)], { type: 'application/json' });
    navigator.sendBeacon(config.endpoint, blob);
  } else {
    // Fallback to fetch
    fetch(config.endpoint, {
      method: 'POST',
      body: JSON.stringify(payload),
      headers: { 'Content-Type': 'application/json' },
      keepalive: true,
    }).catch(() => {});
  }
}

/**
 * Initialize performance monitoring
 */
export function initPerformanceMonitor(userConfig: Partial<PerformanceConfig> = {}): () => void {
  config = { ...DEFAULT_CONFIG, ...userConfig };
  
  if (!config.enabled) return () => {};
  
  sessionId = crypto.randomUUID();
  pageLoadTime = performance.now();
  
  if (config.trackCoreWebVitals) {
    observeCoreWebVitals();
  }
  
  if (config.trackResources) {
    observeResources();
  }
  
  if (config.trackNavigation) {
    observeNavigation();
  }
  
  if (config.trackMemory) {
    observeMemory();
  }
  
  // Periodic flush
  sendTimer = setInterval(sendMetrics, 30000);
  
  // Flush on page hide
  window.addEventListener('pagehide', sendMetrics);
  window.addEventListener('beforeunload', sendMetrics);
  
  // Visibility change flush
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') {
      sendMetrics();
    }
  });
  
  return () => {
    if (sendTimer) clearInterval(sendTimer);
    for (const observer of observers.values()) {
      observer.disconnect();
    }
    observers.clear();
    window.removeEventListener('pagehide', sendMetrics);
    window.removeEventListener('beforeunload', sendMetrics);
  };
}

function observeCoreWebVitals(): void {
  // LCP - Largest Contentful Paint
  observe('largest-contentful-paint', (entries) => {
    const lastEntry = entries[entries.length - 1];
    if (lastEntry) {
      const lcpEntry = lastEntry as PerformanceEntry & { renderTime?: number; loadTime?: number };
      bufferMetric(createMetric('LCP', lcpEntry.renderTime ?? lcpEntry.loadTime ?? lastEntry.startTime));
    }
  });

  // FID - First Input Delay (using Event Timing API)
  observe('first-input', (entries) => {
    for (const entry of entries) {
      const eventEntry = entry as PerformanceEventTiming;
      bufferMetric(createMetric('FID', eventEntry.processingStart - eventEntry.startTime));
    }
  });

  // CLS - Cumulative Layout Shift
  let clsValue = 0;
  let clsEntries: PerformanceEntry[] = [];
  
  observe('layout-shift', (entries) => {
    for (const entry of entries) {
      if (!(entry as any).hadRecentInput) {
        clsValue += (entry as any).value;
        clsEntries.push(entry);
      }
    }
    bufferMetric(createMetric('CLS', clsValue, { entries: clsEntries.length }));
  });

  // FCP - First Contentful Paint
  observe('paint', (entries) => {
    for (const entry of entries) {
      if (entry.name === 'first-contentful-paint') {
        bufferMetric(createMetric('FCP', entry.startTime));
      }
    }
  });

  // TTFB - Time to First Byte (from navigation timing)
  observe('navigation', (entries) => {
    for (const entry of entries) {
      const navEntry = entry as PerformanceNavigationTiming;
      bufferMetric(createMetric('TTFB', navEntry.responseStart - navEntry.requestStart));
    }
  });

  // INP - Interaction to Next Paint (using Event Timing)
  let maxInp = 0;
  observe('event', (entries) => {
    for (const entry of entries) {
      if (entry.entryType === 'event') {
        const eventEntry = entry as PerformanceEventTiming;
        const inp = eventEntry.processingEnd - eventEntry.startTime;
        if (inp > maxInp) {
          maxInp = inp;
        }
      }
    }
    bufferMetric(createMetric('INP', maxInp));
  });
}

function observeResources(): void {
  observe('resource', (entries) => {
    for (const entry of entries) {
      const resourceEntry = entry as PerformanceResourceTiming;
      
      // Only track slow resources (>1s) or errors
      if (resourceEntry.duration > 1000 || resourceEntry.responseStatus >= 400) {
        bufferMetric(createMetric('slow-resource', resourceEntry.duration, {
          name: resourceEntry.name,
          type: resourceEntry.initiatorType,
          status: resourceEntry.responseStatus,
          size: resourceEntry.transferSize,
        }));
      }
    }
  });
}

function observeNavigation(): void {
  observe('navigation', (entries) => {
    for (const entry of entries) {
      const navEntry = entry as PerformanceNavigationTiming;
      
      bufferMetric(createMetric('navigation', navEntry.loadEventEnd - navEntry.fetchStart, {
        type: navEntry.type,
        redirectCount: navEntry.redirectCount,
        domContentLoaded: navEntry.domContentLoadedEventEnd - navEntry.fetchStart,
        loadComplete: navEntry.loadEventEnd - navEntry.fetchStart,
        dns: navEntry.domainLookupEnd - navEntry.domainLookupStart,
        tcp: navEntry.connectEnd - navEntry.connectStart,
        tls: navEntry.secureConnectionStart > 0 ? navEntry.connectEnd - navEntry.secureConnectionStart : 0,
        request: navEntry.responseStart - navEntry.requestStart,
        response: navEntry.responseEnd - navEntry.responseStart,
        domInteractive: navEntry.domInteractive - navEntry.fetchStart,
        domComplete: navEntry.domComplete - navEntry.fetchStart,
      }));
    }
  });
}

function observeMemory(): void {
  // Memory monitoring via performance.memory (Chrome/Edge)
  if ('memory' in performance) {
    const checkMemory = () => {
      const mem = (performance as any).memory;
      const usedMB = mem.usedJSHeapSize / 1024 / 1024;
      const totalMB = mem.totalJSHeapSize / 1024 / 1024;
      const limitMB = mem.jsHeapSizeLimit / 1024 / 1024;
      const pressureRatio = mem.usedJSHeapSize / mem.jsHeapSizeLimit;
      
      bufferMetric(createMetric('memory', usedMB, {
        usedMB,
        totalMB,
        limitMB,
        pressureRatio,
        pressureLevel: pressureRatio > 0.9 ? 'critical' : pressureRatio > 0.75 ? 'high' : 'normal',
      }));
    };
    
    // Check every 30 seconds
    setInterval(checkMemory, 30000);
    checkMemory();
  }
}

function observe(type: string, callback: (entries: PerformanceEntry[]) => void): void {
  try {
    const observer = new PerformanceObserver((list) => {
      callback(list.getEntries());
    });
    observer.observe({ type, buffered: true });
    observers.set(type, observer);
  } catch (err) {
    if (config.debug) {
      console.warn(`[PerfMonitor] Failed to observe ${type}:`, err);
    }
  }
}

/**
 * Track custom metric
 */
export function trackMetric(name: string, value: number, metadata?: Record<string, unknown>): void {
  if (!config.enabled || !shouldSample()) return;
  bufferMetric(createMetric(name, value, metadata));
}

/**
 * Track React component render time
 */
export function trackRender(componentName: string, renderTime: number): void {
  if (!config.enabled || !config.trackReactRenders || !shouldSample()) return;
  bufferMetric(createMetric('react-render', renderTime, { component: componentName }));
}

/**
 * Track API request timing
 */
export function trackApiRequest(
  url: string,
  method: string,
  duration: number,
  status: number,
  size?: number
): void {
  if (!config.enabled || !shouldSample()) return;
  bufferMetric(createMetric('api-request', duration, {
    url,
    method,
    status,
    size,
    success: status >= 200 && status < 400,
  }));
}

/**
 * Track user interaction
 */
export function trackInteraction(
  interactionType: 'click' | 'scroll' | 'input' | 'navigation',
  target: string,
  duration?: number
): void {
  if (!config.enabled || !shouldSample()) return;
  bufferMetric(createMetric('interaction', duration || 0, {
    type: interactionType,
    target,
  }));
}

/**
 * Get current metrics buffer
 */
export function getMetricsBuffer(): MetricData[] {
  return [...metricsBuffer];
}

/**
 * Flush metrics immediately
 */
export function flushMetrics(): void {
  sendMetrics();
}

/**
 * Update configuration
 */
export function setPerformanceConfig(newConfig: Partial<PerformanceConfig>): void {
  config = { ...config, ...newConfig };
}

/**
 * Get current configuration
 */
export function getPerformanceConfig(): PerformanceConfig {
  return { ...config };
}

/**
 * Generate performance report
 */
export function generateReport(): {
  sessionId: string;
  pageLoadTime: number;
  metrics: MetricData[];
  summary: {
    coreWebVitals: Record<string, { value: number; rating: string }>;
    resources: { slow: number; failed: number };
    memory: { avgMB: number; peakMB: number };
    interactions: number;
  };
} {
  const coreWebVitals: Record<string, { value: number; rating: string }> = {};
  let slowResources = 0;
  let failedResources = 0;
  let totalMemory = 0;
  let memoryCount = 0;
  let interactions = 0;
  
  for (const metric of metricsBuffer) {
    if (['LCP', 'FID', 'CLS', 'FCP', 'TTFB', 'INP'].includes(metric.name)) {
      coreWebVitals[metric.name] = { value: metric.value, rating: metric.rating };
    }
    
    if (metric.name === 'slow-resource') {
      slowResources++;
      if ((metric.metadata?.status as number) >= 400) failedResources++;
    }
    
    if (metric.name === 'memory') {
      totalMemory += metric.value;
      memoryCount++;
    }
    
    if (metric.name === 'interaction') {
      interactions++;
    }
  }
  
  return {
    sessionId,
    pageLoadTime,
    metrics: metricsBuffer,
    summary: {
      coreWebVitals,
      resources: { slow: slowResources, failed: failedResources },
      memory: { avgMB: memoryCount ? totalMemory / memoryCount : 0, peakMB: 0 },
      interactions,
    },
  };
}

/**
 * React hook for tracking component renders
 */
export function useRenderTracking(componentName: string) {
  const startRef = { current: performance.now() };
  
  return {
    markRenderStart: () => { startRef.current = performance.now(); },
    markRenderEnd: () => {
      const duration = performance.now() - startRef.current;
      trackRender(componentName, duration);
    },
  };
}
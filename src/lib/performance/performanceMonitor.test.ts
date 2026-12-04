import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { 
  initPerformanceMonitor,
  trackMetric,
  trackRender,
  trackApiRequest,
  trackInteraction,
  getMetricsBuffer,
  flushMetrics,
  setPerformanceConfig,
  getPerformanceConfig,
  generateReport,
  useRenderTracking,
  type MetricData,
  type PerformanceConfig,
} from './performanceMonitor';

describe('Performance Monitor', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.clearAllMocks();
    
    // Mock performance APIs
    Object.defineProperty(global, 'performance', {
      writable: true,
      value: {
        now: vi.fn(() => Date.now()),
        mark: vi.fn(),
        measure: vi.fn(),
        getEntriesByType: vi.fn(() => []),
        getEntriesByName: vi.fn(() => []),
        memory: {
          usedJSHeapSize: 10 * 1024 * 1024,
          totalJSHeapSize: 20 * 1024 * 1024,
          jsHeapSizeLimit: 100 * 1024 * 1024,
        },
      },
    });
    
    // Mock PerformanceObserver
    vi.stubGlobal('PerformanceObserver', vi.fn().mockImplementation(() => ({
      observe: vi.fn(),
      disconnect: vi.fn(),
      takeRecords: vi.fn(() => []),
    })));
    
    // Mock navigator.sendBeacon
    vi.stubGlobal('navigator', {
      sendBeacon: vi.fn().mockReturnValue(true),
      connection: {
        effectiveType: '4g',
        downlink: 10,
        rtt: 50,
      },
    });
    
    // Mock fetch
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true }));
    
    // Mock document.visibilityState
    Object.defineProperty(document, 'visibilityState', {
      writable: true,
      value: 'visible',
    });
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    // Reset config
    setPerformanceConfig({ enabled: false });
  });

  it('should initialize and return cleanup function', () => {
    const cleanup = initPerformanceMonitor({ enabled: true });
    expect(typeof cleanup).toBe('function');
    cleanup();
  });

  it('should track custom metric', () => {
    initPerformanceMonitor({ enabled: true, debug: true, sampleRate: 1 });
    
    trackMetric('test-metric', 123, { foo: 'bar' });
    
    const metrics = getMetricsBuffer();
    expect(metrics).toHaveLength(1);
    expect(metrics[0]).toMatchObject({
      name: 'test-metric',
      value: 123,
      metadata: { foo: 'bar' },
    });
  });

  it('should track React render time', () => {
    initPerformanceMonitor({ enabled: true, trackReactRenders: true, sampleRate: 1 });
    
    trackRender('TestComponent', 16.5);
    
    const metrics = getMetricsBuffer();
    expect(metrics).toHaveLength(1);
    expect(metrics[0]).toMatchObject({
      name: 'react-render',
      value: 16.5,
      metadata: { component: 'TestComponent' },
    });
  });

  it('should track API request', () => {
    initPerformanceMonitor({ enabled: true, sampleRate: 1 });
    
    trackApiRequest('/api/test', 'GET', 250, 200, 1024);
    
    const metrics = getMetricsBuffer();
    expect(metrics).toHaveLength(1);
    expect(metrics[0]).toMatchObject({
      name: 'api-request',
      value: 250,
      metadata: {
        url: '/api/test',
        method: 'GET',
        status: 200,
        size: 1024,
        success: true,
      },
    });
  });

  it('should track user interaction', () => {
    initPerformanceMonitor({ enabled: true, sampleRate: 1 });
    
    trackInteraction('click', 'button.submit', 50);
    
    const metrics = getMetricsBuffer();
    expect(metrics).toHaveLength(1);
    expect(metrics[0]).toMatchObject({
      name: 'interaction',
      value: 50,
      metadata: {
        type: 'click',
        target: 'button.submit',
      },
    });
  });

  it('should get metrics buffer', () => {
    initPerformanceMonitor({ enabled: true, sampleRate: 1 });
    
    trackMetric('metric1', 100);
    trackMetric('metric2', 200);
    
    const metrics = getMetricsBuffer();
    expect(metrics).toHaveLength(2);
  });

  it('should flush metrics', () => {
    initPerformanceMonitor({ enabled: true, sampleRate: 1, endpoint: '/api/metrics' });
    
    trackMetric('flush-test', 123);
    flushMetrics();
    
    // Should have sent via sendBeacon
    expect(navigator.sendBeacon).toHaveBeenCalled();
  });

  it('should generate report', () => {
    initPerformanceMonitor({ enabled: true, sampleRate: 1 });
    
    trackMetric('LCP', 2000);
    trackMetric('FID', 50);
    trackMetric('CLS', 0.05);
    trackMetric('slow-resource', 1500, { status: 200 });
    trackMetric('memory', 25);
    trackMetric('interaction', 10, { type: 'click' });
    
    const report = generateReport();
    
    expect(report).toHaveProperty('sessionId');
    expect(report).toHaveProperty('pageLoadTime');
    expect(report).toHaveProperty('metrics');
    expect(report).toHaveProperty('summary');
    expect(report.summary.coreWebVitals).toHaveProperty('LCP');
    expect(report.summary.coreWebVitals).toHaveProperty('FID');
    expect(report.summary.coreWebVitals).toHaveProperty('CLS');
    expect(report.summary.resources).toMatchObject({ slow: 1, failed: 0 });
    expect(report.summary.memory.avgMB).toBe(25);
    expect(report.summary.interactions).toBe(1);
  });

  it('should update configuration', () => {
    setPerformanceConfig({ sampleRate: 0.5, debug: true });
    
    const config = getPerformanceConfig();
    expect(config.sampleRate).toBe(0.5);
    expect(config.debug).toBe(true);
  });

  it('should get current configuration', () => {
    const config = getPerformanceConfig();
    expect(config).toHaveProperty('enabled');
    expect(config).toHaveProperty('sampleRate');
    expect(config).toHaveProperty('trackCoreWebVitals');
  });

  it('should respect sampling rate', () => {
    initPerformanceMonitor({ enabled: true, sampleRate: 0, debug: true });
    
    // With 0 sample rate, no metrics should be recorded
    trackMetric('sampled-metric', 100);
    
    const metrics = getMetricsBuffer();
    expect(metrics).toHaveLength(0);
  });

  it('should not track when disabled', () => {
    initPerformanceMonitor({ enabled: false });
    
    trackMetric('disabled-metric', 100);
    
    const metrics = getMetricsBuffer();
    expect(metrics).toHaveLength(0);
  });

  it('should provide useRenderTracking hook', () => {
    initPerformanceMonitor({ enabled: true, trackReactRenders: true, sampleRate: 1 });
    
    const { markRenderStart, markRenderEnd } = useRenderTracking('TestComponent');
    
    markRenderStart();
    // Simulate some work
    markRenderEnd();
    
    const metrics = getMetricsBuffer();
    expect(metrics).toHaveLength(1);
    expect(metrics[0].name).toBe('react-render');
    expect(metrics[0].metadata?.component).toBe('TestComponent');
  });

  it('should handle missing performance.memory gracefully', () => {
    // Remove memory property
    const perf = { ...global.performance };
    delete (perf as any).memory;
    Object.defineProperty(global, 'performance', {
      writable: true,
      value: perf,
    });
    
    expect(() => initPerformanceMonitor({ enabled: true, trackMemory: true })).not.toThrow();
  });

  it('should handle missing PerformanceObserver gracefully', () => {
    vi.stubGlobal('PerformanceObserver', undefined);
    
    expect(() => initPerformanceMonitor({ enabled: true, trackCoreWebVitals: true })).not.toThrow();
  });
});
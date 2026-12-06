/**
 * Performance Optimization Exports
 *
 * Centralized exports for all performance-related utilities
 */

// Memory Management
export {
  initMemoryManager,
  initBuiltinCaches,
  registerCacheManager,
  unregisterCacheManager,
  getMemoryStats,
  forceCleanup,
} from './memoryManager';

// Request Batching & Compression
export {
  batchedFetch,
  compressedFetch,
  adaptiveFetch,
  compressRequestBody,
  decompressResponseBody,
  getBandwidthInfo,
  clearBatchedRequests,
  clearBandwidthInfoCache,
  getBatchStats,
  type BandwidthInfo,
} from './requestBatching';

// React Rendering Optimizations
export {
  createMemoComponent,
  shallowEqual,
  deepEqual,
  createPropsComparator,
  useStableCallback,
  useStableRef,
  useMemoized,
  useDebouncedState,
  useThrottledState,
  VirtualizedItem,
  useIntersectionObserver,
  RenderProfiler,
  useSkipRender,
  createStableHandler,
  useBatchedState,
  createSelector,
  useLazyInitialState,
  createOptimizedContext,
  useRenderTimer,
} from './reactOptimization';

// PWA Manager
export {
  initPWA,
  promptInstall,
  skipWaiting,
  subscribeToPWAState,
  getPWAState,
  registerAppShortcuts,
  registerPeriodicSync,
  registerBackgroundSync,
  isPWA,
  canInstall,
  createOfflineIndicator,
  createInstallPrompt,
  createUpdateNotification,
} from '../pwa/pwaManager';

// Performance Monitor
export {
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
} from './performanceMonitor';
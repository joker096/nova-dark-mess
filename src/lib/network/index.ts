export {
  compressRequestBody,
  fetchWithCompression,
  getNetworkQuality,
  shouldUseDataSaver,
  getRecommendedImageQuality,
  getRecommendedVideoQuality,
  getRecommendedChunkSize,
  prefetchCriticalResources,
  backgroundFetch,
  monitorBackgroundFetch,
  type FetchWithCompressionOptions,
  type NetworkQualityInfo,
  type BackgroundFetchOptions,
} from './networkUtils';

export {
  useNetworkQuality,
  useAdaptiveLoading,
  useAdaptiveImage,
  useAdaptiveVideo,
} from './useNetworkQuality';

export {
  prefetchChunks,
  prefetchForScreen,
  prefetchNextScreens,
  prefetchOnInteraction,
  prefetchAllOnIdle,
  initPrefetching,
  prefetchViaLink,
  addResourceHints,
  CRITICAL_CHUNKS,
  type PrefetchConfig,
} from './prefetchChunks.js';
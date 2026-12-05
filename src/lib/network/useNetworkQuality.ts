import { useState, useEffect, useCallback } from 'react';
import { getNetworkQuality, NetworkQualityInfo } from './networkUtils';

/**
 * Hook to monitor network quality changes
 * Uses the Network Information API to detect connection quality changes
 */
export function useNetworkQuality(): NetworkQualityInfo | null {
  const [quality, setQuality] = useState<NetworkQualityInfo | null>(() => {
    if (typeof navigator !== 'undefined' && 'connection' in navigator) {
      return getNetworkQuality();
    }
    return null;
  });

  useEffect(() => {
    if (typeof navigator === 'undefined' || !('connection' in navigator)) {
      return;
    }

    const connection = (navigator as any).connection || 
                       (navigator as any).mozConnection || 
                       (navigator as any).webkitConnection;
    
    if (!connection) return;

    const handleChange = () => {
      const quality = getNetworkQuality();
      setQuality(quality);
    };

    connection.addEventListener('change', handleChange);
    
    return () => {
      connection.removeEventListener('change', handleChange);
    };
  }, []);

  return quality;
}

/**
 * Hook for adaptive resource loading based on network quality
 */
export function useAdaptiveLoading<T>(
  fetchFn: () => Promise<T>,
  options: {
    lowQualityFetch?: () => Promise<T>;
    fallbackData?: T;
    deps?: React.DependencyList;
  } = {}
): { data: T | null; isLoading: boolean; error: Error | null; quality: ReturnType<typeof getNetworkQuality> } {
  const [data, setData] = useState<T | null>(options.fallbackData ?? null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  const quality = getNetworkQuality();
  const isSlow = quality?.isSlow ?? false;

  const fetchData = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    
    try {
      // Use low quality fetch on slow connections if provided
      const fetchToUse = isSlow && options.lowQualityFetch ? options.lowQualityFetch : fetchFn;
      const result = await fetchToUse();
      setData(result);
    } catch (err) {
      setError(err as Error);
      // Try fallback if available
      if (options.fallbackData !== undefined) {
        setData(options.fallbackData);
      }
    } finally {
      setIsLoading(false);
    }
  }, [fetchFn, options.lowQualityFetch, options.fallbackData, isSlow]);

  useEffect(() => {
    fetchData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, options.deps ?? [fetchData]);

  return { data, isLoading, error, quality };
}

/**
 * Hook for adaptive image loading
 */
export function useAdaptiveImage(
  src: string,
  options: {
    lowQualitySrc?: string;
    placeholder?: string;
    quality?: number;
  } = {}
): { src: string; quality: number } {
  const quality = useNetworkQuality();
  const isSlow = quality?.isSlow ?? false;
  const saveData = quality?.saveData ?? false;

  const imageQuality = isSlow || saveData 
    ? (options.lowQualitySrc ? 0.4 : 0.5)
    : (options.quality ?? 0.8);

  const finalSrc = isSlow && options.lowQualitySrc ? options.lowQualitySrc : src;

  return { src: finalSrc, quality: imageQuality };
}

/**
 * Hook for adaptive video quality
 */
export function useAdaptiveVideo(
  sources: Array<{ src: string; quality: 'low' | 'medium' | 'high'; type: string }>,
  fallbackQuality: 'low' | 'medium' | 'high' = 'medium'
): { selectedSource: typeof sources[0]; quality: 'low' | 'medium' | 'high' } {
  const quality = getNetworkQuality();
  const isSlow = quality?.isSlow ?? false;
  const saveData = quality?.saveData ?? false;

  let selectedQuality: 'low' | 'medium' | 'high' = fallbackQuality;
  
  if (isSlow || saveData) {
    selectedQuality = 'low';
  } else if (quality?.effectiveType === '3g') {
    selectedQuality = 'low';
  } else if (quality?.effectiveType === '4g') {
    selectedQuality = 'high';
  }

  const selectedSource = sources.find(s => s.quality === selectedQuality) ?? 
                         sources.find(s => s.quality === fallbackQuality) ?? 
                         sources[0];

  return { selectedSource, quality: selectedQuality };
}
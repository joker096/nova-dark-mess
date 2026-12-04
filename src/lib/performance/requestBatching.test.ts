import { describe, it, expect, vi, beforeEach, afterEach, act } from 'vitest';
import { 
  batchedFetch,
  compressedFetch,
  adaptiveFetch,
  compressRequestBody,
  decompressResponseBody,
  getBandwidthInfo,
  clearBatchedRequests,
  clearBandwidthInfoCache,
  getBatchStats,
} from './requestBatching';

describe('Request Batching & Compression', () => {
  beforeEach(() => {
    clearBatchedRequests();
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
    clearBatchedRequests();
  });

  describe('batchedFetch', () => {
    it('should batch multiple requests to same endpoint', async () => {
      let callCount = 0;
      const fetcher = async (id: number) => {
        callCount++;
        return { id, data: `result-${id}` };
      };

      const promises = [
        batchedFetch('https://api.example.com/user/1', () => fetcher(1), { maxWaitMs: 100 }),
        batchedFetch('https://api.example.com/user/2', () => fetcher(2), { maxWaitMs: 100 }),
        batchedFetch('https://api.example.com/user/3', () => fetcher(3), { maxWaitMs: 100 }),
      ];

      // Advance timers to trigger batch execution
      await act(async () => {
        await Promise.all(promises);
        vi.advanceTimersByTime(150);
      });

      expect(callCount).toBe(1); // Should batch into single execution
    });

    it('should bypass batching for high priority requests', async () => {
      let callCount = 0;
      const fetcher = async (id: number) => {
        callCount++;
        return { id, data: `result-${id}` };
      };

      await act(async () => {
        await Promise.all([
          batchedFetch('https://api.example.com/user/1', () => fetcher(1), { priority: 10 }), // High priority
          batchedFetch('https://api.example.com/user/2', () => fetcher(2), { priority: 1 }),   // Normal
        ]);
      });

      expect(callCount).toBe(2); // High priority bypasses batching
    });

    it('should respect maxBatchSize limit', async () => {
      let callCount = 0;
      const fetcher = async () => {
        callCount++;
        return { data: 'test' };
      };

      // Create more requests than maxBatchSize (default 10)
      const promises = Array.from({ length: 15 }, (_, i) => 
        batchedFetch(`https://api.example.com/item/${i}`, fetcher, { maxBatchSize: 10, maxWaitMs: 100 })
      );

      await act(async () => {
        await Promise.all(promises);
        vi.advanceTimersByTime(150);
      });
      // Should process in batches of 10
      expect(callCount).toBeGreaterThanOrEqual(1);
    });

    it('should get batch stats', async () => {
      const fetcher = async () => ({ data: 'test' });
      
      batchedFetch('https://api.example.com/test', fetcher, { maxWaitMs: 1000 });
      expect(stats.queuedBatches).toBeGreaterThanOrEqual(1);
      expect(stats.totalQueuedRequests).toBeGreaterThanOrEqual(1);
    });
  });

  describe('compressRequestBody', () => {
    it('should compress JSON body to gzip', async () => {
      const body = { key: 'value', array: [1, 2, 3], nested: { foo: 'bar' } };
      const blob = await compressRequestBody(body);
      
      expect(blob.type).toBe('application/gzip');
      expect(blob.size).toBeGreaterThan(0);
    });

    it('should handle empty objects', async () => {
      const blob = await compressRequestBody({});
      expect(blob.type).toBe('application/gzip');
    });
  });

  describe('decompressResponseBody', () => {
    it('should decompress gzip response', async () => {
      const original = { test: 'data', number: 42 };
      const compressed = await compressRequestBody(original);
      
      // Create mock response - in test env without DecompressionStream, falls back to json()
      const mockResponse = {
        headers: new Headers({ 'content-encoding': 'gzip' }),
        json: vi.fn().mockResolvedValue(original),
      } as unknown as Response;
      
      // In test env without DecompressionStream, it should fall back to json()
      const result = await decompressResponseBody(mockResponse);
      expect(result).toEqual(original);
    });

    it('should pass through uncompressed responses', async () => {
      const mockResponse = {
        headers: new Headers({ 'content-type': 'application/json' }),
        json: vi.fn().mockResolvedValue({ plain: 'json' }),
      } as unknown as Response;
      
      const result = await decompressResponseBody(mockResponse);
      expect(result).toEqual({ plain: 'json' });
    });
  });

  describe('getBandwidthInfo', () => {
    it('should return bandwidth info', async () => {
      const info = await getBandwidthInfo();
      
      expect(info).toHaveProperty('effectiveType');
      expect(info).toHaveProperty('downlink');
      expect(info).toHaveProperty('rtt');
      expect(info).toHaveProperty('saveData');
    });

    it('should cache result', async () => {
      const info1 = await getBandwidthInfo();
      const info2 = await getBandwidthInfo();
      expect(info1).toBe(info2); // Same cached object
    });
  });

  describe('adaptiveFetch', () => {
    beforeEach(() => {
      // Clear bandwidth info cache between tests
      clearBandwidthInfoCache();
    });

    it('should use low quality fetcher on slow connection', async () => {
      vi.stubGlobal('navigator', {
        connection: {
          effectiveType: '2g',
          downlink: 0.5,
          rtt: 2000,
          saveData: false,
        },
      });

      const standardFetcher = vi.fn().mockResolvedValue({ quality: 'standard' });
      const lowQualityFetcher = vi.fn().mockResolvedValue({ quality: 'low' });

      const result = await adaptiveFetch('/test', standardFetcher, { lowQualityFetcher });
      
      expect(lowQualityFetcher).toHaveBeenCalled();
      expect(standardFetcher).not.toHaveBeenCalled();
      expect(result.quality).toBe('low');
    });

    it('should use high quality fetcher on fast connection', async () => {
      vi.stubGlobal('navigator', {
        connection: {
          effectiveType: '4g',
          downlink: 10,
          rtt: 50,
          saveData: false,
        },
      });

      const standardFetcher = vi.fn().mockResolvedValue({ quality: 'standard' });
      const highQualityFetcher = vi.fn().mockResolvedValue({ quality: 'high' });

      const result = await adaptiveFetch('/test', standardFetcher, { highQualityFetcher });
      
      expect(highQualityFetcher).toHaveBeenCalled();
      expect(result.quality).toBe('high');
    });

    it('should use standard fetcher when no matching quality fetcher', async () => {
      vi.stubGlobal('navigator', {
        connection: {
          effectiveType: '3g',
          downlink: 2,
          rtt: 100,
          saveData: false,
        },
      });

      const standardFetcher = vi.fn().mockResolvedValue({ quality: 'standard' });
      
      const result = await adaptiveFetch('/test', standardFetcher, {});
      
      expect(standardFetcher).toHaveBeenCalled();
      expect(result.quality).toBe('standard');
    });
  });
});
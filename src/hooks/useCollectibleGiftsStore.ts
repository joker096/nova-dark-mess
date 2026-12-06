import { useStateStoreWithApi, getStore } from '@/lib/state';
import { useCallback, useMemo } from 'react';

import type { CollectibleGiftSeries, CollectibleGift } from '@/lib/collectibleGifts';

const SERIES_PREFIX = 'nova_collectible_series_';
const GIFT_PREFIX = 'nova_collectible_gift_';
const CHANGE_EVENT = 'nova:collectible:change';

interface UseCollectibleGiftsStoreReturn {
  getAllSeries: () => CollectibleGiftSeries[];
  getSeriesById: (seriesId: string) => CollectibleGiftSeries | undefined;
  saveSeries: (series: CollectibleGiftSeries) => void;
  deleteSeries: (seriesId: string) => void;
  getGiftsForSeries: (seriesId: string) => CollectibleGift[];
  saveGiftsForSeries: (seriesId: string, gifts: CollectibleGift[]) => void;
  claimGift: (seriesId: string, giftCode: string, claimerFingerprint: string, deviceHash?: string) => CollectibleGift | null;
  getUserGiftShelf: (fingerprint: string) => CollectibleGift[];
  subscribeChanges: (callback: () => void) => () => void;
}

const giftLogStore = getStore('giftLog') as any;

export function useCollectibleGiftsStore(): UseCollectibleGiftsStoreReturn {
  const getAllSeries = useCallback((): CollectibleGiftSeries[] => {
    if (typeof window === 'undefined') return [];
    const state = giftLogStore?.getState();
    const series = state?.gifts || [];
    return series.sort((a: any, b: any) => b.createdAt - a.createdAt);
  }, []);

  const getSeriesById = useCallback((seriesId: string) => {
    const state = giftLogStore?.getState();
    const series = state?.gifts || [];
    return series.find((s: any) => s.id === seriesId);
  }, []);

  const saveSeries = useCallback((series: any) => {
    if (!giftLogStore) return;
    giftLogStore.setState((prev: any) => {
      const existing = prev.gifts?.findIndex((s: any) => s.id === series.id) ?? -1;
      let updatedGifts;
      if (existing >= 0) {
        updatedGifts = [...prev.gifts];
        updatedGifts[existing] = series;
      } else {
        updatedGifts = [...(prev.gifts || []), series];
      }
      return { ...prev, gifts: updatedGifts };
    });
    window.dispatchEvent(new CustomEvent('nova:collectible:change', { detail: { seriesId: series.id } }));
  }, []);

  const deleteSeries = useCallback((seriesId: string) => {
    if (!giftLogStore) return;
    giftLogStore.setState((prev: any) => ({
      ...prev,
      gifts: (prev.gifts || []).filter((s: any) => s.id !== seriesId)
    }));
    window.dispatchEvent(new CustomEvent('nova:collectible:change', { detail: { seriesId, deleted: true } }));
  }, []);

  const getGiftsForSeries = useCallback((seriesId: string) => {
    // Gifts for a series are stored in the shelf with seriesId
    const state = giftLogStore?.getState();
    return state?.shelf?.filter((g: any) => g.seriesId === seriesId) || [];
  }, []);

  const saveGiftsForSeries = useCallback((seriesId: string, gifts: any[]) => {
    if (!giftLogStore) return;
    giftLogStore.setState((prev: any) => {
      const otherGifts = (prev.shelf || []).filter((g: any) => g.seriesId !== seriesId);
      return { ...prev, shelf: [...otherGifts, ...gifts.map(g => ({ ...g, seriesId }))] };
    });
    window.dispatchEvent(new CustomEvent('nova:collectible:change', { detail: { seriesId } }));
  }, []);

  const claimGift = useCallback((seriesId: string, giftCode: string, claimerFingerprint: string, deviceHash?: string) => {
    const gifts = giftLogStore?.getState()?.shelf || [];
    const giftIndex = gifts.findIndex((g: any) => g.code === giftCode && g.seriesId === seriesId);
    if (giftIndex === -1) return null;
    
    const gift = gifts[giftIndex];
    if (gift.claimedBy) return null;
    
    gifts[giftIndex] = {
      ...gift,
      claimedBy: claimerFingerprint,
      claimedAt: Date.now(),
      ownerDeviceHash: deviceHash,
    };
    giftLogStore?.setState((prev: any) => ({
      ...prev,
      shelf: gifts
    }));
    return gifts[giftIndex];
  }, []);

  const getUserGiftShelf = useCallback((fingerprint: string) => {
    const state = giftLogStore?.getState();
    return (state?.shelf || [])
      .filter((g: any) => g.claimedBy === fingerprint)
      .sort((a: any, b: any) => b.claimedAt! - a.claimedAt!);
  }, []);

  const subscribeChanges = useCallback((callback: () => void) => {
    if (typeof window === 'undefined') return () => {};
    const listener = () => callback();
    window.addEventListener('nova:collectible:change', listener);
    window.addEventListener('storage', listener);
    return () => {
      window.removeEventListener('nova:collectible:change', listener);
      window.removeEventListener('storage', listener);
    };
  }, []);

  return {
    getAllSeries,
    getSeriesById,
    saveSeries,
    deleteSeries,
    getGiftsForSeries,
    saveGiftsForSeries,
    claimGift,
    getUserGiftShelf,
    subscribeChanges,
  };
}
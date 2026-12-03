import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { useToast } from '../../lib/ui/NovaToast';
import {
  IconGift as Gift,
  IconX as X,
  IconSearch as Search,
  IconFilter as Filter,
  IconStar as Star,
  IconAward as Award,
  IconSparkles as Sparkles,
  IconLock as Lock,
  IconKey as Key,
  IconEye as Eye,
  IconCopy as Copy,
  IconCheck as Check,
  IconLoader2 as Loader2,
  IconAlertCircle as AlertCircle,
} from '@tabler/icons-react';
import { Typography } from '../../lib/ui';
import { LazyMedia } from '../LazyMedia';
import {
  CollectibleGiftSeries,
  CollectibleGift,
  GiftRarity,
  GiftOccasion,
  getAllSeries,
  getRarityColor,
  getRarityLabel,
  getOccasionLabel,
  claimGift,
  initializeDefaultSeries,
  subscribeCollectibleChanges,
} from '../../lib/collectibleGifts';
import { claimCollectibleGiftOnServer, fetchCollectibleSeries } from '../../lib/collectibleApi';

interface CollectibleGiftPickerProps {
  isOpen: boolean;
  onClose: () => void;
  onGiftClaimed?: (gift: CollectibleGift, series: CollectibleGiftSeries) => void;
  currentFingerprint: string;
}

export const CollectibleGiftPicker: React.FC<CollectibleGiftPickerProps> = ({
  isOpen,
  onClose,
  onGiftClaimed,
  currentFingerprint,
}) => {
  const { t } = useLanguage();
  const { show: showToast } = useToast();
  const [allSeries, setAllSeries] = useState<CollectibleGiftSeries[]>([]);
  const [selectedSeries, setSelectedSeries] = useState<CollectibleGiftSeries | null>(null);
  const [seriesGifts, setSeriesGifts] = useState<CollectibleGift[]>([]);
  const [selectedFilter, setSelectedFilter] = useState<'all' | 'available' | 'claimed'>('available');
  const [searchQuery, setSearchQuery] = useState('');
  const [claimingCode, setClaimingCode] = useState('');
  const [isClaiming, setIsClaiming] = useState(false);
  const [claimError, setClaimError] = useState<string | null>(null);
  const [claimSuccess, setClaimSuccess] = useState<{ gift: CollectibleGift; series: CollectibleGiftSeries } | null>(null);
  const [loading, setLoading] = useState(false);
  const [view, setView] = useState<'catalog' | 'claim' | 'series'>('catalog');

  const loadSeries = useCallback(async () => {
    setLoading(true);
    try {
      // Initialize default series if empty
      await initializeDefaultSeries();
      
      // Load from localStorage first for instant UI
      const localSeries = getAllSeries();
      setAllSeries(localSeries);
      
      // Then try to fetch from server for updates
      try {
        const serverSeries = await fetchCollectibleSeries();
        setAllSeries(serverSeries);
      } catch (err) {
        console.warn('[CollectibleGiftPicker] Failed to load from server, using local data', err);
      }
    } catch (err) {
      console.error('[CollectibleGiftPicker] Failed to load series', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    loadSeries();
    const unsub = subscribeCollectibleChanges(loadSeries);
    return unsub;
  }, [isOpen, loadSeries]);

  useEffect(() => {
    if (!selectedSeries) {
      setSeriesGifts([]);
      return;
    }
    // Load gifts for selected series from localStorage
    const gifts = getAllSeries().find(s => s.id === selectedSeries.id);
    // For now, we'll need to fetch from server or use local data
    // Since gifts are stored per-series in localStorage, we can load them
    const SERIES_PREFIX = 'nova_collectible_gift_';
    try {
      const data = localStorage.getItem(`${SERIES_PREFIX}${selectedSeries.id}`);
      if (data) {
        setSeriesGifts(JSON.parse(data));
      } else {
        setSeriesGifts([]);
      }
    } catch {
      setSeriesGifts([]);
    }
  }, [selectedSeries]);

  const filteredSeries = useMemo(() => {
    let result = allSeries;
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      result = result.filter(s => 
        s.name.toLowerCase().includes(q) || 
        s.description.toLowerCase().includes(q) ||
        s.occasion.toLowerCase().includes(q)
      );
    }
    return result;
  }, [allSeries, searchQuery]);

  const filteredGifts = useMemo(() => {
    if (!selectedSeries) return [];
    let result = seriesGifts;
    if (selectedFilter === 'available') {
      result = result.filter(g => !g.claimedBy);
    } else if (selectedFilter === 'claimed') {
      result = result.filter(g => g.claimedBy === currentFingerprint);
    }
    return result;
  }, [seriesGifts, selectedFilter, currentFingerprint, selectedSeries]);

  const availableCount = useMemo(() => 
    seriesGifts.filter(g => !g.claimedBy).length, [seriesGifts]);
  const claimedCount = useMemo(() => 
    seriesGifts.filter(g => g.claimedBy === currentFingerprint).length, [seriesGifts, currentFingerprint]);

  const handleClaimByCode = async (code: string) => {
    if (!code.trim() || isClaiming) return;
    
    setIsClaiming(true);
    setClaimError(null);
    setClaimSuccess(null);
    
    try {
      // Try to claim locally first (for gifts generated locally)
      let claimedGift: CollectibleGift | null = null;
      let claimedSeries: CollectibleGiftSeries | null = null;
      
      for (const series of allSeries) {
        const localGift = claimGift(series.id, code.trim(), currentFingerprint);
        if (localGift) {
          claimedGift = localGift;
          claimedSeries = series;
          break;
        }
      }
      
      // If not found locally, try server
      if (!claimedGift) {
        for (const series of allSeries) {
          try {
            const serverGift = await claimCollectibleGiftOnServer(series.id, code.trim(), currentFingerprint);
            claimedGift = serverGift;
            claimedSeries = series;
            // Also save locally
            claimGift(series.id, code.trim(), currentFingerprint);
            break;
          } catch (err) {
            // Continue to next series
          }
        }
      }
      
      if (!claimedGift || !claimedSeries) {
        setClaimError(t('collectibleGift.invalidCode', { defaultValue: 'Invalid or already claimed gift code' }));
        return;
      }
      
      setClaimSuccess({ gift: claimedGift, series: claimedSeries });
      setClaimingCode('');
      showToast(t('collectibleGift.claimed', { defaultValue: 'Gift claimed successfully!' }), { tone: 'success' });
      
      if (onGiftClaimed) {
        onGiftClaimed(claimedGift, claimedSeries);
      }
      
      // Refresh series list
      loadSeries();
    } catch (err) {
      console.error('[CollectibleGiftPicker] Claim failed', err);
      setClaimError(t('collectibleGift.claimFailed', { defaultValue: 'Failed to claim gift. Please try again.' }));
    } finally {
      setIsClaiming(false);
    }
  };

  const handleSelectSeries = (series: CollectibleGiftSeries) => {
    setSelectedSeries(series);
    setView('series');
  };

  const handleBackToCatalog = () => {
    setSelectedSeries(null);
    setView('catalog');
  };

  const handleShowClaimModal = () => {
    setView('claim');
  };

  const handleCloseClaimModal = () => {
    setView(selectedSeries ? 'series' : 'catalog');
    setClaimError(null);
    setClaimSuccess(null);
    setClaimingCode('');
  };

  if (!isOpen) return null;

  return (
    <div
      onClick={() => onClose()}
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/85 p-3 backdrop-blur-md animate-in fade-in duration-200 sm:items-center"
    >
      <div
        onClick={(event) => event.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby={view === 'catalog' ? 'catalog-title' : view === 'series' ? 'series-title' : 'claim-title'}
        data-testid="collectible-gift-picker"
        className="w-full max-w-2xl max-h-[90vh] space-y-4 rounded-3xl border border-[var(--nova-border-color)] bg-[var(--nova-surface)] p-4 text-[var(--nova-text-primary)] shadow-2xl animate-in slide-in-from-bottom-3 duration-250 flex flex-col"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[var(--nova-border-color)] pb-3 flex-shrink-0">
          <div className="flex items-center gap-2">
            <div className="flex h-11 w-11 items-center justify-center rounded-full bg-gradient-to-br from-amber-400 to-rose-500 text-white">
              <Gift className="h-5 w-5" />
            </div>
            <div>
              <Typography.Title size="sm" as="h3" id={view === 'catalog' ? 'catalog-title' : view === 'series' ? 'series-title' : 'claim-title'} className="leading-tight">
                {view === 'catalog' ? t('collectibleGift.catalogTitle', { defaultValue: 'Collectible Gifts' }) : 
                 view === 'series' ? selectedSeries?.name : 
                 t('collectibleGift.claimTitle', { defaultValue: 'Claim Gift' })}
              </Typography.Title>
              <p className="nova-caption text-[var(--nova-text-muted)]">
                {view === 'catalog' ? t('collectibleGift.catalogSubtitle', { defaultValue: 'Browse and claim limited edition collectibles' }) :
                 view === 'series' ? `${availableCount} ${t('collectibleGift.available', { defaultValue: 'available' })} · ${claimedCount} ${t('collectibleGift.owned', { defaultValue: 'owned' })}` :
                 t('collectibleGift.claimSubtitle', { defaultValue: 'Enter a gift code to claim your collectible' })}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1">
            {view === 'series' && (
              <button
                type="button"
                onClick={handleBackToCatalog}
                disabled={loading}
                aria-label={t('common.back', 'Back')}
                className="flex h-11 w-11 items-center justify-center rounded-full bg-[var(--nova-overlay-weak)] text-[var(--nova-text-secondary)] transition hover:bg-[var(--nova-overlay-medium)] disabled:opacity-50"
              >
                <IconChevronLeft className="h-4 w-4" />
              </button>
            )}
            {view === 'claim' && (
              <button
                type="button"
                onClick={handleCloseClaimModal}
                disabled={loading}
                aria-label={t('common.back', 'Back')}
                className="flex h-11 w-11 items-center justify-center rounded-full bg-[var(--nova-overlay-weak)] text-[var(--nova-text-secondary)] transition hover:bg-[var(--nova-overlay-medium)] disabled:opacity-50"
              >
                <IconChevronLeft className="h-4 w-4" />
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              aria-label={t('common.close')}
              className="flex h-11 w-11 items-center justify-center rounded-full bg-[var(--nova-overlay-weak)] text-[var(--nova-text-secondary)] transition hover:bg-[var(--nova-overlay-medium)] disabled:opacity-50"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto space-y-4">
          {view === 'catalog' && (
            <>
              {/* Search & Filter */}
              <div className="flex items-center gap-2 p-2 bg-[var(--nova-overlay-weak)] rounded-2xl">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--nova-text-muted)]" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={t('collectibleGift.searchPlaceholder', { defaultValue: 'Search series...' })}
                    className="w-full pl-10 pr-4 py-2 rounded-xl bg-transparent text-[var(--nova-text-primary)] placeholder-[var(--nova-text-muted)] focus:outline-none"
                  />
                </div>
              </div>

              {/* Series Grid */}
              {loading ? (
                <div className="flex items-center justify-center py-12">
                  <Loader2 className="h-6 w-6 animate-spin text-[var(--nova-accent-color)]" />
                </div>
              ) : filteredSeries.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-12 text-center">
                  <Gift className="h-12 w-12 text-[var(--nova-text-muted)] mb-4" />
                  <Typography.Title size="sm" className="text-[var(--nova-text-secondary)]">
                    {searchQuery 
                      ? t('collectibleGift.noResults', { defaultValue: 'No series match your search' })
                      : t('collectibleGift.noSeries', { defaultValue: 'No collectible series available yet' })}
                  </Typography.Title>
                  <p className="text-sm text-[var(--nova-text-muted)] mt-1">
                    {searchQuery ? t('collectibleGift.tryDifferentSearch', { defaultValue: 'Try a different search term' }) : t('collectibleGift.checkBackLater', { defaultValue: 'Check back later for new releases' })}
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-1">
                  {filteredSeries.map((series) => (
                    <button
                      key={series.id}
                      type="button"
                      onClick={() => handleSelectSeries(series)}
                      className="group relative p-3 rounded-2xl border border-[var(--nova-border-color)] bg-[var(--nova-surface-high)] hover:border-[var(--nova-accent-color)]/30 hover:bg-[var(--nova-accent-color)]/5 transition-all text-left"
                    >
                      <div className="flex items-start gap-3">
                        <div className="relative flex h-14 w-14 shrink-0 items-center justify-center rounded-xl overflow-hidden bg-white/5 border border-white/10">
                          <LazyMedia
                            src={series.animationUrl || series.imageUrl || ''}
                            alt={series.name}
                            className="w-full h-full object-cover"
                          />
                          <div className="absolute top-1 right-1">
                            <span className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full nova-caption font-semibold bg-gradient-to-r ${getRarityColor(series.rarity)} text-white`}>
                              <Star className="w-2.5 h-2.5" />
                              {getRarityLabel(series.rarity).slice(0, 3)}
                            </span>
                          </div>
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="font-medium truncate">{series.name}</div>
                          <div className="nova-caption text-[var(--nova-text-muted)] truncate mt-0.5">{series.description}</div>
                          <div className="flex items-center gap-2 mt-2 nova-caption text-[var(--nova-text-muted)]">
                            <span className="flex items-center gap-1">
                              <Award className="h-3 w-3" />
                              {series.claimedCount}/{series.totalSupply} {t('collectibleGift.claimed', { defaultValue: 'claimed' })}
                            </span>
                            <span className="flex items-center gap-1">
                              <Sparkles className="h-3 w-3" />
                              {t(`collectibleGift.occasion.${series.occasion === 'just-because' ? 'justBecause' : series.occasion}`, { defaultValue: getOccasionLabel(series.occasion) })}
                            </span>
                          </div>
                          <div className="flex items-center gap-2 mt-1 nova-caption">
                            <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full nova-caption font-medium bg-gradient-to-r ${getRarityColor(series.rarity)} text-white`}>
                              {getRarityLabel(series.rarity)}
                            </span>
                            {series.plan && (
                              <span className="flex items-center gap-1 px-2 py-0.5 rounded-full nova-caption font-medium bg-amber-500/20 text-amber-300 border border-amber-500/30">
                                <Key className="h-2.5 w-2.5" />
                                {series.plan.replace('premium_', '').replace('premium', '30')}d
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                      <div className="absolute bottom-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity">
                        <IconChevronRight className="h-4 w-4 text-[var(--nova-text-muted)]" />
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </>
          )}

          {view === 'series' && selectedSeries && (
            <>
              {/* Series Header */}
              <div className="p-3 rounded-2xl bg-gradient-to-br from-amber-500/10 via-rose-500/5 to-violet-500/10 border border-white/10">
                <div className="flex items-center gap-3">
                  <div className="relative flex h-16 w-16 shrink-0 items-center justify-center rounded-xl overflow-hidden bg-white/5 border border-white/10">
                    <LazyMedia
                      src={selectedSeries.animationUrl || selectedSeries.imageUrl || ''}
                      alt={selectedSeries.name}
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute top-1 right-1">
                      <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full nova-caption font-semibold bg-gradient-to-r ${getRarityColor(selectedSeries.rarity)} text-white`}>
                        <Star className="h-3 w-3" />
                        {getRarityLabel(selectedSeries.rarity)}
                      </span>
                    </div>
                  </div>
                  <div className="flex-1 min-w-0">
                    <Typography.Title size="sm" className="leading-tight">{selectedSeries.name}</Typography.Title>
                    <p className="nova-caption text-[var(--nova-text-muted)] mt-0.5">{selectedSeries.description}</p>
                    <div className="flex items-center gap-3 mt-2 nova-caption text-[var(--nova-text-muted)]">
                      <span className="flex items-center gap-1">
                        <Award className="h-3 w-3" />
                        {selectedSeries.claimedCount}/{selectedSeries.totalSupply} {t('collectibleGift.claimed', { defaultValue: 'claimed' })}
                      </span>
                      <span className="flex items-center gap-1">
                        <Sparkles className="h-3 w-3" />
                        {t(`collectibleGift.occasion.${selectedSeries.occasion === 'just-because' ? 'justBecause' : selectedSeries.occasion}`, { defaultValue: getOccasionLabel(selectedSeries.occasion) })}
                      </span>
                      {availableCount > 0 && (
                        <span className="flex items-center gap-1 text-emerald-400">
                          <Check className="h-3 w-3" />
                          {availableCount} {t('collectibleGift.available', { defaultValue: 'available' })}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Filter Tabs */}
              <div className="flex items-center gap-1 p-1 bg-[var(--nova-overlay-weak)] rounded-xl">
                {(['available', 'claimed', 'all'] as const).map(filter => (
                  <button
                    key={filter}
                    type="button"
                    onClick={() => setSelectedFilter(filter)}
                    className={`flex-1 px-3 py-1.5 rounded-lg text-sm font-medium transition ${
                      selectedFilter === filter
                        ? 'bg-[var(--nova-accent-color)] text-white'
                        : 'text-[var(--nova-text-secondary)] hover:text-[var(--nova-text-primary)] hover:bg-[var(--nova-surface)]'
                    }`}
                  >
                    {filter === 'available' ? t('collectibleGift.available', { defaultValue: 'Available' }) :
                     filter === 'claimed' ? t('collectibleGift.owned', { defaultValue: 'Owned' }) :
                     t('collectibleGift.all', { defaultValue: 'All' })}
                  </button>
                ))}
              </div>

              {/* Gifts Grid */}
              {filteredGifts.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-12 text-center">
                  <Gift className="h-12 w-12 text-[var(--nova-text-muted)] mb-4" />
                  <Typography.Title size="sm" className="text-[var(--nova-text-secondary)]">
                    {selectedFilter === 'available' 
                      ? t('collectibleGift.noAvailable', { defaultValue: 'No available gifts in this series' })
                      : selectedFilter === 'claimed'
                      ? t('collectibleGift.noOwned', { defaultValue: 'You don\'t own any gifts from this series yet' })
                      : t('collectibleGift.noGifts', { defaultValue: 'No gifts in this series' })}
                  </Typography.Title>
                  {selectedFilter === 'available' && availableCount === 0 && (
                    <p className="text-sm text-[var(--nova-text-muted)] mt-1">
                      {t('collectibleGift.fullyClaimed', { defaultValue: 'All gifts have been claimed' })}
                    </p>
                  )}
                  {selectedFilter !== 'available' && (
                    <button
                      type="button"
                      onClick={handleShowClaimModal}
                      className="mt-4 rounded-lg bg-[var(--nova-accent-color)] px-4 py-2 text-sm font-bold text-white shadow shadow-[var(--nova-accent-color)]/30 hover:bg-[var(--nova-accent-color)]/90 transition"
                    >
                      <Key className="h-4 w-4 inline mr-1" />
                      {t('collectibleGift.claimByCode', { defaultValue: 'Claim by Code' })}
                    </button>
                  )}
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 p-1">
                  {filteredGifts.map((gift) => (
                    <div
                      key={gift.id}
                      className={`relative p-3 rounded-xl border transition ${
                        gift.claimedBy === currentFingerprint
                          ? 'border-emerald-500/30 bg-emerald-500/5'
                          : gift.claimedBy
                          ? 'border-amber-500/30 bg-amber-500/5'
                          : 'border-[var(--nova-border-color)] bg-[var(--nova-surface-high)] hover:border-[var(--nova-accent-color)]/30'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-2">
                        <span className="font-mono nova-caption text-[var(--nova-text-muted)]">
                          #{gift.serialNumber}
                        </span>
                        {gift.claimedBy === currentFingerprint && (
                          <span className="flex items-center gap-1 nova-caption font-medium text-emerald-400">
                            <Check className="h-2.5 w-2.5" />
                            {t('collectibleGift.owned', { defaultValue: 'Owned' })}
                          </span>
                        )}
                        {gift.claimedBy && gift.claimedBy !== currentFingerprint && (
                          <span className="flex items-center gap-1 nova-caption text-amber-300">
                            <Lock className="h-2.5 w-2.5" />
                            {t('collectibleGift.claimed', { defaultValue: 'Claimed' })}
                          </span>
                        )}
                        {!gift.claimedBy && (
                          <span className="flex items-center gap-1 nova-caption text-emerald-400">
                            <Key className="h-2.5 w-2.5" />
                            {t('collectibleGift.available', { defaultValue: 'Available' })}
                          </span>
                        )}
                      </div>
                      
                      {gift.claimedBy === currentFingerprint && (
                        <div className="font-mono nova-caption text-[var(--nova-text-muted)] bg-[var(--nova-overlay-weak)] p-1.5 rounded break-all">
                          {gift.code}
                        </div>
                      )}
                      
                      {!gift.claimedBy && (
                        <button
                          type="button"
                          onClick={() => {
                            setClaimingCode(gift.code);
                            handleShowClaimModal();
                          }}
                          className="w-full mt-2 rounded-lg bg-[var(--nova-accent-color)] px-3 py-1.5 nova-caption font-bold text-white shadow shadow-[var(--nova-accent-color)]/30 hover:bg-[var(--nova-accent-color)]/90 transition"
                        >
                          {t('collectibleGift.claimThis', { defaultValue: 'Claim This Gift' })}
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </>
          )}

          {view === 'claim' && (
            <div className="space-y-4">
              <div className="p-3 rounded-2xl bg-[var(--nova-overlay-weak)] border border-[var(--nova-border-color)]">
                <Typography.Title size="sm" className="mb-2">{t('collectibleGift.enterCode', { defaultValue: 'Enter Gift Code' })}</Typography.Title>
                <p className="nova-caption text-[var(--nova-text-muted)] mb-3">
                  {t('collectibleGift.enterCodeDesc', { defaultValue: 'Enter the NOVA-COLLECTIBLE code you received to claim your gift.' })}
                </p>
                <input
                  type="text"
                  value={claimingCode}
                  onChange={(e) => setClaimingCode(e.target.value.toUpperCase())}
                  placeholder="NOVA-COLLECTIBLE-..."
                  className="w-full px-4 py-3 rounded-xl bg-[var(--nova-surface)] border border-[var(--nova-border-color)] text-[var(--nova-text-primary)] placeholder-[var(--nova-text-muted)] focus:outline-none focus:border-[var(--nova-accent-color)] font-mono text-sm"
                  disabled={isClaiming}
                  autoFocus
                />
              </div>

              {claimError && (
                <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400 text-sm flex items-center gap-2">
                  <AlertCircle className="h-4 w-4 flex-shrink-0" />
                  {claimError}
                </div>
              )}

              {claimSuccess && (
                <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 animate-in zoom-in-95">
                  <div className="flex items-center gap-3 mb-3">
                    <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-500/20 text-emerald-400">
                      <Check className="h-6 w-6" />
                    </div>
                    <div>
                      <Typography.Title size="sm" className="text-emerald-400">
                        {t('collectibleGift.claimSuccess', { defaultValue: 'Gift Claimed!' })}
                      </Typography.Title>
                      <p className="nova-caption text-[var(--nova-text-muted)]">{claimSuccess.series.name} · #{claimSuccess.gift.serialNumber}</p>
                    </div>
                  </div>
                  <div className="font-mono nova-caption text-[var(--nova-text-muted)] bg-[var(--nova-overlay-weak)] p-2 rounded break-all mb-3">
                    {claimSuccess.gift.code}
                  </div>
                  <button
                    type="button"
                    onClick={handleCloseClaimModal}
                    className="w-full rounded-lg bg-emerald-500 px-4 py-2 text-sm font-bold text-white hover:bg-emerald-500/90 transition"
                  >
                    {t('common.done', 'Done')}
                  </button>
                </div>
              )}

              {!claimSuccess && (
                <button
                  type="button"
                  onClick={() => handleClaimByCode(claimingCode)}
                  disabled={isClaiming || !claimingCode.trim()}
                  className="w-full rounded-lg bg-[var(--nova-accent-color)] px-4 py-3 text-base font-bold text-white shadow shadow-[var(--nova-accent-color)]/30 hover:bg-[var(--nova-accent-color)]/90 transition disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                >
                  {isClaiming ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      {t('collectibleGift.claiming', { defaultValue: 'Claiming...' })}
                    </>
                  ) : (
                    <>
                      <Key className="h-4 w-4" />
                      {t('collectibleGift.claim', { defaultValue: 'Claim Gift' })}
                    </>
                  )}
                </button>
              )}

              <button
                type="button"
                onClick={handleCloseClaimModal}
                className="w-full rounded-lg bg-[var(--nova-overlay-weak)] px-4 py-2 text-sm font-medium text-[var(--nova-text-secondary)] hover:bg-[var(--nova-overlay-medium)] transition"
              >
                {t('common.cancel')}
              </button>
            </div>
          )}
        </div>

        {/* Footer Actions (Catalog view only) */}
        {view === 'catalog' && (
          <div className="flex items-center justify-between gap-2 border-t border-[var(--nova-border-color)] pt-3 flex-shrink-0">
            <button
              type="button"
              onClick={handleShowClaimModal}
              className="flex-1 flex items-center justify-center gap-2 rounded-xl bg-[var(--nova-overlay-weak)] px-4 py-2.5 text-sm font-medium text-[var(--nova-text-secondary)] hover:bg-[var(--nova-overlay-medium)] transition"
            >
              <Key className="h-4 w-4" />
              {t('collectibleGift.claimByCode', { defaultValue: 'Claim by Code' })}
            </button>
            <button
              type="button"
              onClick={loadSeries}
              disabled={loading}
              className="flex-1 flex items-center justify-center gap-2 rounded-xl bg-[var(--nova-accent-color)] px-4 py-2.5 text-sm font-bold text-white shadow shadow-[var(--nova-accent-color)]/30 hover:bg-[var(--nova-accent-color)]/90 transition disabled:opacity-60"
            >
              <Loader2 className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
              {t('common.refresh', 'Refresh')}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

import { IconChevronLeft, IconChevronRight } from '@tabler/icons-react';
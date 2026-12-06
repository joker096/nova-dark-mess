import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { useToast } from '../../lib/ui/NovaToast';
import { IconGift as Gift, IconX as X, IconLock as Lock, IconStar as Star, IconAward as Award, IconSparkles as Sparkles, IconEye as Eye, IconCopy as Copy, IconShare as Share, IconExternalLink as ExternalLink, IconUserShare as UserShare, IconCheck as Check } from '@tabler/icons-react';
import { Typography } from '../../lib/ui';
import { LazyMedia } from '../LazyMedia';
import {
  getUserGiftShelf,
  getAllSeries,
  getRarityColor,
  getRarityLabel,
  getOccasionLabel,
  subscribeCollectibleChanges,
  initializeDefaultSeries,
  verifySeriesSignature,
  verifyGiftSignature,
  type CollectibleGiftSeries,
  type CollectibleGift,
} from '../../lib/collectibleGifts';
import { fetchCollectibleSeries, fetchCollectibleGifts, claimCollectibleGiftOnServer, transferCollectibleGiftOnServer } from '../../lib/collectibleApi';

interface GiftShelfProps {
  isOpen: boolean;
  onClose: () => void;
  currentFingerprint: string;
}

export const GiftShelf: React.FC<GiftShelfProps> = ({
  isOpen,
  onClose,
  currentFingerprint,
}) => {
  const { t } = useLanguage();
  const { show: showToast } = useToast();
  const [userGifts, setUserGifts] = useState<CollectibleGift[]>([]);
  const [allSeries, setAllSeries] = useState<CollectibleGiftSeries[]>([]);
  const [selectedFilter, setSelectedFilter] = useState<'all' | 'owned' | 'missing'>('owned');
  const [selectedGift, setSelectedGift] = useState<CollectibleGift | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [transferTarget, setTransferTarget] = useState<string>('');
  const [isTransferModalOpen, setIsTransferModalOpen] = useState(false);

  const selectedSeries = useMemo(() => {
    if (!selectedGift) return undefined;
    return allSeries.find(s => s.id === selectedGift.seriesId);
  }, [selectedGift, allSeries]);
  const [isTransferring, setIsTransferring] = useState(false);
  const [loading, setLoading] = useState(false);

  const loadLocalData = useCallback(() => {
    const gifts = getUserGiftShelf(currentFingerprint);
    setUserGifts(gifts);
    setAllSeries(getAllSeries());
  }, [currentFingerprint]);

  const loadFromServer = useCallback(async () => {
    setLoading(true);
    try {
      const [series, gifts] = await Promise.all([
        fetchCollectibleSeries(),
        (async () => {
          const allGifts: CollectibleGift[] = [];
          const seriesList = await fetchCollectibleSeries();
          for (const s of seriesList) {
            const gs = await fetchCollectibleGifts(s.id);
            allGifts.push(...gs);
          }
          return allGifts;
        })(),
      ]);
      setAllSeries(series);
      const localGifts = getUserGiftShelf(currentFingerprint);
      const mergedGifts = [...gifts, ...localGifts.filter(lg => !gifts.some(g => g.id === lg.id))];
      setUserGifts(mergedGifts);
    } catch (err) {
      console.warn('[GiftShelf] Failed to load from server, using local data', err);
      loadLocalData();
    } finally {
      setLoading(false);
    }
  }, [currentFingerprint, loadLocalData]);

  // Verify signatures for display
  const [verifiedGifts, setVerifiedGifts] = useState<Set<string>>(new Set());
  const [verifiedSeries, setVerifiedSeries] = useState<Set<string>>(new Set());

  useEffect(() => {
    initializeDefaultSeries();
    loadFromServer();
    loadLocalData();
    const unsub = subscribeCollectibleChanges(loadLocalData);
    return unsub;
  }, [currentFingerprint, loadFromServer, loadLocalData]);

  useEffect(() => {
    const checkSignatures = async () => {
      const verifiedG = new Set<string>();
      const verifiedS = new Set<string>();
      for (const gift of userGifts) {
        const series = allSeries.find(s => s.id === gift.seriesId);
        if (series && series.creatorPublicKey && gift.signature) {
          const valid = await verifyGiftSignature(gift, series);
          if (valid) verifiedG.add(gift.id);
        }
      }
      for (const series of allSeries) {
        if (series.creatorPublicKey && series.signature) {
          const valid = await verifySeriesSignature(series);
          if (valid) verifiedS.add(series.id);
        }
      }
      setVerifiedGifts(verifiedG);
      setVerifiedSeries(verifiedS);
    };
    checkSignatures();
  }, [userGifts, allSeries]);

  const ownedGifts = useMemo(() => userGifts, [userGifts]);
  const missingCount = useMemo(() => {
    let missing = 0;
    for (const series of allSeries) {
      missing += series.totalSupply - series.claimedCount;
    }
    return missing;
  }, [allSeries]);

  const filteredGifts = useMemo(() => {
    if (selectedFilter === 'owned') return ownedGifts;
    if (selectedFilter === 'missing') {
      return [];
    }
    return ownedGifts;
  }, [ownedGifts, selectedFilter]);

  const handleCopyCode = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedId(code);
      setTimeout(() => setCopiedId(null), 2000);
    } catch { }
  };

  const handleShare = async (gift: any) => {
    if (navigator.share) {
      try {
        const series = allSeries.find(s => s.id === gift.seriesId);
        await navigator.share({
          title: `Collectible Gift: ${series?.name ?? gift.seriesId}`,
          text: `I just got a ${gift.rarity} collectible gift! Serial #${gift.serialNumber} of ${gift.totalSupply}`,
        });
      } catch { }
    }
  };

  if (!isOpen) return null;

  return (
    <div
      data-testid="gift-shelf"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[var(--nova-surface-overlay)] backdrop-blur-sm animate-in fade-in"
    >
      <div className="w-full max-w-4xl max-h-[90vh] bg-[var(--nova-surface)] border border-[var(--nova-border-subtle)] rounded-xl shadow-lg overflow-hidden animate-in zoom-in-95 flex flex-col">
        <div className="flex items-center justify-between p-4 border-b border-[var(--nova-border-subtle)]">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-gradient-to-br from-amber-400 to-rose-500 text-white">
              <Gift className="w-5 h-5" />
            </div>
            <div>
              <Typography.Title size="lg" as="h2" className="tracking-tight">
                {t('gift.giftShelf', { defaultValue: 'Gift Shelf' })}
              </Typography.Title>
              <Typography.Caption className="text-white/50">
                {ownedGifts.length} {t('gift.giftShelfOwned', { defaultValue: 'owned' })} · {missingCount} {t('gift.giftShelfMissing', { defaultValue: 'missing' })}
              </Typography.Caption>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-white/40 hover:text-white hover:bg-white/10 transition cursor-pointer"
            aria-label={t('common.close', 'Close')}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Filter Tabs */}
        <div className="flex items-center gap-1 p-2 border-b border-white/10 bg-white/5">
          {(['owned', 'all'] as const).map(filter => (
            <button
              key={filter}
              type="button"
              onClick={() => setSelectedFilter(filter)}
              className={`flex-1 px-3 py-1.5 rounded-xl text-sm font-medium transition ${
                selectedFilter === filter
                  ? 'bg-[var(--nova-accent-color)] text-white'
                  : 'text-white/60 hover:text-white hover:bg-white/10'
              }`}
            >
              {filter === 'owned' 
                ? t('gift.giftShelfOwned', { defaultValue: 'Owned' })
                : t('gift.giftShelfAll', { defaultValue: 'All Series' })}
            </button>
          ))}
        </div>

        {/* Gift Grid */}
        <div className="flex-1 overflow-y-auto p-4">
          {filteredGifts.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-white/40 gap-3">
              <Gift className="w-16 h-16" />
              <Typography.Title size="sm" as="h3">
                {selectedFilter === 'owned' 
                  ? t('gift.giftShelfEmpty', { defaultValue: 'Your gift shelf is empty' })
                  : t('gift.giftShelfNoSeries', { defaultValue: 'No collectible series yet' })}
              </Typography.Title>
              <p className="text-sm text-center max-w-md">
                {selectedFilter === 'owned'
                  ? t('gift.giftShelfEmptyDesc', { defaultValue: 'Collect limited edition gifts to fill your shelf' })
                  : t('gift.giftShelfNoSeriesDesc', { defaultValue: 'Check back for new collectible series' })}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3">
              {filteredGifts.map((gift) => {
                const series = allSeries.find(s => s.id === gift.seriesId);
                return (
                  <GiftShelfItem
                    key={gift.id}
                    gift={gift}
                    series={series}
                    onClick={() => setSelectedGift(gift)}
                    onCopyCode={handleCopyCode}
                    onShare={handleShare}
                  />
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Gift Detail Modal */}
      {selectedGift && (
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[var(--nova-surface-overlay)] backdrop-blur-sm animate-in fade-in">
        <div className="w-full max-w-md bg-[var(--nova-surface)] border border-[var(--nova-border-subtle)] rounded-xl shadow-lg overflow-hidden animate-in zoom-in-95">
          <div className="flex items-center justify-between p-4 border-b border-[var(--nova-border-subtle)]">
            <Typography.Title size="lg" as="h2" className="tracking-tight">
              {selectedSeries?.name ?? selectedGift.seriesId}
              </Typography.Title>
              <button type="button" onClick={() => setSelectedGift(null)} className="p-2 rounded-xl text-white/40 hover:text-white hover:bg-white/10 transition">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-4 space-y-4">
              <div className="relative aspect-square rounded-2xl overflow-hidden bg-white/5">
                <LazyMedia
                  src={selectedSeries?.animationUrl || selectedSeries?.imageUrl || ''}
                  alt={selectedSeries?.name ?? selectedGift.seriesId}
                  className="w-full h-full object-cover"
                />
                <div className="absolute top-3 right-3">
                  <span className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-semibold bg-gradient-to-r ${getRarityColor(selectedSeries?.rarity ?? 'common')} text-white`}>
                    <Star className="w-3 h-3" />
                    {getRarityLabel(selectedSeries?.rarity ?? 'common')}
                  </span>
                </div>
              </div>
              <div className="space-y-2">
                <div className="flex items-center justify-between p-3 rounded-xl bg-white/5">
                  <span className="text-white/60 text-sm">{t('gift.giftSerialNumber', { defaultValue: 'Serial #' })}</span>
                  <span className="font-mono text-white">{selectedGift.serialNumber} / {selectedSeries?.totalSupply ?? '?'}</span>
                </div>
                <div className="flex items-center justify-between p-3 rounded-xl bg-white/5">
                  <span className="text-white/60 text-sm">{t('gift.giftOccasion', { defaultValue: 'Occasion' })}</span>
                  <span className="text-white capitalize">{getOccasionLabel(selectedSeries?.occasion ?? 'just-because')}</span>
                </div>
                <div className="flex items-center justify-between p-3 rounded-xl bg-white/5">
                  <span className="text-white/60 text-sm">{t('gift.giftRarity', { defaultValue: 'Rarity' })}</span>
                  <span className={`px-2 py-0.5 rounded-full text-xs font-semibold bg-gradient-to-r ${getRarityColor(selectedSeries?.rarity ?? 'common')} text-white`}>
                    {getRarityLabel(selectedSeries?.rarity ?? 'common')}
                  </span>
                </div>
                <div className="flex items-center justify-between p-3 rounded-xl bg-white/5">
                  <span className="text-white/60 text-sm">{t('gift.giftPlan', { defaultValue: 'Premium Plan' })}</span>
                  <span className="font-mono text-white">{selectedGift.plan}</span>
                </div>
                {selectedGift.claimedAt && (
                  <div className="flex items-center justify-between p-3 rounded-xl bg-white/5">
                    <span className="text-white/60 text-sm">{t('gift.giftClaimedAt', { defaultValue: 'Claimed' })}</span>
                    <span className="text-white font-semibold text-sm">
                      {new Date(selectedGift.claimedAt).toLocaleDateString()}
                    </span>
                  </div>
                )}
                {/* Verification badge */}
                <div className="flex items-center gap-2 p-3 rounded-xl bg-white/5">
                  <span className="text-white/60 text-sm">{t('gift.verified', { defaultValue: 'Verified' })}</span>
                  {verifiedGifts.has(selectedGift.id) ? (
                    <span className="flex items-center gap-1 px-2 py-1 rounded-full text-xs font-semibold bg-green-500/20 text-green-400">
                      <Check className="w-3 h-3" />
                      {t('gift.signatureVerified', { defaultValue: 'Ed25519 signature verified' })}
                    </span>
                  ) : (
                    <span className="flex items-center gap-1 px-2 py-1 rounded-full text-xs font-semibold bg-amber-500/20 text-amber-400">
                      <Lock className="w-3 h-3" />
                      {t('gift.signatureUnverified', { defaultValue: 'Signature not verified' })}
                    </span>
                  )}
                </div>
                {/* Transfer button */}
                {selectedGift.claimedBy === currentFingerprint && (
                  <div className="pt-2">
                    <button
                      type="button"
                      onClick={() => { setTransferTarget(''); setIsTransferModalOpen(true); }}
                      className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl border border-white/20 text-white/70 hover:text-white hover:border-white/40 transition"
                    >
                      <UserShare className="w-4 h-4" />
                      {t('gift.transferGift', { defaultValue: 'Transfer Gift' })}
                    </button>
                  </div>
                )}
                <div className="flex gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => handleCopyCode(selectedGift.code)}
                    className="flex-1 flex items-center justify-center gap-2 px-3 py-2 rounded-xl border border-white/20 text-white/70 hover:text-white hover:border-white/40 transition"
                  >
                    <Copy className="w-4 h-4" />
                    {copiedId === selectedGift.code ? t('common.copied', { defaultValue: 'Copied!' }) : t('common.copy', { defaultValue: 'Copy Code' })}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleShare(selectedGift)}
                    className="flex-1 flex items-center justify-center gap-2 px-3 py-2 rounded-xl bg-[var(--nova-accent-color)] text-white font-semibold hover:brightness-110 transition"
                  >
                    <Share className="w-4 h-4" />
                    {t('common.share', { defaultValue: 'Share' })}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Transfer Gift Modal */}
      {isTransferModalOpen && selectedGift && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in">
          <div className="w-full max-w-md bg-[var(--nova-surface)] border border-[var(--nova-border-subtle)] rounded-xl shadow-lg overflow-hidden animate-in zoom-in-95">
            <div className="flex items-center justify-between p-4 border-b border-[var(--nova-border-subtle)]">
              <Typography.Title size="lg" as="h2" className="tracking-tight">
                {t('gift.transferGift', { defaultValue: 'Transfer Gift' })}
              </Typography.Title>
              <button type="button" onClick={() => { setIsTransferModalOpen(false); setTransferTarget(''); }} className="p-2 rounded-xl text-white/40 hover:text-white hover:bg-white/10 transition">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-4 space-y-4">
              <div className="text-center text-white/60">
                {t('gift.transferDescription', { defaultValue: "Enter the recipient's device fingerprint to transfer this gift. A new gift will be issued on their device with a fresh signature." })}
              </div>
              <input
                type="text"
                value={transferTarget}
                onChange={(e) => setTransferTarget(e.target.value)}
                placeholder={t('gift.recipientFingerprint', { defaultValue: 'Recipient device fingerprint' })}
                className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/10 text-white placeholder-white/40 focus:border-[var(--nova-accent-color)] focus:outline-none transition"
              />
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => { setIsTransferModalOpen(false); setTransferTarget(''); }}
                  className="flex-1 px-3 py-2 rounded-xl border border-white/20 text-white/70 hover:text-white hover:border-white/40 transition"
                >
                  {t('common.cancel', { defaultValue: 'Cancel' })}
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    if (!transferTarget.trim()) return;
                    setIsTransferring(true);
                    try {
                      await transferCollectibleGiftOnServer(
                        selectedGift.seriesId,
                        selectedGift.id,
                        currentFingerprint,
                        transferTarget.trim()
                      );
                      showToast(t('gift.transferSuccess', { defaultValue: 'Gift transferred successfully' }));
                      setIsTransferModalOpen(false);
                      setTransferTarget('');
                      setSelectedGift(null);
                    } catch (err) {
                      console.error('[GiftShelf] Transfer failed', err);
                      showToast(t('gift.transferFailed', { defaultValue: 'Transfer failed' }));
                    } finally {
                      setIsTransferring(false);
                    }
                  }}
                  disabled={isTransferring || !transferTarget.trim()}
                  className="flex-1 px-3 py-2 rounded-xl bg-[var(--nova-accent-color)] text-white font-semibold hover:brightness-110 transition disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isTransferring ? t('common.sending', { defaultValue: 'Sending...' }) : t('gift.transfer', { defaultValue: 'Transfer' })}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

function GiftShelfItem({ gift, series, onClick, onCopyCode, onShare }: { gift: CollectibleGift; series: CollectibleGiftSeries | undefined; onClick: () => void; onCopyCode: (code: string) => void; onShare: (gift: CollectibleGift) => void }) {
  if (!series) return null;
  return (
    <button
      type="button"
      onClick={onClick}
      className="relative group flex flex-col items-center gap-2 p-3 rounded-2xl bg-white/5 border border-white/5 hover:border-[var(--nova-accent-color)]/30 hover:bg-white/10 transition cursor-pointer"
    >
      <div className="relative w-20 h-20 rounded-xl overflow-hidden bg-white/5 border border-white/10 flex items-center justify-center">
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
      <div className="text-center w-full">
        <div className="font-medium text-white truncate">{series.name}</div>
        <div className="nova-caption text-white/50 truncate">#{gift.serialNumber} / {series.totalSupply}</div>
      </div>
      <div className="flex items-center justify-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity mt-1">
        <button
          type="button"
          onClick={(e) => { e.stopPropagation(); onCopyCode(gift.code); }}
          className="p-1.5 rounded-lg text-white/50 hover:text-white hover:bg-white/10 transition cursor-pointer"
          aria-label="Copy code"
        >
          <Copy className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={(e) => { e.stopPropagation(); onShare(gift); }}
          className="p-1.5 rounded-lg text-white/50 hover:text-white hover:bg-white/10 transition cursor-pointer"
          aria-label="Share"
        >
          <Share className="w-3.5 h-3.5" />
        </button>
      </div>
    </button>
  );
}

export default GiftShelf;
import React, { useState, useEffect, useMemo } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { IconGift as Gift, IconX as X, IconLock as Lock, IconStar as Star, IconAward as Award, IconSparkles as Sparkles, IconEye as Eye, IconCopy as Copy, IconShare as Share } from '@tabler/icons-react';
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
} from '../../lib/collectibleGifts';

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
  const [userGifts, setUserGifts] = useState<any[]>([]);
  const [allSeries, setAllSeries] = useState<any[]>([]);
  const [selectedFilter, setSelectedFilter] = useState<'all' | 'owned' | 'missing'>('owned');
  const [selectedGift, setSelectedGift] = useState<any | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    initializeDefaultSeries();
    const loadData = () => {
      const gifts = getUserGiftShelf(currentFingerprint);
      setUserGifts(gifts);
      setAllSeries(getAllSeries());
    };
    loadData();
    const unsub = subscribeCollectibleChanges(loadData);
    return unsub;
  }, [currentFingerprint]);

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
      // This would need more complex logic to show unclaimed gifts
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
        await navigator.share({
          title: `Collectible Gift: ${gift.seriesName}`,
          text: `I just got a ${gift.rarity} collectible gift! Serial #${gift.serialNumber} of ${gift.totalSupply}`,
        });
      } catch { }
    }
  };

  if (!isOpen) return null;

  return (
    <div
      data-testid="gift-shelf"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in"
    >
      <div className="w-full max-w-4xl max-h-[90vh] bg-[#141520] border border-white/10 rounded-3xl shadow-2xl overflow-hidden animate-in zoom-in-95 flex flex-col">
        <div className="flex items-center justify-between p-4 border-b border-white/10">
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
              {filteredGifts.map((gift) => (
                <GiftShelfItem
                  key={gift.id}
                  gift={gift}
                  onClick={() => setSelectedGift(gift)}
                  onCopyCode={handleCopyCode}
                  onShare={handleShare}
                />
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Gift Detail Modal */}
      {selectedGift && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in">
          <div className="w-full max-w-md bg-[#141520] border border-white/10 rounded-3xl shadow-2xl overflow-hidden animate-in zoom-in-95">
            <div className="flex items-center justify-between p-4 border-b border-white/10">
              <Typography.Title size="lg" as="h2" className="tracking-tight">
                {selectedGift.seriesName}
              </Typography.Title>
              <button type="button" onClick={() => setSelectedGift(null)} className="p-2 rounded-xl text-white/40 hover:text-white hover:bg-white/10 transition">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-4 space-y-4">
              <div className="relative aspect-square rounded-2xl overflow-hidden bg-white/5">
                <LazyMedia
                  src={selectedGift.animationUrl || selectedGift.imageUrl}
                  alt={selectedGift.name}
                  className="w-full h-full object-cover"
                />
                <div className="absolute top-3 right-3">
                  <span className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-semibold bg-gradient-to-r ${getRarityColor(selectedGift.rarity)} text-white`}>
                    <Star className="w-3 h-3" />
                    {getRarityLabel(selectedGift.rarity)}
                  </span>
                </div>
              </div>
              <div className="space-y-2">
                <div className="flex items-center justify-between p-3 rounded-xl bg-white/5">
                  <span className="text-white/60 text-sm">{t('gift.giftSerialNumber', { defaultValue: 'Serial #' })}</span>
                  <span className="font-mono text-white">{selectedGift.serialNumber} / {selectedGift.totalSupply}</span>
                </div>
                <div className="flex items-center justify-between p-3 rounded-xl bg-white/5">
                  <span className="text-white/60 text-sm">{t('gift.giftOccasion', { defaultValue: 'Occasion' })}</span>
                  <span className="text-white capitalize">{getOccasionLabel(selectedGift.occasion)}</span>
                </div>
                <div className="flex items-center justify-between p-3 rounded-xl bg-white/5">
                  <span className="text-white/60 text-sm">{t('gift.giftRarity', { defaultValue: 'Rarity' })}</span>
                  <span className={`px-2 py-0.5 rounded-full text-xs font-semibold bg-gradient-to-r ${getRarityColor(selectedGift.rarity)} text-white`}>
                    {getRarityLabel(selectedGift.rarity)}
                  </span>
                </div>
                <div className="flex items-center justify-between p-3 rounded-xl bg-white/5">
                  <span className="text-white/60 text-sm">{t('gift.giftPlan', { defaultValue: 'Premium Plan' })}</span>
                  <span className="font-mono text-white">{selectedGift.plan}</span>
                </div>
                {selectedGift.claimedAt && (
                  <div className="flex items-center justify-between p-3 rounded-xl bg-white/5">
                    <span className="text-white/60 text-sm">{t('gift.giftClaimedAt', { defaultValue: 'Claimed' })}</span>
                    <span className="text-white font-mono text-sm">
                      {new Date(selectedGift.claimedAt).toLocaleDateString()}
                    </span>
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
    </div>
  );
};

function GiftShelfItem({ gift, onClick, onCopyCode, onShare }: { gift: any; onClick: () => void; onCopyCode: (code: string) => void; onShare: (gift: any) => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="relative group flex flex-col items-center gap-2 p-3 rounded-2xl bg-white/5 border border-white/5 hover:border-[var(--nova-accent-color)]/30 hover:bg-white/10 transition cursor-pointer"
    >
      <div className="relative w-20 h-20 rounded-xl overflow-hidden bg-white/5 border border-white/10 flex items-center justify-center">
        <LazyMedia
          src={gift.animationUrl || gift.imageUrl}
          alt={gift.name}
          className="w-full h-full object-cover"
        />
        <div className="absolute top-1 right-1">
          <span className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[8px] font-semibold bg-gradient-to-r ${getRarityColor(gift.rarity)} text-white`}>
            <Star className="w-2.5 h-2.5" />
            {getRarityLabel(gift.rarity).slice(0, 3)}
          </span>
        </div>
      </div>
      <div className="text-center w-full">
        <div className="font-medium text-white truncate">{gift.seriesName}</div>
        <div className="text-[10px] text-white/50 truncate">#{gift.serialNumber} / {gift.totalSupply}</div>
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

function getRarityColor(rarity: string): string {
  switch (rarity) {
    case 'legendary': return 'from-amber-400 to-yellow-300';
    case 'epic': return 'from-purple-500 to-pink-400';
    case 'rare': return 'from-blue-500 to-cyan-400';
    case 'common': return 'from-gray-400 to-gray-600';
    default: return 'from-gray-400 to-gray-600';
  }
}

function getRarityLabel(rarity: string): string {
  switch (rarity) {
    case 'legendary': return 'Legendary';
    case 'epic': return 'Epic';
    case 'rare': return 'Rare';
    case 'common': return 'Common';
    default: return 'Common';
  }
}

function getOccasionLabel(occasion: string): string {
  switch (occasion) {
    case 'birthday': return 'Birthday';
    case 'holiday': return 'Holiday';
    case 'anniversary': return 'Anniversary';
    case 'congrats': return 'Congratulations';
    case 'just-because': return 'Just Because';
    default: return 'Just Because';
  }
}

export default GiftShelf;
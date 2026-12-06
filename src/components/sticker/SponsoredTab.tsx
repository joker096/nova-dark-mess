import React from 'react';
import { IconCrown as Crown } from '@tabler/icons-react';
import { Typography } from '@/lib/ui';
import type { TFunction } from 'i18next';
import type { SponsoredStickerPack } from '../../lib/stickers/sponsoredStickers';

interface SponsoredTabProps {
  sponsoredPacks: SponsoredStickerPack[];
  isSubscribedToPack: (id: string) => boolean;
  hasClaimedReward: (id: string) => boolean;
  subscribeToSponsoredPack: (packId: string, brandChannelId: string) => any;
  getSponsoredStickerPacks: () => SponsoredStickerPack[];
  setSponsoredPacks: React.Dispatch<React.SetStateAction<SponsoredStickerPack[]>>;
  refreshSponsored: number;
  setRefreshSponsored: (value: number) => void;
  t: TFunction<'translation', undefined>;
}

export const SponsoredTab: React.FC<SponsoredTabProps> = ({
  sponsoredPacks,
  isSubscribedToPack,
  hasClaimedReward,
  subscribeToSponsoredPack,
  getSponsoredStickerPacks,
  setSponsoredPacks,
  refreshSponsored,
  setRefreshSponsored,
  t,
}) => {
  return (
    <div className="flex flex-col h-full overflow-hidden">
      <div className="p-3 bg-[#10111a]/80 border border-white/10 rounded-2xl mb-3">
        <div className="flex items-center gap-2 mb-3">
          <span className="w-5 h-5 text-[var(--nova-accent-color,#ff4e18)]">👑</span>
          <h3 className="text-sm font-semibold text-white">{t('stickers.sponsoredPacks', 'Sponsored Packs')}</h3>
        </div>
        <p className="text-xs text-white/50">{t('stickers.sponsoredDesc', 'Subscribe to brand channels to unlock free sticker packs and earn Stars!')}</p>
      </div>

      <div className="flex-1 overflow-y-auto p-3">
        {sponsoredPacks.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-white/40 text-sm">
            <span className="w-10 h-10 sm:w-11 sm:h-11 mb-2 text-white/20">👑</span>
            <p>{t('stickers.noSponsored', 'No sponsored packs available. Check back later!')}</p>
          </div>
        ) : (
          <div className="space-y-3">
            {sponsoredPacks.map((pack) => (
              <div key={pack.id} className="p-3 bg-[#10111a]/80 border border-white/10 rounded-2xl">
                <div className="flex items-start gap-3">
                  <div className="w-12 h-12 rounded-xl bg-[var(--nova-accent-color,#ff4e18)]/20 flex items-center justify-center flex-shrink-0">
                    <span className="w-6 h-6 text-[var(--nova-accent-color,#ff4e18)]">👑</span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-sm font-semibold text-white truncate">{pack.name}</span>
                      {pack.active && <span className="px-1.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 nova-caption font-semibold">Active</span>}
                    </div>
                    <span className="nova-caption text-white/60 truncate mb-1">{pack.description}</span>
                    <div className="flex items-center gap-2 text-xs text-white/50">
                      <span>{t('stickers.sponsor', 'Sponsor')}: {pack.brandName}</span>
                      <span>•</span>
                      <span className="text-[var(--nova-accent-color,#ff4e18)]">+{pack.subscribeRewardStars} ⭐</span>
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-2">
                    {isSubscribedToPack(pack.id) ? (
                      hasClaimedReward(pack.id) ? (
                        <button
                          type="button"
                          className="w-full px-3 py-1.5 rounded-xl border border-white/20 bg-white/5 text-white/50 text-xs font-medium cursor-not-allowed"
                          disabled
                        >
                          {t('stickers.rewardClaimed', 'Reward Claimed')}
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => subscribeToSponsoredPack(pack.id, '')}
                          className="w-full px-3 py-1.5 rounded-xl bg-[var(--nova-accent-color,#ff4e18)] text-white text-xs font-medium hover:bg-[var(--nova-accent-color,#ff4e18)]/90 active:scale-[0.98] transition cursor-pointer"
                        >
                          {t('stickers.claimReward', 'Claim {stars} ⭐', { stars: pack.subscribeRewardStars })}
                        </button>
                      )
                    ) : (
                      <button
                        type="button"
                        onClick={() => subscribeToSponsoredPack(pack.id, '')}
                        className="w-full px-3 py-1.5 rounded-xl bg-[var(--nova-accent-color,#ff4e18)] text-white text-xs font-medium hover:bg-[var(--nova-accent-color,#ff4e18)]/90 active:scale-[0.98] transition cursor-pointer"
                      >
                        {t('stickers.subscribeAndGet', 'Subscribe & Get {stars} ⭐', { stars: pack.subscribeRewardStars })}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default SponsoredTab;
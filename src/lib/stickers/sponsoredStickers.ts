/**
 * Sponsored Stickers — Phase C (docs/monetization-roadmap.md §5.3).
 *
 * Model (LINE-style):
 * - Brand pays for a sticker pack
 * - User gets pack for FREE by subscribing to brand channel
 * - Subscription is honest: user can unsubscribe anytime, pack stays
 * - Pack has "Sponsored by [Brand]" badge
 * - Revenue: brand pays platform → platform takes cut → rest to channel admin
 */

import { earnStars } from '../rewards/stars';

const SPONSORED_STICKERS_KEY = 'nova_sponsored_stickers';
const SUBSCRIBED_CHANNELS_KEY = 'nova_subscribed_sponsored_channels';

export interface SponsoredStickerPack {
  id: string;
  brandChannelId: string;
  brandName: string;
  brandAvatar?: string;
  stickerIds: string[]; // references to sticker IDs in the main sticker system
  coverStickerId: string;
  name: string;
  description: string;
  /** Stars the brand paid for this pack (internal accounting). */
  costStars: number;
  /** Stars the user earns by subscribing (referral commission). */
  subscribeRewardStars: number;
  /** Whether the pack is currently available. */
  active: boolean;
  /** Metadata for the brand. */
  brandMetadata?: {
    website?: string;
    ctaText?: string;
    ctaUrl?: string;
  };
}

export interface UserSponsoredStickerState {
  subscribedPacks: Record<string, { subscribedAt: number; channelId: string }>;
  claimedRewards: Record<string, boolean>;
}

/** Get all available sponsored sticker packs. */
export function getSponsoredStickerPacks(): SponsoredStickerPack[] {
  try {
    const raw = localStorage.getItem(SPONSORED_STICKERS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as SponsoredStickerPack[];
      if (Array.isArray(parsed)) return parsed.filter((p) => p.active);
    }
  } catch {
    // ignore
  }
  return [];
}

/** Get user's sponsored sticker state. */
export function getUserSponsoredStickerState(): UserSponsoredStickerState {
  try {
    const raw = localStorage.getItem(SUBSCRIBED_CHANNELS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as UserSponsoredStickerState;
      if (parsed && typeof parsed === 'object') return parsed;
    }
  } catch {
    // ignore
  }
  return { subscribedPacks: {}, claimedRewards: {} };
}

/** Check if user has claimed reward for a pack. */
export function hasClaimedReward(packId: string): boolean {
  const state = getUserSponsoredStickerState();
  return !!state.claimedRewards[packId];
}

/** Check if user is subscribed to a sponsored pack's channel. */
export function isSubscribedToPack(packId: string): boolean {
  const state = getUserSponsoredStickerState();
  return !!state.subscribedPacks[packId];
}

/** Subscribe to a sponsored pack's channel and claim reward. */
export function subscribeToSponsoredPack(
  packId: string,
  channelId: string
): { success: boolean; rewardStars: number; alreadySubscribed: boolean } {
  const packs = getSponsoredStickerPacks();
  const pack = packs.find((p) => p.id === packId);
  if (!pack) return { success: false, rewardStars: 0, alreadySubscribed: false };

  const state = getUserSponsoredStickerState();
  const alreadySubscribed = !!state.subscribedPacks[packId];

  // Update subscription state
  state.subscribedPacks[packId] = { subscribedAt: Date.now(), channelId };
  try {
    localStorage.setItem(SUBSCRIBED_CHANNELS_KEY, JSON.stringify(state));
  } catch {
    // ignore
  }

  // Claim reward if not already claimed
  let rewardStars = 0;
  if (!alreadySubscribed && !state.claimedRewards[packId]) {
    rewardStars = pack.subscribeRewardStars;
    earnStars('earn_content_reward', rewardStars, `Sponsored pack: ${pack.name}`, {
      packId,
      brandChannelId: pack.brandChannelId,
      subscribeReward: true,
    });
    state.claimedRewards[packId] = true;
    try {
      localStorage.setItem(SUBSCRIBED_CHANNELS_KEY, JSON.stringify(state));
    } catch {
      // ignore
    }
  }

  return { success: true, rewardStars, alreadySubscribed };
}

/** Get available packs user hasn't subscribed to. */
export function getAvailableSponsoredPacks(): SponsoredStickerPack[] {
  const packs = getSponsoredStickerPacks();
  const state = getUserSponsoredStickerState();
  return packs.filter((p) => !state.subscribedPacks[p.id]);
}

/** Initialize demo sponsored packs (for testing). */
export function initDemoSponsoredPacks(): void {
  const demoPacks: SponsoredStickerPack[] = [
    {
      id: 'sponsored_nova_brand',
      brandChannelId: 'nova-official',
      brandName: 'Nova Messenger',
      stickerIds: ['nova_sticker_1', 'nova_sticker_2', 'nova_sticker_3', 'nova_sticker_4', 'nova_sticker_5'],
      coverStickerId: 'nova_sticker_1',
      name: 'Nova Official',
      description: 'Official Nova Messenger sticker pack. Subscribe to Nova channel to unlock!',
      costStars: 5000,
      subscribeRewardStars: 50,
      active: true,
      brandMetadata: {
        website: 'https://nova.messenger',
        ctaText: 'Open Channel',
        ctaUrl: 'nova://channel/nova-official',
      },
    },
    {
      id: 'sponsored_crypto_exchange',
      brandChannelId: 'crypto-exchange-demo',
      brandName: 'CryptoX Exchange',
      stickerIds: ['crypto_sticker_1', 'crypto_sticker_2', 'crypto_sticker_3', 'crypto_sticker_4', 'crypto_sticker_5'],
      coverStickerId: 'crypto_sticker_1',
      name: 'CryptoX Traders',
      description: 'Trading memes & signals. Subscribe for free pack!',
      costStars: 8000,
      subscribeRewardStars: 100,
      active: true,
      brandMetadata: {
        website: 'https://cryptox.demo',
        ctaText: 'Start Trading',
        ctaUrl: 'https://cryptox.demo/ref/nova',
      },
    },
  ];

  try {
    localStorage.setItem(SPONSORED_STICKERS_KEY, JSON.stringify(demoPacks));
  } catch {
    // ignore
  }
}

/** Format sponsored pack for display in sticker picker. */
export function formatSponsoredPackForPicker(pack: SponsoredStickerPack) {
  return {
    id: pack.id,
    name: pack.name,
    cover: pack.coverStickerId,
    stickers: pack.stickerIds,
    isSponsored: true,
    sponsorName: pack.brandName,
    sponsorAvatar: pack.brandAvatar,
    rewardStars: pack.subscribeRewardStars,
    subscribed: isSubscribedToPack(pack.id),
    rewardClaimed: hasClaimedReward(pack.id),
  };
}
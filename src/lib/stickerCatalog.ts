import type { StickerPack } from '../data/stickers';

export interface StickerCatalogPack {
  id: string;
  name: string;
  icon: string;
  description: string;
  category: string;
  stickerCount: number;
  isPremium: boolean;
  license: string;
  tags?: string[];
  previewStickers?: string[];
  downloadUrl: string;
  sizeBytes?: number;
}

export const STICKER_CATALOG: StickerCatalogPack[] = [
  {
    id: 'business-pack',
    name: 'Business & Work',
    icon: '💼',
    description: 'Business, work life and productivity stickers',
    category: 'work',
    stickerCount: 10,
    isPremium: true,
    license: 'CC0',
    tags: ['business', 'work', 'office', 'productivity'],
    previewStickers: ['business-plan', 'business-travel', 'meeting', 'coffee-break'],
    downloadUrl: '/sticker-packs/business-pack.json',
    sizeBytes: 450000,
  },
  {
    id: 'animals-premium',
    name: 'Cute Animals Premium',
    icon: '🐾',
    description: 'Adorable premium animal stickers with animations',
    category: 'animals',
    stickerCount: 20,
    isPremium: true,
    license: 'CC0',
    tags: ['animals', 'cute', 'animated'],
    previewStickers: ['cat-happy', 'dog-excited', 'bunny-hop'],
    downloadUrl: '/sticker-packs/animals-premium.json',
    sizeBytes: 1200000,
  },
  {
    id: 'reactions-extended',
    name: 'Extended Reactions',
    icon: '😎',
    description: 'More reaction stickers for every situation',
    category: 'reactions',
    stickerCount: 25,
    isPremium: true,
    license: 'CC0',
    tags: ['reactions', 'emoji', 'expressions'],
    previewStickers: ['thumbs-up', 'fire', 'heart-eyes', 'mind-blown'],
    downloadUrl: '/sticker-packs/reactions-extended.json',
    sizeBytes: 800000,
  },
  {
    id: 'holidays-premium',
    name: 'Holiday Specials',
    icon: '🎄',
    description: 'Festive stickers for all major holidays',
    category: 'holidays',
    stickerCount: 30,
    isPremium: true,
    license: 'CC0',
    tags: ['holidays', 'christmas', 'halloween', 'new-year'],
    previewStickers: ['santa', 'pumpkin', 'fireworks', 'tree'],
    downloadUrl: '/sticker-packs/holidays-premium.json',
    sizeBytes: 1500000,
  },
  {
    id: 'tech-memes',
    name: 'Tech & Dev Memes',
    icon: '💻',
    description: 'Programming humor and developer life stickers',
    category: 'work',
    stickerCount: 18,
    isPremium: true,
    license: 'CC0',
    tags: ['tech', 'programming', 'memes', 'developer'],
    previewStickers: ['bug', 'deploy', 'code-review', 'rubber-duck'],
    downloadUrl: '/sticker-packs/tech-memes.json',
    sizeBytes: 600000,
  },
  {
    id: 'food-premium',
    name: 'Foodie Delights',
    icon: '🍕',
    description: 'Delicious food stickers for food lovers',
    category: 'food',
    stickerCount: 22,
    isPremium: true,
    license: 'CC0',
    tags: ['food', 'cooking', 'restaurant', 'yummy'],
    previewStickers: ['pizza', 'burger', 'sushi', 'coffee'],
    downloadUrl: '/sticker-packs/food-premium.json',
    sizeBytes: 1100000,
  },
  {
    id: 'travel-premium',
    name: 'Travel & Adventure',
    icon: '✈️',
    description: 'Stickers for travelers and adventurers',
    category: 'travel',
    stickerCount: 20,
    isPremium: true,
    license: 'CC0',
    tags: ['travel', 'vacation', 'adventure', 'explore'],
    previewStickers: ['passport', 'suitcase', 'camera', 'map'],
    downloadUrl: '/sticker-packs/travel-premium.json',
    sizeBytes: 900000,
  },
  {
    id: 'gaming-premium',
    name: 'Gaming Legends',
    icon: '🎮',
    description: 'Gaming culture and esports stickers',
    category: 'gaming',
    stickerCount: 16,
    isPremium: true,
    license: 'CC0',
    tags: ['gaming', 'esports', 'twitch', 'streamer'],
    previewStickers: ['controller', 'headset', 'victory', 'gg'],
    downloadUrl: '/sticker-packs/gaming-premium.json',
    sizeBytes: 700000,
  },
];

export function getCatalogPacks(): StickerCatalogPack[] {
  return STICKER_CATALOG;
}

export function getCatalogPackById(id: string): StickerCatalogPack | undefined {
  return STICKER_CATALOG.find(pack => pack.id === id);
}

export function getCatalogPacksByCategory(category: string): StickerCatalogPack[] {
  return STICKER_CATALOG.filter(pack => pack.category === category);
}

export function getCatalogCategories(): string[] {
  const categories = new Set(STICKER_CATALOG.map(pack => pack.category));
  return [...categories].sort();
}

export async function downloadStickerPack(packId: string): Promise<StickerPack | null> {
  const catalogPack = getCatalogPackById(packId);
  if (!catalogPack) {
    throw new Error(`Sticker pack not found: ${packId}`);
  }

  try {
    const response = await fetch(catalogPack.downloadUrl);
    if (!response.ok) {
      throw new Error(`Failed to download pack: ${response.statusText}`);
    }
    const packData = await response.json();
    return packData as StickerPack;
  } catch (error) {
    console.error('Failed to download sticker pack:', error);
    throw error;
  }
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
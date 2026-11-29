import type { StickerPack } from '../stickers';

export const BUSINESS_PACK: StickerPack = {
  id: 'business-pack',
  name: 'Business & Work',
  icon: '💼',
  description: 'Business, work life and productivity stickers',
  category: 'work',
  sortOrder: 50,
  license: 'CC0',
  stickers: [
    { id: 'business-plan', packId: 'business-pack', packName: 'Business & Work', name: 'Business Plan', emoji: '📈', imageUrl: '/stickers/business-plan/full.webp', thumbUrl: '/stickers/business-plan/thumb.webp' },
    { id: 'business-travel', packId: 'business-pack', packName: 'Business & Work', name: 'Business Travel', emoji: '✈️', imageUrl: '/stickers/business-travel/full.webp', thumbUrl: '/stickers/business-travel/thumb.webp' },
    { id: 'food', packId: 'business-pack', packName: 'Business & Work', name: 'Food', emoji: '🍔', imageUrl: '/stickers/food/full.webp', thumbUrl: '/stickers/food/thumb.webp' },
    { id: 'order-placed', packId: 'business-pack', packName: 'Business & Work', name: 'Order Placed', emoji: '📦', imageUrl: '/stickers/order-placed/full.webp', thumbUrl: '/stickers/order-placed/thumb.webp' },
    { id: 'painter', packId: 'business-pack', packName: 'Business & Work', name: 'Painter', emoji: '🎨', imageUrl: '/stickers/painter/full.webp', thumbUrl: '/stickers/painter/thumb.webp' },
    { id: 'meeting', packId: 'business-pack', packName: 'Business & Work', name: 'Meeting', emoji: '🤝', imageUrl: '/stickers/meeting/full.webp', thumbUrl: '/stickers/meeting/thumb.webp' },
    { id: 'deadline', packId: 'business-pack', packName: 'Business & Work', name: 'Deadline', emoji: '⏰', imageUrl: '/stickers/deadline/full.webp', thumbUrl: '/stickers/deadline/thumb.webp' },
    { id: 'promotion', packId: 'business-pack', packName: 'Business & Work', name: 'Promotion', emoji: '🎉', imageUrl: '/stickers/promotion/full.webp', thumbUrl: '/stickers/promotion/thumb.webp' },
    { id: 'remote-work', packId: 'business-pack', packName: 'Business & Work', name: 'Remote Work', emoji: '🏠', imageUrl: '/stickers/remote-work/full.webp', thumbUrl: '/stickers/remote-work/thumb.webp' },
    { id: 'coffee-break', packId: 'business-pack', packName: 'Business & Work', name: 'Coffee Break', emoji: '☕', imageUrl: '/stickers/coffee-break/full.webp', thumbUrl: '/stickers/coffee-break/thumb.webp' },
  ],
};
import React from 'react';
import { IconPlus as Plus, IconEdit as Edit, IconTrash as Trash, IconShieldCheck as ShieldCheck, IconLock as Lock } from '@tabler/icons-react';
import { Typography } from '../../../../lib/ui';
import { TOUCH_TARGET } from '../../../../lib/ui/designTokens';
import type { TFunction } from 'i18next';
import type { CollectibleGiftSeries } from '../../../../lib/collectibleGifts';

interface SeriesListItemProps {
  series: {
    id: string;
    name: string;
    description: string;
    icon: string;
    occasion: string;
    rarity: string;
    totalSupply: number;
    claimedCount: number;
    plan: string;
    createdAt: number;
    creatorPublicKey?: string;
  };
  onEdit: () => void;
  onViewGifts: () => void;
  onDelete: () => void;
  t: TFunction<'translation', undefined>;
}

const RARITIES = [
  { value: 'common', label: 'Common', color: 'from-gray-400 to-gray-600' },
  { value: 'rare', label: 'Rare', color: 'from-blue-500 to-cyan-400' },
  { value: 'epic', label: 'Epic', color: 'from-purple-500 to-pink-400' },
  { value: 'legendary', label: 'Legendary', color: 'from-amber-400 to-yellow-300' },
];

const OCCASIONS = [
  { value: 'birthday', label: 'Birthday' },
  { value: 'holiday', label: 'Holiday' },
  { value: 'just-because', label: 'Just Because' },
  { value: 'anniversary', label: 'Anniversary' },
  { value: 'congrats', label: 'Congratulations' },
];

export const SeriesListItem: React.FC<SeriesListItemProps> = ({
  series,
  onEdit,
  onViewGifts,
  onDelete,
  t,
}) => {
  const rarity = RARITIES.find(r => r.value === series.rarity);
  const occasion = OCCASIONS.find(o => o.value === series.occasion);

  return (
    <div key={series.id} className="p-3 rounded-xl border border-[var(--nova-border-subtle)] bg-[var(--nova-surface)]">
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-center gap-3 flex-1 min-w-0">
          <div className={`${TOUCH_TARGET.base} rounded-xl bg-gradient-to-br ${rarity?.color || 'from-gray-400 to-gray-600'} flex items-center justify-center text-white shrink-0`}>
            {series.icon}
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <Typography.Title size="sm" className="font-semibold truncate">{series.name}</Typography.Title>
              <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-[var(--nova-overlay-weak)] border border-[var(--nova-border-subtle)]">
                #{series.id}
              </span>
              <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${rarity?.color.replace('from-', 'bg-').replace(' to-', '/')} text-white`}>
                {rarity?.label || series.rarity}
              </span>
              <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-[var(--nova-overlay-weak)] border border-[var(--nova-border-subtle)]">
                {OCCASIONS.find(o => o.value === series.occasion)?.label || series.occasion}
              </span>
              {series.creatorPublicKey && (
                <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 flex items-center gap-1">
                  <span className="w-2.5 h-2.5">🔒</span>
                  Signed
                </span>
              )}
            </div>
            <Typography.Caption className="text-[var(--nova-text-secondary)] mt-1 truncate">{series.description}</Typography.Caption>
            <div className="flex items-center gap-4 mt-2 text-xs text-[var(--nova-text-muted)]">
              <span>Supply: {series.totalSupply}</span>
              <span>Claimed: {series.claimedCount}</span>
              <span>Plan: {series.plan}</span>
              <span>Created: {new Date(series.createdAt).toLocaleDateString()}</span>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => { /* onViewGifts */ }}
            className="px-3 py-1.5 rounded-lg bg-[var(--nova-overlay-weak)] hover:bg-[var(--nova-overlay-medium)] text-[var(--nova-text-secondary)] hover:text-[var(--nova-text-primary)] text-xs font-semibold transition cursor-pointer min-h-[44px] flex items-center gap-1.5"
          >
            <span className="w-3.5 h-3.5">➕</span>
            <span>Add Gifts</span>
          </button>
          <button
            type="button"
            onClick={() => { /* onEdit */ }}
            className="p-1.5 rounded-lg bg-[var(--nova-overlay-weak)] text-[var(--nova-text-secondary)] hover:text-[var(--nova-accent-color)] hover:bg-[var(--nova-overlay-medium)] transition cursor-pointer"
          >
            <span className="w-3.5 h-3.5">✏️</span>
          </button>
          <button
            type="button"
            onClick={() => { /* onDelete */ }}
            className="p-1.5 rounded-lg text-red-400 hover:bg-red-500/10 transition cursor-pointer min-h-[44px] min-w-[44px] flex items-center justify-center"
          >
            <span className="w-3.5 h-3.5">🗑️</span>
          </button>
        </div>
      </div>
    </div>
  );
};

export default SeriesListItem;
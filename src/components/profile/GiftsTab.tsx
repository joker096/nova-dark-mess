import React from 'react';
import { IconGift as Gift } from '@tabler/icons-react';
import { Typography } from '../../../lib/ui';
import type { TFunction } from 'i18next';

interface GiftsTabProps {
  sentGifts: any[];
  receivedGifts: any[];
  t: TFunction<'translation', undefined>;
}

export const GiftsTab: React.FC<GiftsTabProps> = ({ sentGifts, receivedGifts, t }) => {
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between px-2">
        <Typography.Title size="md">{t('gift.shelfTitle')}</Typography.Title>
        <span className="nova-caption text-[var(--nova-text-muted)]">{t('gift.shelfHint')}</span>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <div className="bg-[var(--nova-surface-raised)] border border-[var(--nova-border-subtle)] rounded-2xl p-3">
          <div className="flex items-center gap-2 mb-2">
            <Gift className="w-4 h-4 text-[var(--nova-accent-color)]" />
            <Typography.Title size="sm">{t('gift.shelfSent')}</Typography.Title>
          </div>
          {sentGifts.length === 0 ? (
            <div className="text-center nova-caption text-[var(--nova-text-muted)] py-6">{t('gift.shelfEmptySent')}</div>
          ) : (
            <div className="space-y-2">
              {sentGifts.map((entry) => (
                <div key={entry.id} className="flex items-center justify-between p-2 rounded-lg bg-[var(--nova-canvas)] border border-[var(--nova-border-subtle)]">
                  <div className="flex items-center gap-2 min-w-0">
                    <div className="w-7 h-7 rounded-full bg-[var(--nova-overlay-medium)] flex items-center justify-center text-[var(--nova-text-primary)]">
                      {entry.peerName ? entry.peerName.slice(0, 1).toUpperCase() : '?'}
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-[var(--nova-text-primary)] truncate">{entry.peerName || entry.peer.slice(0, 8)}</p>
                      <p className="nova-caption text-[var(--nova-text-muted)]">{t('gift.days', { days: entry.days })}{entry.note ? ` · ${entry.note}` : ''}</p>
                    </div>
                  </div>
                  <span className={`nova-caption font-semibold px-2 py-0.5 rounded-full ${entry.status === 'claimed' ? 'bg-emerald-500/20 text-emerald-400' : 'bg-amber-500/20 text-amber-400'}`}>
                    {entry.status === 'claimed' ? t('gift.claimed') : t('gift.unclaimed')}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-[var(--nova-surface-raised)] border border-[var(--nova-border-subtle)] rounded-2xl p-3">
          <div className="flex items-center gap-2 mb-2">
            <svg className="w-4 h-4 text-emerald-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" /></svg>
            <Typography.Title size="sm">{t('gift.shelfReceived')}</Typography.Title>
          </div>
          {receivedGifts.length === 0 ? (
            <div className="text-center nova-caption text-[var(--nova-text-muted)] py-6">{t('gift.shelfEmptyReceived')}</div>
          ) : (
            <div className="space-y-2">
              {receivedGifts.map((entry) => (
                <div key={entry.id} className="flex items-center justify-between p-2 rounded-lg bg-[var(--nova-canvas)] border border-[var(--nova-border-subtle)]">
                  <div className="flex items-center gap-2 min-w-0">
                    <div className="w-7 h-7 rounded-full bg-[var(--nova-overlay-medium)] flex items-center justify-center text-[var(--nova-text-primary)]">
                      {entry.peerName ? entry.peerName.slice(0, 1).toUpperCase() : '?'}
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-[var(--nova-text-primary)] truncate">{entry.peerName || entry.peer.slice(0, 8)}</p>
                      <p className="nova-caption text-[var(--nova-text-muted)]">{t('gift.days', { days: entry.days })}{entry.note ? ` · ${entry.note}` : ''}</p>
                    </div>
                  </div>
                  <span className={`nova-caption font-semibold px-2 py-0.5 rounded-full ${entry.status === 'claimed' ? 'bg-emerald-500/20 text-emerald-400' : 'bg-amber-500/20 text-amber-400'}`}>
                    {entry.status === 'claimed' ? t('gift.claimed') : t('gift.unclaimed')}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
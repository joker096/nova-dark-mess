import React, { useState, useMemo, useEffect } from 'react';
import {
  IconPlus as Plus,
  IconRadio as Radio,
  IconSearch as Search,
  IconStar as Star,
  IconCheck as Check,
  IconLock as Lock,
  IconArrowLeft as ArrowLeft,
  IconTrashX as TrashX,
  IconDotsVertical as MoreVertical,
  IconExternalLink as ExternalLink,
} from '@tabler/icons-react';
import type { ChannelDraft, ChannelInfo } from '../types/messenger';
import { useLanguage } from '../context/LanguageContext';
import { Avatar } from '../lib/ui';
import { ChannelCreateModal } from './ChannelCreateModal';
import { NovaBadge, NovaIconButton, NovaMenu, Typography } from '../lib/ui';
import { fetchPromotedChannels, type PromotedChannel } from '../lib/ads/adClient';

interface ChannelListPanelProps {
  channels: ChannelInfo[];
  activeChannelId?: string;
  onSelectChannel: (channelId: string) => void;
  onCreateChannel?: (draft: ChannelDraft) => ChannelInfo | void;
  onTogglePopular?: (channelId: string) => void;
  onDeleteChannels?: (channelIds: string[]) => void;
  onBack?: () => void;
}

export const ChannelListPanel: React.FC<ChannelListPanelProps> = ({
  channels,
  activeChannelId,
  onSelectChannel,
  onCreateChannel,
  onTogglePopular,
  onDeleteChannels,
  onBack,
}) => {
  const { t, language } = useLanguage();
  const [createOpen, setCreateOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectionMode, setSelectionMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [promotedChannels, setPromotedChannels] = useState<PromotedChannel[]>([]);
  const [promotedLoading, setPromotedLoading] = useState(false);

  // Fetch promoted channels on mount
  useEffect(() => {
    const loadPromoted = async () => {
      setPromotedLoading(true);
      try {
        const channels = await fetchPromotedChannels(3);
        setPromotedChannels(channels);
      } catch {
        // Ignore errors - promoted channels are optional
      } finally {
        setPromotedLoading(false);
      }
    };
    loadPromoted();
  }, []);

  const ownedChannels = useMemo(
    () => channels.filter((channel) => channel.isOwned),
    [channels],
  );
  const allSelected =
    ownedChannels.length > 0 && selectedIds.length === ownedChannels.length;

  const exitSelection = () => {
    setSelectionMode(false);
    setSelectedIds([]);
    setConfirmingDelete(false);
  };

  const toggleSelected = (channelId: string) => {
    setConfirmingDelete(false);
    setSelectedIds((prev) =>
      prev.includes(channelId)
        ? prev.filter((id) => id !== channelId)
        : [...prev, channelId],
    );
  };

  const deleteSelected = () => {
    if (!onDeleteChannels || selectedIds.length === 0) return;
    onDeleteChannels(selectedIds);
    exitSelection();
  };

  const formatSubscribers = (count: number): string =>
    new Intl.NumberFormat(language, {
      notation: 'compact',
      maximumFractionDigits: 1,
    }).format(count);



  const privateChannels = useMemo(
    () =>
      channels
        .filter((c) => c.visibility === 'private')
        .filter(
          (c) =>
            c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
            c.description?.toLowerCase().includes(searchQuery.toLowerCase()),
        ),
    [channels, searchQuery],
  );





  const isFollowed = (channel: ChannelInfo) =>
    channel.isFollowing === true || channel.isOwned === true;

  const followingChannels = useMemo(
    () =>
      channels
        .filter((c) => c.visibility !== 'private' && isFollowed(c))
        .filter(
          (c) =>
            c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
            c.description?.toLowerCase().includes(searchQuery.toLowerCase()),
        ),
    [channels, searchQuery],
  );

  const recommendedChannels = useMemo(
    () =>
      channels
        .filter((c) => c.visibility !== 'private' && !isFollowed(c))
        .filter(
          (c) =>
            c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
            c.description?.toLowerCase().includes(searchQuery.toLowerCase()),
        ),
    [channels, searchQuery],
  );

  const formatPreviewTime = (timestamp?: number): string => {
    if (!timestamp) return '';
    const date = new Date(timestamp);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMin = Math.floor(diffMs / 60000);
    if (diffMin < 1) return t('common.justNow', 'just now');
    if (diffMin < 60) return `${diffMin}m`;
    const diffHr = Math.floor(diffMin / 60);
    if (diffHr < 24) return `${diffHr}h`;
    return date.toLocaleDateString(language, { month: 'short', day: 'numeric' });
  };

  return (
    <div className="flex h-full flex-col bg-[var(--nova-canvas)] text-[var(--nova-text-primary)] select-none">
      <header className="flex h-[52px] shrink-0 items-center gap-2 px-3 sm:px-4 border-b border-[var(--nova-border-color)]/60 bg-[var(--nova-canvas)]/90 backdrop-blur-xl">
        {onBack && (
          <NovaIconButton
            label={t('common.back', 'Back')}
            icon={<ArrowLeft />}
            size={36}
            variant="ghost"
            onClick={onBack}
          />
        )}
        <div className="flex min-w-0 flex-1 items-center gap-2">
          <Typography.Title size="lg" className="truncate text-[var(--nova-text-primary)]">
            {t('channel.channels')}
          </Typography.Title>
          <Typography.Caption className="shrink-0 rounded-full border border-[var(--nova-border-color)] bg-[var(--nova-surface-raised)] px-2 py-0.5 tabular-nums text-[var(--nova-text-muted)]">
            {channels.length}
          </Typography.Caption>
        </div>
        <div className="flex shrink-0 items-center gap-0.5">
          <NovaIconButton
            label={t('channel.searchChannels', 'Search channels')}
            icon={<Search />}
            size={36}
            variant="ghost"
            onClick={() => { /* Search handled by input below */ }}
          />
          <NovaIconButton
            label={t('channel.createChannel')}
            icon={<Plus />}
            size={36}
            variant="ghost"
            onClick={() => setCreateOpen(true)}
          />
          <NovaMenu
            label={t('common.menu', { defaultValue: 'Menu' })}
            align="end"
            trigger={
              <NovaIconButton
                label={t('common.menu', { defaultValue: 'Menu' })}
                icon={<MoreVertical />}
                size={36}
                variant="ghost"
              />
            }
            items={[
              {
                key: 'select',
                label: t('common.select', { defaultValue: 'Select' }),
                icon: <Check />,
                onSelect: () => {
                  if (onDeleteChannels && ownedChannels.length > 0) {
                    setSelectionMode(true);
                    setSelectedIds([]);
                  }
                },
                disabled: !(onDeleteChannels && ownedChannels.length > 0),
              },
              {
                key: 'create',
                label: t('channel.createChannel'),
                icon: <Plus />,
                onSelect: () => setCreateOpen(true),
              },
            ]}
          />
        </div>
      </header>

      {selectionMode ? (
        <div className="flex-1 space-y-1.5 overflow-y-auto px-3 pb-3 pt-1.5">
          <div className="mb-1 flex items-center justify-between rounded-xl border border-[var(--nova-border-color)] bg-[var(--nova-surface)] px-3 py-2">
            <Typography.Label className="text-[var(--nova-text-secondary)]">
              {selectedIds.length} / {ownedChannels.length}
            </Typography.Label>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  setSelectedIds(
                    allSelected ? [] : ownedChannels.map((channel) => channel.id),
                  )
                }
                className="text-[var(--nova-accent-color)] transition hover:brightness-110"
              >
                {allSelected ? t('common.deselectAll') : t('common.selectAll')}
              </button>
              <button
                type="button"
                onClick={exitSelection}
                className="text-[var(--nova-text-muted)] transition hover:text-[var(--nova-text-primary)]"
              >
                {t('common.cancel')}
              </button>
            </div>
          </div>

          {ownedChannels.map((channel) => {
            const isSelected = selectedIds.includes(channel.id);
            return (
              <button
                key={channel.id}
                type="button"
                onClick={() => toggleSelected(channel.id)}
                className={`flex w-full items-center gap-3 rounded-xl border p-2 text-left transition active:scale-[0.99] ${
                  isSelected
                    ? 'border-red-500/50 bg-red-500/10'
                    : 'border-[var(--nova-border-color)] bg-[var(--nova-surface-raised)] hover:border-[var(--nova-border-color)] hover:bg-[var(--nova-surface-high)]'
                }`}
              >
                <Avatar src={channel.avatar} name={channel.name} size="md" channelType="default" />
                <div className="min-w-0 flex-1">
                  <Typography.Title size="sm" className="block truncate text-[var(--nova-text-primary)]">
                    {channel.name}
                  </Typography.Title>
                  <Typography.Caption className="truncate text-[var(--nova-text-muted)]">
                    {channel.description ||
                      t('channel.subscribersCompact', {
                        value: formatSubscribers(channel.subscribers),
                        count: channel.subscribers,
                      })}
                  </Typography.Caption>
                </div>
                <span
                  className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-md border ${
                    isSelected
                      ? 'border-red-400 bg-red-500 text-[var(--nova-on-accent)]'
                      : 'border-[var(--nova-border-color)] text-transparent'
                  }`}
                >
                  <Check className="h-3 w-3" />
                </span>
              </button>
            );
          })}
        </div>
      ) : (
        <>
      {/* Channel Search */}
      <div className="px-3 pb-2">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--nova-text-muted)] pointer-events-none" />
          <input
            type="text"
            placeholder={t('channel.searchChannels', 'Search channels...')}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-[var(--nova-overlay-weak)]/50 rounded-xl px-3 pl-12 py-2 text-sm text-[var(--nova-text-primary)] placeholder-[var(--nova-text-muted)] focus:outline-none transition-all duration-200"
            data-inline-focus
          />
        </div>
      </div>

      <div className="flex-1 space-y-1 overflow-y-auto px-3 pb-2 pt-1">
        {privateChannels.length > 0 && (
          <section className="mb-2">
            <Typography.Title size="sm" className="mb-1.5 flex items-center gap-1 px-2">
              <Lock className="h-3 w-3" />
              {t('channel.privateChannels')}
            </Typography.Title>
            <div className="space-y-0.5">
              {privateChannels.map((channel) => {
                const isActive = channel.id === activeChannelId;
                return (
                  <button key={channel.id} type="button" onClick={() => onSelectChannel(channel.id)} aria-current={isActive ? 'page' : undefined} className={`flex w-full items-center gap-2 rounded-xl border p-1.5 text-left transition active:scale-[0.99] ${isActive ? 'border-[var(--nova-accent-color)]/50 bg-[var(--nova-accent-color)]/10' : 'border-[var(--nova-border-color)] bg-[var(--nova-surface-raised)] hover:border-[var(--nova-border-color)] hover:bg-[var(--nova-surface-high)]'}`}>
                    <Avatar src={channel.avatar} name={channel.name} size="md" channelType="default" />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1">
                        <Typography.Title size="sm" className="truncate text-[var(--nova-text-primary)]">{channel.name}</Typography.Title>
                        <Typography.Overline className="shrink-0 rounded-full border border-[var(--nova-border-color)] bg-[var(--nova-surface)] px-1.5 py-0.5 text-[var(--nova-text-muted)]">{t('channel.privateBadge')}</Typography.Overline>
                      </div>
                      <Typography.Caption className="truncate text-[var(--nova-text-muted)]">{t('channel.inviteCode', { code: channel.inviteCode ?? '—' })}</Typography.Caption>
                    </div>
                    {isActive && <span className="h-2 w-2 shrink-0 rounded-full bg-[var(--nova-accent-color)] shadow-sm shadow-[var(--nova-accent-color)]" />}
                  </button>
                );
              })}
            </div>
          </section>
        )}
        {followingChannels.length > 0 && (
          <section className="mb-2">
            <Typography.Title size="sm" className="px-2 mb-1.5">{t('channel.following')}</Typography.Title>
            <div className="space-y-0.5">
              {followingChannels.map((channel) => {
                const isActive = channel.id === activeChannelId;
                const previewTime = formatPreviewTime(channel.lastPostAt);
                return (
                  <button key={channel.id} type="button" onClick={() => onSelectChannel(channel.id)} aria-current={isActive ? 'page' : undefined} className={`flex w-full items-center gap-2 rounded-xl border p-1.5 text-left transition active:scale-[0.99] ${isActive ? 'border-[var(--nova-accent-color)]/50 bg-[var(--nova-accent-color)]/10' : 'border-[var(--nova-border-color)] bg-[var(--nova-surface-raised)] hover:border-[var(--nova-border-color)] hover:bg-[var(--nova-surface-high)]'}`}>
                    <Avatar src={channel.avatar} name={channel.name} size="md" channelType="default" />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1">
                        <Typography.Title size="sm" className="truncate text-[var(--nova-text-primary)]">{channel.name}</Typography.Title>
                        {channel.isOwned && <Typography.Overline className="shrink-0 rounded-full border border-[var(--nova-accent-color)]/30 bg-[var(--nova-accent-color)]/15 px-1.5 py-0.5 text-[var(--nova-accent-color)]">{t('channel.owned')}</Typography.Overline>}
                      </div>
                      <Typography.Caption className="truncate text-[var(--nova-text-muted)]">{channel.lastPostPreview || channel.description || t('channel.subscribersCompact', { value: formatSubscribers(channel.subscribers), count: channel.subscribers })}</Typography.Caption>
                      <div className="mt-1 flex items-center gap-1.5">
                        {previewTime && <Typography.Caption className="tabular-nums text-[var(--nova-text-muted)]">{previewTime}</Typography.Caption>}
                        {channel.unreadCount && channel.unreadCount > 0 && <NovaBadge value={channel.unreadCount} max={99} variant={channel.muted ? 'muted' : 'danger'} />}
                      </div>
                    </div>
                    {isActive && <span className="h-2 w-2 shrink-0 rounded-full bg-[var(--nova-accent-color)] shadow-sm shadow-[var(--nova-accent-color)]" />}
                  </button>
                );
              })}
            </div>
          </section>
        )}
        {recommendedChannels.length > 0 && (
          <section className="mb-2">
            <Typography.Title size="sm" className="px-2 mb-1.5">{t('channel.recommended')}</Typography.Title>
            <div className="space-y-0.5">
              {recommendedChannels.map((channel) => {
                const isActive = channel.id === activeChannelId;
                const previewTime = formatPreviewTime(channel.lastPostAt);
                return (
                  <button key={channel.id} type="button" onClick={() => onSelectChannel(channel.id)} aria-current={isActive ? 'page' : undefined} className={`flex w-full items_center gap-2 rounded-xl border p-1.5 text-left transition active:scale-[0.99] ${isActive ? 'border-[var(--nova-accent-color)]/50 bg-[var(--nova-accent-color)]/10' : 'border-[var(--nova-border-color)] bg-[var(--nova-surface-raised)] hover:border-[var(--nova-border-color)] hover:bg-[var(--nova-surface-high)]'}`}>
                    <Avatar src={channel.avatar} name={channel.name} size="md" channelType="default" />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1">
                        <Typography.Title size="sm" className="truncate text-[var(--nova-text-primary)]">{channel.name}</Typography.Title>
                        {channel.isPopular && <Star className="w-3.5 h-3.5 fill-[var(--nova-accent-color)] text-[var(--nova-accent-color)] shrink-0" aria-label={t('channel.popular', 'Popular')} />}
                        {channel.isOwned && <Typography.Overline className="shrink-0 rounded-full border border-[var(--nova-accent-color)]/30 bg-[var(--nova-accent-color)]/15 px-1.5 py-0.5 text-[var(--nova-accent-color)]">{t('channel.owned')}</Typography.Overline>}
                      </div>
                      <Typography.Caption className="truncate text-[var(--nova-text-muted)]">{channel.lastPostPreview || channel.description || t('channel.subscribersCompact', { value: formatSubscribers(channel.subscribers), count: channel.subscribers })}</Typography.Caption>
                      <div className="mt-1 flex items-center gap-1.5">
                        {previewTime && <Typography.Caption className="tabular-nums text-[var(--nova-text-muted)]">{previewTime}</Typography.Caption>}
                        {channel.unreadCount && channel.unreadCount > 0 && <NovaBadge value={channel.unreadCount} max={99} variant={channel.muted ? 'muted' : 'danger'} />}
                      </div>
                    </div>
                    {onTogglePopular && (
                      <span role="button" onClick={(e) => { e.stopPropagation(); onTogglePopular(channel.id); }} className="w-6 h-6 rounded-full flex items-center justify-center border border-[var(--nova-border-color)] bg-[var(--nova-surface)] text-[var(--nova-text-muted)] hover:text-[var(--nova-accent-color)] hover:border-[var(--nova-accent-color)]/50 transition active:scale-95 shrink-0" aria-label={channel.isPopular ? t('channel.removePopular', 'Remove from popular') : t('channel.addPopular', 'Add to popular')}>
                        <Star className={`w-3.5 h-3.5 ${channel.isPopular ? 'fill-[var(--nova-accent-color)] text-[var(--nova-accent-color)]' : ''}`} />
                      </span>
                    )}
                    {isActive && <span className="h-2 w-2 shrink-0 rounded-full bg-[var(--nova-accent-color)] shadow-sm shadow-[var(--nova-accent-color)]" />}
                  </button>
                );
              })}
            </div>
          </section>
        )}
        {/* Promoted Channels */}
        {promotedChannels.length > 0 && (
          <section className="mb-2">
            <Typography.Title size="sm" className="px-2 mb-1.5 flex items-center gap-1.5">
              {t('channel.promoted', { defaultValue: 'Promoted' })}
              <span className="rounded-full bg-[var(--nova-accent-color)]/15 text-[var(--nova-accent-color)] text-[10px] font-semibold px-1.5 py-0.5 uppercase tracking-wider">
                {t('common.ad', { defaultValue: 'Ad' })}
              </span>
            </Typography.Title>
            <div className="space-y-0.5">
              {promotedChannels.map((channel) => (
                <button
                  key={channel.channelId}
                  type="button"
                  onClick={() => {
                    window.open(channel.destinationUrl, '_blank', 'noopener,noreferrer');
                  }}
                  className="flex w-full items-center gap-2 rounded-xl border p-1.5 text-left transition active:scale-[0.99] hover:border-[var(--nova-accent-color)]/50 hover:bg-[var(--nova-accent-color)]/5"
                  style={{ borderColor: `${channel.accent}40`, backgroundColor: `${channel.accent}08` }}
                >
                  <Avatar src={channel.avatar} name={channel.name} size="md" channelType="default" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1">
                      <Typography.Title size="sm" className="truncate text-[var(--nova-text-primary)]" style={{ color: channel.accent }}>
                        {channel.name}
                      </Typography.Title>
                      <Typography.Overline className="shrink-0 rounded-full px-1.5 py-0.5 text-[10px] font-semibold" style={{ backgroundColor: `${channel.accent}20`, color: channel.accent, borderColor: `${channel.accent}40` }}>
                        {t('channel.promoted', { defaultValue: 'Promoted' })}
                      </Typography.Overline>
                    </div>
                    <Typography.Caption className="truncate text-[var(--nova-text-muted)]">{channel.description}</Typography.Caption>
                    <div className="mt-1 flex items-center gap-1.5">
                      <Typography.Caption className="tabular-nums text-[var(--nova-text-muted)]">
                        {t('channel.subscribersCompact', { value: formatSubscribers(channel.subscribers), count: channel.subscribers })}
                      </Typography.Caption>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      window.open(channel.destinationUrl, '_blank', 'noopener,noreferrer');
                    }}
                    className="shrink-0 rounded-xl px-3 py-1 text-xs font-semibold transition active:scale-95"
                    style={{ backgroundColor: channel.accent, color: '#fff' }}
                  >
                    {channel.ctaLabel}
                  </button>
                </button>
              ))}
            </div>
          </section>
        )}
        {privateChannels.length === 0 &&
        followingChannels.length === 0 &&
        recommendedChannels.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-4 py-12 text-center">
            <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full border border-[var(--nova-border-color)] bg-[var(--nova-surface-raised)] text-[var(--nova-text-muted)]">
              <Radio className="h-5 w-5" />
            </div>
            <p className="text-sm font-semibold text-[var(--nova-text-secondary)]">
              {searchQuery ? t('channel.noSearchResults', 'No matching channels') : t('channel.noChannels')}
            </p>
            <p className="mt-1 max-w-[220px] text-xs text-[var(--nova-text-muted)]">
              {searchQuery
                ? t('channel.noSearchResultsSubtitle', 'Try a different search term.')
                : t('channel.noChannelsSubtitle')}
            </p>
          </div>        ) : null}
      </div>
        </>
      )}

      <div className="shrink-0 border-t border-[var(--nova-border-color)] p-2.5">
        {selectionMode ? (
          confirmingDelete ? (
            <div className="space-y-2">
              <Typography.Label className="text-center text-red-200">
                {t('channel.confirmDelete')}
              </Typography.Label>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={deleteSelected}
                  className="flex-1 rounded-xl bg-red-500 py-2 text-xs font-semibold text-white transition hover:bg-red-400 active:scale-[0.99]"
                >
                  {t('common.yes')} ({selectedIds.length})
                </button>
<button
                type="button"
                onClick={() => setConfirmingDelete(false)}
                className="flex-1 rounded-xl border border-[var(--nova-border-color)] bg-[var(--nova-surface)] py-2 text-xs font-semibold text-[var(--nova-text-secondary)] transition hover:bg-[var(--nova-surface-high)] active:scale-[0.99]"
              >
                  {t('common.no')}
                </button>
              </div>
            </div>
          ) : (
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setConfirmingDelete(true)}
                disabled={selectedIds.length === 0}
                className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-red-500/90 py-2 text-xs font-semibold text-white transition hover:bg-red-500 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-40"
              >
                <TrashX className="h-3.5 w-3.5" />
                {t('common.delete')} ({selectedIds.length})
              </button>
              <button
                type="button"
                onClick={exitSelection}
                className="flex-1 rounded-xl border border-[var(--nova-border-color)] bg-[var(--nova-surface)] py-2 text-xs font-semibold text-[var(--nova-text-secondary)] transition hover:bg-[var(--nova-surface-high)] active:scale-[0.99]"
              >
                {t('common.cancel')}
              </button>
            </div>
          )
        ) : (
          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-dashed border-[var(--nova-accent-color)]/40 bg-[var(--nova-accent-color)]/5 py-2 text-xs font-semibold text-[var(--nova-accent-color)] transition hover:bg-[var(--nova-accent-color)]/10 active:scale-[0.99]"
          >
            <Plus className="h-3.5 w-3.5" />
            {t('channel.createChannel')}
          </button>
        )}
      </div>

      <ChannelCreateModal
        isOpen={createOpen}
        onClose={() => setCreateOpen(false)}
        onCreate={(draft) => onCreateChannel?.(draft)}
      />
    </div>
  );
};

ChannelListPanel.displayName = 'ChannelListPanel';




















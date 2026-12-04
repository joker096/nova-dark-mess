import React, { useState, useMemo, useRef } from 'react';
import {
  useLanguage } from '../context/LanguageContext';
import { useFocusTrap } from '../lib/ui/useFocusTrap';
import { Typography } from '../lib/ui';
import { TOUCH_TARGET, ICON_SIZE } from '../lib/ui/designTokens';
import { TOUCH_TARGET, ICON_SIZE } from '../lib/ui/designTokens';
import { IconX as X, IconCheck as Check, IconFolderPlus as FolderPlus, IconTrash as TrashX, IconFolder as Folder, IconUser as User, IconBriefcase as Briefcase, IconRadio as Radio, IconStar as Star, IconUsers as Users, IconShield as Shield, IconCrown as Crown, IconGift as Gift, IconRocket as Rocket, IconSparkles as Sparkles, IconHeart as Heart, IconLock as Lock, IconBell as Bell, IconBellOff as BellOff, IconVolumeOff as VolumeX, IconMessageCircle as MessageSquare } from '@tabler/icons-react';
import { usePremium } from '../hooks/usePremium';
import { ChatFolder, ChatItem } from '../types/messenger';

import {
  getFolderNotificationLevel,
  setFolderNotificationLevel,
  muteFolder,
  getFolderMuteUntil,
  getEffectiveFolderNotificationLevel,
  type NotificationLevel} from '../lib/notifications/notificationPrefs';
import { SettingsTabs, SettingsSection, SettingsTile, IconCycleButton } from './settings/settingsPrimitives';
import { NovaIconButton } from '../lib/ui/NovaIconButton';

const FOLDER_ICONS = [
  { id: 'folder', icon: Folder, label: 'Folder', premium: false },
  { id: 'user', icon: User, label: 'Personal', premium: false },
  { id: 'briefcase', icon: Briefcase, label: 'Work', premium: false },
  { id: 'radio', icon: Radio, label: 'Channel', premium: false },
  { id: 'star', icon: Star, label: 'Favorite', premium: false },
  { id: 'users', icon: Users, label: 'Group', premium: false },
  { id: 'shield', icon: Shield, label: 'Shield', premium: true },
  { id: 'crown', icon: Crown, label: 'Crown', premium: true },
  { id: 'gift', icon: Gift, label: 'Gift', premium: true },
  { id: 'rocket', icon: Rocket, label: 'Rocket', premium: true },
  { id: 'sparkles', icon: Sparkles, label: 'Sparkles', premium: true },
  { id: 'heart', icon: Heart, label: 'Heart', premium: true },
] as const;

type FolderIconId = (typeof FOLDER_ICONS)[number]['id'];

const ICON_BY_ID: Record<FolderIconId, React.ElementType> = FOLDER_ICONS.reduce(
  (acc, item) => {
    acc[item.id] = item.icon;
    return acc;
  },
  {} as Record<FolderIconId, React.ElementType>
);

const NOTIFICATION_LEVELS: Array<{ value: NotificationLevel; label: string; icon: React.ReactNode }> = [
  { value: 'all', label: 'All', icon: <Bell className="w-3.5 h-3.5" /> },
  { value: 'mentions', label: 'Mentions', icon: <MessageSquare className="w-3.5 h-3.5" /> },
  { value: 'none', label: 'None', icon: <VolumeX className="w-3.5 h-3.5" /> },
];

const MUTE_OPTIONS = [
  { value: 60 * 60 * 1000, label: '1 hour' },
  { value: 8 * 60 * 60 * 1000, label: '8 hours' },
  { value: 24 * 60 * 60 * 1000, label: '24 hours' },
] as const;

interface FolderModalProps {
  isOpen: boolean;
  folders: ChatFolder[];
  chats: ChatItem[];
  editingFolder: ChatFolder | null;
  onSave: (folder: ChatFolder) => void;
  onDelete: (folderId: string) => void;
  onClose: () => void;
}

export const FolderModal: React.FC<FolderModalProps> = ({
  isOpen,
  folders,
  chats,
  editingFolder,
  onSave,
  onDelete,
  onClose,
}) => {
  const { t } = useLanguage();
  const dialogRef = useFocusTrap<HTMLDivElement>(isOpen, onClose);
  const { premium, checkout } = usePremium();

  const [activeTab, setActiveTab] = useState<'create' | 'manage' | 'notifications'>(
    editingFolder ? 'create' : 'create'
  );
  const [name, setName] = useState(editingFolder?.name || '');
  const [selectedIcon, setSelectedIcon] = useState<FolderIconId>((editingFolder?.icon as FolderIconId) || 'folder');
  const [selectedChatIds, setSelectedChatIds] = useState<string[]>(editingFolder?.chatIds || []);
  const [errorMsg, setErrorMsg] = useState('');

  const _toggleChatSelection = (chatId: string) => {
    setSelectedChatIds((prev) =>
      prev.includes(chatId) ? prev.filter((id) => id !== chatId) : [...prev, chatId]
    );
  };

  const selectOnlyDirect = () => {
    const directIds = chats.filter((c) => c.type === 'direct').map((c) => c.id);
    setSelectedChatIds(directIds);
  };

  const selectOnlyChannels = () => {
    const channelIds = chats.filter((c) => c.isChannel || c.type === 'channel').map((c) => c.id);
    setSelectedChatIds(channelIds);
  };

  const selectOnlyGroups = () => {
    const groupIds = chats.filter((c) => c.type === 'group').map((c) => c.id);
    setSelectedChatIds(groupIds);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setErrorMsg(t('foldersObj.nameError'));
      return;
    }

    const folderToSave: ChatFolder = {
      id: editingFolder ? editingFolder.id : 'folder-' + Date.now(),
      name: trimmed,
      icon: selectedIcon,
      chatIds: selectedChatIds,
      filterType: 'custom',
      isDefault: false,
    };

    onSave(folderToSave);
    onClose();
  };

  const getChatIcon = useMemo(() => {
    return (chat: ChatItem) => {
      if (chat.type === 'channel') return Radio;
      if (chat.type === 'group') return Users;
      return User;
    };
  }, []);

  const tabs = useMemo(
    () => [
      { id: 'create' as const, label: t('foldersObj.newTab'), icon: <FolderPlus className="w-4 h-4" />, testId: 'folder-tab-create' },
      { id: 'manage' as const, label: t('foldersObj.manageTab', { count: folders.length }), icon: <Folder className="w-4 h-4" />, testId: 'folder-tab-manage' },
      { id: 'notifications' as const, label: t('foldersObj.notificationsTab'), icon: <Bell className="w-4 h-4" />, testId: 'folder-tab-notifications' },
    ],
    [t, folders.length]
  );

  // Helper: format mute time remaining
  const formatMuteTime = (ms: number) => {
    const hours = Math.ceil(ms / (60 * 60 * 1000));
    if (hours < 24) return `${hours}h`;
    return `${Math.ceil(hours / 24)}d`;
  };

  // Create Tab Content
  const createTabContent = (
    <form onSubmit={handleSave} className="space-y-4 pb-4">
      <SettingsSection
        title={t('foldersObj.nameLabel')}
        description={t('foldersObj.nameDesc')}
      >
        <input
          type="text"
          value={name}
          onChange={(e) => {
            setName(e.target.value);
            setErrorMsg('');
          }}
          placeholder={t('foldersObj.namePlaceholder')}
          className="w-full bg-[var(--nova-surface-high)] border border-[var(--nova-border-subtle)] focus:border-[var(--nova-accent-color)] rounded-xl px-3 py-2 text-sm text-[var(--nova-text-primary)] placeholder-[var(--nova-text-muted)] focus:outline-none transition"
          autoFocus
        />
        {errorMsg && <p className="mt-1 nova-caption text-red-400 font-medium">{errorMsg}</p>}
      </SettingsSection>

      <SettingsSection
        title={t('foldersObj.iconLabel')}
        description={t('foldersObj.iconDesc')}
      >
        <div data-testid="folder-icon-list" className="grid grid-flow-col grid-cols-[repeat(auto-fill,minmax(48px,1fr))] gap-2 pb-2 overflow-x-auto no-scrollbar min-w-0 touch-pan-x">
          {FOLDER_ICONS.map((item) => {
            const IconComp = ICON_BY_ID[item.id];
            const isSelected = selectedIcon === item.id;
            const isLocked = item.premium && !premium;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  if (isLocked) {
                    checkout();
                    return;
                  }
                  setSelectedIcon(item.id);
                }}
                disabled={isLocked}
                className={`aspect-square rounded-xl flex items-center justify-center transition cursor-pointer shrink-0 ${isLocked ? 'opacity-50 cursor-not-allowed' : ''} ${
                  isSelected
                    ? 'bg-[var(--nova-accent-color)]/20 border-2 border-[var(--nova-accent-color)]/40 shadow-sm shadow-[var(--nova-accent-color)]/25 ring-2 ring-[var(--nova-accent-color)]/30 ring-offset-2 ring-offset-[var(--nova-surface)]'
                    : 'bg-[var(--nova-surface-high)] border border-[var(--nova-border-subtle)] hover:border-[var(--nova-accent-color)]/30'
                }`}
                aria-label={t(item.label)}
                aria-pressed={isSelected}
              >
                {IconComp && <IconComp className="w-5 h-5 text-[var(--nova-accent-color)]" />}
                {isLocked && <Lock className="absolute -top-1 -right-1 w-4 h-4 text-amber-400" />}
              </button>
            );
          })}
        </div>
      </SettingsSection>

      {/* Chat membership is editable both on create and on edit — the
          "Manage folder chats" entry point relies on it. */}
      <SettingsSection
        title={t('foldersObj.chatsLabel')}
        description={t('foldersObj.chatsDesc')}
      >
        <div className="flex items-center justify-between mb-2">
          <span className="nova-caption text-[var(--nova-text-muted)]">
            {t('foldersObj.includedChats', { selected: selectedChatIds.length, total: chats.length })}
          </span>
          <div className="flex gap-1" role="group" aria-label={t('foldersObj.filterChats')}>
            <NovaIconButton
              icon={<User className="w-3.5 h-3.5" />}
              label={t('foldersObj.directChats')}
              onClick={selectOnlyDirect}
              size={32}
            />
            <NovaIconButton
              icon={<Users className="w-3.5 h-3.5" />}
              label={t('foldersObj.groups')}
              onClick={selectOnlyGroups}
              size={32}
            />
            <NovaIconButton
              icon={<Radio className="w-3.5 h-3.5" />}
              label={t('foldersObj.channels')}
              onClick={selectOnlyChannels}
              size={32}
            />
          </div>
        </div>
        <div className="space-y-2 max-h-64 overflow-y-auto no-scrollbar">
          {chats.map((chat) => {
            const isChecked = selectedChatIds.includes(chat.id);
            const ChatIconComp = getChatIcon(chat);
            return (
              <label
                key={chat.id}
                className="flex items-center gap-2 p-2 rounded-lg bg-[var(--nova-surface-high)] border border-[var(--nova-border-subtle)] hover:border-[var(--nova-accent-color)]/30 cursor-pointer transition"
              >
                <div className="w-6 h-6 rounded-lg bg-[var(--nova-accent-color)]/15 flex items-center justify-center shrink-0">
                  <ChatIconComp className="w-3.5 h-3.5 text-[var(--nova-accent-color)]" />
                </div>
                <div className="truncate flex-1 min-w-0">
                  <p className="text-sm font-medium text-[var(--nova-text-primary)] truncate">{chat.name}</p>
                  <p className="nova-caption text-[var(--nova-text-muted)] truncate">
                    {chat.type === 'channel'
                      ? t('foldersObj.chatTypeChannel')
                      : chat.type === 'group'
                      ? t('foldersObj.chatTypeGroup')
                      : t('foldersObj.chatTypeDirect')}
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={isChecked}
                  onChange={(e) => {
                    e.stopPropagation();
                    _toggleChatSelection(chat.id);
                  }}
                  className="w-4 h-4 rounded border-[var(--nova-border-color)] text-[var(--nova-accent-color)] focus:ring-2 focus:ring-[var(--nova-accent-color)]/30 focus:ring-offset-2 focus:ring-offset-[var(--nova-surface)] cursor-pointer transition shrink-0"
                  aria-label={t('foldersObj.includeChat', { name: chat.name })}
                />
              </label>
            );
          })}
        </div>
      </SettingsSection>

      <div className="pt-2 flex gap-2">
        <button
          type="submit"
          className="flex-1 py-2.5 rounded-xl bg-[var(--nova-accent-color)] hover:bg-[var(--nova-accent-color)]/90 text-[var(--nova-on-accent)] font-semibold text-xs transition cursor-pointer shadow-lg shadow-[var(--nova-accent-color)]/25 active:scale-95 text-center"
        >
          {editingFolder ? t('foldersObj.saveButton') : t('foldersObj.createButton')}
        </button>
        <button
          type="button"
          onClick={onClose}
          className="px-4 py-2.5 rounded-xl bg-[var(--nova-overlay-weak)] hover:bg-[var(--nova-overlay-medium)] text-[var(--nova-text-secondary)] hover:text-[var(--nova-text-primary)] font-semibold text-xs transition cursor-pointer"
        >
          {t('foldersObj.cancelButton')}
        </button>
      </div>
    </form>
  );

  // Manage Tab Content
  const manageTabContent = (
    <div className="space-y-3">
      <SettingsSection
        title={t('foldersObj.manageTab')}
        description={t('foldersObj.manageDescription')}
      >
        <div className="space-y-1.5">
          {folders.map((f) => {
            const count = f.id === 'all' ? chats.length : f.chatIds.length;
            const FolderIconComp = ICON_BY_ID[f.icon as FolderIconId] || Folder;
            const isDefault = f.isDefault;
            return (
              <div key={f.id} className="flex items-center gap-2">
                <div className="min-w-0 flex-1">
                  <SettingsTile
                    icon={<FolderIconComp className="w-4 h-4" />}
                    label={f.name}
                    description={t('foldersObj.chatsIncluded', { count })}
                    tone={isDefault ? 'default' : 'danger'}
                    badge={isDefault ? t('foldersObj.defaultBadge') : undefined}
                    onClick={() => !isDefault && onDelete(f.id)}
                    disabled={isDefault}
                    testId={`folder-manage-${f.id}`}
                  />
                </div>
                {!isDefault && (
                  <button
                    type="button"
                    onClick={() => onDelete(f.id)}
                    title={t('foldersObj.deleteFolder')}
                    aria-label={t('foldersObj.deleteFolder')}
                    className="${TOUCH_TARGET.base} shrink-0 rounded-xl border border-red-500/20 bg-red-500/10 text-red-400 hover:bg-red-500/20 flex items-center justify-center transition cursor-pointer"
                  >
                    <TrashX className="w-4 h-4" />
                  </button>
                )}
              </div>
            );
          })}
        </div>

        <div className="pt-2">
          <button
            onClick={() => setActiveTab('create')}
            className="w-full py-2.5 rounded-xl bg-[var(--nova-overlay-weak)] hover:bg-[var(--nova-overlay-medium)] border border-[var(--nova-border-subtle)] text-[var(--nova-text-primary)] text-xs font-semibold transition cursor-pointer flex items-center justify-center gap-1.5"
          >
            <FolderPlus className="w-3.5 h-3.5 text-[var(--nova-accent-color)]" />
            <span>{t('foldersObj.addAnother')}</span>
          </button>
        </div>
      </SettingsSection>
    </div>
  );

  // Notifications Tab Content
  const notificationsTabContent = (
    <div className="space-y-4">
      <SettingsSection
        title={t('foldersObj.notificationsTab')}
        description={t('foldersObj.notificationsDescription')}
      >
        {folders.filter((f) => !f.isDefault).map((folder) => {
          const _level = getFolderNotificationLevel(folder.id);
          const muteUntil = getFolderMuteUntil(folder.id);
          const isMuted = muteUntil && muteUntil > Date.now();
          const effectiveLevel = getEffectiveFolderNotificationLevel(folder.id);
          const FolderIconComp = ICON_BY_ID[folder.icon as FolderIconId] || Folder;

          return (
            <div key={folder.id} className="p-3 rounded-2xl bg-[var(--nova-surface-high)] border border-[var(--nova-border-subtle)] space-y-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-lg bg-[var(--nova-accent-color)]/15 flex items-center justify-center text-[var(--nova-accent-color)] shrink-0">
                  <FolderIconComp className="w-4 h-4 sm:w-5 sm:h-5" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-[var(--nova-text-primary)] truncate">{folder.name}</p>
                  <p className="nova-caption text-[var(--nova-text-muted)]">
                    {isMuted
                      ? t('foldersObj.mutedUntil', {
                          time: formatMuteTime(muteUntil - Date.now()),
                        })
                      : t('foldersObj.notificationLevel', { level: effectiveLevel })}
                  </p>
                </div>
              </div>

              <SettingsSection title={t('foldersObj.notifyLevel')}>
                <div className="grid grid-cols-3 gap-2 overflow-x-auto no-scrollbar min-w-0" role="group" aria-label={t('foldersObj.notifyLevel')}>
                  {NOTIFICATION_LEVELS.map((lvl) => (
                    <IconCycleButton
                      key={lvl.value}
                      icon={lvl.icon}
                      label={t(`foldersObj.level.${lvl.value}`)}
                      valueLabel={t(`foldersObj.level.${lvl.value}`)}
                      selected={effectiveLevel === lvl.value}
                      onClick={() => setFolderNotificationLevel(folder.id, lvl.value)}
                      ariaLabel={t('foldersObj.notifyLevelAria', { level: t(`foldersObj.level.${lvl.value}`) })}
                      testId={`folder-notify-${folder.id}-${lvl.value}`}
                    />
                  ))}
                </div>
              </SettingsSection>

              <SettingsSection title={isMuted ? t('foldersObj.muted') : t('foldersObj.muteFor')}>
                <div className="grid grid-cols-3 gap-2 overflow-x-auto no-scrollbar min-w-0" role="group" aria-label={t('foldersObj.muteOptions')}>
                  {isMuted ? (
                    <IconCycleButton
                      icon={<BellOff className="w-4 h-4" />}
                      label={t('foldersObj.unmute')}
                      onClick={() => muteFolder(folder.id, 0)}
                      className="border-[var(--nova-danger)]/60 bg-[var(--nova-danger)]/15 text-[var(--nova-danger)] ring-2 ring-[var(--nova-danger)]/30 ring-offset-2 ring-offset-[var(--nova-surface)]"
                      testId={`folder-unmute-${folder.id}`}
                    />
                  ) : (
                    MUTE_OPTIONS.map((opt) => (
                      <IconCycleButton
                        key={opt.value}
                        icon={<Bell className="w-4 h-4" />}
                        label={t(`foldersObj.mute${opt.label.replace(' ', '')}`)}
                        onClick={() => muteFolder(folder.id, opt.value)}
                        testId={`folder-mute-${folder.id}-${opt.value}`}
                      />
                    ))
                  )}
                </div>
              </SettingsSection>
            </div>
          );
        })}

        {folders.filter((f) => !f.isDefault).length === 0 && (
          <div className="text-center py-12 text-[var(--nova-text-muted)]">
            <p className="text-sm font-medium mb-1">{t('foldersObj.noCustomFolders')}</p>
            <p className="nova-caption">{t('foldersObj.createFolderFirst')}</p>
          </div>
        )}
      </SettingsSection>
    </div>
  );

  const headerRef = useRef<HTMLDivElement>(null);

  if (!isOpen) return null;

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-[80] bg-black/80 backdrop-blur-md flex items-end justify-center p-0 pt-[max(0.75rem,var(--nova-safe-top))] pb-[max(0.75rem,var(--nova-safe-bottom))] animate-in fade-in duration-200"
    >
      <div
        ref={dialogRef}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="folder-modal-title"
        className="bg-[var(--nova-surface)] border border-[var(--nova-border-subtle)] rounded-t-3xl sm:rounded-3xl w-full max-w-lg text-[var(--nova-text-primary)] shadow-2xl max-h-[calc(100dvh-var(--nova-safe-top)-var(--nova-safe-bottom))] sm:max-h-[88vh] flex flex-col animate-in slide-in-from-bottom-4 duration-300 overflow-hidden"
      >
        {/* Drag handle for bottom sheet (mobile) */}
        <div className="sm:hidden flex items-center justify-center pt-3 pb-2 border-b border-[var(--nova-border-subtle)] shrink-0">
          <div className="w-10 h-1 bg-[var(--nova-border-subtle)] rounded-full" aria-hidden="true" />
        </div>

        {/* Header */}
        <div
          ref={headerRef}
          className="flex items-center justify-between p-4 pb-3 border-b border-[var(--nova-border-subtle)] shrink-0 sm:border-t-0"
        >
          <div className="flex items-center gap-2.5 flex-1 min-w-0">
            <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-2xl bg-[var(--nova-accent-color)]/20 border border-[var(--nova-accent-color)]/30 flex items-center justify-center text-[var(--nova-accent-color)] shrink-0">
              <FolderPlus className="w-4 h-4 sm:w-5 sm:h-5" />
            </div>
            <div className="min-w-0">
              <Typography.Title size="sm" as="h3" id="folder-modal-title" className="leading-tight truncate">
                {editingFolder ? t('foldersObj.editTitle') : t('foldersObj.title')}
              </Typography.Title>
              <p className="nova-caption text-[var(--nova-text-muted)] truncate">{t('foldersObj.subtitle')}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-[var(--nova-overlay-weak)] hover:bg-[var(--nova-overlay-medium)] flex items-center justify-center text-[var(--nova-text-secondary)] hover:text-[var(--nova-text-primary)] transition cursor-pointer"
            aria-label={t('common.close')}
            title={t('common.close')}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tabs */}
        {!editingFolder && (
          <div className="shrink-0 w-full min-w-0">
            <SettingsTabs
              tabs={tabs}
              active={activeTab}
              onChange={(key) => setActiveTab(key as 'create' | 'manage' | 'notifications')}
              className="border-b border-[var(--nova-border-subtle)] shrink-0"
            />
          </div>
        )}

        {/* Tab Panels - Fixed height, scroll inside */}
        <div className="flex-1 min-h-0 overflow-y-auto p-4 space-y-4 pb-[calc(4rem+env(safe-area-inset-bottom))]">
          {activeTab === 'create' && createTabContent}
          {activeTab === 'manage' && manageTabContent}
          {activeTab === 'notifications' && notificationsTabContent}
        </div>
      </div>
    </div>
  );
};






















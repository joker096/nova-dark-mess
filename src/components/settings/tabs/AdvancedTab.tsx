import React, { useCallback, useState, useEffect, useMemo } from 'react';
import { useLanguage } from '../../../context/LanguageContext';
import { useSettings } from '../../../context/SettingsContext';
import { useSecurity } from '../../../hooks/useSecurity';
import type { ScreenId } from '../../../types/navigation';
import { SettingsSection, SettingsTile } from '../settingsPrimitives';
import { Typography } from '../../../lib/ui';
import { TOUCH_TARGET } from '../../../lib/ui/designTokens';
import { IconSpeakerphone as MegaphoneIcon, IconSend as SendIcon, IconLock as LockIcon, IconChartBar as BarChart3Icon, IconGlobe as GlobeIcon, IconMapPin as MapPinIcon, IconBug as BugIcon, IconTrashX as TrashXIcon, IconShieldOff as ShieldOffIcon, IconShieldCheck as ShieldCheckIcon, IconFingerprint as FingerprintIcon, IconEye as EyeIcon, IconEyeOff as EyeOffIcon, IconX as XIcon, IconChevronDown as ChevronDownIcon, IconCopy as CopyIcon, IconFileText as FileTextIcon, IconTrash as TrashIcon, IconChartBar as ChartBarIcon, IconMoodHappy as EmojiIcon, IconMoodPlus as SmilePlus, IconFile as DocumentIcon } from '@tabler/icons-react';
import { loadJoinOutbox, retryJoinOutboxNow } from '../../../lib/social/joinRequestRelay';
import { clearLocalAdPrefs, loadAdPreferences, type LocalAdPreferences } from '../../../lib/ads/localAds';
import { useBotSession } from '../../../hooks/useBotSession';
import { useBotInstall } from '../../../context/BotInstallContext';
import { type BotPermission, type BotCommand } from '../../../lib/bots/types';
import { type InstalledBot } from '../../../lib/bots/runtime';
import { BotAnalyticsScreen } from '../BotAnalyticsScreen';
import { BotStoreModal } from '../BotStoreModal';
import { GiftShelf } from '../../chat/GiftShelf';
import { CollectibleSeriesAdmin } from '../CollectibleSeriesAdmin';
import { IconGift as Gift } from '@tabler/icons-react';
import { IconBuildingStore as StoreIcon } from '@tabler/icons-react';
import {
  IconChevronRight as ChevronRightIcon,
  IconCheck as Check,
  IconX as X,
  IconSparkles as Sparkles,
  IconKey as KeyIcon,
  IconRotate as RotateCcw,
  IconBan as Ban,
  IconX as XIcon2,
} from '@tabler/icons-react';

import { BotListItem } from '../../settings/advanced/BotListItem';
import { BotDetailsPanel } from '../../settings/advanced/BotDetailsPanel';
import { DebugSection } from '../../settings/advanced/DebugSection';
import { AdPreferencesSheet } from '../../settings/advanced/AdPreferencesSheet';

const mockLogs = [
  { level: 'info' as const, time: '14:32:15', msg: 'App initialized' },
  { level: 'debug' as const, time: '14:32:16', msg: 'Loading settings from IndexedDB' },
  { level: 'info' as const, time: '14:32:16', msg: 'Settings loaded' },
  { level: 'debug' as const, time: '14:32:17', msg: 'Connecting to relay wss://relay.nova.example' },
  { level: 'info' as const, time: '14:32:18', msg: 'Relay connection established' },
  { level: 'debug' as const, time: '14:32:19', msg: 'Starting ICE gathering' },
  { level: 'info' as const, time: '14:32:20', msg: 'ICE candidates gathered: 6' },
  { level: 'warn' as const, time: '14:32:21', msg: 'Peer connection timeout, retrying...' },
  { level: 'info' as const, time: '14:32:23', msg: 'Peer connection established' },
  { level: 'debug' as const, time: '14:32:24', msg: 'Syncing message queue' },
  { level: 'info' as const, time: '14:32:25', msg: 'Queue synced: 42 messages' },
  { level: 'error' as const, time: '14:32:26', msg: 'Failed to decrypt message: invalid key' },
  { level: 'debug' as const, time: '14:32:27', msg: 'Re-keying session' },
  { level: 'info' as const, time: '14:32:28', msg: 'Session re-keyed successfully' },
];

const PERMISSION_LABELS: Record<string, string> = {
  read_messages: 'Read Messages',
  send_messages: 'Send Messages',
  inline_keyboard: 'Inline Keyboard',
  media: 'Media',
  mention_only: 'Mention Only',
  manage_bots: 'Manage Bots',
};

const _PERMISSION_DESCRIPTIONS: Record<string, string> = {
  read_messages: 'Read messages in chats',
  send_messages: 'Send messages in chats',
  inline_keyboard: 'Show inline keyboards',
  media: 'Send media files',
  mention_only: 'Only respond when mentioned',
  manage_bots: 'Manage other bots',
};

export const AdvancedTab = React.memo(function AdvancedTab({
  onOpenAnalytics,
  onOpenSites,
  onOpenMeshMap,
  onOpenDocuments,
  navigate: _navigate,
}: {
  onOpenAnalytics?: () => void;
  onOpenSites?: () => void;
  onOpenMeshMap?: () => void;
  onOpenDocuments?: () => void;
  navigate?: (screen: ScreenId, params?: any) => void;
}) {
  const { t } = useLanguage();
  const { state: _state } = useSettings();
  const { pinEnabled, identity, setPin, removePin } = useSecurity();
  const { session, listBots: _listBots, installBot: _installBot, uninstallBot, setBotEnabled, setBotBlocked, setPeerFingerprint, setGatewayUrl } = useBotSession();
  const { pendingBotInstall } = useBotInstall();

  const [joinOutbox, setJoinOutbox] = useState(loadJoinOutbox());
  const [isRetryingJoin, setIsRetryingJoin] = useState(false);
  const [_adPrefs, setAdPrefs] = useState(loadAdPreferences());
  const [aboutMsg, setAboutMsg] = useState<string | null>(null);
  const [bots, setBots] = useState<InstalledBot[]>([]);
  const [loadingBots, setLoadingBots] = useState(true);
  const [selectedBot, setSelectedBot] = useState<string | null>(null);
  const [peerFingerprintInput, setPeerFingerprintInput] = useState('');
  const [gatewayUrlInput, setGatewayUrlInput] = useState('');
  const [showBotAnalytics, setShowBotAnalytics] = useState<string | null>(null);
  const [showBotStore, setShowBotStore] = useState(false);
  const [showCustomEmojiManager, setShowCustomEmojiManager] = useState(false);
  const [showGiftShelf, setShowGiftShelf] = useState(false);
  const [showCollectibleAdmin, setShowCollectibleAdmin] = useState(false);
  const [showAdPreferences, setShowAdPreferences] = useState(false);

  const [debugExpanded, setDebugExpanded] = useState<Record<string, boolean>>({});
  const [logLevelFilter, setLogLevelFilter] = useState<'all' | 'debug' | 'info' | 'warn' | 'error'>('all');

  const retryAll = useCallback(async () => {
    setIsRetryingJoin(true);
    await retryJoinOutboxNow();
    setJoinOutbox(loadJoinOutbox());
    setIsRetryingJoin(false);
  }, []);

  const _handleClearAdPrefs = useCallback(async () => {
    await clearLocalAdPrefs();
    setAdPrefs(loadAdPreferences());
    setAboutMsg(t('settings.adPrefsCleared', { defaultValue: 'Ad preferences cleared' }));
  }, []);

  const handleTogglePin = useCallback(async () => {
    if (pinEnabled) {
      await removePin();
      return;
    }
    const pin = window.prompt(t('settings.setPinPrompt'));
    if (!pin) return;
    if (!/^\d{4}$/.test(pin)) {
      setAboutMsg(t('settings.pinMustBe4Digits', { defaultValue: 'PIN must be 4 digits' }));
      return;
    }
    await setPin(pin);
  }, [pinEnabled, setPin, removePin]);

  const handleCopySeedPhrase = useCallback(async () => {
    const phrase = identity?.mnemonic ?? '';
    if (!phrase) return;
    try {
      await navigator.clipboard.writeText(phrase);
      setAboutMsg('Seed phrase copied to clipboard');
    } catch { /* noop */ }
  }, [identity]);

  const loadBots = useCallback(async () => {
    try {
      await session.ensureReady();
      const botList = session.listBots();
      setBots([...botList]);
    } catch (e) {
      console.error('Failed to load bots:', e);
    } finally {
      setLoadingBots(false);
    }
  }, [session]);

  useEffect(() => {
    loadBots();
  }, [loadBots]);

  const handleEnableBot = useCallback(async (botId: string, enabled: boolean) => {
    try {
      await setBotEnabled(botId, enabled);
      loadBots();
    } catch (e) {
      console.error('Failed to toggle bot:', e);
      setAboutMsg(`Failed to ${enabled ? 'enable' : 'disable'} bot`);
    }
  }, [setBotEnabled, loadBots]);

  const handleBlockBot = useCallback(async (botId: string, blocked: boolean) => {
    try {
      await setBotBlocked(botId, blocked);
      loadBots();
    } catch (e) {
      console.error('Failed to block bot:', e);
      setAboutMsg(`Failed to ${blocked ? 'block' : 'unblock'} bot`);
    }
  }, [setBotBlocked, loadBots]);

  const handleUninstallBot = useCallback(async (botId: string) => {
    if (!window.confirm(t('settings.uninstallBotConfirm'))) return;
    try {
      await uninstallBot(botId);
      setSelectedBot(null);
      loadBots();
    } catch (e) {
      console.error('Failed to uninstall bot:', e);
      setAboutMsg('Failed to uninstall bot');
    }
  }, [uninstallBot, loadBots]);

  const handleSetPeerFingerprint = useCallback(async (botId: string) => {
    const fingerprint = peerFingerprintInput.trim();
    if (!fingerprint) return;
    try {
      await setPeerFingerprint(botId, fingerprint);
      setPeerFingerprintInput('');
      setSelectedBot(null);
      loadBots();
    } catch (e) {
      console.error('Failed to set peer fingerprint:', e);
      setAboutMsg('Failed to set peer fingerprint');
    }
  }, [setPeerFingerprint, peerFingerprintInput, loadBots]);

  const handleSetGatewayUrl = useCallback(async (botId: string) => {
    const url = gatewayUrlInput.trim();
    try {
      await setGatewayUrl(botId, url || undefined);
      setGatewayUrlInput('');
      setSelectedBot(null);
      loadBots();
    } catch (e) {
      console.error('Failed to set gateway URL:', e);
      setAboutMsg('Failed to set gateway URL');
    }
  }, [setGatewayUrl, gatewayUrlInput, loadBots]);

  const selectedBotData = useMemo(() => bots.find(b => b.manifest.id === selectedBot), [bots, selectedBot]);

  return (
    <>
      <SettingsSection
        title={t('settings.advertising')}
        icon={<span className="w-3.5 h-3.5">📢</span>}
      >
        <div className="px-1 py-2 space-y-2">
          <SettingsTile
            icon={<span className="w-4 h-4">📢</span>}
            label={t('settings.adPreferences')}
            description={t('settings.adPreferencesDesc')}
            onClick={() => setShowAdPreferences(true)}
            badge={<span className="w-4 h-4">▶</span>}
            testId="settings-ad-preferences"
          />
        </div>
      </SettingsSection>

      <SettingsSection
        title={t('settings.joinOutbox')}
        icon={<span className="w-3.5 h-3.5">📤</span>}
      >
        <div className="px-1 py-2 space-y-2">
          {joinOutbox.length === 0 ? (
            <Typography.Caption className="text-center py-4">
              {t('settings.joinOutboxEmpty')}
            </Typography.Caption>
          ) : (
            joinOutbox.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between p-2 rounded-xl bg-[var(--nova-overlay-weak)]"
              >
                <div className="flex items-center gap-2">
                  <div className="w-6 h-6 rounded-full bg-[var(--nova-accent-color)]/20 flex items-center justify-center text-[var(--nova-accent-color)]">
                    <span className="w-3 h-3">📤</span>
                  </div>
                  <div>
                    <Typography.Body size="sm" className="font-medium">
                      {item.name ?? item.groupId}
                    </Typography.Body>
                    <Typography.Caption className="block">
                      {t('bot.retryPlaceholder', { count: item.attempts ?? 0 })}
                    </Typography.Caption>
                  </div>
                </div>
                <Typography.Caption>
                  {t('bot.nextAttempt', { time: new Date(item.nextAttemptAt ?? item.createdAt).toLocaleTimeString() })}
                </Typography.Caption>
              </div>
            ))
          )}
          <button
            onClick={retryAll}
            disabled={isRetryingJoin}
            className="w-full py-2 rounded-xl border border-[var(--nova-border-subtle)] text-[var(--nova-text-secondary)] hover:bg-[var(--nova-overlay-weak)] text-xs font-medium transition cursor-pointer disabled:opacity-50"
          >
            {isRetryingJoin ? t('settings.retrying') : t('settings.retryAll')}
          </button>
        </div>
      </SettingsSection>

      <SettingsSection
        title={t('bot.title')}
        icon={<span className="w-3.5 h-3.5">🤖</span>}
      >
        <div className="px-1 py-2 space-y-2">
          <SettingsTile
            icon={<span className="w-4 h-4">🏪</span>}
            label={t('bot.store', { defaultValue: 'Bot Store' })}
            description={t('bot.storeOpenDesc', { defaultValue: 'Browse curated bots that run locally on your device' })}
            onClick={() => setShowBotStore(true)}
            badge={<span className="w-4 h-4">🏪</span>}
            testId="settings-bot-store"
          />
          {loadingBots ? (
            <div className="flex items-center justify-center py-4">
              <div className="w-6 h-6 border-2 border-[var(--nova-accent-color)] border-t-transparent rounded-full animate-spin" />
            </div>
          ) : bots.length === 0 ? (
            <div className="text-center py-4">
              <span className="w-6 h-6 mx-auto text-[var(--nova-text-muted)]">🤖</span>
              <Typography.Caption className="mt-2">
                {t('bot.noBotsInstalled')}
              </Typography.Caption>
              <Typography.Caption>
                {t('bot.installViaNovaFather')}
              </Typography.Caption>
            </div>
          ) : (
            <div className="space-y-2">
              {bots.map((bot) => (
                <BotListItem
                  key={bot.manifest.id}
                  bot={bot}
                  isSelected={selectedBot === bot.manifest.id}
                  onSelect={() => setSelectedBot(bot.manifest.id)}
                  onEnable={(enabled) => handleEnableBot(bot.manifest.id, enabled)}
                  onBlock={(blocked) => handleBlockBot(bot.manifest.id, blocked)}
                  onUninstall={() => handleUninstallBot(bot.manifest.id)}
                  onSetPeerFingerprint={() => { setPeerFingerprintInput(bot.peerFingerprint ?? ''); setSelectedBot(bot.manifest.id); }}
                  onSetGatewayUrl={() => { setGatewayUrlInput(bot.manifest.gatewayUrl ?? ''); setSelectedBot(bot.manifest.id); }}
                  t={t}
                />
              ))}
            </div>
          )}
        </div>
      </SettingsSection>

      {selectedBotData && (
        <BotDetailsPanel
          bot={selectedBotData}
          onClose={() => setSelectedBot(null)}
          onEnable={(enabled) => handleEnableBot(selectedBotData.manifest.id, enabled)}
          onBlock={(blocked) => handleBlockBot(selectedBotData.manifest.id, blocked)}
          onUninstall={() => handleUninstallBot(selectedBotData.manifest.id)}
          onSetPeerFingerprint={() => { /* handleSetPeerFingerprint */ }}
          onSetGatewayUrl={() => { /* handleSetGatewayUrl */ }}
          peerFingerprintInput={peerFingerprintInput}
          setPeerFingerprintInput={setPeerFingerprintInput}
          gatewayUrlInput={gatewayUrlInput}
          setGatewayUrlInput={setGatewayUrlInput}
          t={t}
        />
      )}

      <SettingsSection
        title={t('settings.customEmoji', { defaultValue: 'Custom Emoji' })}
        icon={<span className="w-3.5 h-3.5">😊</span>}
      >
        <div className="px-1 py-2 space-y-2">
          <SettingsTile
            icon={<span className="w-4 h-4">😊</span>}
            label={t('settings.customEmojiManager', { defaultValue: 'Manage Custom Emoji' })}
            description={t('settings.customEmojiManagerDesc', { defaultValue: 'Create, edit, and delete your custom emoji packs' })}
            onClick={() => setShowCustomEmojiManager(true)}
            badge={<span className="w-4 h-4">😊</span>}
            testId="settings-custom-emoji-manager"
          />
        </div>
      </SettingsSection>

      <SettingsSection
        title={t('gift.giftSeriesTitle', { defaultValue: 'Collectible Gift Series' })}
        icon={<span className="w-3.5 h-3.5">🎁</span>}
      >
        <div className="px-1 py-2 space-y-2">
          <SettingsTile
            icon={<span className="w-4 h-4">🎁</span>}
            label={t('gift.giftShelf', { defaultValue: 'Gift Shelf' })}
            description={t('gift.giftSeriesDesc', { defaultValue: 'View and manage your collectible gifts' })}
            onClick={() => setShowGiftShelf(true)}
            badge={<span className="w-4 h-4">🎁</span>}
            testId="settings-gift-shelf"
          />
          <SettingsTile
            icon={<span className="w-4 h-4">🔑</span>}
            label={t('gift.adminSeries', { defaultValue: 'Admin Series' })}
            description={t('gift.adminSeriesDesc', { defaultValue: 'Create and manage collectible series (admin only)' })}
            onClick={() => setShowCollectibleAdmin(true)}
            badge={<span className="w-4 h-4">🔑</span>}
            testId="settings-admin-series"
          />
        </div>
      </SettingsSection>

      <SettingsSection
        title={t('settings.security')}
        icon={<span className="w-3.5 h-3.5">🔒</span>}
      >
        <div className="px-1 py-2 space-y-2">
          <SettingsTile
            icon={<span className="w-4 h-4">🔒</span>}
            label={t('settings.pinEnabled')}
            description={t('settings.pinDesc')}
            onClick={handleTogglePin}
            badge={pinEnabled ? <span className="w-4 h-4">✅</span> : <span className="w-4 h-4">❌</span>}
            testId="settings-pin-enabled"
          />
          <SettingsTile
            icon={<span className="w-4 h-4">🔑</span>}
            label={t('settings.showSeedPhrase')}
            description={t('settings.showSeedPhraseDesc')}
            onClick={handleCopySeedPhrase}
            badge={<span className="w-4 h-4">📋</span>}
            testId="settings-show-seed-phrase"
          />
        </div>
      </SettingsSection>

      <SettingsSection
        title={t('analytics.title')}
        icon={<span className="w-3.5 h-3.5">📊</span>}
      >
        <div className="px-1 py-2 space-y-2">
          <SettingsTile
            icon={<span className="w-4 h-4">📊</span>}
            label={t('analytics.title')}
            description={t('analytics.openDesc')}
            onClick={onOpenAnalytics ?? (() => {})}
            badge={<span className="w-4 h-4">▶</span>}
            testId="settings-analytics"
          />
        </div>
      </SettingsSection>

      <SettingsSection
        title={t('sites.title')}
        icon={<span className="w-3.5 h-3.5">🌐</span>}
      >
        <div className="px-1 py-2 space-y-2">
          <SettingsTile
            icon={<span className="w-4 h-4">🌐</span>}
            label={t('sites.title')}
            description={t('sites.openDesc')}
            onClick={onOpenSites ?? (() => {})}
            badge={<span className="w-4 h-4">▶</span>}
            testId="settings-sites"
          />
        </div>
      </SettingsSection>

      <SettingsSection
        title={t('meshMap.title')}
        icon={<span className="w-3.5 h-3.5">📍</span>}
      >
        <div className="px-1 py-2 space-y-2">
          <SettingsTile
            icon={<span className="w-4 h-4">📍</span>}
            label={t('meshMap.title')}
            description={t('meshMap.openDesc')}
            onClick={onOpenMeshMap ?? (() => {})}
            badge={<span className="w-4 h-4">▶</span>}
            testId="settings-mesh-map"
          />
        </div>
      </SettingsSection>

      <SettingsSection
        title={t('documents.title')}
        icon={<span className="w-3.5 h-3.5">📄</span>}
      >
        <div className="px-1 py-2 space-y-2">
          <SettingsTile
            icon={<span className="w-4 h-4">📄</span>}
            label={t('documents.title')}
            description={t('documents.openDesc')}
            onClick={onOpenDocuments ?? (() => {})}
            badge={<span className="w-4 h-4">▶</span>}
            testId="settings-documents"
          />
        </div>
      </SettingsSection>

      <DebugSection t={(k: string) => k} />

      {aboutMsg && (
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-50 bg-[var(--nova-surface-high)]/95 border border-[var(--nova-accent-color)]/50 text-[var(--nova-text-primary)] text-xs px-3.5 py-1.5 rounded-full shadow-2xl backdrop-blur-md flex items-center gap-2 animate-in fade-in slide-in-from-bottom-2">
          <span className="w-3.5 h-3.5 text-[var(--nova-accent-color)]">✨</span>
          <span>{aboutMsg}</span>
        </div>
      )}

      {showBotAnalytics && (
        <BotAnalyticsScreen
          onBack={() => setShowBotAnalytics(null)}
        />
      )}

      {showCustomEmojiManager && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80">
          <div className="bg-[var(--nova-surface)] rounded-2xl p-6 max-w-md text-center">
            <Typography.Title size="lg" as="h2" className="mb-2">Manage Custom Emoji</Typography.Title>
            <p className="text-[var(--nova-text-secondary)] mb-4">This feature is coming soon.</p>
            <button onClick={() => setShowCustomEmojiManager(false)} className="px-4 py-2 rounded-xl bg-[var(--nova-accent-color)] text-white">Close</button>
          </div>
        </div>
      )}

      {showGiftShelf && (
        <GiftShelf
          isOpen={showGiftShelf}
          onClose={() => setShowGiftShelf(false)}
          currentFingerprint={identity?.fingerprint ?? ''}
        />
      )}

      {showCollectibleAdmin && (
        <CollectibleSeriesAdmin
          isOpen={showCollectibleAdmin}
          onClose={() => setShowCollectibleAdmin(false)}
        />
      )}

      <AdPreferencesSheet
        isOpen={showAdPreferences}
        onClose={() => setShowAdPreferences(false)}
      />

      <BotStoreModal
        isOpen={showBotStore}
        onClose={() => {
          setShowBotStore(false);
        }}
        getBotSession={() => session}
        onInstalled={loadBots}
        preselectedBotId={pendingBotInstall?.id}
      />
    </>
  );
});

export default AdvancedTab;
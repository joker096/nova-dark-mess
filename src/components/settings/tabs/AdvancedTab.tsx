import React, { useCallback, useState, useEffect, useMemo } from 'react';
import { useLanguage } from '../../../context/LanguageContext';
import { useSettings } from '../../../context/SettingsContext';
import { useSecurity } from '../../../hooks/useSecurity';
import type { ScreenId } from '../../../types/navigation';
import { SettingsSection, SettingsTile } from '../settingsPrimitives';
import { Typography } from '../../../lib/ui';
import { IconSpeakerphone as MegaphoneIcon, IconSend as SendIcon, IconLock as LockIcon, IconChartBar as BarChart3Icon, IconGlobe as GlobeIcon, IconMapPin as MapPinIcon, IconBug as BugIcon, IconTrashX as TrashXIcon, IconShieldOff as ShieldOffIcon, IconShieldCheck as ShieldCheckIcon, IconFingerprint as FingerprintIcon, IconEye as EyeIcon, IconEyeOff as EyeOffIcon, IconX as XIcon, IconChevronDown as ChevronDownIcon, IconCopy as CopyIcon, IconFileText as FileTextIcon, IconTrash as TrashIcon, IconChartBar as ChartBarIcon, IconMoodHappy as EmojiIcon, IconMoodPlus as SmilePlus } from '@tabler/icons-react';
import { loadJoinOutbox, retryJoinOutboxNow } from '../../../lib/social/joinRequestRelay';
import { clearLocalAdPrefs, loadAdPreferences, type LocalAdPreferences } from '../../../lib/ads/localAds';
import { encryptPortableIdentity, decryptPortableIdentity } from '../../../lib/collab/portableIdentity';
import type { PortableIdentity } from '../../../types/messenger';
import { saveStoredIdentity } from '../../../lib/storage/identityStore';
import { useBotSession } from '../../../hooks/useBotSession';
import { type BotPermission, type BotCommand } from '../../../lib/bots/types';
import type { InstalledBot } from '../../../lib/bots/runtime';
import { BotAnalyticsScreen } from '../BotAnalyticsScreen';
import { GiftShelf } from '../../chat/GiftShelf';
import { CollectibleSeriesAdmin } from '../CollectibleSeriesAdmin';
import { IconGift as Gift } from '@tabler/icons-react';
import {
  IconChevronRight as ChevronRightIcon,
  IconCheck as Check,
  IconX as X,
  IconSparkles as Sparkles,
  IconKey as KeyIcon,
  IconRotate as RotateCcw,
  IconBan as Ban,
  IconX as XIcon2,
  IconDownload as DownloadIcon,
  IconUpload as UploadIcon,
} from '@tabler/icons-react';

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

export const AdvancedTab = React.memo(function AdvancedTab({
  onOpenAnalytics,
  onOpenSites,
  onOpenMeshMap,
  navigate: _navigate,
}: {
  onOpenAnalytics?: () => void;
  onOpenSites?: () => void;
  onOpenMeshMap?: () => void;
  navigate?: (screen: ScreenId, params?: any) => void;
}) {
  const { t } = useLanguage();
  const { state: _state } = useSettings();
  const { pinEnabled, identity, setPin, removePin } = useSecurity();
  const { session, listBots: _listBots, installBot: _installBot, uninstallBot, setBotEnabled, setBotBlocked, setPeerFingerprint, setGatewayUrl } = useBotSession();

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
  const [showCustomEmojiManager, setShowCustomEmojiManager] = useState(false);
  const [showGiftShelf, setShowGiftShelf] = useState(false);
  const [showCollectibleAdmin, setShowCollectibleAdmin] = useState(false);
  const [showAdPreferences, setShowAdPreferences] = useState(false);

  const [debugExpanded, setDebugExpanded] = useState<Record<string, boolean>>({});
  const [logLevelFilter, setLogLevelFilter] = useState<'all' | 'debug' | 'info' | 'warn' | 'error'>('all');

  const PERMISSION_LABELS: Record<BotPermission, string> = {
    read_messages: t('bot.permission.readMessages'),
    send_messages: t('bot.permission.sendMessages'),
    inline_keyboard: t('bot.permission.inlineKeyboard'),
    media: t('bot.permission.media'),
    mention_only: t('bot.permission.mentionOnly'),
    manage_bots: t('bot.permission.manageBots'),
  };

  const _PERMISSION_DESCRIPTIONS: Record<BotPermission, string> = {
    read_messages: t('bot.permissionDesc.readMessages'),
    send_messages: t('bot.permissionDesc.sendMessages'),
    inline_keyboard: t('bot.permissionDesc.inlineKeyboard'),
    media: t('bot.permissionDesc.media'),
    mention_only: t('bot.permissionDesc.mentionOnly'),
    manage_bots: t('bot.permissionDesc.manageBots'),
  };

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

  const [exportPortable, setExportPortable] = useState<string | null>(null);
  const [importPortable, setImportPortable] = useState<File | null>(null);
  const [exportPassphrase, setExportPassphrase] = useState('');
  const [importPassphrase, setImportPassphrase] = useState('');

  const handleExportPortableIdentity = async () => {
    if (!identity) return;
    const pass = window.prompt(t('settings.portableIdentitySetPassphrase', { defaultValue: 'Set a passphrase to protect your exported identity' }));
    if (!pass) return;
    try {
      const portable = await encryptPortableIdentity(identity, pass);
      const blob = new Blob([JSON.stringify(portable, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `nova_identity_${identity.fingerprint.slice(0, 12)}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      setAboutMsg(t('settings.portableIdentityExported', { defaultValue: 'Identity exported' }));
    } catch (e) {
      setAboutMsg(t('settings.portableIdentityError', { defaultValue: 'Export failed: ' }) + String(e));
    }
  };

  const handleImportPortableIdentity = async () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json';
    const promise = new Promise<File | null>((resolve) => {
      input.onchange = () => resolve(input.files?.[0] ?? null);
    });
    input.click();
    const file = await promise;
    if (!file) return;
    try {
      const text = await file.text();
      const portable = JSON.parse(text) as PortableIdentity;
      const restored = await decryptPortableIdentity(portable, importPassphrase);
      await saveStoredIdentity(restored);
      setAboutMsg(t('settings.portableIdentityImported', { defaultValue: 'Identity imported. Restart the app to switch.' }));
    } catch (e) {
      setAboutMsg(t('settings.portableIdentityError', { defaultValue: 'Import failed: ' }) + String(e));
    }
  };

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
        icon={<MegaphoneIcon className="w-3.5 h-3.5" />}
      >
        <div className="px-1 py-2 space-y-2">
          <SettingsTile
            icon={<MegaphoneIcon className="w-4 h-4" />}
            label={t('settings.adPreferences')}
            description={t('settings.adPreferencesDesc')}
            onClick={() => setShowAdPreferences(true)}
            badge={<ChevronRightIcon className="w-4 h-4" />}
            testId="settings-ad-preferences"
          />
        </div>
      </SettingsSection>

      <SettingsSection
        title={t('settings.joinOutbox')}
        icon={<SendIcon className="w-3.5 h-3.5" />}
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
                    <SendIcon className="w-3 h-3" />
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
        icon={<BugIcon className="w-3.5 h-3.5" />}
      >
        <div className="px-1 py-2 space-y-2">
          {loadingBots ? (
            <div className="flex items-center justify-center py-4">
              <div className="w-6 h-6 border-2 border-[var(--nova-accent-color)] border-t-transparent rounded-full animate-spin" />
            </div>
          ) : bots.length === 0 ? (
            <div className="text-center py-4">
              <BugIcon className="w-8 h-8 mx-auto text-[var(--nova-text-muted)]" />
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

          {selectedBotData && (
            <div className="mt-4 p-3 rounded-xl border border-[var(--nova-accent-color)]/30 bg-[var(--nova-accent-color)]/10 animate-in slide-in-from-bottom-2">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-full bg-[var(--nova-accent-color)]/20 flex items-center justify-center text-[var(--nova-accent-color)]">
                    <BugIcon className="w-4 h-4" />
                  </div>
                  <div>
                    <Typography.Title size="sm" className="font-semibold">
                      @{selectedBotData.manifest.username}
                    </Typography.Title>
                    <Typography.Caption className="block">
                      {selectedBotData.manifest.name}
                    </Typography.Caption>
                  </div>
                </div>
                <button
                  onClick={() => setSelectedBot(null)}
                  className="p-1.5 rounded-lg text-[var(--nova-text-muted)] hover:text-[var(--nova-text-primary)] hover:bg-[var(--nova-overlay-weak)] transition"
                >
                  <XIcon className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-3">
                <div>
                  <Typography.Caption className="text-[var(--nova-text-secondary)]">{t('bot.version')}:</Typography.Caption>
                  <Typography.Caption className="text-[var(--nova-text-primary)] ml-2 font-mono">
                    {selectedBotData.manifest.version}
                  </Typography.Caption>
                </div>
                <div>
                  <Typography.Caption className="text-[var(--nova-text-secondary)]">{t('bot.description')}:</Typography.Caption>
                  <Typography.Body size="sm" className="mt-1">{selectedBotData.manifest.description || t('bot.noDescription')}</Typography.Body>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <Typography.Caption className="text-[var(--nova-text-secondary)]">{t('bot.permissions', { count: selectedBotData.grantedPermissions.length })}</Typography.Caption>
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {selectedBotData.grantedPermissions.map((perm) => (
                      <Typography.Caption key={perm} className="px-2 py-0.5 rounded-full bg-[var(--nova-overlay-weak)] border border-[var(--nova-border-subtle)]">
                        {PERMISSION_LABELS[perm as BotPermission] || perm}
                      </Typography.Caption>
                    ))}
                  </div>
                </div>

                {selectedBotData.manifest.commands?.length > 0 && (
                  <div>
                    <Typography.Caption className="text-[var(--nova-text-secondary)]">{t('bot.commands', { count: selectedBotData.manifest.commands.length })}</Typography.Caption>
                    <div className="flex flex-wrap gap-1 mt-1">
                      {selectedBotData.manifest.commands.map((cmd: BotCommand) => (
                        <Typography.Caption key={cmd.command} className="px-2 py-0.5 rounded-full bg-[var(--nova-accent-color)]/15 border border-[var(--nova-accent-color)]/30 text-[var(--nova-accent-color)] font-mono">
                          /{cmd.command}
                        </Typography.Caption>
                      ))}
                    </div>
                  </div>
                )}

                <div className="pt-2 border-t border-[var(--nova-border-subtle)]">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-[var(--nova-text-secondary)]">
                      <FingerprintIcon className="w-3 h-3 inline mr-1" />
                      {t('bot.meshFingerprint')}
                    </span>
                    {selectedBotData.peerFingerprint ? (
                      <Typography.Caption className="text-emerald-400 flex items-center gap-1">
                        <ShieldCheckIcon className="w-3 h-3" />
                        {t('bot.fingerprintSet')}
                      </Typography.Caption>
                    ) : (
                      <Typography.Caption className="text-[var(--nova-text-muted)]">{t('bot.fingerprintNotSet')}</Typography.Caption>
                    )}
                  </div>
                  {selectedBotData.manifest.gatewayUrl && (
                    <div className="mb-2">
                      <Typography.Caption className="text-[var(--nova-text-secondary)]">{t('bot.gatewayUrl')}: </Typography.Caption>
                      <a href={selectedBotData.manifest.gatewayUrl} target="_blank" rel="noopener noreferrer" className="text-[var(--nova-accent-color)] truncate block">
                        <Typography.Caption>{selectedBotData.manifest.gatewayUrl}</Typography.Caption>
                      </a>
                    </div>
                  )}
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={peerFingerprintInput}
                      onChange={(e) => setPeerFingerprintInput(e.target.value)}
                      placeholder={t('bot.placeholderFingerprint')}
                      className="flex-1 px-2 py-1.5 rounded-lg border border-[var(--nova-border-subtle)] bg-[var(--nova-surface)] text-[var(--nova-text-primary)] focus:border-[var(--nova-accent-color)] focus:outline-none"
                      maxLength={128}
                    />
                    <button
                      onClick={() => handleSetPeerFingerprint(selectedBotData.manifest.id)}
                      disabled={!peerFingerprintInput.trim()}
                      className="px-3 py-1.5 rounded-lg bg-[var(--nova-accent-color)] text-white font-medium hover:brightness-110 disabled:opacity-50 disabled:cursor-not-allowed transition"
                    >
                      {t('bot.setFingerprint')}
                    </button>
                    <button
                      onClick={() => handleSetGatewayUrl(selectedBotData.manifest.id)}
                      className="px-3 py-1.5 rounded-lg border border-[var(--nova-border-subtle)] text-[var(--nova-text-secondary)] font-medium hover:bg-[var(--nova-overlay-weak)] hover:text-[var(--nova-text-primary)] transition"
                    >
                      {t('bot.setGatewayUrl')}
                    </button>
                  </div>
                  {gatewayUrlInput && (
                    <input
                      type="url"
                      value={gatewayUrlInput}
                      onChange={(e) => setGatewayUrlInput(e.target.value)}
                      placeholder="https://gateway.example.com"
                      className="w-full mt-2 px-2 py-1.5 rounded-lg border border-[var(--nova-border-subtle)] bg-[var(--nova-surface)] text-[var(--nova-text-primary)] focus:border-[var(--nova-accent-color)] focus:outline-none"
                    />
                  )}
                </div>

                <div className="pt-2 border-t border-[var(--nova-border-subtle)] flex gap-2">
                  <button
                    onClick={() => setShowBotAnalytics(selectedBotData.manifest.id)}
                    className="flex-1 py-1.5 rounded-lg bg-[var(--nova-accent-color)]/15 border border-[var(--nova-accent-color)]/30 text-[var(--nova-accent-color)] font-medium hover:bg-[var(--nova-accent-color)]/25 transition flex items-center justify-center gap-1"
                  >
                    <ChartBarIcon className="w-3 h-3" />
                    {t('bot.analytics', { defaultValue: 'Analytics' })}
                  </button>
                  <button
                    onClick={() => handleEnableBot(selectedBotData.manifest.id, !selectedBotData.enabled)}
                    className={`flex-1 py-1.5 rounded-lg font-medium transition ${
                      selectedBotData.enabled
                        ? 'bg-emerald-500/15 border border-emerald-500/30 text-emerald-400'
                        : 'bg-[var(--nova-overlay-weak)] border border-[var(--nova-border-subtle)] text-[var(--nova-text-secondary)] hover:bg-[var(--nova-overlay-weak)]'
                    }`}
                  >
                    {selectedBotData.enabled ? <EyeOffIcon className="w-3 h-3 inline mr-1" /> : <EyeIcon className="w-3 h-3 inline mr-1" />}
                    {selectedBotData.enabled ? t('bot.disable') : t('bot.enable')}
                  </button>
                  <button
                    onClick={() => handleBlockBot(selectedBotData.manifest.id, !selectedBotData.blocked)}
                    className={`flex-1 py-1.5 rounded-lg font-medium transition ${
                      selectedBotData.blocked
                        ? 'bg-red-500/15 border border-red-500/30 text-red-400'
                        : 'bg-[var(--nova-overlay-weak)] border border-[var(--nova-border-subtle)] text-[var(--nova-text-secondary)] hover:bg-[var(--nova-overlay-weak)]'
                    }`}
                  >
                    {selectedBotData.blocked ? <ShieldCheckIcon className="w-3 h-3 inline mr-1" /> : <ShieldOffIcon className="w-3 h-3 inline mr-1" />}
                    {selectedBotData.blocked ? t('bot.unblock') : t('bot.block')}
                  </button>
                  <button
                    onClick={() => handleUninstallBot(selectedBotData.manifest.id)}
                    className="flex-1 py-1.5 rounded-lg bg-red-500/15 border border-red-500/30 text-red-400 font-medium hover:bg-red-500/25 transition"
                  >
                    <TrashXIcon className="w-3 h-3 inline mr-1" />
                    {t('bot.uninstall')}
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </SettingsSection>

      <SettingsSection
        title={t('settings.customEmoji', { defaultValue: 'Custom Emoji' })}
        icon={<SmilePlus className="w-3.5 h-3.5" />}
      >
        <div className="px-1 py-2 space-y-2">
          <SettingsTile
            icon={<SmilePlus className="w-4 h-4" />}
            label={t('settings.customEmojiManager', { defaultValue: 'Manage Custom Emoji' })}
            description={t('settings.customEmojiManagerDesc', { defaultValue: 'Create, edit, and delete your custom emoji packs' })}
            onClick={() => setShowCustomEmojiManager(true)}
            badge={<SmilePlus className="w-4 h-4" />}
            testId="settings-custom-emoji-manager"
          />
        </div>
      </SettingsSection>

      <SettingsSection
        title={t('gift.giftSeriesTitle', { defaultValue: 'Collectible Gift Series' })}
        icon={<Gift className="w-3.5 h-3.5" />}
      >
        <div className="px-1 py-2 space-y-2">
          <SettingsTile
            icon={<Gift className="w-4 h-4" />}
            label={t('gift.giftShelf', { defaultValue: 'Gift Shelf' })}
            description={t('gift.giftSeriesDesc', { defaultValue: 'View and manage your collectible gifts' })}
            onClick={() => setShowGiftShelf(true)}
            badge={<Gift className="w-4 h-4" />}
            testId="settings-gift-shelf"
          />
          <SettingsTile
            icon={<KeyIcon className="w-4 h-4" />}
            label={t('gift.adminSeries', { defaultValue: 'Admin Series' })}
            description={t('gift.adminSeriesDesc', { defaultValue: 'Create and manage collectible series (admin only)' })}
            onClick={() => setShowCollectibleAdmin(true)}
            badge={<KeyIcon className="w-4 h-4" />}
            testId="settings-admin-series"
          />
        </div>
      </SettingsSection>

      <SettingsSection
        title={t('settings.security')}
        icon={<LockIcon className="w-3.5 h-3.5" />}
      >
        <div className="px-1 py-2 space-y-2">
          <SettingsTile
            icon={<LockIcon className="w-4 h-4" />}
            label={t('settings.pinEnabled')}
            description={t('settings.pinDesc')}
            onClick={handleTogglePin}
            badge={pinEnabled ? <Check className="w-4 h-4" /> : <X className="w-4 h-4" />}
            testId="settings-pin-enabled"
          />
          <SettingsTile
            icon={<KeyIcon className="w-4 h-4" />}
            label={t('settings.showSeedPhrase')}
            description={t('settings.showSeedPhraseDesc')}
            onClick={handleCopySeedPhrase}
            badge={<CopyIcon className="w-4 h-4" />}
            testId="settings-show-seed-phrase"
          />
          <SettingsTile
            icon={<DownloadIcon className="w-4 h-4" />}
            label={t('settings.portableIdentityExport')}
            description={t('settings.portableIdentityExportDesc')}
            onClick={handleExportPortableIdentity}
            badge={<ChevronRightIcon className="w-4 h-4" />}
            testId="settings-portable-identity-export"
          />
          <SettingsTile
            icon={<UploadIcon className="w-4 h-4" />}
            label={t('settings.portableIdentityImport')}
            description={t('settings.portableIdentityImportDesc')}
            onClick={handleImportPortableIdentity}
            badge={<ChevronRightIcon className="w-4 h-4" />}
            testId="settings-portable-identity-import"
          />
        </div>
      </SettingsSection>

      <SettingsSection
        title={t('analytics.title')}
        icon={<BarChart3Icon className="w-3.5 h-3.5" />}
      >
        <div className="px-1 py-2 space-y-2">
          <SettingsTile
            icon={<BarChart3Icon className="w-4 h-4" />}
            label={t('analytics.title')}
            description={t('analytics.openDesc')}
            onClick={onOpenAnalytics ?? (() => {})}
            badge={<ChevronRightIcon className="w-4 h-4" />}
            testId="settings-analytics"
          />
        </div>
      </SettingsSection>

      <SettingsSection
        title={t('sites.title')}
        icon={<GlobeIcon className="w-3.5 h-3.5" />}
      >
        <div className="px-1 py-2 space-y-2">
          <SettingsTile
            icon={<GlobeIcon className="w-4 h-4" />}
            label={t('sites.title')}
            description={t('sites.openDesc')}
            onClick={onOpenSites ?? (() => {})}
            badge={<ChevronRightIcon className="w-4 h-4" />}
            testId="settings-sites"
          />
        </div>
      </SettingsSection>

      <SettingsSection
        title={t('meshMap.title')}
        icon={<MapPinIcon className="w-3.5 h-3.5" />}
      >
        <div className="px-1 py-2 space-y-2">
          <SettingsTile
            icon={<MapPinIcon className="w-4 h-4" />}
            label={t('meshMap.title')}
            description={t('meshMap.openDesc')}
            onClick={onOpenMeshMap ?? (() => {})}
            badge={<ChevronRightIcon className="w-4 h-4" />}
            testId="settings-mesh-map"
          />
        </div>
      </SettingsSection>

      <SettingsSection
        title={t('settings.debug')}
        icon={<BugIcon className="w-3.5 h-3.5" />}
      >
        <div className="px-1 py-2 space-y-2">
          <div className="space-y-2">
            {[
              { id: 'performance', label: t('settings.debugPerformance'), icon: <BarChart3Icon className="w-4 h-4" /> },
              { id: 'network', label: t('settings.debugNetwork'), icon: <GlobeIcon className="w-4 h-4" /> },
              { id: 'storage', label: t('settings.debugStorage'), icon: <FileTextIcon className="w-4 h-4" /> },
              { id: 'bots', label: t('settings.debugBots'), icon: <BugIcon className="w-4 h-4" /> },
              { id: 'crypto', label: t('settings.debugCrypto'), icon: <LockIcon className="w-4 h-4" /> },
            ].map((section) => {
              const expanded = debugExpanded[section.id] ?? false;
              return (
                <div key={section.id} className="border border-[var(--nova-border-subtle)] rounded-xl overflow-hidden">
                  <button
                    onClick={() => setDebugExpanded((prev) => ({ ...prev, [section.id]: !expanded }))}
                    className="w-full flex items-center justify-between p-3 hover:bg-[var(--nova-overlay-weak)] transition cursor-pointer"
                    aria-expanded={expanded}
                  >
                    <div className="flex items-center gap-2.5">
                      <div className="w-7 h-7 rounded-lg bg-[var(--nova-accent-color)]/15 border border-[var(--nova-accent-color)]/25 flex items-center justify-center text-[var(--nova-accent-color)]">
                        {section.icon}
                      </div>
                      <Typography.Label>{section.label}</Typography.Label>
                    </div>
                    <ChevronDownIcon
                      className={`w-4 h-4 text-[var(--nova-text-muted)] transition-transform ${expanded ? 'rotate-180' : ''}`}
                    />
                  </button>
                  {expanded && (
                    <div className="px-3 pb-3 border-t border-[var(--nova-border-subtle)]">
                      <Typography.Caption className="mb-2">
                        {t('settings.debugSectionDesc', { section: section.label })}
                      </Typography.Caption>
                      <div className="space-y-1 font-mono text-[var(--nova-text-secondary)]">
                        <div className="flex items-center gap-2">
                          <span className="text-[var(--nova-text-muted)]">●</span>
                          <Typography.Caption>{t('settings.natIceCandidatesGathering')}</Typography.Caption>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-emerald-400">●</span>
                          <Typography.Caption>{t('settings.natRelayConnectionEstablished')}</Typography.Caption>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-amber-400">●</span>
                          <Typography.Caption>{t('settings.natQueueSyncPending', { count: 3 })}</Typography.Caption>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <div className="border border-[var(--nova-border-subtle)] rounded-xl overflow-hidden">
            <div className="flex items-center justify-between p-3 border-b border-[var(--nova-border-subtle)] bg-[var(--nova-overlay-weak)]">
              <div className="flex items-center gap-2.5">
                <div className="w-7 h-7 rounded-lg bg-[var(--nova-accent-color)]/15 border border-[var(--nova-accent-color)]/25 flex items-center justify-center text-[var(--nova-accent-color)]">
                  <FileTextIcon className="w-4 h-4" />
                </div>
                <Typography.Label>{t('settings.debugLogs')}</Typography.Label>
              </div>
              <div className="flex items-center gap-2">
                <select
                  value={logLevelFilter}
                  onChange={(e) => setLogLevelFilter(e.target.value as typeof logLevelFilter)}
                  className="px-2 py-1 rounded-lg border border-[var(--nova-border-subtle)] bg-[var(--nova-surface)] text-[var(--nova-text-primary)] focus:border-[var(--nova-accent-color)] focus:outline-none"
                >
                  <option value="all">{t('settings.logAll')}</option>
                  <option value="debug">{t('settings.logDebug')}</option>
                  <option value="info">{t('settings.logInfo')}</option>
                  <option value="warn">{t('settings.logWarn')}</option>
                  <option value="error">{t('settings.logError')}</option>
                </select>
                <button
                  onClick={() => navigator.clipboard.writeText(mockLogs.filter(l => logLevelFilter === 'all' || l.level === logLevelFilter).map(l => `[${l.level.toUpperCase()}] ${l.time} ${l.msg}`).join('\n'))}
                  className="p-1.5 rounded-lg border border-[var(--nova-border-subtle)] bg-[var(--nova-surface)] text-[var(--nova-text-secondary)] hover:bg-[var(--nova-overlay-weak)] hover:text-[var(--nova-text-primary)] transition"
                  aria-label={t('settings.copyLogs')}
                >
                  <CopyIcon className="w-4 h-4" />
                </button>
                <button
                  className="p-1.5 rounded-lg border border-[var(--nova-border-subtle)] bg-[var(--nova-surface)] text-[var(--nova-text-secondary)] hover:bg-[var(--nova-overlay-weak)] hover:text-[var(--nova-text-primary)] transition"
                  aria-label={t('settings.clearLogs')}
                >
                  <TrashIcon className="w-4 h-4" />
                </button>
              </div>
            </div>
            <div className="max-h-64 overflow-y-auto p-2 font-mono bg-[var(--nova-canvas)]">
              {mockLogs
                .filter((l) => logLevelFilter === 'all' || l.level === logLevelFilter)
                .map((log, idx) => (
                  <div key={idx} className={`py-0.5 px-2 select-all ${log.level === 'error' ? 'text-red-400' : log.level === 'warn' ? 'text-amber-400' : log.level === 'info' ? 'text-blue-400' : log.level === 'debug' ? 'text-[var(--nova-text-muted)]' : ''}`}>
                    <span className="text-[var(--nova-text-muted)]">[{log.time}]</span>
                    <span className="ml-2 px-1.5 py-0.5 rounded text-[9px] font-normal {
                      log.level === 'error' ? 'bg-red-500/15 text-red-400' :
                      log.level === 'warn' ? 'bg-amber-500/15 text-amber-400' :
                      log.level === 'info' ? 'bg-blue-500/15 text-blue-400' :
                      'bg-[var(--nova-overlay-weak)] text-[var(--nova-text-muted)]'
                    }">
                      {log.level.toUpperCase()}
                    </span>
                    <span className="ml-2">{log.msg}</span>
                  </div>
                ))}
            </div>
          </div>
        </div>
      </SettingsSection>

      {aboutMsg && (
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-50 bg-[var(--nova-surface-high)]/95 border border-[var(--nova-accent-color)]/50 text-[var(--nova-text-primary)] text-xs px-3.5 py-1.5 rounded-full shadow-2xl backdrop-blur-md flex items-center gap-2 animate-in fade-in slide-in-from-bottom-2">
          <Sparkles className="w-3.5 h-3.5 text-[var(--nova-accent-color)]" />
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
            <Typography.Title size="lg" as="h2" className="mb-2">{t('settings.customEmojiManager', { defaultValue: 'Manage Custom Emoji' })}</Typography.Title>
            <p className="text-[var(--nova-text-secondary)] mb-4">{t('settings.customEmojiManagerDesc', { defaultValue: 'This feature is coming soon.' })}</p>
            <button onClick={() => setShowCustomEmojiManager(false)} className="px-4 py-2 rounded-xl bg-[var(--nova-accent-color)] text-white">{t('common.close')}</button>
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

      {showAdPreferences && (
        <AdPreferencesSheet
          isOpen={showAdPreferences}
          onClose={() => setShowAdPreferences(false)}
        />
      )}
    </>
  );
});

function BotListItem({
  bot,
  isSelected,
  onSelect,
  onEnable,
  onBlock,
  onUninstall,
  onSetPeerFingerprint: _onSetPeerFingerprint,
  onSetGatewayUrl: _onSetGatewayUrl,
  t,
}: {
  bot: { manifest: any; grantedPermissions: string[]; enabled: boolean; blocked?: boolean; installedAt: number; peerFingerprint?: string };
  isSelected: boolean;
  onSelect: () => void;
  onEnable: (enabled: boolean) => void;
  onBlock: (blocked: boolean) => void;
  onUninstall: () => void;
  onSetPeerFingerprint: () => void;
  onSetGatewayUrl: () => void;
  t: (...args: any[]) => any;
}) {
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onSelect();
    }
  };

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={onSelect}
      onKeyDown={handleKeyDown}
      className={`w-full p-2 rounded-xl border transition cursor-pointer ${
        isSelected
          ? 'border-[var(--nova-accent-color)] bg-[var(--nova-accent-color)]/10'
          : 'border-transparent hover:border-[var(--nova-border-subtle)] hover:bg-[var(--nova-overlay-weak)]'
      }`}
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 flex-1 min-w-0">
          <div className="w-7 h-7 rounded-full bg-[var(--nova-accent-color)]/20 flex items-center justify-center text-[var(--nova-accent-color)] shrink-0">
            <BugIcon className="w-3.5 h-3.5" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 truncate">
              <Typography.Body size="sm" className="font-medium truncate">
                @{bot.manifest.username}
              </Typography.Body>
              <Typography.Caption>{bot.manifest.name}</Typography.Caption>
              {bot.blocked && (
                <Typography.Caption className="px-1.5 py-0.5 rounded bg-red-500/15 text-red-400 border border-red-500/30">
                  {t('bot.blocked')}
                </Typography.Caption>
              )}
              {!bot.enabled && !bot.blocked && (
                <Typography.Caption className="px-1.5 py-0.5 rounded bg-[var(--nova-overlay-weak)] text-[var(--nova-text-muted)] border border-[var(--nova-border-subtle)]">
                  {t('bot.disabled')}
                </Typography.Caption>
              )}
            </div>
            <div className="flex items-center gap-1.5 text-[var(--nova-text-muted)]">
              <Typography.Caption className="truncate">{bot.grantedPermissions.length} permissions</Typography.Caption>
              <span>·</span>
              <Typography.Caption>{bot.manifest.commands?.length || 0} commands</Typography.Caption>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <button
            onClick={(e) => { e.stopPropagation(); onEnable(!bot.enabled); }}
            className={`p-1.5 rounded-lg transition ${
              bot.enabled
                ? 'bg-emerald-500/15 text-emerald-400'
                : 'bg-[var(--nova-overlay-weak)] text-[var(--nova-text-secondary)] hover:bg-[var(--nova-overlay-weak)]'
            }}`}
            aria-label={bot.enabled ? t('bot.disable') : t('bot.enable')}
          >
            {bot.enabled ? <EyeOffIcon className="w-3.5 h-3.5" /> : <EyeIcon className="w-3.5 h-3.5" />}
          </button>
          <button
            onClick={(e) => { e.stopPropagation(); onBlock(!bot.blocked); }}
            className={`p-1.5 rounded-lg transition ${
              bot.blocked
                ? 'bg-red-500/15 text-red-400'
                : 'bg-[var(--nova-overlay-weak)] text-[var(--nova-text-secondary)] hover:bg-[var(--nova-overlay-weak)]'
            }}`}
            aria-label={bot.blocked ? t('bot.unblock') : t('bot.block')}
          >
            {bot.blocked ? <ShieldCheckIcon className="w-3.5 h-3.5" /> : <ShieldOffIcon className="w-3.5 h-3.5" />}
          </button>
          <button
            onClick={(e) => { e.stopPropagation(); onUninstall(); }}
            className="p-1.5 rounded-lg bg-red-500/15 text-red-400 hover:bg-red-500/25 transition"
            aria-label={t('bot.uninstall')}
          >
            <TrashXIcon className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}

function AdPreferencesSheet({
  isOpen,
  onClose,
}: {
  isOpen: boolean;
  onClose: () => void;
}) {
  const { t } = useLanguage();
  const [adPrefs, setAdPrefs] = useState<LocalAdPreferences>(() => loadAdPreferences());
  const [msg, setMsg] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setAdPrefs(loadAdPreferences());
      setMsg(null);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const readableAdId = (id: string) => {
    try {
      const parts = id.split('_');
      if (parts.length >= 2) return parts.slice(0, 2).join('_');
      return id;
    } catch {
      return id;
    }
  };

  const handleRestoreAd = (campaignId: string) => {
    setAdPrefs({ ...adPrefs, hiddenAds: adPrefs.hiddenAds.filter((id) => id !== campaignId) });
  };

  const handleUnblockAdvertiser = (advertiserId: string) => {
    setAdPrefs({ ...adPrefs, blockedAdvertisers: adPrefs.blockedAdvertisers.filter((id) => id !== advertiserId) });
  };

  const handleReset = () => {
    clearLocalAdPrefs();
    setAdPrefs({ hiddenAds: [], blockedAdvertisers: [] });
    setMsg(t('settings.adsResetDone', { defaultValue: 'Ad settings reset on this device.' }));
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80">
      <div className="bg-[var(--nova-surface)] rounded-2xl p-6 max-w-md w-full max-h-[80vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-4">
          <Typography.Title size="lg" as="h2">{t('settings.adPreferences')}</Typography.Title>
          <button onClick={onClose} className="p-2 rounded-xl text-[var(--nova-text-muted)] hover:bg-[var(--nova-overlay-weak)] hover:text-[var(--nova-text-primary)] transition">
            <XIcon2 className="w-5 h-5" />
          </button>
        </div>

        <p className="text-[var(--nova-text-secondary)] text-sm mb-4">{t('settings.adsPrivacyHint')}</p>

        <div className="space-y-4">
          <div>
            <div className="flex items-center justify-between mb-2">
              <Typography.Label>{t('settings.adsHidden', { defaultValue: 'Hidden ads' })}</Typography.Label>
              <Typography.Caption color="muted">{adPrefs.hiddenAds.length}</Typography.Caption>
            </div>
            {adPrefs.hiddenAds.length > 0 ? (
              <div className="space-y-1 max-h-48 overflow-y-auto">
                {adPrefs.hiddenAds.map((id) => (
                  <div key={id} className="flex items-center justify-between gap-2 rounded-lg border border-[var(--nova-border-subtle)] bg-[var(--nova-overlay-weak)] px-2 py-1">
                    <span className="truncate text-sm text-[var(--nova-text-secondary)]" title={id}>{readableAdId(id)}</span>
                    <button
                      type="button"
                      onClick={() => handleRestoreAd(id)}
                      className="inline-flex shrink-0 items-center gap-1 rounded-xl px-2 py-1 text-xs font-medium text-[var(--nova-text-muted)] transition hover:bg-[var(--nova-overlay-weak)] hover:text-[var(--nova-text-primary)] active:bg-[var(--nova-overlay-medium)]"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      {t('settings.adsRestore', { defaultValue: 'Show again' })}
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <Typography.Caption color="muted" className="text-center py-4">{t('settings.noData', { defaultValue: 'Nothing stored yet' })}</Typography.Caption>
            )}
          </div>

          <div>
            <div className="flex items-center justify-between mb-2">
              <Typography.Label>{t('settings.adsBlocked', { defaultValue: 'Blocked advertisers' })}</Typography.Label>
              <Typography.Caption color="muted">{adPrefs.blockedAdvertisers.length}</Typography.Caption>
            </div>
            {adPrefs.blockedAdvertisers.length > 0 ? (
              <div className="space-y-1 max-h-48 overflow-y-auto">
                {adPrefs.blockedAdvertisers.map((id) => (
                  <div key={id} className="flex items-center justify-between gap-2 rounded-lg border border-[var(--nova-border-subtle)] bg-[var(--nova-overlay-weak)] px-2 py-1">
                    <span className="truncate text-sm text-[var(--nova-text-secondary)]" title={id}>{readableAdId(id)}</span>
                    <button
                      type="button"
                      onClick={() => handleUnblockAdvertiser(id)}
                      className="inline-flex shrink-0 items-center gap-1 rounded-xl px-2 py-1 text-xs font-medium text-[var(--nova-text-muted)] transition hover:bg-[var(--nova-overlay-weak)] hover:text-[var(--nova-text-primary)] active:bg-[var(--nova-overlay-medium)]"
                    >
                      <Ban className="h-3.5 w-3.5" />
                      {t('settings.adsUnblock', { defaultValue: 'Unblock' })}
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <Typography.Caption color="muted" className="text-center py-4">{t('settings.noData', { defaultValue: 'Nothing stored yet' })}</Typography.Caption>
            )}
          </div>

          <button
            type="button"
            onClick={handleReset}
            disabled={adPrefs.hiddenAds.length === 0 && adPrefs.blockedAdvertisers.length === 0}
            className="w-full py-2 rounded-xl bg-[var(--nova-overlay-weak)] border border-[var(--nova-border-subtle)] text-sm font-medium text-[var(--nova-text-secondary)] hover:text-[var(--nova-text-primary)] transition cursor-pointer disabled:opacity-35"
          >
            {t('settings.adsReset', { defaultValue: 'Reset ad settings' })}
          </button>
        </div>

        {msg && (
          <p className="mt-3 text-sm text-[var(--nova-accent-color)] text-center" role="status">{msg}</p>
        )}

        <button
          type="button"
          onClick={onClose}
          className="mt-4 w-full py-2 rounded-xl bg-[var(--nova-accent-color)] text-white font-medium hover:brightness-110 transition"
        >
          {t('common.close')}
        </button>
      </div>
    </div>
  );
}
import React, { useState, useRef, useEffect } from 'react';
import { Typography } from '../lib/ui';
import {
  IconLock as Lock,
  IconInfoCircle as Info,
  IconSettings as Settings,
  IconBell as Bell,
  IconDatabase as Database,
  IconShield as Shield,
  IconMessageCircle as MessageSquare,
  IconVolumeOff as VolumeX,
  IconLayoutDashboard as LayoutDashboard,
} from '@tabler/icons-react';
import { useLanguage } from '../context/LanguageContext';
import { useSecurity } from '../hooks/useSecurity';

import type { BotManifest } from '../lib/bots/types';

import { usePremium } from '../hooks/usePremium';




import { downloadMyDataExport } from '../lib/dataExport';

import { loadPrivacyPrefs, readBatteryStatus, savePrivacyPrefs } from '../lib/network/privacyMode';
import { loadJoinOutbox } from '../lib/social/joinRequestRelay';
import { getSocialPrivacy, type PrivacyScope } from '../lib/social/socialPrivacy';
import { loadAdPreferences } from '../lib/ads/localAds';
import { loadSoundId } from '../lib/notifications/sounds';
import { getNotificationPrefs, type NotificationLevel } from '../lib/notifications/notificationPrefs';

import { useFocusTrap } from '../lib/ui/useFocusTrap';





import { ACCENT_COLORS, applyAppTheme, applyAccentColor, applyFontSize, readFabSide, saveFabSide, FAB_SIDE_EVENT, isFabSide } from '../lib/ui/appearance';


import { movieCatalogBotManifest } from '../../examples/bots/movie-catalog/manifest';
import { novafatherManifest } from '../../examples/bots/novafather/manifest';
import { echoBotManifest } from '../../examples/bots/echo/manifest';

const _AVAILABLE_BUILTIN_BOTS: BotManifest[] = [
  movieCatalogBotManifest,
  novafatherManifest,
  echoBotManifest,
];

type SettingsTab = 'general' | 'notifications' | 'privacy' | 'data' | 'advanced' | 'about';

interface DesktopLayoutProps {
  currentScreen: string;
  activeChatId: string | null;
  activeProfileId: string | null;
  activeChannelId: string | null;
  onNavigate: (screen: string, opts?: { chatId?: string; profileId?: string; channelId?: string }) => void;
  onGoBack: () => void;
  getBotSession?: () => any;
  pendingBotInstall?: { id: string; startPayload?: string } | null;
  onBotInstallHandled?: () => void;
  onOpenBotChat?: (botId: string) => void;
  onOpenMeshMap?: () => void;
}

const _TAB_CONFIG: Array<{ id: SettingsTab; label: string; icon: React.ReactNode }> = [
  { id: 'general', label: 'general', icon: <Settings className="w-4 h-4" /> },
  { id: 'notifications', label: 'notifications', icon: <Bell className="w-4 h-4" /> },
  { id: 'privacy', label: 'privacy', icon: <Lock className="w-4 h-4" /> },
  { id: 'data', label: 'data', icon: <Database className="w-4 h-4" /> },
  { id: 'advanced', label: 'advanced', icon: <Shield className="w-4 h-4" /> },
  { id: 'about', label: 'about', icon: <Info className="w-4 h-4" /> },
];

const _SectionHeader: React.FC<{ icon: React.ReactNode; title: string }> = ({ icon, title }) => (
  <div className="flex items-center gap-2 px-1 pt-3 pb-1 first:pt-0">
    <div className="w-6 h-6 rounded-lg bg-[var(--nova-accent-color)]/15 border border-[var(--nova-accent-color)]/25 flex items-center justify-center text-[var(--nova-accent-color)]">{icon}</div>
    <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--nova-text-muted)]">{title}</span>
  </div>
);

const _ToggleRow: React.FC<{ label: string; enabled: boolean; onToggle: () => void }> = ({ label, enabled, onToggle }) => (
  <button type="button" role="switch" aria-checked={enabled} onClick={onToggle} className="w-full flex items-center justify-between py-3 px-1 rounded-xl hover:bg-[var(--nova-overlay-weak)] transition group cursor-pointer min-h-[44px]">
    <span className="text-[13px] text-[var(--nova-text-primary)] group-hover:text-[var(--nova-text-primary)] transition">{label}</span>
    <span className={`relative w-11 h-6 rounded-full transition-colors duration-200 flex items-center px-0.5 ${enabled ? 'bg-[var(--nova-accent-color)]' : 'bg-[var(--nova-overlay-medium)]'}`}>
      <span className={`w-5 h-5 rounded-full bg-[var(--nova-on-accent)] shadow-md transition-transform duration-200 ${enabled ? 'translate-x-5' : 'translate-x-0'}`} />
    </span>
  </button>
);

const _PrivacyScopeSelector: React.FC<{ value: PrivacyScope; onChange: (v: PrivacyScope) => void }> = ({ value, onChange }) => {
  const scopes: { value: PrivacyScope; label: string }[] = [{ value: 'everyone', label: 'Everyone' }, { value: 'contacts', label: 'My Contacts' }, { value: 'nobody', label: 'Nobody' }];
  return (
    <div className="flex items-center gap-1">
      {scopes.map((s) => (
        <button key={s.value} type="button" onClick={() => onChange(s.value)} className={`px-2 py-1 rounded-lg text-[10px] font-medium transition cursor-pointer ${value === s.value ? 'bg-[var(--nova-accent-color)] text-[var(--nova-text-on-accent)] shadow-sm' : 'bg-[var(--nova-overlay-weak)] text-[var(--nova-text-secondary)] hover:bg-[var(--nova-overlay-medium)] hover:text-[var(--nova-text-primary)]'}`}>{s.label}</button>
      ))}
    </div>
  );
};

const _NotificationLevelSelector: React.FC<{ value: NotificationLevel; onChange: (v: NotificationLevel) => void }> = ({ value, onChange }) => {
  const levels: { value: NotificationLevel; label: string; icon: React.ReactNode }[] = [
    { value: 'all', label: 'All', icon: <Bell className="w-3.5 h-3.5" /> },
    { value: 'mentions', label: 'Mentions', icon: <MessageSquare className="w-3.5 h-3.5" /> },
    { value: 'none', label: 'None', icon: <VolumeX className="w-3.5 h-3.5" /> },
  ];
  return (
    <div className="flex items-center gap-1">
      {levels.map((l) => (
        <button key={l.value} type="button" onClick={() => onChange(l.value)} className={`flex items-center gap-1 px-2 py-1 rounded-lg text-[10px] font-medium transition cursor-pointer ${value === l.value ? 'bg-[var(--nova-accent-color)] text-[var(--nova-text-on-accent)] shadow-sm' : 'bg-[var(--nova-overlay-weak)] text-[var(--nova-text-secondary)] hover:bg-[var(--nova-overlay-medium)] hover:text-[var(--nova-text-primary)]'}`} aria-label={l.label}>{l.icon}{l.label}</button>
      ))}
    </div>
  );
};

const _PanelErrorBoundary = React.memo(({ name, children }: { name: string; children: React.ReactNode }) => {
  const [error, _setError] = useState<Error | null>(null);
  if (error) return <div role="alert" data-testid={`${name}-error`} className="fixed inset-0 z-[200] flex items-center justify-center bg-black/80 p-6 text-left"><pre className="max-h-full max-w-2xl overflow-auto whitespace-pre-wrap rounded-xl bg-[var(--nova-surface)] p-4 text-xs text-red-400">{`${name}: ${error.message}\n${error.stack}`}</pre></div>;
  return <>{children}</>;
});

export const DesktopLayout: React.FC<DesktopLayoutProps> = ({
  currentScreen,
  activeChatId: _activeChatId,
  activeProfileId: _activeProfileId,
  activeChannelId: _activeChannelId,
  onNavigate: _onNavigate,
  onGoBack,
  getBotSession: _getBotSession,
  pendingBotInstall: _pendingBotInstall,
  onBotInstallHandled: _onBotInstallHandled,
  onOpenBotChat: _onOpenBotChat,
  onOpenMeshMap: _onOpenMeshMap,
}) => {
  const { t, language: _language } = useLanguage();
  const { isInitialized: _isInitialized, identity, clearLocalEncryptedData, verifyPin, pinHash: _pinHash, pinEnabled } = useSecurity();
  const { premium: _premium, checkout: _checkout, minSubscriptionCost: _minSubscriptionCost, freeDaysRemaining: _freeDaysRemaining, loading: _loading } = usePremium();
  const { account: _account } = (() => ({ account: { id: 'me', displayName: 'You', nickname: 'You', avatar: undefined } }))();
  const _dialogRef = useRef<HTMLDivElement>(null);
  const _focusTrap = useFocusTrap<HTMLDivElement>(false, () => {});

  const [_activeTab, _setActiveTab] = useState<SettingsTab>('general');
  const [prefs, setPrefs] = useState<any>(() => { try { const saved = localStorage.getItem('nova_messenger_settings'); if (saved) return { ...{ notificationSound: true, vibration: false, previewMessages: true, pushEnabled: true, autoDownload: true, fontSize: 'medium' }, ...JSON.parse(saved) }; } catch { /* noop */ } return { notificationSound: true, vibration: false, previewMessages: true, pushEnabled: true, autoDownload: true, fontSize: 'medium' }; });
  const [appTheme, setAppTheme] = useState<'light' | 'dark' | 'system'>(() => { try { return (localStorage.getItem('nova_app_theme') as 'light' | 'dark' | 'system') ?? 'system'; } catch { return 'system'; } });
  const [chatColorTheme, _setChatColorTheme] = useState<'default' | 'sapphire' | 'amethyst' | 'emerald'>(() => { try { return (localStorage.getItem('nova_chat_theme') as any) ?? 'default'; } catch { return 'default'; } });
  const [_soundId, _setSoundId] = useState<any>(() => loadSoundId());
  const [_fabSide, setFabSideState] = useState<any>(() => readFabSide());
  const [privacyPrefs, setPrivacyPrefs] = useState<any>(loadPrivacyPrefs);
  const [_socialPrivacy, setSocialPrivacyState] = useState<any>(() => getSocialPrivacy());
  const [_battery, setBattery] = useState<any>({ level: null, charging: true });
  const [clearDataConfirm, setClearDataConfirm] = useState(false);
  const [clearDataPin, setClearDataPin] = useState('');
  const [_aboutMsg, setAboutMsg] = useState<string | null>(null);
  const [_seedPhraseCopied, setSeedPhraseCopied] = useState(false);
  const [_adPrefs, _setAdPrefs] = useState<any>(() => loadAdPreferences());
  const [_notificationPrefs, _setNotificationPrefsState] = useState<any>(() => getNotificationPrefs());
  const [_joinOutbox, setJoinOutbox] = useState<any[]>(() => loadJoinOutbox());
  const [_isRetryingJoin, setIsRetryingJoin] = useState(false);

  const _fontSizeOptions: { value: any; label: string }[] = [
    { value: 'small', label: 'Small' }, { value: 'medium', label: 'Medium' }, { value: 'large', label: 'Large' },
  ];
  const _fabSideOptions: { value: any; label: string }[] = [
    { value: 'right', label: t('settings.fabHandRight', { defaultValue: 'Right hand' }) },
    { value: 'left', label: t('settings.fabHandLeft', { defaultValue: 'Left hand' }) },
  ];
  const _updateFabSide = (side: any) => { setFabSideState(side); saveFabSide(side); };
  const _updatePref = (key: string, value: any) => { const next = { ...prefs, [key]: value }; setPrefs(next); try { localStorage.setItem('nova_messenger_settings', JSON.stringify(next)); } catch { /* noop */ } };
  const _updatePrivacyPref = (metadataMinimization: boolean) => { const next = { ...privacyPrefs, metadataMinimization }; setPrivacyPrefs(next); savePrivacyPrefs(next); };
  const _updatePresencePref = (patch: any) => { const next = { ...privacyPrefs, ...patch }; setPrivacyPrefs(next); savePrivacyPrefs(next); };

  useEffect(() => { if (appTheme) { setAppTheme(appTheme); applyAppTheme(appTheme); try { localStorage.setItem('nova_app_theme', appTheme); } catch { /* noop */ } } }, [appTheme]);
  useEffect(() => { if (chatColorTheme) { applyAccentColor(ACCENT_COLORS[chatColorTheme]); try { localStorage.setItem('nova_chat_theme', chatColorTheme); } catch { /* noop */ } } }, [chatColorTheme]);
  useEffect(() => { if (prefs.fontSize) { applyFontSize(prefs.fontSize); } }, [prefs.fontSize]);
  useEffect(() => { const sync = (e: Event) => { const d = (e as CustomEvent<unknown>).detail; setFabSideState(isFabSide(d) ? d : readFabSide()); }; window.addEventListener(FAB_SIDE_EVENT, sync); window.addEventListener('storage', () => setFabSideState(readFabSide())); return () => { window.removeEventListener(FAB_SIDE_EVENT, sync); window.removeEventListener('storage', () => setFabSideState(readFabSide())); }; }, []);
  useEffect(() => { setSocialPrivacyState(getSocialPrivacy()); }, [t]);
  useEffect(() => { const b = readBatteryStatus(); setBattery(b); const i = window.setInterval(() => setBattery(readBatteryStatus()), 30_000); return () => window.clearInterval(i); }, []);

  const _handleExportMyData = async () => { try { const fn = await downloadMyDataExport(); setAboutMsg(`Exported: ${fn}`); } catch { setAboutMsg('Export failed'); } };
  const eraseAllData = async () => { await clearLocalEncryptedData(); };
  const _handleClearAllData = async () => { if (!clearDataConfirm) { setClearDataConfirm(true); setClearDataPin(''); return; } if (pinEnabled && clearDataPin.length < 4) return; const ok = await verifyPin(clearDataPin); if (!ok) { setClearDataPin(''); return; } await eraseAllData(); setClearDataConfirm(false); setClearDataPin(''); onGoBack(); };
  const _handleCopySeedPhrase = async () => { const phrase = identity?.mnemonic ?? ''; if (!phrase) return; try { await navigator.clipboard.writeText(phrase); setSeedPhraseCopied(true); setTimeout(() => setSeedPhraseCopied(false), 2000); } catch { /* noop */ } };
  const _retryJoinOutboxNow = async () => { setIsRetryingJoin(true); await import('../lib/social/joinRequestRelay').then(m => m.retryJoinOutboxNow()); setJoinOutbox(loadJoinOutbox()); setIsRetryingJoin(false); };

  return (
    <div className="flex-1 flex flex-col overflow-hidden bg-[var(--nova-canvas)]">
      {/* Desktop implementation would go here - this is a placeholder */}
      <div className="flex-1 flex flex-col items-center justify-center p-8">
        <div className="text-center text-[var(--nova-text-muted)]">
          <LayoutDashboard className="w-16 h-16 mx-auto mb-4 text-[var(--nova-text-muted)]/30" />
          <Typography.Title size="lg" as="h2" className="mb-2">Desktop Layout</Typography.Title>
          <p>Navigation Provider and Desktop Layout components created. Integration needed.</p>
          <p className="text-sm mt-2">Current screen: {currentScreen}</p>
        </div>
      </div>
    </div>
  );
};

export default DesktopLayout;














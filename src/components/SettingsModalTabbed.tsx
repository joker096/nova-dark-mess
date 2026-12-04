import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Typography } from '../lib/ui';
import { TOUCH_TARGET, ICON_SIZE } from '../lib/ui/designTokens';
import { IconX as X, IconBell as Bell, IconLock as Lock, IconDatabase as Database, IconPalette as Palette, IconInfoCircle as Info, IconLanguage as Language, IconDownload as Download, IconUpload as Upload, IconFileText as FileText, IconMoon as Moon, IconDeviceDesktop as Monitor, IconSun as Sun, IconCopy as Copy, IconAlertTriangle as AlertTriangle, IconSparkles as Sparkles, IconCurrencyDollar as DollarSign, IconSend as Send, IconChevronRight as ChevronRight, IconSpeakerphone as Megaphone, IconSettings as Settings, IconHandClick as Hand, IconMapPin as MapPin, IconRobot as Bot, IconCloud as Cloud, IconGlobe as Globe, IconUsers as Users, IconPhone as Phone, IconClock as Clock, IconShieldCheck as ShieldCheck, IconVolumeOff as VolumeX, IconStar as Star, IconKey as Key, IconBug as Bug, IconChecks as CheckCheck2, IconChartBar as BarChart3, IconMessageCircle as MessageSquare, IconRotate as RotateCcw, IconShieldExclamation as ShieldExclamation, IconTrash as TrashX, IconUserCircle as UserCircle, IconSearch as Search, IconPhoto as Photo, IconCheck as Check } from '@tabler/icons-react';
import { useLanguage } from '../context/LanguageContext';
import { useSecurity } from '../hooks/useSecurity';

import type { BotManifest } from '../lib/bots/types';

import { usePremium } from '../hooks/usePremium';
import { resetOnboarding } from '../lib/onboarding';


import { downloadMyDataExport } from '../lib/dataExport';

import { loadPrivacyPrefs, readBatteryStatus, savePrivacyPrefs, probeTor, type BatteryStatus, type PrivacyPrefs } from '../lib/network/privacyMode';
import { loadJoinOutbox } from '../lib/social/joinRequestRelay';
import { getSocialPrivacy, setSocialPrivacy, getPhoneAccessContacts, grantPhoneAccess, revokePhoneAccess, type SocialPrivacySettings, type PrivacyScope } from '../lib/social/socialPrivacy';
import { loadAdPreferences, type LocalAdPreferences } from '../lib/ads/localAds';
import { loadSoundId, playSound, saveSoundId, SOUND_IDS, SOUNDS, type SoundId } from '../lib/notifications/sounds';
import { getNotificationPrefs, setNotificationPref, type NotificationPrefs, type NotificationLevel } from '../lib/notifications/notificationPrefs';
import { LanguageSwitcher } from './LanguageSwitcher';
import { useFocusTrap } from '../lib/ui/useFocusTrap';
import { CryptoCheckoutModal } from './CryptoCheckoutModal';


import { CloudMediaSettings } from './settings/CloudMediaSettings';
import { SettingsSheet } from './settings/settingsPrimitives';
import { AdminTab } from './settings/tabs/AdminTab';
import { ACCENT_COLORS, APP_THEME_KEY, FontSize, applyAppTheme, applyAccentColor, applyFontSize, readFabSide, saveFabSide, isFabSide, FAB_SIDE_EVENT, type FabSide } from '../lib/ui/appearance';
import { DoodleBackground } from '../components/DoodleBackground';
import { WALLPAPER_OPTIONS } from '../data/wallpapers';

import type { BotSession } from '../lib/bots/session';
import { movieCatalogBotManifest } from '../../examples/bots/movie-catalog/manifest';
import { novafatherManifest } from '../../examples/bots/novafather/manifest';
import { echoBotManifest } from '../../examples/bots/echo/manifest';

const _AVAILABLE_BUILTIN_BOTS: BotManifest[] = [
  movieCatalogBotManifest,
  novafatherManifest,
  echoBotManifest,
];

const SearchFilterContext = React.createContext<{ registerMatch: (matched: boolean) => void } | null>(null);

interface SearchFilterProps {
  children: React.ReactNode;
  searchKey: string;
  query: string;
  t: (key: string, options?: { defaultValue?: string }) => string;
}

const SearchFilter: React.FC<SearchFilterProps> = ({
  children,
  searchKey,
  query,
  t,
}) => {
  const context = React.useContext(SearchFilterContext);
  if (!query.trim()) return <>{children}</>;
  const keys = searchKey.toLowerCase().split(' ');
  const q = query.toLowerCase().trim();
  const match = keys.some((k) => k.includes(q) || q.includes(k));
  React.useEffect(() => {
    context?.registerMatch(match);
  }, [match, context]);
  return match ? <>{children}</> : null;
};

interface SearchFilterProviderProps {
  children: React.ReactNode;
  query: string;
  t: (key: string, options?: { defaultValue?: string }) => string;
}

const SearchFilterProvider: React.FC<SearchFilterProviderProps> = ({ children, query, t }) => {
  const [hasMatch, setHasMatch] = React.useState(false);
  const registerMatch = React.useCallback((matched: boolean) => {
    setHasMatch((prev) => prev || matched);
  }, []);
  React.useEffect(() => {
    setHasMatch(false);
  }, [query]);
  return (
    <SearchFilterContext.Provider value={{ registerMatch }}>
      {children}
      {query.trim() && !hasMatch && (
        <div className="flex items-center justify-center py-8 px-4 text-[var(--nova-text-muted)]">
          <div className="text-center space-y-2">
            <Search className="w-8 h-8 mx-auto text-[var(--nova-accent-color)]/50" />
            <span className="text-sm font-medium text-[var(--nova-text-secondary)]">{t('settings.noResults', { defaultValue: 'No matching settings found' })}</span>
            <span className="nova-caption">{t('settings.searchHint', { defaultValue: 'Try different keywords or switch tabs' })}</span>
          </div>
        )}
      </SearchFilterContext.Provider>
  );
};

type SettingsTab = 'general' | 'notifications' | 'privacy' | 'data' | 'advanced' | 'admin' | 'about' | 'cloud';

interface SettingsModalTabbedProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenAnalytics?: () => void;
  onOpenSites?: () => void;
  getBotSession?: () => BotSession;
  pendingBotInstall?: { id: string; startPayload?: string } | null;
  onBotInstallHandled?: () => void;
  onOpenBotChat?: (botId: string) => void;
  onOpenMeshMap?: () => void;
}

const SETTINGS_STORAGE_KEY = 'nova_messenger_settings';
interface Prefs {
  notificationSound: boolean;
  vibration: boolean;
  previewMessages: boolean;
  pushEnabled: boolean;
  autoDownload: boolean;
  fontSize: FontSize;
}
const DEFAULT_PREFS: Prefs = { notificationSound: true, vibration: false, previewMessages: true, pushEnabled: true, autoDownload: true, fontSize: 'medium' };
const CHAT_THEME_KEY = 'nova_chat_theme';

const THEME_OPTIONS = [
  { value: 'system', label: 'System' },
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
];

const fontSizeOptions: Array<{ value: FontSize; label: string }> = [
  { value: 'small', label: 'Small' },
  { value: 'medium', label: 'Medium' },
  { value: 'large', label: 'Large' },
];

const fabSideOptions = [
  { value: 'right' as FabSide, label: 'Right' },
  { value: 'left' as FabSide, label: 'Left' },
];

const CHAT_COLOR_OPTIONS: Array<{ value: 'default' | 'sapphire' | 'amethyst' | 'emerald'; grad: string }> = [
  { value: 'default', grad: 'from-[var(--nova-chat-theme-default-from)] to-[var(--nova-chat-theme-default-to)]' },
  { value: 'sapphire', grad: 'from-[var(--nova-chat-theme-sapphire-from)] to-[var(--nova-chat-theme-sapphire-to)]' },
  { value: 'amethyst', grad: 'from-[var(--nova-chat-theme-amethyst-from)] to-[var(--nova-chat-theme-amethyst-to)]' },
  { value: 'emerald', grad: 'from-[var(--nova-chat-theme-emerald-from)] to-[var(--nova-chat-theme-emerald-to)]' },
];

function ChatColorOption({
  opt,
  chatColorTheme,
  premium,
  checkout,
  t,
  setChatColorTheme,
  CHAT_THEME_KEY,
}: {
  opt: { value: 'default' | 'sapphire' | 'amethyst' | 'emerald'; grad: string };
  chatColorTheme: string;
  premium: boolean;
  checkout: () => void;
  t: (key: string) => string;
  setChatColorTheme: (value: string) => void;
  CHAT_THEME_KEY: string;
}) {
  const isSelected = chatColorTheme === opt.value;
  const isLocked = (opt.value !== 'default') && !premium;
  return (
    <button
      type="button"
      onClick={() => {
        if (isLocked) { checkout(); return; }
        try { localStorage.setItem(CHAT_THEME_KEY, opt.value); setChatColorTheme(opt.value); } catch {}
      }}
      className={`relative rounded-xl overflow-hidden border p-1 cursor-pointer transition-all duration-200 group ${isSelected
        ? 'border-[var(--nova-accent-color)] ring-2 ring-[var(--nova-accent-color)]/40 shadow-lg shadow-[var(--nova-accent-color)]/15'
        : 'border-[var(--nova-border-subtle)] hover:border-[var(--nova-border-color)]'
      } ${isLocked ? 'opacity-50 cursor-not-allowed' : ''}`}
    >
      <div className="relative h-20 rounded-lg overflow-hidden">
        <div className="h-full w-full bg-gradient-to-br" style={{ background: opt.grad }} />
        <div className="absolute inset-0 bg-black/20" />
        {isLocked && <div className="absolute inset-0 flex items-center justify-center bg-black/40"><Sparkles className="w-6 h-6 text-white" /></div>}
      </div>
      <div className="absolute bottom-0 left-0 right-0 h-8 flex items-center justify-center bg-black/40 backdrop-blur-sm text-white text-xs font-medium">
        {t('settings.chatColor' + opt.value.charAt(0).toUpperCase() + opt.value.slice(1), { defaultValue: opt.value })}
        {isSelected && <Check className="w-4 h-4 ml-1" />}
      </div>
    </button>
  );
}

const SectionHeader: React.FC<{ icon: React.ReactNode; title: string }> = ({ icon, title }) => (
  <div className="flex items-center gap-2 mb-1.5 px-1">
    <div className="w-6 h-6 rounded-lg bg-[var(--nova-accent-color)]/20 flex items-center justify-center text-[var(--nova-accent-color)] shrink-0">{icon}</div>
    <span className="text-[0.8125rem] font-semibold text-[var(--nova-text-primary)]">{title}</span>
  </div>
);

const TAB_CONFIG: Array<{ id: SettingsTab; icon: React.ReactNode; shortcut: string }> = [
  { id: 'general', icon: <Settings className="w-5 h-5" />, shortcut: '⌘1' },
  { id: 'notifications', icon: <Bell className="w-5 h-5" />, shortcut: '⌘2' },
  { id: 'privacy', icon: <Lock className="w-5 h-5" />, shortcut: '⌘3' },
  { id: 'data', icon: <Database className="w-5 h-5" />, shortcut: '⌘4' },
  { id: 'advanced', icon: <BarChart3 className="w-5 h-5" />, shortcut: '⌘5' },
  { id: 'admin', icon: <ShieldCheck className="w-5 h-5" />, shortcut: '⌘6' },
  { id: 'about', icon: <Info className="w-5 h-5" />, shortcut: '⌘7' },
];

export const SettingsModalTabbed: React.FC<SettingsModalTabbedProps> = ({
  isOpen,
  onClose,
  onOpenAnalytics,
  onOpenSites,
  getBotSession: _getBotSession,
  pendingBotInstall: _pendingBotInstall,
  onBotInstallHandled: _onBotInstallHandled,
  onOpenBotChat: _onOpenBotChat,
  onOpenMeshMap,
}) => {
  const { t, language } = useLanguage();
  const { isInitialized, identity, clearLocalEncryptedData, verifyPin, setPin, removePin, pinHash: _pinHash, pinEnabled } = useSecurity();
  const { premium, checkout, minSubscriptionCost, freeDaysRemaining, loading } = usePremium();
  const { account: _account } = (() => ({ account: { id: 'me', displayName: 'You', nickname: 'You', avatar: undefined } }))();
  const dialogRef = useFocusTrap<HTMLDivElement>(isOpen, onClose);
  const [settingsSearchQuery, setSettingsSearchQuery] = useState('');

  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);
  const [commandPaletteQuery, setCommandPaletteQuery] = useState('');
  const commandPaletteRef = useRef<HTMLDivElement>(null);

  const [activeTab, setActiveTab] = useState<SettingsTab>('general');
  const [appTheme, setAppTheme] = useState<'light' | 'dark' | 'system'>(() => (localStorage.getItem(APP_THEME_KEY) as 'light' | 'dark' | 'system') || 'system');
  const [chatColorTheme, setChatColorTheme] = useState(() => localStorage.getItem(CHAT_THEME_KEY) || 'default');
  const [wallpaperId, setWallpaperId] = useState(() => localStorage.getItem('nova_wallpaper_id') || 'neon-nebula');
  const [wallpaperIntensity, setWallpaperIntensity] = useState(70);
  const [prefs, setPrefs] = useState<Prefs>(() => {
    try { const stored = localStorage.getItem(SETTINGS_STORAGE_KEY); return stored ? { ...DEFAULT_PREFS, ...JSON.parse(stored) } : DEFAULT_PREFS; } catch { return DEFAULT_PREFS; }
  });
  const [fabSide, setFabSide] = useState<FabSide>(() => readFabSide());
  const [aboutMsg, setAboutMsg] = useState('');
  const [clearDataConfirm, setClearDataConfirm] = useState(false);
  const [clearDataPin, setClearDataPin] = useState('');
  const [seedPhraseCopied, setSeedPhraseCopied] = useState(false);
  const [isRetryingJoin, setIsRetryingJoin] = useState(false);
  const [joinOutbox, setJoinOutbox] = useState(loadJoinOutbox());
  const [battery, setBattery] = useState<BatteryStatus | null>(null);
  const [socialPrivacy, setSocialPrivacyState] = useState<SocialPrivacySettings>(() => getSocialPrivacy());
  const [phoneAccessSheetOpen, setPhoneAccessSheetOpen] = useState(false);
  const [adPrefs, setAdPrefs] = useState<LocalAdPreferences>(() => loadAdPreferences());
  const [soundId, setSoundId] = useState<SoundId>(() => loadSoundId());
  const [notificationPrefs, setNotificationPrefs] = useState<NotificationPrefs>(() => getNotificationPrefs());
  const [notificationLevel, setNotificationLevel] = useState<NotificationLevel>(() => {
    try { const stored = localStorage.getItem('nova_notification_level'); return (stored as NotificationLevel) || 'all'; } catch { return 'all'; }
  });

  useEffect(() => { try { localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(prefs)); } catch {} }, [prefs]);
  const updatePref = (key: keyof Prefs, value: Prefs[keyof Prefs]) => { setPrefs((p) => ({ ...p, [key]: value })); };
  const updateFabSide = (side: FabSide) => { setFabSide(side); saveFabSide(side); window.dispatchEvent(new CustomEvent(FAB_SIDE_EVENT, { detail: side })); };
  useEffect(() => { if (chatColorTheme) { applyAccentColor(ACCENT_COLORS[chatColorTheme]); try { localStorage.setItem(CHAT_THEME_KEY, chatColorTheme); } catch { /* noop */ } } }, [chatColorTheme]);
  useEffect(() => { if (prefs.fontSize) { applyFontSize(prefs.fontSize); } }, [prefs.fontSize]);
  useEffect(() => { const sync = (e: Event) => { const d = (e as CustomEvent<unknown>).detail; setFabSideState(isFabSide(d) ? d : readFabSide()); }; window.addEventListener(FAB_SIDE_EVENT, sync); window.addEventListener('storage', () => setFabSideState(readFabSide())); return () => { window.removeEventListener(FAB_SIDE_EVENT, sync); window.removeEventListener('storage', () => setFabSideState(readFabSide())); }; }, []);
  useEffect(() => { setSocialPrivacyState(getSocialPrivacy()); }, [t]);
  useEffect(() => {
    let cancelled = false;
    const refreshBattery = () => {
      void readBatteryStatus().then((b) => { if (!cancelled) setBattery(b); }).catch(() => {});
    };
    refreshBattery();
    const i = window.setInterval(refreshBattery, 30_000);
    return () => { cancelled = true; window.clearInterval(i); };
  }, []);
  useEffect(() => { if (isOpen && !isInitialized) { const t = window.setTimeout(() => setAboutMsg('Initializing security…'), 3000); return () => window.clearTimeout(t); } }, [isOpen, isInitialized]);

  const handleExportMyData = async () => { try { const fn = await downloadMyDataExport(); setAboutMsg(`Exported: ${fn}`); } catch { setAboutMsg('Export failed'); } };
  const eraseAllData = async () => { await clearLocalEncryptedData(); };
  const handleClearAllData = async () => { if (!clearDataConfirm) { setClearDataConfirm(true); setClearDataPin(''); return; } if (pinEnabled && clearDataPin.length < 4) return; const ok = await verifyPin(clearDataPin); if (!ok) { setClearDataPin(''); return; } await eraseAllData(); setClearDataConfirm(false); setClearDataPin(''); onClose(); };
  const handleCopySeedPhrase = async () => { const phrase = identity?.mnemonic ?? ''; if (!phrase) return; try { await navigator.clipboard.writeText(phrase); setSeedPhraseCopied(true); setTimeout(() => setSeedPhraseCopied(false), 2000); } catch { /* noop */ } };
  const retryJoinOutboxNow = async () => { setIsRetryingJoin(true); await import('../lib/social/joinRequestRelay').then(m => m.retryJoinOutboxNow()); setJoinOutbox(loadJoinOutbox()); setIsRetryingJoin(false); };

  // Phase 15: Command Palette keyboard shortcut (⌘K / Ctrl+K)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        setCommandPaletteOpen(true);
        setCommandPaletteQuery('');
      } else if (e.key === 'Escape' && commandPaletteOpen) {
        setCommandPaletteOpen(false);
        setCommandPaletteQuery('');
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [commandPaletteOpen]);

  const renderTab = (tab: SettingsTab) => {
    switch (tab) {
      case 'general': return (
        <>
          <SearchFilter searchKey="language" query={settingsSearchQuery} t={t}>
            <SectionHeader icon={<Language className="w-3.5 h-3.5" />} title={t('settings.language')} />
            <LanguageSwitcher />
          </SearchFilter>
          <SearchFilter searchKey="appearance theme font size" query={settingsSearchQuery} t={t}>
            <SectionHeader icon={<Palette className="w-3.5 h-3.5" />} title={t('settings.appearance')} />
            <div className="py-1"><div className="text-[0.8125rem] text-[var(--nova-text-primary)] mb-1.5 px-1">{t('settings.theme')}</div>
              <div className="flex gap-1">{THEME_OPTIONS.map((opt) => (<button key={opt.value} onClick={() => setAppTheme(opt.value)} className={`flex-1 flex items-center gap-2 py-2 px-2.5 rounded-xl border transition cursor-pointer ${appTheme === opt.value ? 'bg-[var(--nova-accent-color)]/15 border-[var(--nova-accent-color)]/60 text-[var(--nova-accent-color)] font-semibold shadow-sm' : 'bg-[var(--nova-overlay-weak)] border-transparent text-[var(--nova-text-secondary)] hover:bg-[var(--nova-overlay-weak)]'}`}><span className="text-xs font-medium">{opt.value === 'light' ? t('settings.themeLight') : opt.value === 'dark' ? t('settings.themeDark') : t('settings.themeSystem')}</span></button>))}</div></div>
            <div className="py-1"><div className="text-[0.8125rem] text-[var(--nova-text-primary)] mb-1.5 px-1">{t('settings.fontSize')}</div>
              <div className="flex gap-1.5">{fontSizeOptions.map((opt) => (<button key={opt.value} onClick={() => updatePref('fontSize', opt.value)} className={`flex-1 flex flex-col items-center py-2 rounded-xl border transition cursor-pointer ${prefs.fontSize === opt.value ? 'bg-[var(--nova-accent-color)]/15 border-[var(--nova-accent-color)]/60 text-[var(--nova-accent-color)] font-semibold shadow-sm' : 'bg-[var(--nova-overlay-weak)] border-transparent text-[var(--nova-text-secondary)] hover:bg-[var(--nova-overlay-weak)]'}`}><span className={opt.value === 'small' ? 'nova-caption font-bold' : opt.value === 'medium' ? 'text-sm font-bold' : 'text-lg font-bold'}>A</span><span className="nova-caption uppercase tracking-wider mt-0.5">{opt.label}</span></button>))}</div></div>
            </SearchFilter>
          <SearchFilter searchKey="fab side one handed button" query={settingsSearchQuery} t={t}>
            <div className="py-1"><div className="flex items-center justify-between mb-1.5 px-1"><div className="text-[0.8125rem] text-[var(--nova-text-primary)]">{t('settings.fabSide', { defaultValue: 'One-handed button' })}</div><span className="nova-caption text-[var(--nova-text-muted)]">{t('settings.fabSideDesc', { defaultValue: 'Side of the New Action button' })}</span></div>
              <div className="flex gap-1.5" role="radiogroup" aria-label={t('settings.fabSide', { defaultValue: 'One-handed button' })}>{fabSideOptions.map((opt) => (<button key={opt.value} type="button" role="radio" aria-checked={fabSide === opt.value} onClick={() => updateFabSide(opt.value)} className={`flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl border transition cursor-pointer text-xs ${fabSide === opt.value ? 'bg-[var(--nova-accent-color)]/15 border-[var(--nova-accent-color)]/60 text-[var(--nova-accent-color)] font-semibold shadow-sm' : 'bg-[var(--nova-overlay-weak)] border-transparent text-[var(--nova-text-secondary)] hover:bg-[var(--nova-overlay-weak)]'}`}><Hand className={`w-3.5 h-3.5 ${opt.value === 'left' ? '-scale-x-100' : ''}`} /><span>{opt.label}</span></button>))}</div></div>
            </SearchFilter>
          <SearchFilter searchKey="chat colors accent" query={settingsSearchQuery} t={t}>
            <div className="py-1"><div className="flex items-center justify-between mb-1.5 px-1"><div className="text-[0.8125rem] text-[var(--nova-text-primary)]">{t('settings.chatColors')}</div><span className="nova-caption text-[var(--nova-text-muted)]">{t('settings.chatColorsDesc')}</span></div>
              <div className="flex gap-1">{CHAT_COLOR_OPTIONS.map((opt) => (
                <ChatColorOption
                  key={opt.value}
                  opt={opt}
                  chatColorTheme={chatColorTheme}
                  premium={premium}
                  checkout={checkout}
                  t={t}
                  setChatColorTheme={setChatColorTheme}
                  CHAT_THEME_KEY={CHAT_THEME_KEY}
                />
              ))}</div></div>
            </SearchFilter>
          <SearchFilter searchKey="wallpaper background chat background" query={settingsSearchQuery} t={t}>
            <SectionHeader icon={<Photo className="w-3.5 h-3.5" />} title={t('settings.chatWallpaper')} />
            <div className="py-1"><div className="text-[0.8125rem] text-[var(--nova-text-primary)] mb-1.5 px-1">{t('settings.wallpaper')} </div>
              <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label={t('settings.wallpaper')}>
                {WALLPAPER_OPTIONS.map((item) => {
                  const isSelected = wallpaperId === item.id;
                  const isLocked = item.premium === true && !premium;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      role="radio"
                      aria-checked={isSelected}
                      aria-disabled={isLocked}
                      disabled={isLocked}
                      onClick={() => { if (isLocked) { checkout(); return; } const newId = item.id as any; if (newId) { try { localStorage.setItem('nova_wallpaper_id', String(newId)); setWallpaperId(String(newId)); } catch {} } }}
                      className={`relative rounded-xl overflow-hidden border p-1 cursor-pointer transition-all duration-200 group ${isSelected
                        ? 'border-[var(--nova-accent-color)] ring-2 ring-[var(--nova-accent-color)]/40 shadow-lg shadow-[var(--nova-accent-color)]/15'
                        : 'border-[var(--nova-border-subtle)] hover:border-[var(--nova-border-color)]'
                      } ${isLocked ? 'opacity-50 cursor-not-allowed' : ''}`}
                    >
                      <div className="relative h-20 rounded-lg overflow-hidden">
                        <DoodleBackground wallpaperId={item.id as any} intensity={50} className="h-full w-full" />
                        <div className="absolute inset-0 bg-black/20" />
                        {isLocked && <div className="absolute inset-0 flex items-center justify-center bg-black/40"><Sparkles className="w-6 h-6 text-white" /></div>}
                      </div>
                      <div className="absolute bottom-0 left-0 right-0 h-8 flex items-center justify-center bg-black/40 backdrop-blur-sm text-white text-xs font-medium">
                        {item.name}
                        {isSelected && <Check className="w-4 h-4 ml-1" />}
                      </div>
                    </button>
                  );
                })}
              </div>
              <div className="pt-2">
                <div className="flex items-center justify-between mb-1.5 px-1"><div className="text-[0.8125rem] text-[var(--nova-text-primary)]">{t('settings.intensity')}</div><span className="nova-caption text-[var(--nova-text-muted)]">{wallpaperIntensity}%</span></div>
                <input type="range" min="0" max="100" value={wallpaperIntensity} onChange={(e) => setWallpaperIntensity(Number(e.target.value))} className="w-full h-2 accent-[var(--nova-accent-color)]" />
              </div>
              <div className="flex gap-1.5 pt-2">
                <button onClick={() => { const ids = WALLPAPER_OPTIONS.map(w => w.id); const idx = ids.indexOf(wallpaperId); const nextId = ids[(idx + 1) % ids.length]; try { localStorage.setItem('nova_wallpaper_id', nextId); setWallpaperId(nextId); } catch {} }} className="flex-1 py-2 rounded-xl bg-[var(--nova-overlay-weak)] hover:bg-[var(--nova-overlay-medium)] text-[var(--nova-text-primary)] text-xs font-medium transition cursor-pointer" title={t('settings.cycleWallpaper', { defaultValue: 'Cycle wallpaper' })}><RotateCcw className="w-4 h-4 mx-auto" /></button>
                <button onClick={() => { const randomId = WALLPAPER_OPTIONS[Math.floor(Math.random() * WALLPAPER_OPTIONS.length)].id; try { localStorage.setItem('nova_wallpaper_id', randomId); setWallpaperId(randomId); } catch {} }} className="flex-1 py-2 rounded-xl bg-[var(--nova-overlay-weak)] hover:bg-[var(--nova-overlay-medium)] text-[var(--nova-text-primary)] text-xs font-medium transition cursor-pointer" title={t('settings.shuffleWallpaper', { defaultValue: 'Shuffle wallpaper' })}><Sparkles className="w-4 h-4 mx-auto" /></button>
              </div>
            </SearchFilter>
          </SearchFilter>
        </>
      );
      case 'notifications': return (
        <>
          <SearchFilter searchKey="notifications sound vibration preview push" query={settingsSearchQuery} t={t}>
            <SectionHeader icon={<Bell className="w-3.5 h-3.5" />} title={t('settings.notifications')} />
            <div className="space-y-2">
              <label className="flex items-center justify-between py-1">
                <span className="text-[0.8125rem] text-[var(--nova-text-primary)]">{t('settings.notificationSound')}</span>
                <input type="checkbox" checked={prefs.notificationSound} onChange={(e) => updatePref('notificationSound', e.target.checked)} className="w-5 h-5 rounded border-[var(--nova-border)] accent-[var(--nova-accent-color)] cursor-pointer" />
              </label>
              <label className="flex items-center justify-between py-1">
                <span className="text-[0.8125rem] text-[var(--nova-text-primary)]">{t('settings.vibration')}</span>
                <input type="checkbox" checked={prefs.vibration} onChange={(e) => updatePref('vibration', e.target.checked)} className="w-5 h-5 rounded border-[var(--nova-border)] accent-[var(--nova-accent-color)] cursor-pointer" />
              </label>
              <label className="flex items-center justify-between py-1">
                <span className="text-[0.8125rem] text-[var(--nova-text-primary)]">{t('settings.previewMessages')}</span>
                <input type="checkbox" checked={prefs.previewMessages} onChange={(e) => updatePref('previewMessages', e.target.checked)} className="w-5 h-5 rounded border-[var(--nova-border)] accent-[var(--nova-accent-color)] cursor-pointer" />
              </label>
              <label className="flex items-center justify-between py-1">
                <span className="text-[0.8125rem] text-[var(--nova-text-primary)]">{t('settings.pushEnabled')}</span>
                <input type="checkbox" checked={prefs.pushEnabled} onChange={(e) => updatePref('pushEnabled', e.target.checked)} className="w-5 h-5 rounded border-[var(--nova-border)] accent-[var(--nova-accent-color)] cursor-pointer" />
              </label>
            </div>
          </SearchFilter>
          <SearchFilter searchKey="notification settings private chats groups channels bots muted priority contacts" query={settingsSearchQuery} t={t}>
            <div className="py-1"><div className="flex items-center justify-between mb-1.5 px-1"><div className="text-[0.8125rem] text-[var(--nova-text-primary)]">{t('settings.notificationLevel')}</div><span className="nova-caption text-[var(--nova-text-muted)]">{t('settings.notificationLevelDesc')}</span></div>
              <div className="flex gap-1.5" role="radiogroup" aria-label={t('settings.notificationLevel')}>
                {(['all', 'mentions', 'none'] as NotificationLevel[]).map((level) => (
                  <button key={level} type="button" role="radio" aria-checked={notificationLevel === level} onClick={() => setNotificationLevel(level)} className={`flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl border transition cursor-pointer text-xs ${notificationLevel === level ? 'bg-[var(--nova-accent-color)]/15 border-[var(--nova-accent-color)]/60 text-[var(--nova-accent-color)] font-semibold shadow-sm' : 'bg-[var(--nova-overlay-weak)] border-transparent text-[var(--nova-text-secondary)] hover:bg-[var(--nova-overlay-weak)]'}`}>
                    <span className="text-xs font-medium capitalize">{level}</span>
                  </button>
                ))}
              </div>
            </div>
          </SearchFilter>
          <SearchFilter searchKey="notifications sound vibration preview push" query={settingsSearchQuery} t={t}>
            <div className="py-1"><div className="flex items-center justify-between mb-1.5 px-1"><div className="text-[0.8125rem] text-[var(--nova-text-primary)]">{t('settings.notificationSoundId')}</div><span className="nova-caption text-[var(--nova-text-muted)]">{t('settings.notificationSoundIdDesc')}</span></div>
              <div className="flex gap-1">{SOUNDS.map((s) => (
                <button key={s.id} onClick={() => { setSoundId(s.id); playSound(s.id); }} className={`flex-1 flex flex-col items-center gap-1.5 py-2 rounded-xl border transition cursor-pointer ${soundId === s.id ? 'bg-[var(--nova-accent-color)]/15 border-[var(--nova-accent-color)]/60 text-[var(--nova-accent-color)] font-semibold shadow-sm' : 'bg-[var(--nova-overlay-weak)] border-transparent text-[var(--nova-text-secondary)] hover:bg-[var(--nova-overlay-weak)]'}`}><VolumeX className="w-4 h-4" /><span className="text-xs">{s.name}</span></button>
              ))}</div></div>
            </SearchFilter>
          </SearchFilter>
        </>
      );
      case 'privacy': return (
        <>
          <SearchFilter searchKey="privacy metadata minimization presence sharing hashing ttl" query={settingsSearchQuery} t={t}>
            <SectionHeader icon={<ShieldExclamation className="w-3.5 h-3.5" />} title={t('settings.privacy')} />
            <div className="space-y-2">
              <label className="flex items-center justify-between py-1">
                <span className="text-[0.8125rem] text-[var(--nova-text-primary)]">{t('settings.metadataMinimization')}</span>
                <input type="checkbox" checked={prefs.metadataMinimization || false} onChange={(e) => updatePref('metadataMinimization', e.target.checked)} className="w-5 h-5 rounded border-[var(--nova-border)] accent-[var(--nova-accent-color)] cursor-pointer" />
              </label>
            </div>
          </SearchFilter>
          <SearchFilter searchKey="social privacy phone number last seen profile photo about groups calls read receipts" query={settingsSearchQuery} t={t}>
            <SectionHeader icon={<Users className="w-3.5 h-3.5" />} title={t('settings.socialPrivacy')} />
            <div className="space-y-1.5">
              {(Object.keys(socialPrivacy) as PrivacyScope[]).map((scope) => (
                <div key={scope} className="flex items-center justify-between py-1">
                  <span className="text-[0.8125rem] text-[var(--nova-text-primary)]">{t(`settings.socialPrivacy${scope.charAt(0).toUpperCase() + scope.slice(1)}`)}</span>
                  <select value={socialPrivacy[scope]} onChange={(e) => setSocialPrivacyState({ ...socialPrivacy, [scope]: e.target.value as any })} className="px-2 py-1.5 rounded-lg bg-[var(--nova-surface)] border border-[var(--nova-border)] text-[var(--nova-text-primary)] text-xs">
                    {(['everyone', 'contacts', 'nobody'] as const).map((v) => (<option key={v} value={v}>{t(`settings.socialPrivacy${v.charAt(0).toUpperCase() + v.slice(1)}`, { defaultValue: v })}</option>))}
                  </select>
                </div>
              ))}
            </div>
          </SearchFilter>
          <SearchFilter searchKey="blocked contacts tor routing turn servers" query={settingsSearchQuery} t={t}>
            <SectionHeader icon={<Lock className="w-3.5 h-3.5" />} title={t('settings.security')} />
            <div className="space-y-2">
              <button onClick={() => { try { localStorage.setItem('nova_tor_enabled', 'true'); setAboutMsg('Tor enabled'); } catch {} }} className="w-full flex items-center justify-between py-2 rounded-xl border border-[var(--nova-border)] bg-[var(--nova-overlay-weak)] hover:bg-[var(--nova-overlay-medium)] text-[var(--nova-text-primary)] text-sm">
                <span>{t('settings.enableTor')}</span>
                <span className="nova-caption text-[var(--nova-text-muted)]">{t('settings.enableTorDesc')}</span>
              </button>
              <button onClick={() => setPhoneAccessSheetOpen(true)} className="w-full flex items-center justify-between py-2 rounded-xl border border-[var(--nova-border)] bg-[var(--nova-overlay-weak)] hover:bg-[var(--nova-overlay-medium)] text-[var(--nova-text-primary)] text-sm">
                <span>{t('settings.phoneAccess')}</span>
                <span className="nova-caption text-[var(--nova-text-muted)]">{t('settings.phoneAccessDesc')}</span>
              </button>
            </div>
          </SearchFilter>
        </>
      );
      case 'data': return (
        <>
          <SearchFilter searchKey="data export backup google drive" query={settingsSearchQuery} t={t}>
            <SectionHeader icon={<Download className="w-3.5 h-3.5" />} title={t('settings.dataExport')} />
            <div className="space-y-2">
              <button onClick={handleExportMyData} className="w-full flex items-center justify-between py-2 rounded-xl border border-[var(--nova-border)] bg-[var(--nova-overlay-weak)] hover:bg-[var(--nova-overlay-medium)] text-[var(--nova-text-primary)] text-sm">
                <span>{t('settings.exportMyData')}</span>
                <Download className="w-4 h-4 text-[var(--nova-text-muted)]" />
              </button>
            </div>
          </SearchFilter>
          <SearchFilter searchKey="danger zone clear all data" query={settingsSearchQuery} t={t}>
            <SectionHeader icon={<AlertTriangle className="w-3.5 h-3.5" />} title={t('settings.dangerZone')} />
            <div className="space-y-2">
              <button onClick={() => { setClearDataConfirm(true); setClearDataPin(''); }} className="w-full flex items-center justify-between py-2 rounded-xl border border-red-500/30 bg-red-500/10 hover:bg-red-500/20 text-red-400 text-sm">
                <span>{t('settings.clearAllData')}</span>
                <TrashX className="w-4 h-4" />
              </button>
              {clearDataConfirm && (
                <div className="space-y-2 p-3 rounded-xl bg-red-500/10 border border-red-500/20">
                  <p className="text-sm text-red-300">{t('settings.clearAllDataConfirm')}</p>
                  {pinEnabled && (
                    <input type="password" placeholder={t('settings.pinPlaceholder')} value={clearDataPin} onChange={(e) => setClearDataPin(e.target.value)} className="w-full px-3 py-2 rounded-lg bg-[var(--nova-surface)] border border-[var(--nova-border)] text-[var(--nova-text-primary)] text-sm" />
                  )}
                  <div className="flex gap-2">
                    <button onClick={handleClearAllData} className="flex-1 py-2 rounded-lg bg-red-500 text-white font-medium hover:bg-red-600">{t('settings.confirm')}</button>
                    <button onClick={() => { setClearDataConfirm(false); setClearDataPin(''); }} className="flex-1 py-2 rounded-lg border border-[var(--nova-border)] bg-[var(--nova-surface)] text-[var(--nova-text-primary)]">{t('common.cancel')}</button>
                  </div>
                </div>
              )}
            </div>
          </SearchFilter>
        </>
      );
      case 'advanced': return (
        <>
          <SearchFilter searchKey="advertising ad preferences join outbox security pin seed phrase bot analytics sites mesh map" query={settingsSearchQuery} t={t}>
            <SectionHeader icon={<Bot className="w-3.5 h-3.5" />} title={t('settings.advanced')} />
            <div className="space-y-2">
              <button onClick={onOpenAnalytics} className="w-full flex items-center justify-between py-2 rounded-xl border border-[var(--nova-border)] bg-[var(--nova-overlay-weak)] hover:bg-[var(--nova-overlay-medium)] text-[var(--nova-text-primary)] text-sm">
                <span>{t('settings.analytics')}</span>
                <BarChart3 className="w-4 h-4 text-[var(--nova-text-muted)]" />
              </button>
              <button onClick={onOpenSites} className="w-full flex items-center justify-between py-2 rounded-xl border border-[var(--nova-border)] bg-[var(--nova-overlay-weak)] hover:bg-[var(--nova-overlay-medium)] text-[var(--nova-text-primary)] text-sm">
                <span>{t('settings.sites')}</span>
                <Globe className="w-4 h-4 text-[var(--nova-text-muted)]" />
              </button>
              <button onClick={onOpenMeshMap} className="w-full flex items-center justify-between py-2 rounded-xl border border-[var(--nova-border)] bg-[var(--nova-overlay-weak)] hover:bg-[var(--nova-overlay-medium)] text-[var(--nova-text-primary)] text-sm">
                <span>{t('settings.meshMap')}</span>
                <MapPin className="w-4 h-4 text-[var(--nova-text-muted)]" />
              </button>
            </div>
          </SearchFilter>
          <SearchFilter searchKey="premium subscription crypto" query={settingsSearchQuery} t={t}>
            <SectionHeader icon={<Sparkles className="w-3.5 h-3.5" />} title={t('settings.premium')} />
            <div className="space-y-2">
              {!premium && (
                <button onClick={checkout} className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-[var(--nova-accent-color)] text-white font-semibold shadow-lg shadow-[var(--nova-accent-color)]/25 hover:brightness-110 active:scale-95">
                  <Sparkles className="w-5 h-5" />
                  {t('settings.getPremium')}
                </button>
              )}
              {premium && <div className="py-2 text-center text-sm text-[var(--nova-text-secondary)]">{t('settings.premiumActive')}</div>}
              <button onClick={onOpenBotChat} className="w-full flex items-center justify-between py-2 rounded-xl border border-[var(--nova-border)] bg-[var(--nova-overlay-weak)] hover:bg-[var(--nova-overlay-medium)] text-[var(--nova-text-primary)] text-sm">
                <span>{t('settings.bots')}</span>
                <Bot className="w-4 h-4 text-[var(--nova-text-muted)]" />
              </button>
            </div>
          </SearchFilter>
        </>
      );
      case 'admin': return (
        <>
          <AdminTab />
        </>
      );
      case 'about': return (
        <>
          <SearchFilter searchKey="about version copy link debug info reset onboarding" query={settingsSearchQuery} t={t}>
            <SectionHeader icon={<Info className="w-3.5 h-3.5" />} title={t('settings.about')} />
            <div className="space-y-2">
              <div className="flex items-center justify-between py-1">
                <span className="text-[0.8125rem] text-[var(--nova-text-primary)]">{t('settings.version')}</span>
                <span className="nova-caption font-mono text-[var(--nova-text-muted)]">v1.0.0</span>
              </div>
              <button onClick={() => { navigator.clipboard.writeText(window.location.href); setAboutMsg('Link copied'); }} className="w-full flex items-center justify-between py-2 rounded-xl border border-[var(--nova-border)] bg-[var(--nova-overlay-weak)] hover:bg-[var(--nova-overlay-medium)] text-[var(--nova-text-primary)] text-sm">
                <span>{t('settings.copyLink')}</span>
                <Copy className="w-4 h-4 text-[var(--nova-text-muted)]" />
              </button>
              <button onClick={() => { const debug = JSON.stringify({ version: '1.0.0', theme: appTheme, lang: language }, null, 2); navigator.clipboard.writeText(debug); setAboutMsg('Debug info copied'); }} className="w-full flex items-center justify-between py-2 rounded-xl border border-[var(--nova-border)] bg-[var(--nova-overlay-weak)] hover:bg-[var(--nova-overlay-medium)] text-[var(--nova-text-primary)] text-sm">
                <span>{t('settings.copyDebugInfo')}</span>
                <Bug className="w-4 h-4 text-[var(--nova-text-muted)]" />
              </button>
              <button onClick={resetOnboarding} className="w-full flex items-center justify-between py-2 rounded-xl border border-[var(--nova-border)] bg-[var(--nova-overlay-weak)] hover:bg-[var(--nova-overlay-medium)] text-[var(--nova-text-primary)] text-sm">
                <span>{t('settings.resetOnboarding')}</span>
                <RotateCcw className="w-4 h-4 text-[var(--nova-text-muted)]" />
              </button>
            </div>
          </SearchFilter>
        </>
      );
      default: return <div className="p-4 text-center text-[var(--nova-text-muted)]">{t('settings.tabNotImplemented')}</div>;
    }
  };

  return (
    <div ref={dialogRef} onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-labelledby="settings-title" className="bg-[var(--nova-surface)] border border-[var(--nova-border-subtle)] rounded-3xl w-full max-w-md text-[var(--nova-text-primary)] shadow-2xl max-h-[calc(100dvh-2rem-var(--nova-safe-top)-var(--nova-safe-bottom))] sm:max-h-[88vh] flex flex-col animate-in slide-in-from-bottom-4 duration-300">
      <div className="flex items-center justify-between p-4 pb-3 border-b border-[var(--nova-border-subtle)] shrink-0">
        <div className="flex items-center gap-2.5 flex-1"><div className={`${TOUCH_TARGET.base} rounded-2xl bg-[var(--nova-accent-color)]/20 border border-[var(--nova-accent-color)]/30 flex items-center justify-center text-[var(--nova-accent-color)]`}><Palette className="w-4 h-4" /></div><div><Typography.Title size="sm" as="h3" id="settings-title" className="leading-tight">{t('settings.title')}</Typography.Title><p className="nova-caption text-[var(--nova-text-muted)]">{t('app.name')}</p></div></div>
        <div className="flex gap-1 overflow-x-auto no-scrollbar pb-1 -mb-1" role="tablist">
          {TAB_CONFIG.map((tab) => (
            <button key={tab.id} onClick={() => setActiveTab(tab.id)} className={`flex flex-col items-center gap-1 px-3 py-2 rounded-xl transition cursor-pointer min-h-[44px] shrink-0 ${activeTab === tab.id ? 'bg-[var(--nova-accent-color)]/15 text-[var(--nova-accent-color)] font-semibold' : 'text-[var(--nova-text-secondary)] hover:bg-[var(--nova-overlay-weak)]'}`} title={tab.shortcut} data-testid={`settings-tab-${tab.id}`} role="tab" aria-selected={activeTab === tab.id} aria-controls={`settings-panel-${tab.id}`}>{tab.icon}<span className="nova-caption whitespace-nowrap">{t(`settings.tab${tab.id.charAt(0).toUpperCase() + tab.id.slice(1)}`)}</span><kbd className="nova-settings-tab-shortcut whitespace-nowrap">{tab.shortcut}</kbd></button>
          ))}
        </div>
      </div>
      {/* Settings Search Bar */}
      <div className="px-4 pb-3 shrink-0">
        <div className="relative flex items-center">
          <div className="absolute left-3 text-[var(--nova-accent-color)] pointer-events-none flex items-center justify-center">
            <Search className="w-3.5 h-3.5" />
          </div>
          <input
            type="text"
            value={settingsSearchQuery}
            onChange={(e) => setSettingsSearchQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Escape") setSettingsSearchQuery("");
            }}
            placeholder={t('settings.searchPlaceholder', { defaultValue: 'Search settings...' })}
            className="w-full bg-[var(--nova-surface-raised)] border border-[var(--nova-border)] text-[var(--nova-text-primary)] placeholder-[var(--nova-text-tertiary)] text-xs rounded-full pl-9 pr-9 py-2 transition-all shadow-inner focus:outline-none focus-visible:ring-1 focus-visible:ring-[var(--nova-accent-color)]/50 focus-visible:ring-offset-0"
            data-inline-focus
          />
          {settingsSearchQuery && (
            <button
              onClick={() => setSettingsSearchQuery("")}
              className="absolute right-2 text-[var(--nova-text-secondary)] hover:text-[var(--nova-text-primary)] p-1 transition cursor-pointer min-h-[44px] min-w-[44px] flex items-center justify-center"
              aria-label={t("common.close")}
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>
      <div className="overflow-y-auto overscroll-contain [-webkit-overflow-scrolling:touch] px-4 py-3 space-y-1 flex-1 min-h-0">
        <SearchFilterProvider query={settingsSearchQuery} t={t}>
          {renderTab(activeTab)}
        </SearchFilterProvider>
      </div>
      {/* Phone Access Sheet */}
      <SettingsSheet
        open={phoneAccessSheetOpen}
        onClose={() => setPhoneAccessSheetOpen(false)}
        title={t('settings.phoneAccessTitle', { defaultValue: 'Who can see your phone number' })}
        description={t('settings.phoneAccessDesc', { defaultValue: 'Only people you explicitly grant access can see your phone number. Contacts do not get access automatically.' })}
        testId="settings-phone-access-sheet"
      >
        <div className="space-y-2 max-h-[50vh] overflow-y-auto">
          {(() => {
            const contacts = getPhoneAccessContacts();
            if (contacts.length === 0) {
              return (
                <div className="flex flex-col items-center justify-center py-8 text-[var(--nova-text-muted)] nova-caption">
                  {t('settings.noContactsWithPhone', { defaultValue: 'No contacts with phone numbers' })}
                </div>
              );
            }
            return (
              <div className="space-y-1.5">
                {contacts.map((contact) => (
                  <div key={contact.id} className="flex items-center justify-between px-2 py-2 rounded-xl border border-[var(--nova-border-subtle)] bg-white/[0.02]">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className={`${TOUCH_TARGET.base} rounded-full overflow-hidden bg-[var(--nova-overlay-weak)] flex items-center justify-center shrink-0`}>
                        {contact.avatar ? (
                          <img src={contact.avatar} alt={contact.name} className="w-full h-full object-cover" />
                        ) : (
                          <div className="w-full h-full bg-[var(--nova-accent-color)]/20 flex items-center justify-center text-xs font-bold text-[var(--nova-accent-color)]">
                            {contact.name.slice(0, 2).toUpperCase()}
                          </div>
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-[var(--nova-text-primary)] truncate">{contact.name}</p>
                        <p className="nova-caption text-[var(--nova-text-muted)] truncate">{contact.phone}</p>
                      </div>
                    </div>
                    <button
                      onClick={() => revokePhoneAccess(contact.id)}
                      className="p-1.5 rounded-lg bg-red-500/10 hover:bg-red-500/20 text-red-400 transition cursor-pointer"
                      aria-label={t('common.revoke')}
                    >
                      <TrashX className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            );
          })()}
        </div>
      </SettingsSheet>

      {/* Command Palette (⌘K) */}
      {commandPaletteOpen && (
        <div
          ref={commandPaletteRef}
          className="fixed inset-0 z-[100] bg-black/60 backdrop-blur-sm flex items-start justify-center pt-16 animate-in fade-in duration-150"
          onClick={() => { setCommandPaletteOpen(false); setCommandPaletteQuery(''); }}
          role="dialog"
          aria-modal="true"
          aria-label={t('settings.commandPalette')}
        >
          <div
            className="bg-[var(--nova-surface)] border border-[var(--nova-border-subtle)] rounded-2xl w-full max-w-md shadow-2xl overflow-hidden animate-in slide-in-from-top-4 duration-200"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-4 pb-3 border-b border-[var(--nova-border-subtle)]">
              <div className="flex items-center gap-2 mb-3">
                <kbd className="px-1.5 py-0.5 rounded bg-[var(--nova-overlay-weak)] border border-[var(--nova-border-subtle)] text-[var(--nova-text-muted)] text-xs font-mono">
                  {navigator.platform.includes('Mac') ? '⌘' : 'Ctrl'} + K
                </kbd>
                <Typography.Title size="sm" as="h3" className="leading-tight">{t('settings.commandPalette')}</Typography.Title>
              </div>
              <div className="relative flex items-center">
                <Search className="absolute left-3 text-[var(--nova-accent-color)] w-4 h-4" />
                <input
                  type="text"
                  value={commandPaletteQuery}
                  onChange={(e) => setCommandPaletteQuery(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Escape') {
                      setCommandPaletteOpen(false);
                      setCommandPaletteQuery('');
                    }
                  }}
                  placeholder={t('settings.commandPalettePlaceholder', { defaultValue: 'Type a command or search settings...' })}
                  className="w-full bg-[var(--nova-surface-raised)] border border-[var(--nova-border)] text-[var(--nova-text-primary)] placeholder-[var(--nova-text-tertiary)] text-sm rounded-full pl-9 pr-9 py-2.5 transition-all shadow-inner focus:outline-none focus-visible:ring-1 focus-visible:ring-[var(--nova-accent-color)]/50"
                  autoFocus
                />
              </div>
            </div>
            <div className="max-h-[50vh] overflow-y-auto">
              {COMMAND_PALETTE_ITEMS.filter((item) =>
                !commandPaletteQuery ||
                item.label.toLowerCase().includes(commandPaletteQuery.toLowerCase()) ||
                item.keywords.some((k) => k.toLowerCase().includes(commandPaletteQuery.toLowerCase()))
              ).map((item) => (
                <button
                  key={item.id}
                  onClick={() => {
                    if (item.action) item.action();
                    if (item.tab) setActiveTab(item.tab);
                    setCommandPaletteOpen(false);
                    setCommandPaletteQuery('');
                  }}
                  className="w-full flex items-center gap-3 px-4 py-3 hover:bg-[var(--nova-overlay-weak)] transition cursor-pointer border-b border-[var(--nova-border-subtle)]/50 last:border-0"
                >
                  <div className="w-8 h-8 rounded-lg bg-[var(--nova-accent-color)]/15 border border-[var(--nova-accent-color)]/25 flex items-center justify-center text-[var(--nova-accent-color)] shrink-0">
                    {item.icon}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-[var(--nova-text-primary)] truncate">{item.label}</p>
                    {item.description && <p className="nova-caption text-[var(--nova-text-muted)] truncate">{item.description}</p>}
                  </div>
                  {item.shortcut && <kbd className="px-2 py-0.5 rounded bg-[var(--nova-overlay-weak)] border border-[var(--nova-border-subtle)] text-[var(--nova-text-muted)] text-xs font-mono">{item.shortcut}</kbd>}
                </button>
              ))}
              {commandPaletteQuery && COMMAND_PALETTE_ITEMS.every((item) =>
                !item.label.toLowerCase().includes(commandPaletteQuery.toLowerCase()) &&
                !item.keywords.some((k) => k.toLowerCase().includes(commandPaletteQuery.toLowerCase()))
              ) && (
                <div className="px-4 py-6 text-center text-[var(--nova-text-muted)] nova-caption">
                  {t('settings.commandPaletteNoResults', { defaultValue: 'No matching commands' })}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

SettingsModalTabbed.displayName = 'SettingsModalTabbed';

interface CommandPaletteItem {
  id: string;
  label: string;
  description?: string;
  icon: React.ReactNode;
  keywords: string[];
  action?: () => void;
  tab?: SettingsTab;
  shortcut?: string;
}

const COMMAND_PALETTE_ITEMS: CommandPaletteItem[] = [
  // General
  { id: 'theme', label: 'Appearance → Theme', description: 'Change app theme (light/dark/system)', icon: <Moon className="w-4 h-4" />, keywords: ['theme', 'dark', 'light', 'system', 'appearance'], tab: 'general', shortcut: '⌘T' },
  { id: 'font-size', label: 'Appearance → Font Size', description: 'Adjust font size (small/medium/large)', icon: <FileText className="w-4 h-4" />, keywords: ['font', 'size', 'text', 'appearance'], tab: 'general' },
  { id: 'chat-colors', label: 'Appearance → Chat Colors', description: 'Change chat bubble accent colors', icon: <Palette className="w-4 h-4" />, keywords: ['chat', 'colors', 'accent', 'appearance'], tab: 'general' },
  { id: 'wallpaper', label: 'Appearance → Chat Wallpaper', description: 'Set chat background wallpaper', icon: <Photo className="w-4 h-4" />, keywords: ['wallpaper', 'background', 'chat', 'appearance'], tab: 'general' },
  { id: 'fab-side', label: 'Appearance → FAB Side', description: 'Move action button left/right', icon: <Hand className="w-4 h-4" />, keywords: ['fab', 'side', 'button', 'one-handed'], tab: 'general' },
  { id: 'language', label: 'General → Language', description: 'Change app language', icon: <Language className="w-4 h-4" />, keywords: ['language', 'locale', 'translation'], tab: 'general' },

  // Notifications
  { id: 'notification-sound', label: 'Notifications → Sound', description: 'Toggle notification sounds', icon: <Bell className="w-4 h-4" />, keywords: ['notification', 'sound', 'audio', 'alert'], tab: 'notifications' },
  { id: 'notification-vibration', label: 'Notifications → Vibration', description: 'Toggle haptic feedback', icon: <VolumeX className="w-4 h-4" />, keywords: ['notification', 'vibration', 'haptic', 'haptics'], tab: 'notifications' },
  { id: 'notification-preview', label: 'Notifications → Preview', description: 'Show/hide message preview', icon: <MessageSquare className="w-4 h-4" />, keywords: ['notification', 'preview', 'message', 'privacy'], tab: 'notifications' },
  { id: 'push-enabled', label: 'Notifications → Push', description: 'Enable/disable push notifications', icon: <Bell className="w-4 h-4" />, keywords: ['push', 'notification', 'background'], tab: 'notifications' },
  { id: 'notification-level', label: 'Notifications → Level', description: 'All / Mentions / None', icon: <Bell className="w-4 h-4" />, keywords: ['notification', 'level', 'mentions', 'all', 'none'], tab: 'notifications' },

  // Privacy
  { id: 'pin', label: 'Privacy → PIN Lock', description: 'Set or remove app PIN', icon: <Lock className="w-4 h-4" />, keywords: ['pin', 'lock', 'security', 'privacy', 'password'], tab: 'privacy' },
  { id: 'seed-phrase', label: 'Privacy → Show Seed Phrase', description: 'View and copy recovery phrase', icon: <Key className="w-4 h-4" />, keywords: ['seed', 'phrase', 'recovery', 'mnemonic', 'backup'], tab: 'privacy', shortcut: '⌘S' },
  { id: 'metadata-minimization', label: 'Privacy → Metadata Minimization', description: 'Reduce metadata exposure', icon: <ShieldExclamation className="w-4 h-4" />, keywords: ['metadata', 'minimization', 'privacy', 'network'], tab: 'privacy' },
  { id: 'tor', label: 'Privacy → Tor', description: 'Route traffic through Tor', icon: <Globe className="w-4 h-4" />, keywords: ['tor', 'onion', 'privacy', 'anonymity'], tab: 'privacy' },
  { id: 'phone-access', label: 'Privacy → Phone Access', description: 'Manage who can see your phone number', icon: <Phone className="w-4 h-4" />, keywords: ['phone', 'access', 'contacts', 'privacy'], tab: 'privacy' },

  // Data
  { id: 'auto-download', label: 'Data → Auto-download', description: 'Auto-download media on WiFi/mobile', icon: <Download className="w-4 h-4" />, keywords: ['auto', 'download', 'media', 'wifi', 'mobile'], tab: 'data' },
  { id: 'export-data', label: 'Data → Export My Data', description: 'Download all your data', icon: <Upload className="w-4 h-4" />, keywords: ['export', 'data', 'backup', 'download', 'gdpr'], tab: 'data', shortcut: '⌘E' },
  { id: 'clear-data', label: 'Data → Clear All Data', description: 'Permanently erase all local data', icon: <TrashX className="w-4 h-4" />, keywords: ['clear', 'erase', 'delete', 'data', 'reset', 'wipe'], tab: 'data' },
  { id: 'cache', label: 'Data → Cache & Storage', description: 'View storage usage', icon: <Database className="w-4 h-4" />, keywords: ['cache', 'storage', 'space', 'disk'], tab: 'data' },

  // Advanced
  { id: 'analytics', label: 'Advanced → Analytics', description: 'Open analytics dashboard', icon: <BarChart3 className="w-4 h-4" />, keywords: ['analytics', 'stats', 'metrics', 'dashboard'], tab: 'advanced', shortcut: '⌘A' },
  { id: 'sites', label: 'Advanced → Sites', description: 'Manage website permissions', icon: <Globe className="w-4 h-4" />, keywords: ['sites', 'permissions', 'domains', 'cookies'], tab: 'advanced' },
  { id: 'mesh-map', label: 'Advanced → Mesh Map', description: 'View peer network map', icon: <MapPin className="w-4 h-4" />, keywords: ['mesh', 'map', 'network', 'peers', 'p2p'], tab: 'advanced' },
  { id: 'bots', label: 'Advanced → Bots', description: 'Manage bot sessions', icon: <Bot className="w-4 h-4" />, keywords: ['bots', 'bot', 'sessions', 'api'], tab: 'advanced' },
  { id: 'premium', label: 'Advanced → Premium', description: 'Manage subscription', icon: <Star className="w-4 h-4" />, keywords: ['premium', 'subscription', 'pro', 'paid'], tab: 'advanced' },

  // Admin
  { id: 'admin', label: 'Admin → Admin Panel', description: 'Open admin dashboard', icon: <Settings className="w-4 h-4" />, keywords: ['admin', 'panel', 'moderation', 'management'], tab: 'admin' },

  // About
  { id: 'version', label: 'About → Version', description: 'App version info', icon: <Info className="w-4 h-4" />, keywords: ['version', 'about', 'build', 'info'], tab: 'about' },
  { id: 'copy-link', label: 'About → Copy App Link', description: 'Copy shareable app link', icon: <Copy className="w-4 h-4" />, keywords: ['copy', 'link', 'share', 'url'], tab: 'about' },
  { id: 'debug-info', label: 'About → Copy Debug Info', description: 'Copy debug information', icon: <Bug className="w-4 h-4" />, keywords: ['debug', 'info', 'logs', 'diagnostics'], tab: 'about' },
  { id: 'reset-onboarding', label: 'About → Reset Onboarding', description: 'Restart first-time setup', icon: <RotateCcw className="w-4 h-4" />, keywords: ['reset', 'onboarding', 'setup', 'first-run'], tab: 'about' },
];

export default SettingsModalTabbed;
import React, {
  createContext,
  useContext,
  useCallback,
  useMemo,
  ReactNode,
} from 'react';
import { useStateStoreWithApi, createSettingsStore } from '@/lib/state';
import type { SettingsState } from '@/lib/state';

const settingsStore = createSettingsStore();

export interface SettingsContextValue {
  state: SettingsState;
  updateAppSetting: <K extends keyof SettingsState['app']>(key: K, value: SettingsState['app'][K] | ((prev: SettingsState['app'][K]) => SettingsState['app'][K])) => void;
  updatePrivacySetting: <K extends keyof SettingsState['privacy']>(key: K, value: SettingsState['privacy'][K] | ((prev: SettingsState['privacy'][K]) => SettingsState['privacy'][K])) => void;
  updateSocialPrivacySetting: <K extends keyof SettingsState['socialPrivacy']>(key: K, value: SettingsState['socialPrivacy'][K] | ((prev: SettingsState['socialPrivacy'][K]) => SettingsState['socialPrivacy'][K])) => void;
  updateNotificationSetting: <K extends keyof SettingsState['notifications']>(key: K, value: SettingsState['notifications'][K] | ((prev: SettingsState['notifications'][K]) => SettingsState['notifications'][K])) => void;
  updateAdPrefSetting: <K extends keyof SettingsState['adPrefs']>(key: K, value: SettingsState['adPrefs'][K] | ((prev: SettingsState['adPrefs'][K]) => SettingsState['adPrefs'][K])) => void;
  saveAll: () => Promise<void>;
  resetToDefaults: () => void;
  subscribe: (listener: (state: SettingsState) => void) => () => void;
  setLoading: (loading: boolean) => void;
}

const SettingsContext = createContext<SettingsContextValue | null>(null);

export function useSettings(): SettingsContextValue {
  const context = useContext(SettingsContext);
  if (!context) {
    throw new Error('useSettings must be used within a SettingsProvider');
  }
  return context;
}

interface SettingsProviderProps {
  children: ReactNode;
  initialState?: Partial<SettingsState>;
}

export function SettingsProvider({ children }: SettingsProviderProps) {
  const [state, storeApi] = useStateStoreWithApi(settingsStore, (s) => s);

  const updateAppSetting = useCallback(<K extends keyof SettingsState['app']>(key: K, value: SettingsState['app'][K] | ((prev: SettingsState['app'][K]) => SettingsState['app'][K])) => {
    storeApi.setState((prev) => {
      const newValue = typeof value === 'function' ? (value as (prev: SettingsState['app'][K]) => SettingsState['app'][K])(prev.app[key]) : value;
      return { ...prev, app: { ...prev.app, [key]: newValue }, lastSaved: Date.now() };
    });
  }, []);

  const updatePrivacySetting = useCallback(<K extends keyof SettingsState['privacy']>(key: K, value: SettingsState['privacy'][K] | ((prev: SettingsState['privacy'][K]) => SettingsState['privacy'][K])) => {
    storeApi.setState((prev) => {
      const newValue = typeof value === 'function' ? (value as (prev: SettingsState['privacy'][K]) => SettingsState['privacy'][K])(prev.privacy[key]) : value;
      return { ...prev, privacy: { ...prev.privacy, [key]: newValue }, lastSaved: Date.now() };
    });
  }, []);

  const updateSocialPrivacySetting = useCallback(<K extends keyof SettingsState['socialPrivacy']>(key: K, value: SettingsState['socialPrivacy'][K] | ((prev: SettingsState['socialPrivacy'][K]) => SettingsState['socialPrivacy'][K])) => {
    storeApi.setState((prev) => {
      const newValue = typeof value === 'function' ? (value as (prev: SettingsState['socialPrivacy'][K]) => SettingsState['socialPrivacy'][K])(prev.socialPrivacy[key]) : value;
      return { ...prev, socialPrivacy: { ...prev.socialPrivacy, [key]: newValue }, lastSaved: Date.now() };
    });
  }, []);

  const updateNotificationSetting = useCallback(<K extends keyof SettingsState['notifications']>(key: K, value: SettingsState['notifications'][K] | ((prev: SettingsState['notifications'][K]) => SettingsState['notifications'][K])) => {
    storeApi.setState((prev) => {
      const newValue = typeof value === 'function' ? (value as (prev: SettingsState['notifications'][K]) => SettingsState['notifications'][K])(prev.notifications[key]) : value;
      return { ...prev, notifications: { ...prev.notifications, [key]: newValue }, lastSaved: Date.now() };
    });
  }, []);

  const updateAdPrefSetting = useCallback(<K extends keyof SettingsState['adPrefs']>(key: K, value: SettingsState['adPrefs'][K] | ((prev: SettingsState['adPrefs'][K]) => SettingsState['adPrefs'][K])) => {
    storeApi.setState((prev) => {
      const newValue = typeof value === 'function' ? (value as (prev: SettingsState['adPrefs'][K]) => SettingsState['adPrefs'][K])(prev.adPrefs[key]) : value;
      return { ...prev, adPrefs: { ...prev.adPrefs, [key]: newValue }, lastSaved: Date.now() };
    });
  }, []);

  const saveAll = useCallback(async () => {
    await settingsStore.hydrate();
  }, []);

  const resetToDefaults = useCallback(() => {
    settingsStore.reset();
      settingsStore.setState({
        app: {
          fontSize: 'medium',
          highContrast: false,
          dynamicType: true,
          appTheme: 'system',
        chatColorTheme: 'default',
        fabSide: 'right',
        notificationSound: true,
        vibration: false,
        previewMessages: true,
        pushEnabled: true,
        autoDownload: true,
        soundId: 'nova',
        wallpaperId: 'neon-nebula',
        wallpaperIntensity: 70,
        accentColor: '#ff4e18',
      },
      privacy: {
        metadataMinimization: false,
        presenceSharing: false,
        presenceHashing: true,
        presenceTtl: 'normal',
        webrtcRelayOnly: false,
        relayEndpoints: [],
        turnServers: [],
        torEnabled: false,
        torSocksPort: 9050,
        transportMode: 'direct',
        customTransportConfig: {},
        analyticsConsent: false,
        crashReports: false,
        defaultDisappearingTimer: 0,
      },
      socialPrivacy: {
        lastSeen: 'contacts',
        profilePhoto: 'contacts',
        calls: 'contacts',
        groupsAndChannels: 'contacts',
        phoneNumber: 'nobody',
        status: 'contacts',
        phoneAccess: [],
        blockedUsers: [],
        exceptions: {},
      },
      notifications: {
        enabled: true,
        sound: true,
        vibration: false,
        previewMessages: true,
        pushEnabled: true,
        privateChats: 'all',
        groups: 'all',
        channels: 'mentions',
        bots: 'all',
        exceptions: {},
        customSounds: {},
        muteUntil: {},
        priorityContacts: [],
        folders: {},
        folderMuteUntil: {},
      },
      adPrefs: {
        hiddenAds: [],
        blockedAdvertisers: [],
      },
      isLoading: false,
      lastSaved: Date.now(),
    });
  }, []);

  const setLoading = useCallback((loading: boolean) => {
    settingsStore.setState((prev) => ({ ...prev, isLoading: loading }));
  }, []);

  const value = useMemo<SettingsContextValue>(
    () => ({
      state: state as SettingsState,
      updateAppSetting,
      updatePrivacySetting,
      updateSocialPrivacySetting,
      updateNotificationSetting,
      updateAdPrefSetting,
      saveAll,
      resetToDefaults,
      subscribe: settingsStore.subscribe,
      setLoading,
    }),
    [
      state,
      updateAppSetting,
      updatePrivacySetting,
      updateSocialPrivacySetting,
      updateNotificationSetting,
      updateAdPrefSetting,
      saveAll,
      resetToDefaults,
      setLoading,
    ]
  );

  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>;
}
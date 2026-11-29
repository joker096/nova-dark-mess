/**
 * Local, per-device media comfort settings:
 * sticker size/density in the picker & bubbles, one-handed voice sending,
 * and auto-download behavior for different network types.
 *
 * Everything is stored in localStorage so it works offline and does not need
 * to be synced through the messaging backend.
 */

export type StickerSize = 'sm' | 'md' | 'lg';
export type StickerPickerDensity = 'compact' | 'comfortable';
export type VoiceSendMode = 'lock' | 'hold';

/** Media types that can be auto-downloaded. */
export type MediaType = 'photo' | 'video' | 'file' | 'voice' | 'videoNote';

/** Network conditions for auto-download. */
export type NetworkCondition = 'mobile' | 'wifi' | 'roaming';

/** Auto-download preference for a specific media type on a specific network. */
export interface AutoDownloadRule {
  /** Whether to auto-download this media type. */
  enabled: boolean;
  /** Maximum file size in MB (0 = no limit). */
  maxSizeMB: number;
}

/** Auto-download settings per network condition. */
export interface NetworkAutoDownloadSettings {
  photo: AutoDownloadRule;
  video: AutoDownloadRule;
  file: AutoDownloadRule;
  voice: AutoDownloadRule;
  videoNote: AutoDownloadRule;
}

export interface MediaPreferences {
  /** Sticker size in chat bubbles and channel posts. */
  stickerSize: StickerSize;
  /** Sticker tiles per row in the picker. */
  stickerPickerDensity: StickerPickerDensity;
  /** 'lock' = slide up to record hands-free, 'hold' = classic release-to-send. */
  voiceSendMode: VoiceSendMode;
  /** Only insert a sticker into the text field instead of sending it right away. */
  stickerInsertInsteadOfSend: boolean;
  /** Auto-download settings for mobile data. */
  autoDownloadMobile: NetworkAutoDownloadSettings;
  /** Auto-download settings for WiFi. */
  autoDownloadWifi: NetworkAutoDownloadSettings;
  /** Auto-download settings for roaming. */
  autoDownloadRoaming: NetworkAutoDownloadSettings;
}

export const MEDIA_PREFERENCES_KEY = 'nova_media_preferences';
export const MEDIA_PREFERENCES_EVENT = 'nova:media-preferences';

const _DEFAULT_AUTO_DOWNLOAD_RULE: AutoDownloadRule = { enabled: true, maxSizeMB: 0 };

const DEFAULT_NETWORK_AUTO_DOWNLOAD: NetworkAutoDownloadSettings = {
  photo: { enabled: true, maxSizeMB: 0 },
  video: { enabled: true, maxSizeMB: 50 },
  file: { enabled: true, maxSizeMB: 100 },
  voice: { enabled: true, maxSizeMB: 0 },
  videoNote: { enabled: true, maxSizeMB: 20 },
};

// Mobile data: more restrictive by default
const DEFAULT_MOBILE_AUTO_DOWNLOAD: NetworkAutoDownloadSettings = {
  photo: { enabled: true, maxSizeMB: 10 },
  video: { enabled: false, maxSizeMB: 20 },
  file: { enabled: false, maxSizeMB: 50 },
  voice: { enabled: true, maxSizeMB: 5 },
  videoNote: { enabled: false, maxSizeMB: 10 },
};

// Roaming: most restrictive by default
const DEFAULT_ROAMING_AUTO_DOWNLOAD: NetworkAutoDownloadSettings = {
  photo: { enabled: false, maxSizeMB: 5 },
  video: { enabled: false, maxSizeMB: 10 },
  file: { enabled: false, maxSizeMB: 20 },
  voice: { enabled: false, maxSizeMB: 2 },
  videoNote: { enabled: false, maxSizeMB: 5 },
};

export const DEFAULT_MEDIA_PREFERENCES: MediaPreferences = {
  stickerSize: 'md',
  stickerPickerDensity: 'comfortable',
  voiceSendMode: 'lock',
  stickerInsertInsteadOfSend: false,
  autoDownloadMobile: DEFAULT_MOBILE_AUTO_DOWNLOAD,
  autoDownloadWifi: DEFAULT_NETWORK_AUTO_DOWNLOAD,
  autoDownloadRoaming: DEFAULT_ROAMING_AUTO_DOWNLOAD,
};

export const STICKER_SIZE_OPTIONS: { value: StickerSize; label: string; px: number }[] = [
  { value: 'sm', label: 'S', px: 80 },
  { value: 'md', label: 'M', px: 112 },
  { value: 'lg', label: 'L', px: 160 },
];

export const MEDIA_TYPE_LABELS: Record<MediaType, string> = {
  photo: 'Photos',
  video: 'Videos',
  file: 'Files',
  voice: 'Voice messages',
  videoNote: 'Video messages',
};

export const NETWORK_CONDITION_LABELS: Record<NetworkCondition, string> = {
  mobile: 'Mobile data',
  wifi: 'Wi-Fi',
  roaming: 'Roaming',
};

export function normalizeMediaPreferences(input: unknown): MediaPreferences {
  const record =
    typeof input === 'object' && input !== null ? (input as Record<string, unknown>) : {};

  const stickerSize: StickerSize =
    record.stickerSize === 'sm' || record.stickerSize === 'lg' ? record.stickerSize : 'md';
  const stickerPickerDensity: StickerPickerDensity =
    record.stickerPickerDensity === 'compact' ? 'compact' : 'comfortable';
  const voiceSendMode: VoiceSendMode = record.voiceSendMode === 'hold' ? 'hold' : 'lock';

  const normalizeNetworkSettings = (
    key: keyof Pick<MediaPreferences, 'autoDownloadMobile' | 'autoDownloadWifi' | 'autoDownloadRoaming'>,
    defaultSettings: NetworkAutoDownloadSettings
  ): NetworkAutoDownloadSettings => {
    const saved = record[key] as Record<string, unknown> | undefined;
    if (!saved) return defaultSettings;
    return {
      photo: normalizeAutoDownloadRule(saved.photo),
      video: normalizeAutoDownloadRule(saved.video),
      file: normalizeAutoDownloadRule(saved.file),
      voice: normalizeAutoDownloadRule(saved.voice),
      videoNote: normalizeAutoDownloadRule(saved.videoNote),
    };
  };

  const normalizeAutoDownloadRule = (input: unknown): AutoDownloadRule => {
    const obj = typeof input === 'object' && input !== null ? (input as Record<string, unknown>) : {};
    return {
      enabled: obj.enabled !== false,
      maxSizeMB: typeof obj.maxSizeMB === 'number' && obj.maxSizeMB >= 0 ? obj.maxSizeMB : 0,
    };
  };

  return {
    stickerSize,
    stickerPickerDensity,
    voiceSendMode,
    stickerInsertInsteadOfSend: record.stickerInsertInsteadOfSend === true,
    autoDownloadMobile: normalizeNetworkSettings('autoDownloadMobile', DEFAULT_MOBILE_AUTO_DOWNLOAD),
    autoDownloadWifi: normalizeNetworkSettings('autoDownloadWifi', DEFAULT_NETWORK_AUTO_DOWNLOAD),
    autoDownloadRoaming: normalizeNetworkSettings('autoDownloadRoaming', DEFAULT_ROAMING_AUTO_DOWNLOAD),
  };
}

export function loadMediaPreferences(): MediaPreferences {
  try {
    const raw = localStorage.getItem(MEDIA_PREFERENCES_KEY);
    if (!raw) return { ...DEFAULT_MEDIA_PREFERENCES };
    return normalizeMediaPreferences(JSON.parse(raw));
  } catch {
    return { ...DEFAULT_MEDIA_PREFERENCES };
  }
}

export function saveMediaPreferences(prefs: MediaPreferences): MediaPreferences {
  const normalized = normalizeMediaPreferences(prefs);
  try {
    localStorage.setItem(MEDIA_PREFERENCES_KEY, JSON.stringify(normalized));
  } catch {
    /* storage full or disabled — keep the in-memory value */
  }
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent<MediaPreferences>(MEDIA_PREFERENCES_EVENT, { detail: normalized }));
  }
  return normalized;
}

export function resolveStickerSize(size: StickerSize = DEFAULT_MEDIA_PREFERENCES.stickerSize): number {
  return STICKER_SIZE_OPTIONS.find((option) => option.value === size)?.px ?? 112;
}

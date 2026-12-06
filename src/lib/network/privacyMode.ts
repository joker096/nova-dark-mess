/**
 * Opt-in metadata minimization preferences and battery-aware decisions.
 *
 * Padding and randomized delays are cheap and can stay on, but cover traffic
 * costs battery and bandwidth, so it is suspended on a low battery that is not
 * charging. Callers pass the resolved battery status (or use
 * `readBatteryStatus`), which keeps this module pure and testable.
 */

import type { RelayEndpoint } from '../anon/relays';
import { selectRelaysForContact, shouldRotateQueue, nextRelay } from '../anon/relays';
import { isOnionUrl, checkTorRunning, type TorCheckResult } from '../anon/tor';

const DEEP_LINK_SCHEME = 'nova';
const PROFILE_SIGNING_KEY = 'nova_network_profile_signing_key';

async function getOrCreateSigningKey(): Promise<CryptoKey> {
  const stored = localStorage.getItem(PROFILE_SIGNING_KEY);
  if (stored) {
    const raw = Uint8Array.from(atob(stored), c => c.charCodeAt(0));
    return crypto.subtle.importKey('raw', raw, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify']);
  }
  const key = await crypto.subtle.generateKey({ name: 'HMAC', hash: 'SHA-256', length: 256 }, true, ['sign', 'verify']);
  const raw = await crypto.subtle.exportKey('raw', key);
  localStorage.setItem(PROFILE_SIGNING_KEY, btoa(String.fromCharCode(...new Uint8Array(raw))));
  return key;
}

async function signProfile(profile: NetworkProfile): Promise<string> {
  const key = await getOrCreateSigningKey();
  const data = new TextEncoder().encode(JSON.stringify({ ...profile, signature: undefined }));
  const sig = await crypto.subtle.sign('HMAC', key, data);
  return btoa(String.fromCharCode(...new Uint8Array(sig)));
}

async function verifyProfileSignature(profile: NetworkProfile, signature: string): Promise<boolean> {
  try {
    const key = await getOrCreateSigningKey();
    const data = new TextEncoder().encode(JSON.stringify({ ...profile, signature: undefined }));
    const sigBytes = Uint8Array.from(atob(signature), c => c.charCodeAt(0));
    return crypto.subtle.verify('HMAC', key, sigBytes, data);
  } catch {
    return false;
  }
}

export type PresenceTtl = 'short' | 'normal' | 'long';

/** Transport mode for anti-censorship routing */
export type TransportMode = 'direct' | 'tor' | 'relay' | 'snowflake' | 'custom';

export interface PrivacyPrefs {
  metadataMinimization: boolean;
  /** Share presence with the relay at all (opt-in, off by default). */
  presenceSharing: boolean;
  /** Hash the fingerprint before sending it, so the relay never sees the raw id. */
  presenceHashing: boolean;
  /** How long the relay keeps a heartbeat alive. */
  presenceTtl: PresenceTtl;
  /** Route WebRTC media through TURN only, hiding the local IP from peers. */
  webrtcRelayOnly: boolean;
  /** Multi-relay: configured relay endpoints for traffic splitting (stage 6.3). */
  relayEndpoints: RelayEndpoint[];
  /** TURN servers for relay-only WebRTC calls (IP privacy in calls). */
  turnServers: RTCIceServer[];
  /** Tor: route relay traffic through local SOCKS proxy (stage 6.4). */
  torEnabled: boolean;
  torSocksPort: number;
  /** Transport selector for anti-censorship routing */
  transportMode: TransportMode;
  /** Custom transport config (for snowflake, custom proxies) */
  customTransportConfig?: Record<string, unknown>;
  /** Analytics consent: off by default — no trackers without consent (stage 8.4). */
  analyticsConsent: boolean;
  /** Crash reports consent: off by default (stage 8.4). */
  crashReports: boolean;
  /** Default disappearing timer for new messages (seconds). 0 = off. */
  defaultDisappearingTimer: number;
}

/** Network profile for sharing — includes relay/TURN/Tor config so recipients don't need manual setup. */
export interface NetworkProfile {
  version: 1;
  relayEndpoints: RelayEndpoint[];
  turnServers: RTCIceServer[];
  torEnabled: boolean;
  torSocksPort: number;
  /** HMAC-SHA256 signature of the profile (excluding this field) for integrity verification. */
  signature?: string;
  /** Build-time defaults (from VITE_* env) — included so profile works across deployments. */
  defaults: {
    relayEndpoints: RelayEndpoint[];
    turnServers: RTCIceServer[];
  };
}

export interface BatteryStatus {
  /** 0..1, or null when the device does not expose battery information. */
  level: number | null;
  charging: boolean;
}

export const PRIVACY_STORAGE_KEY = 'nova_privacy_mode';

/** Build-time default relay endpoints from VITE_ANON_RELAY_URL. */
function getDefaultRelayEndpoints(): RelayEndpoint[] {
  const relayUrl = (import.meta.env.VITE_ANON_RELAY_URL as string | undefined)?.trim();
  if (!relayUrl) return [];
  try {
    const url = new URL(relayUrl);
    // Only use public hosts as defaults (not localhost/private IPs)
    const hostname = url.hostname;
    if (
      hostname !== 'localhost' &&
      hostname !== '127.0.0.1' &&
      hostname !== '::1' &&
      !hostname.startsWith('127.') &&
      !hostname.startsWith('10.') &&
      !hostname.startsWith('172.1') &&
      !hostname.startsWith('172.2') &&
      !hostname.startsWith('172.3') &&
      !hostname.startsWith('192.168.')
    ) {
      return [{
        id: 'relay_default',
        url: relayUrl,
        operator: 'Default',
      }];
    }
  } catch {
    // Invalid URL, ignore
  }
  return [];
}

/** Build-time default TURN servers from VITE_TURN_URLS. */
function getDefaultTurnServers(): RTCIceServer[] {
  const urls = (import.meta.env.VITE_TURN_URLS ?? '')
    .split(',')
    .map((url: string) => url.trim())
    .filter(Boolean);
  if (urls.length === 0) return [];

  const username = (import.meta.env.VITE_TURN_USERNAME ?? '').trim();
  const credential = (import.meta.env.VITE_TURN_CREDENTIAL ?? '').trim();
  const server: RTCIceServer = { urls };
  if (username) server.username = username;
  if (credential) server.credential = credential;
  return [server];
}

const DEFAULT_RELAY_ENDPOINTS = getDefaultRelayEndpoints();
const DEFAULT_TURN_SERVERS = getDefaultTurnServers();

export const DEFAULT_PRIVACY_PREFS: PrivacyPrefs = {
  metadataMinimization: false,
  presenceSharing: false,
  presenceHashing: true,
  presenceTtl: 'normal',
  webrtcRelayOnly: false,
  relayEndpoints: DEFAULT_RELAY_ENDPOINTS,
  turnServers: DEFAULT_TURN_SERVERS,
  torEnabled: false,
  torSocksPort: 9050,
  transportMode: 'direct',
  customTransportConfig: {},
  analyticsConsent: false,
  crashReports: false,
  defaultDisappearingTimer: 0,
};

const PRESENCE_TTLS: PresenceTtl[] = ['short', 'normal', 'long'];

function parsePresenceTtl(value: unknown): PresenceTtl {
  return PRESENCE_TTLS.includes(value as PresenceTtl) ? (value as PresenceTtl) : DEFAULT_PRIVACY_PREFS.presenceTtl;
}

/** Battery level below which cover traffic is paused while unplugged. */
export const COVER_TRAFFIC_MIN_LEVEL = 0.2;

export function loadPrivacyPrefs(): PrivacyPrefs {
  try {
    const raw = localStorage.getItem(PRIVACY_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_PRIVACY_PREFS };
    const parsed = JSON.parse(raw) as Partial<PrivacyPrefs>;
    const loaded = {
      metadataMinimization:
        typeof parsed.metadataMinimization === 'boolean'
          ? parsed.metadataMinimization
          : DEFAULT_PRIVACY_PREFS.metadataMinimization,
      presenceSharing:
        typeof parsed.presenceSharing === 'boolean'
          ? parsed.presenceSharing
          : DEFAULT_PRIVACY_PREFS.presenceSharing,
      presenceHashing:
        typeof parsed.presenceHashing === 'boolean'
          ? parsed.presenceHashing
          : DEFAULT_PRIVACY_PREFS.presenceHashing,
      presenceTtl: parsePresenceTtl(parsed.presenceTtl),
      webrtcRelayOnly:
        typeof parsed.webrtcRelayOnly === 'boolean'
          ? parsed.webrtcRelayOnly
          : DEFAULT_PRIVACY_PREFS.webrtcRelayOnly,
      relayEndpoints: Array.isArray(parsed.relayEndpoints)
        ? parsed.relayEndpoints.filter(
            (e): e is RelayEndpoint =>
              typeof e === 'object' &&
              e !== null &&
              typeof e.id === 'string' &&
              typeof e.url === 'string',
          )
        : [],
      turnServers: Array.isArray(parsed.turnServers)
        ? parsed.turnServers.filter(
            (s): s is RTCIceServer =>
              typeof s === 'object' &&
              s !== null &&
              (typeof s.urls === 'string' ||
                (Array.isArray(s.urls) && s.urls.every((u) => typeof u === 'string'))),
          )
        : [],
      torEnabled:
        typeof parsed.torEnabled === 'boolean'
          ? parsed.torEnabled
          : DEFAULT_PRIVACY_PREFS.torEnabled,
      torSocksPort:
        typeof parsed.torSocksPort === 'number' && parsed.torSocksPort > 0
          ? parsed.torSocksPort
          : DEFAULT_PRIVACY_PREFS.torSocksPort,
      transportMode:
        typeof parsed.transportMode === 'string' && ['direct', 'tor', 'relay', 'snowflake', 'custom'].includes(parsed.transportMode)
          ? parsed.transportMode
          : DEFAULT_PRIVACY_PREFS.transportMode,
      customTransportConfig:
        typeof parsed.customTransportConfig === 'object' && parsed.customTransportConfig !== null
          ? parsed.customTransportConfig
          : DEFAULT_PRIVACY_PREFS.customTransportConfig,
      analyticsConsent:
        typeof parsed.analyticsConsent === 'boolean'
          ? parsed.analyticsConsent
          : DEFAULT_PRIVACY_PREFS.analyticsConsent,
      crashReports:
        typeof parsed.crashReports === 'boolean'
          ? parsed.crashReports
          : DEFAULT_PRIVACY_PREFS.crashReports,
      defaultDisappearingTimer:
        typeof parsed.defaultDisappearingTimer === 'number' && parsed.defaultDisappearingTimer >= 0
          ? parsed.defaultDisappearingTimer
          : DEFAULT_PRIVACY_PREFS.defaultDisappearingTimer,
    };
    // Merge with build-time defaults so they're always available
    return {
      ...DEFAULT_PRIVACY_PREFS,
      ...loaded,
      relayEndpoints: [
        ...loaded.relayEndpoints,
        ...DEFAULT_PRIVACY_PREFS.relayEndpoints.filter(d =>
          !loaded.relayEndpoints.some(l => l.url === d.url)
        ),
      ],
      turnServers: [
        ...loaded.turnServers,
        ...DEFAULT_PRIVACY_PREFS.turnServers.filter(d =>
          !loaded.turnServers.some(l => JSON.stringify(l.urls) === JSON.stringify(d.urls))
        ),
      ],
    };
  } catch {
    return { ...DEFAULT_PRIVACY_PREFS };
  }
}

export function savePrivacyPrefs(prefs: PrivacyPrefs): void {
  try {
    localStorage.setItem(PRIVACY_STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    void 0;
  }
}

/** ──────────────────────────────────────────────────────────────────────
 * Network Profile — shareable config so recipients don't need manual setup
 * ────────────────────────────────────────────────────────────────────── */

const NETWORK_PROFILE_KEY = 'nova_network_profile';

/** Create a shareable network profile from current prefs + build-time defaults. */
export function createNetworkProfile(prefs: PrivacyPrefs): NetworkProfile {
  return {
    version: 1,
    relayEndpoints: prefs.relayEndpoints,
    turnServers: prefs.turnServers,
    torEnabled: prefs.torEnabled,
    torSocksPort: prefs.torSocksPort,
    defaults: {
      relayEndpoints: DEFAULT_RELAY_ENDPOINTS,
      turnServers: DEFAULT_TURN_SERVERS,
    },
  };
}

/** Save network profile to localStorage (for export/share). */
export function saveNetworkProfile(profile: NetworkProfile): void {
  try {
    localStorage.setItem(NETWORK_PROFILE_KEY, JSON.stringify(profile));
  } catch {
    void 0;
  }
}

/** Load saved network profile. */
export function loadNetworkProfile(): NetworkProfile | null {
  try {
    const raw = localStorage.getItem(NETWORK_PROFILE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed.version !== 1) return null;
    return parsed as NetworkProfile;
  } catch {
    return null;
  }
}

/** Apply a network profile — merges with build-time defaults so it works everywhere. */
export function applyNetworkProfile(profile: NetworkProfile, currentPrefs: PrivacyPrefs): PrivacyPrefs {
  // Merge: user config wins, but fill gaps with profile, then build-time defaults
  const mergedRelayEndpoints = [
    ...currentPrefs.relayEndpoints,
    ...profile.relayEndpoints.filter(p => !currentPrefs.relayEndpoints.some(c => c.url === p.url)),
    ...profile.defaults.relayEndpoints.filter(d => 
      !currentPrefs.relayEndpoints.some(c => c.url === d.url) &&
      !profile.relayEndpoints.some(p => p.url === d.url)
    ),
  ];

  const mergedTurnServers = [
    ...currentPrefs.turnServers,
    ...profile.turnServers.filter(p => !currentPrefs.turnServers.some(c => 
      JSON.stringify(c.urls) === JSON.stringify(p.urls)
    )),
    ...profile.defaults.turnServers.filter(d => 
      !currentPrefs.turnServers.some(c => JSON.stringify(c.urls) === JSON.stringify(d.urls)) &&
      !profile.turnServers.some(p => JSON.stringify(p.urls) === JSON.stringify(d.urls))
    ),
  ];

  return {
    ...currentPrefs,
    relayEndpoints: mergedRelayEndpoints,
    turnServers: mergedTurnServers,
    torEnabled: currentPrefs.torEnabled || profile.torEnabled,
    torSocksPort: currentPrefs.torSocksPort || profile.torSocksPort,
  };
}

/** Generate a shareable deep link containing the network profile. */
export async function buildNetworkProfileLink(profile: NetworkProfile): Promise<string> {
  const profileToSign = { ...profile, signature: undefined };
  const signature = await signProfile(profileToSign);
  const signedProfile = { ...profileToSign, signature };
  const base = `${DEEP_LINK_SCHEME}://network-profile`;
  const params = new URLSearchParams();
  params.set('data', btoa(JSON.stringify(signedProfile)));
  return `${base}?${params.toString()}`;
}

/** Parse a network profile from a deep link. */
export async function parseNetworkProfileLink(url: string): Promise<NetworkProfile | null> {
  try {
    const parsed = new URL(url);
    if (parsed.hostname !== 'network-profile') return null;
    const data = parsed.searchParams.get('data');
    if (!data) return null;
    const profile = JSON.parse(atob(data)) as NetworkProfile;
    if (profile.version !== 1) return null;
    if (!profile.signature) return null;
    const valid = await verifyProfileSignature(profile, profile.signature);
    if (!valid) return null;
    return profile;
  } catch {
    return null;
  }
}

/**
 * Server-side TTL for a presence heartbeat, matching the relay's sweep window.
 * Values mirror `server.js` (`presence.ttlMs`): short 45 s, normal 2 min,
 * long 5 min. A shorter TTL means the relay forgets you sooner after the last
 * heartbeat; a longer one means fewer re-announcements but a bigger window.
 */
export function presenceTtlMs(ttl: PresenceTtl): number {
  switch (ttl) {
    case 'short':
      return 45_000;
    case 'long':
      return 5 * 60_000;
    default:
      return 2 * 60_000;
  }
}

export async function readBatteryStatus(): Promise<BatteryStatus> {
  const unknown: BatteryStatus = { level: null, charging: true };
  try {
    const navigatorWithBattery = navigator as Navigator & {
      getBattery?: () => Promise<{ level: number; charging: boolean }>;
    };
    const battery = await navigatorWithBattery.getBattery?.();
    if (!battery) return unknown;
    return {
      level: Number.isFinite(battery.level) ? battery.level : null,
      charging: Boolean(battery.charging),
    };
  } catch {
    return unknown;
  }
}

/** Padding and send-time jitter are cheap, so they follow the pref directly. */
export function shouldPadPayload(prefs: PrivacyPrefs): boolean {
  return prefs.metadataMinimization;
}

/** Cover traffic is skipped on a low, unplugged battery. */
export function shouldEmitCoverTraffic(
  prefs: PrivacyPrefs,
  battery: BatteryStatus = { level: null, charging: true },
): boolean {
  if (!prefs.metadataMinimization) return false;
  if (battery.charging) return true;
  if (battery.level === null) return true;
  return battery.level >= COVER_TRAFFIC_MIN_LEVEL;
}

/**
 * Cover-traffic cadence: slower when unplugged so the radio wakes less often.
 * Returns milliseconds between cover payloads.
 */
export function coverTrafficIntervalMs(
  prefs: PrivacyPrefs,
  battery: BatteryStatus = { level: null, charging: true },
): number | null {
  if (!shouldEmitCoverTraffic(prefs, battery)) return null;
  const base = 60_000;
  return battery.charging ? base : base * 2;
}

/** ──────────────────────────────────────────────────────────────────────
 * Multi-relay helpers (stage 6.3)
 * ────────────────────────────────────────────────────────────────────── */

/** Select primary/secondary relays for a contact seed. Returns null when no relays configured. */
export function selectContactRelays(
  prefs: PrivacyPrefs,
  contactSeed: string,
): { primary: RelayEndpoint; secondary?: RelayEndpoint } | null {
  if (prefs.relayEndpoints.length === 0) return null;
  return selectRelaysForContact(prefs.relayEndpoints, contactSeed);
}

/** Whether a queue created at `createdAt` should be rotated to another relay. */
export function queueNeedsRotation(
  prefs: PrivacyPrefs,
  createdAt: number,
  now: number = Date.now(),
): boolean {
  return shouldRotateQueue(createdAt, now);
}

/** Get the next relay in rotation after `current`. */
export function rotateToNextRelay(
  prefs: PrivacyPrefs,
  current: RelayEndpoint,
): RelayEndpoint | null {
  if (prefs.relayEndpoints.length <= 1) return null;
  return nextRelay(current, prefs.relayEndpoints);
}

/** ──────────────────────────────────────────────────────────────────────
 * Tor helpers (stage 6.4)
 * ────────────────────────────────────────────────────────────────────── */

/** Validate that a string is a .onion URL. */
export function isValidTorEndpoint(url: string): boolean {
  return isOnionUrl(url);
}

/** Probe the local Tor SOCKS listener. Returns the check result. */
export async function probeTor(
  socksPort: number,
): Promise<TorCheckResult> {
  return checkTorRunning({ socksPort });
}

/** Export all privacy preferences as JSON string. */
export function exportPrivacyPrefs(): string {
  const prefs = loadPrivacyPrefs();
  return JSON.stringify(prefs, null, 2);
}

/** Import privacy preferences from JSON string. */
export function importPrivacyPrefs(json: string): boolean {
  try {
    const parsed = JSON.parse(json) as Partial<PrivacyPrefs>;
    // Validate required fields
    const required: (keyof PrivacyPrefs)[] = [
      'metadataMinimization', 'presenceSharing', 'presenceHashing', 'presenceTtl',
      'webrtcRelayOnly', 'relayEndpoints', 'turnServers', 'torEnabled', 'torSocksPort',
      'analyticsConsent', 'crashReports'
    ];
    for (const key of required) {
      if (!(key in parsed)) {
        console.error(`Missing required privacy field: ${key}`);
        return false;
      }
    }
    savePrivacyPrefs(parsed as PrivacyPrefs);
    return true;
  } catch (error) {
    console.error('Failed to import privacy preferences:', error);
    return false;
  }
}

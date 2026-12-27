import { addPluginListener, invoke } from "@tauri-apps/api/core";

export interface OfflineMeshPermissions {
  scan: boolean;
  advertise: boolean;
  connect: boolean;
  legacyLocation: boolean;
}

export interface OfflineMeshCapabilities {
  platform: "android";
  apiLevel: number;
  bleSupported: boolean;
  bluetoothEnabled: boolean;
  bleScannerAvailable: boolean;
  bleAdvertiserAvailable: boolean;
  wifiDirectSupported: boolean;
  wifiAwareSupported: boolean;
  wifiAwareAvailable: boolean;
  backgroundScanningSupported: false;
  screenAwakeRequired: true;
  stableIdentityAdvertised: false;
  sessionActive: boolean;
  permissions: OfflineMeshPermissions;
}

export interface OfflineMeshSessionStatus {
  active: boolean;
  status: string;
  sessionId: string | null;
}

export interface OfflineMeshPeer {
  /** Session-scoped opaque handle; not a fingerprint or Bluetooth address. */
  peerId: string;
  seenAtMs: number;
}

export interface OfflineMeshSessionError {
  code: string;
  platformCode: number;
}

export function getOfflineMeshCapabilities(): Promise<OfflineMeshCapabilities> {
  return invoke<OfflineMeshCapabilities>("plugin:offline-mesh|getCapabilities");
}

export function checkOfflineMeshPermissions(): Promise<Record<string, string>> {
  return invoke<Record<string, string>>("plugin:offline-mesh|checkPermissions");
}

/**
 * Android 12+ uses the nearby Bluetooth permission group. Android 6–11
 * requires the legacy location permission for BLE scans; Nova does not read
 * coordinates or derive location from scan results.
 */
export function requestOfflineMeshPermissions(apiLevel: number): Promise<Record<string, string>> {
  return invoke<Record<string, string>>("plugin:offline-mesh|requestPermissions", {
    permissions: apiLevel >= 31 ? ["bluetooth"] : ["legacyLocation"],
  });
}

export function startOfflineMeshDiscovery(): Promise<OfflineMeshSessionStatus> {
  return invoke<OfflineMeshSessionStatus>("plugin:offline-mesh|startNearby");
}

export function stopOfflineMeshDiscovery(): Promise<OfflineMeshSessionStatus> {
  return invoke<OfflineMeshSessionStatus>("plugin:offline-mesh|stopNearby");
}

export function onOfflineMeshPeerDiscovered(
  callback: (peer: OfflineMeshPeer) => void,
) {
  return addPluginListener<OfflineMeshPeer>("offline-mesh", "peer-discovered", callback);
}

export function onOfflineMeshSessionState(
  callback: (state: OfflineMeshSessionStatus) => void,
) {
  return addPluginListener<OfflineMeshSessionStatus>("offline-mesh", "session-state", callback);
}

export function onOfflineMeshSessionError(
  callback: (error: OfflineMeshSessionError) => void,
) {
  return addPluginListener<OfflineMeshSessionError>("offline-mesh", "session-error", callback);
}

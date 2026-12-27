/**
 * Read-only native feature detection for the planned Offline Neighbourhood Mesh.
 *
 * The probe never starts BLE discovery/advertising and never asks Android for
 * permissions. Permission prompts belong to a later explicit user action.
 */

export interface OfflineMeshPermissionProbe {
  name: string;
  granted: boolean;
}

export interface OfflineMeshRadioProbe {
  hardwareSupported: boolean;
  serviceAvailable: boolean;
  enabled: boolean | null;
  permissionsGranted: boolean;
  requiredPermissions: OfflineMeshPermissionProbe[];
}

export interface OfflineMeshCapabilities {
  platform: string;
  apiLevel: number | null;
  bluetoothLe: OfflineMeshRadioProbe;
  wifiDirect: OfflineMeshRadioProbe;
  wifiAware: OfflineMeshRadioProbe;
  scanningStarted: false;
  advertisingStarted: false;
  probeOnly: true;
  note: string;
}

function unavailable(platform: string): OfflineMeshCapabilities {
  const radio: OfflineMeshRadioProbe = {
    hardwareSupported: false,
    serviceAvailable: false,
    enabled: null,
    permissionsGranted: false,
    requiredPermissions: [],
  };
  return {
    platform,
    apiLevel: null,
    bluetoothLe: { ...radio },
    wifiDirect: { ...radio },
    wifiAware: { ...radio },
    scanningStarted: false,
    advertisingStarted: false,
    probeOnly: true,
    note: 'Native radio discovery is not implemented on this platform yet.',
  };
}

/** Fetch Android radio feature support without activating any radio. */
export async function getOfflineMeshCapabilities(): Promise<OfflineMeshCapabilities> {
  if (typeof window === 'undefined' || !('__TAURI_INTERNALS__' in window)) {
    return unavailable('web');
  }

  const { invoke } = await import('@tauri-apps/api/core');
  return invoke<OfflineMeshCapabilities>('offline_mesh_capabilities');
}

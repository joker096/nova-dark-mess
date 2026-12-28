import { afterEach, describe, expect, it, vi } from 'vitest';
import type { OfflineMeshCapabilities } from './offlineMeshCapabilities';

const invokeMock = vi.hoisted(() => vi.fn());

vi.mock('@tauri-apps/api/core', () => ({
  invoke: invokeMock,
}));

import { getOfflineMeshCapabilities } from './offlineMeshCapabilities';

afterEach(() => {
  vi.unstubAllGlobals();
  invokeMock.mockReset();
});

describe('getOfflineMeshCapabilities', () => {
  it('returns a non-radio web result outside the Tauri shell', async () => {
    vi.stubGlobal('window', {});
    const result = await getOfflineMeshCapabilities();

    expect(result.platform).toBe('web');
    expect(result.probeOnly).toBe(true);
    expect(result.scanningStarted).toBe(false);
    expect(result.advertisingStarted).toBe(false);
    expect(invokeMock).not.toHaveBeenCalled();
  });

  it('calls the read-only native capability command inside Tauri', async () => {
    const sample: OfflineMeshCapabilities = {
      platform: 'android',
      apiLevel: 35,
      bluetoothLe: {
        hardwareSupported: true,
        serviceAvailable: true,
        enabled: false,
        permissionsGranted: false,
        requiredPermissions: [
          { name: 'android.permission.BLUETOOTH_SCAN', granted: false },
        ],
      },
      wifiDirect: {
        hardwareSupported: true,
        serviceAvailable: true,
        enabled: null,
        permissionsGranted: true,
        requiredPermissions: [],
      },
      wifiAware: {
        hardwareSupported: false,
        serviceAvailable: false,
        enabled: null,
        permissionsGranted: true,
        requiredPermissions: [],
      },
      scanningStarted: false,
      advertisingStarted: false,
      probeOnly: true,
      note: 'Read-only capability check.',
    };
    vi.stubGlobal('window', { __TAURI_INTERNALS__: {} });
    invokeMock.mockResolvedValue(sample);

    await expect(getOfflineMeshCapabilities()).resolves.toEqual(sample);
    expect(invokeMock).toHaveBeenCalledOnce();
    expect(invokeMock).toHaveBeenCalledWith('offline_mesh_capabilities');
  });
});

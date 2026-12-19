import { afterEach, describe, expect, it, vi } from 'vitest';

describe('adClient free-launch network gate', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    vi.resetModules();
  });

  it('does not request paid ads, impressions, or statistics when the gate is off', async () => {
    vi.stubEnv('VITE_AD_SERVER_ENABLED', 'false');
    // A configured URL must not bypass the explicit release gate.
    vi.stubEnv('VITE_AD_SERVER_URL', 'https://ads.example.test');
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);

    const { fetchAd, recordImpression, fetchAdStats } = await import('./adClient');

    await expect(fetchAd('public-channel')).resolves.toBeNull();
    await expect(recordImpression('campaign-1', 'creative-1', 'public-channel')).resolves.toBeUndefined();
    await expect(fetchAdStats('public-channel')).resolves.toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('keeps remote ad access off when no ad-server URL is configured', async () => {
    vi.stubEnv('VITE_AD_SERVER_ENABLED', 'true');
    vi.stubEnv('VITE_AD_SERVER_URL', '');
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);

    const { fetchAd, recordImpression, fetchAdStats } = await import('./adClient');

    await expect(fetchAd('public-channel-no-url')).resolves.toBeNull();
    await recordImpression('campaign-1', 'creative-1', 'public-channel-no-url');
    await expect(fetchAdStats('public-channel-no-url')).resolves.toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

import { describe, expect, it } from 'vitest';
import { corsOriginsFromEnv } from '../../server/corsOrigins.js';

const APP_ORIGIN = 'https://app.130.49.175.224.nip.io';

describe('corsOriginsFromEnv', () => {
  it('always keeps the canonical browser app origin when an explicit allowlist is supplied', () => {
    const origins = corsOriginsFromEnv(
      'tauri://localhost,http://tauri.localhost,https://tauri.localhost',
    );

    expect(origins.has(APP_ORIGIN)).toBe(true);
    expect(origins.has('tauri://localhost')).toBe(true);
    expect(origins.has('https://unrelated.example')).toBe(false);
  });

  it('filters the retired apex and all retired subdomains from operator configuration', () => {
    const origins = corsOriginsFromEnv(
      'https://mess.cvr.name,https://widget.mess.cvr.name,https://safe.example',
    );

    expect(origins.has(APP_ORIGIN)).toBe(true);
    expect(origins.has('https://mess.cvr.name')).toBe(false);
    expect(origins.has('https://widget.mess.cvr.name')).toBe(false);
    expect(origins.has('https://safe.example')).toBe(true);
  });

  it('uses a safe explicit default list when no override is configured', () => {
    const origins = corsOriginsFromEnv(undefined);

    expect(origins.has(APP_ORIGIN)).toBe(true);
    expect(origins.has('tauri://localhost')).toBe(true);
    expect(origins.has('http://localhost:3000')).toBe(true);
  });
});

import { describe, expect, it } from 'vitest';
import { corsOriginsFromEnv } from './corsOrigins.js';

describe('server CORS origins', () => {
  it('always keeps the deployed app shell origin when an explicit list is configured', () => {
    const origins = corsOriginsFromEnv('tauri://localhost,https://tauri.localhost');
    expect(origins.has('https://app.130.49.175.224.nip.io')).toBe(true);
    expect(origins.has('tauri://localhost')).toBe(true);
    expect(origins.has('https://tauri.localhost')).toBe(true);
  });

  it('keeps the default Tauri and local development origins', () => {
    const origins = corsOriginsFromEnv('');
    expect(origins.has('https://app.130.49.175.224.nip.io')).toBe(true);
    expect(origins.has('tauri://localhost')).toBe(true);
    expect(origins.has('http://localhost:3000')).toBe(true);
  });

  it('never permits the retired public host or its subdomains for API CORS', () => {
    const origins = corsOriginsFromEnv(
      'https://mess.cvr.name,https://relay-b.mess.cvr.name,https://custom.example',
    );
    expect(origins.has('https://mess.cvr.name')).toBe(false);
    expect(origins.has('https://relay-b.mess.cvr.name')).toBe(false);
    expect(origins.has('https://custom.example')).toBe(true);
    expect(origins.has('https://app.130.49.175.224.nip.io')).toBe(true);
  });

  it('normalizes trailing slashes and removes duplicates', () => {
    const origins = corsOriginsFromEnv(
      'https://custom.example/,https://custom.example,https://app.130.49.175.224.nip.io/',
    );
    expect([...origins].filter((origin) => origin === 'https://custom.example')).toHaveLength(1);
    expect([...origins].filter((origin) => origin === 'https://app.130.49.175.224.nip.io')).toHaveLength(1);
  });
});

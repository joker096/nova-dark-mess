import { describe, expect, it } from 'vitest';
import { DEFAULT_PUBLIC_APP_URL, resolvePublicAppHostname, resolvePublicAppUrl } from './publicAppUrl';

describe('public app URL policy', () => {
  it('uses the current app origin when no value is configured', () => {
    expect(resolvePublicAppUrl()).toBe(DEFAULT_PUBLIC_APP_URL);
    expect(resolvePublicAppUrl('')).toBe(DEFAULT_PUBLIC_APP_URL);
  });

  it('keeps the public apex for legal pages but rejects relay subdomains', () => {
    expect(resolvePublicAppUrl('https://mess.cvr.name')).toBe('https://mess.cvr.name');
    expect(resolvePublicAppUrl('https://widget.mess.cvr.name/mini-apps/echo/')).toBe(DEFAULT_PUBLIC_APP_URL);
  });

  it('normalizes a configured HTTPS URL to its origin', () => {
    expect(resolvePublicAppUrl('https://app.example.com/legal/privacy.html?from=app')).toBe('https://app.example.com');
    expect(resolvePublicAppHostname('https://app.example.com/path')).toBe('app.example.com');
  });

  it('allows HTTP only for loopback development origins', () => {
    expect(resolvePublicAppUrl('http://localhost:5173')).toBe('http://localhost:5173');
    expect(resolvePublicAppUrl('http://127.0.0.1:3000/path')).toBe('http://127.0.0.1:3000');
    expect(resolvePublicAppUrl('http://public.example.com')).toBe(DEFAULT_PUBLIC_APP_URL);
  });

  it('falls back from malformed or unsupported values', () => {
    expect(resolvePublicAppUrl('not a URL')).toBe(DEFAULT_PUBLIC_APP_URL);
    expect(resolvePublicAppUrl('javascript:alert(1)')).toBe(DEFAULT_PUBLIC_APP_URL);
  });
});

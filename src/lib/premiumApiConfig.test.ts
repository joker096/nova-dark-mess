import { describe, expect, it } from 'vitest';
import { apiBasesFromConfig } from './premiumApiConfig';

describe('apiBasesFromConfig', () => {
  it('keeps primary first, deduplicates fallbacks and normalizes trailing slashes', () => {
    expect(apiBasesFromConfig(
      'https://api.example/',
      'https://backup.example, https://api.example/',
    )).toEqual([
      'https://api.example',
      'https://backup.example',
    ]);
  });

  it('rejects the retired domain and all its subdomains', () => {
    expect(apiBasesFromConfig(
      'https://mess.cvr.name',
      'https://relay-b.mess.cvr.name, https://backup.example',
    )).toEqual(['https://backup.example']);
  });

  it('rejects the static app shell host as an API base', () => {
    expect(apiBasesFromConfig(
      'https://app.130.49.175.224.nip.io',
      'https://p01--profound-hill--97yk4ph4sg85.code.run',
    )).toEqual(['https://p01--profound-hill--97yk4ph4sg85.code.run']);
  });

  it('rejects credentials, paths, query strings and unsupported protocols', () => {
    expect(apiBasesFromConfig(
      'https://user:pass@api.example',
      'https://api.example/api, https://api.example?x=1, ftp://api.example, https://good.example',
    )).toEqual(['https://good.example']);
  });

  it('returns an empty list when there is no valid API endpoint', () => {
    expect(apiBasesFromConfig('', 'wss://api.example, https://mess.cvr.name')).toEqual([]);
  });
});

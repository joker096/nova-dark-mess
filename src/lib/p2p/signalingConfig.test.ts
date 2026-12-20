import { describe, expect, it } from 'vitest';
import { signalingUrlsFromConfig } from './signalingConfig';

describe('signalingUrlsFromConfig', () => {
  it('keeps the primary first and deduplicates independent fallbacks', () => {
    expect(signalingUrlsFromConfig(
      'https://primary.example/api/signaling',
      'wss://backup.example/api/signaling, wss://primary.example/api/signaling',
      'https://ignored.example',
    )).toEqual([
      'wss://primary.example/api/signaling',
      'wss://backup.example/api/signaling',
    ]);
  });

  it('derives a secure signaling endpoint from the relay when primary is empty', () => {
    expect(signalingUrlsFromConfig('', 'wss://backup.example/api/signaling', 'https://relay.example'))
      .toEqual([
        'wss://relay.example/api/signaling',
        'wss://backup.example/api/signaling',
      ]);
  });

  it('rejects retired relay hosts in explicit and derived signaling URLs', () => {
    expect(signalingUrlsFromConfig(
      'wss://mess.cvr.name/api/signaling',
      'wss://backup.example/api/signaling, wss://relay-b.mess.cvr.name/api/signaling',
      '',
    )).toEqual(['wss://backup.example/api/signaling']);
    expect(signalingUrlsFromConfig('', '', 'https://mess.cvr.name')).toEqual([]);
  });

  it('derives the primary from the healthy relay when the explicit primary is retired', () => {
    expect(signalingUrlsFromConfig(
      'wss://mess.cvr.name/api/signaling',
      '',
      'https://130.49.175.224.nip.io',
    )).toEqual(['wss://130.49.175.224.nip.io/api/signaling']);
  });

  it('rejects credentials, unsupported protocols and non-signaling paths', () => {
    expect(signalingUrlsFromConfig(
      'https://user:pass@primary.example/api/signaling',
      'ftp://bad.example/api/signaling, wss://good.example/other',
      '',
    )).toEqual([]);
  });
});

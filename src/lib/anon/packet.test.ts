import { describe, it, expect } from 'vitest';
import { ANON_PACKET_PROFILES } from './types';
import { decodeFixedPacket, encodeFixedPacket, profileSize } from './packet';

describe('anon packet framing', () => {
  it('round-trips a payload', () => {
    const payload = new TextEncoder().encode('hello anonymous world');
    const packet = encodeFixedPacket(payload, 'standard');
    expect(packet.length).toBe(ANON_PACKET_PROFILES.standard);
    const decoded = decodeFixedPacket(packet, 'standard');
    expect(new TextDecoder().decode(decoded)).toBe('hello anonymous world');
  });

  it('pads to the exact profile size', () => {
    const packet = encodeFixedPacket(new Uint8Array([1, 2, 3]), 'small');
    expect(packet.length).toBe(profileSize('small'));
  });

  it('rejects oversized payloads', () => {
    const tooBig = new Uint8Array(profileSize('small'));
    expect(() => encodeFixedPacket(tooBig, 'small')).toThrow();
  });

  it('rejects invalid packet lengths', () => {
    const broken = new Uint8Array(10);
    expect(() => decodeFixedPacket(broken, 'small')).toThrow();
  });

  it('all standard packets have identical length', () => {
    const a = encodeFixedPacket(new TextEncoder().encode('a'), 'standard');
    const b = encodeFixedPacket(new TextEncoder().encode('a much longer message that still fits'), 'standard');
    expect(a.length).toBe(b.length);
  });
});

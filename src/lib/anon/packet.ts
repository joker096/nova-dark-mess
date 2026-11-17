import { ANON_PACKET_PROFILES, type PacketProfile } from './types';

export function profileSize(profile: PacketProfile): number {
  return ANON_PACKET_PROFILES[profile];
}

export function encodeFixedPacket(plaintext: Uint8Array, profile: PacketProfile): Uint8Array {
  const size = profileSize(profile);
  if (plaintext.length + 4 > size) {
    throw new Error(`Payload too large for ${profile} profile`);
  }
  const out = new Uint8Array(size);
  const view = new DataView(out.buffer);
  view.setUint32(0, plaintext.length, false);
  out.set(plaintext, 4);
  crypto.getRandomValues(out.subarray(4 + plaintext.length));
  return out;
}

export function decodeFixedPacket(packet: Uint8Array, profile?: PacketProfile): Uint8Array {
  if (profile) {
    const expected = profileSize(profile);
    if (packet.length !== expected) throw new Error('Unexpected packet length');
  }
  if (packet.length < 4) throw new Error('Packet too short');
  const view = new DataView(packet.buffer, packet.byteOffset, packet.byteLength);
  const length = view.getUint32(0, false);
  if (length > packet.length - 4) throw new Error('Invalid packet length');
  return packet.slice(4, 4 + length);
}

export function uint8ToBase64(bytes: Uint8Array): string {
  return btoa(String.fromCharCode(...bytes));
}

export function base64ToUint8(value: string): Uint8Array {
  const binary = atob(value);
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) out[i] = binary.charCodeAt(i);
  return out;
}

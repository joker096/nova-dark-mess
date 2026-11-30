import type { CollectibleGiftSeries, CollectibleGift, SignedSeriesPayload, SignedGiftPayload } from './collectibleGifts';
import { ed25519 } from '@noble/curves/ed25519.js';
import { bufferToBase64, base64ToBuffer } from './crypto/aes';

const API_BASE = '/api/collectible';

/** Fetch all collectible series from server */
export async function fetchCollectibleSeries(): Promise<CollectibleGiftSeries[]> {
  const res = await fetch(`${API_BASE}/series`);
  const data = await res.json();
  if (!data.ok) throw new Error(data.error || 'Failed to fetch series');
  return data.series;
}

/** Fetch a specific series from server */
export async function fetchCollectibleSeriesById(seriesId: string): Promise<CollectibleGiftSeries> {
  const res = await fetch(`${API_BASE}/series/${seriesId}`);
  const data = await res.json();
  if (!data.ok) throw new Error(data.error || 'Failed to fetch series');
  return data.series;
}

/** Fetch gifts for a series from server */
export async function fetchCollectibleGifts(seriesId: string): Promise<CollectibleGift[]> {
  const res = await fetch(`${API_BASE}/series/${seriesId}/gifts`);
  const data = await res.json();
  if (!data.ok) throw new Error(data.error || 'Failed to fetch gifts');
  return data.gifts;
}

/** Create a new series on server (admin only) */
export async function createCollectibleSeriesOnServer(
  series: CollectibleGiftSeries,
  adminToken: string
): Promise<CollectibleGiftSeries> {
  const res = await fetch(`${API_BASE}/series`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Admin-Token': adminToken,
    },
    body: JSON.stringify(series),
  });
  const data = await res.json();
  if (!data.ok) throw new Error(data.error || 'Failed to create series');
  return data.series;
}

/** Add gifts to a series on server (admin only) */
export async function addCollectibleGiftsToServer(
  seriesId: string,
  gifts: CollectibleGift[],
  adminToken: string
): Promise<{ added: number; total: number }> {
  const res = await fetch(`${API_BASE}/series/${seriesId}/gifts`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Admin-Token': adminToken,
    },
    body: JSON.stringify({ gifts }),
  });
  const data = await res.json();
  if (!data.ok) throw new Error(data.error || 'Failed to add gifts');
  return data;
}

/** Claim a gift on server */
export async function claimCollectibleGiftOnServer(
  seriesId: string,
  code: string,
  device: string
): Promise<CollectibleGift> {
  const res = await fetch(`${API_BASE}/claim`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ seriesId, code, device }),
  });
  const data = await res.json();
  if (!data.ok) throw new Error(data.error || 'Failed to claim gift');
  return data.gift;
}

/** Transfer a gift to another user (gift owner can transfer) */
export async function transferCollectibleGiftOnServer(
  seriesId: string,
  giftId: string,
  fromDevice: string,
  toDevice: string
): Promise<{ newOwner: string }> {
  const res = await fetch(`${API_BASE}/transfer`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ seriesId, giftId, fromDevice, toDevice }),
  });
  const data = await res.json();
  if (!data.ok) throw new Error(data.error || 'Failed to transfer gift');
  return data;
}

/** Sign a series payload with Ed25519 private key */
export async function signSeriesPayload(
  payload: SignedSeriesPayload,
  privateKeyB64: string
): Promise<string> {
  const message = new TextEncoder().encode(JSON.stringify(payload));
  const privateKey = base64ToBuffer(privateKeyB64);
  return bufferToBase64(ed25519.sign(message, privateKey));
}

/** Sign a gift payload with Ed25519 private key */
export async function signGiftPayload(
  payload: SignedGiftPayload,
  privateKeyB64: string
): Promise<string> {
  const message = new TextEncoder().encode(JSON.stringify(payload));
  const privateKey = base64ToBuffer(privateKeyB64);
  return bufferToBase64(ed25519.sign(message, privateKey));
}

/** Verify a series signature */
export async function verifySeriesSignature(
  payload: SignedSeriesPayload,
  publicKeyB64: string,
  signatureB64: string
): Promise<boolean> {
  try {
    const message = new TextEncoder().encode(JSON.stringify(payload));
    const publicKey = base64ToBuffer(publicKeyB64);
    const signature = base64ToBuffer(signatureB64);
    return ed25519.verify(signature, message, publicKey);
  } catch {
    return false;
  }
}

/** Verify a gift signature */
export async function verifyGiftSignature(
  payload: SignedGiftPayload,
  publicKeyB64: string,
  signatureB64: string
): Promise<boolean> {
  try {
    const message = new TextEncoder().encode(JSON.stringify(payload));
    const publicKey = base64ToBuffer(publicKeyB64);
    const signature = base64ToBuffer(signatureB64);
    return ed25519.verify(signature, message, publicKey);
  } catch {
    return false;
  }
}

/** Generate Ed25519 key pair for series creation */
export async function generateSeriesKeyPair(): Promise<{ privateKey: string; publicKey: string }> {
  const privateKey = ed25519.utils.randomSecretKey();
  const publicKey = ed25519.getPublicKey(privateKey);
  return {
    privateKey: bufferToBase64(privateKey),
    publicKey: bufferToBase64(publicKey),
  };
}
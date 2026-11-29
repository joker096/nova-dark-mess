/**
 * Channel post encryption — stage 0 of `docs/paid-channel-key-delivery.md`.
 *
 * Posts of channels the user owns are stored as `enc` + `sig` records: the
 * payload (title, text, media, poll, sticker, comments) is AES-256-GCM
 * ciphertext, the record is signed with a channel key derived from the user's
 * identity. Plaintext never reaches disk; it lives only in the in-memory
 * social state.
 *
 * Deviation from the design document, recorded on purpose: `K_e` is derived
 * from the identity seed instead of being random, because stage 0 has no
 * envelope delivery yet. A device that can restore the mnemonic must be able to
 * read its own channel after reload. Stage 1 replaces `deriveChannelEpochKey`
 * with a random `K_e` received in an envelope; post sealing already takes the
 * epoch key as an argument, so the call sites do not change.
 */
import { ed25519 } from '@noble/curves/ed25519.js';
import { hkdf } from '@noble/hashes/hkdf.js';
import { sha256 } from '@noble/hashes/sha2.js';
import type { ChannelPost } from '../../types/messenger';
import { base64ToBuffer, bufferToBase64 } from '../crypto/aes';
import { identityPrivateKeys, type UserIdentity } from '../crypto/identity';

export const CHANNEL_POST_VERSION = 'nova-channel-post-v1';
export const INITIAL_CHANNEL_EPOCH = 1;

const SIGNING_SALT = 'nova-channel';
const EPOCH_SALT_PREFIX = 'nova-channel-epoch';
const IV_BYTES = 12;

const encoder = new TextEncoder();
const decoder = new TextDecoder();

export interface ChannelPostCiphertext {
  /** Base64 AES-GCM nonce (12 bytes). */
  iv: string;
  /** Base64 ciphertext with the GCM tag appended. */
  ct: string;
}

export interface SealedChannelPost extends ChannelPost {
  enc: ChannelPostCiphertext;
  /** Key epoch the post was sealed with. */
  e: number;
  /** Base64 Ed25519 signature over the post signing payload. */
  sig: string;
  /** Base64 channel signing public key, derived from the owner identity. */
  signingPub: string;
}

export interface ChannelSigningKey {
  secretKey: Uint8Array;
  publicKey: string;
}

/** An identity that can derive channel keys (tests mock a bare fingerprint). */
export function canSealChannelPosts(identity: unknown): identity is UserIdentity {
  const candidate = identity as Partial<UserIdentity> | null | undefined;
  return (
    !!candidate &&
    typeof candidate.privateKeyRaw === 'string' &&
    candidate.privateKeyRaw.length > 0 &&
    typeof candidate.fingerprint === 'string'
  );
}

export function isSealedChannelPost(post: ChannelPost): post is SealedChannelPost {
  const candidate = post as Partial<SealedChannelPost>;
  return (
    !!candidate.enc &&
    typeof candidate.enc.iv === 'string' &&
    typeof candidate.enc.ct === 'string' &&
    typeof candidate.e === 'number' &&
    typeof candidate.sig === 'string' &&
    typeof candidate.signingPub === 'string'
  );
}

/**
 * Channel signing key: HKDF(identity Ed25519 seed, salt="nova-channel",
 * info=channelId). Deterministic so a restored mnemonic can keep signing.
 */
export function deriveChannelSigningKey(
  identity: UserIdentity,
  channelId: string,
): ChannelSigningKey {
  const { ed25519Secret } = identityPrivateKeys(identity);
  const seed = hkdf(
    sha256,
    ed25519Secret,
    encoder.encode(SIGNING_SALT),
    encoder.encode(channelId),
    32,
  );
  return {
    secretKey: seed,
    publicKey: bufferToBase64(ed25519.getPublicKey(seed)),
  };
}

/**
 * Epoch key `K_e`. Stage-0 stand-in for the random key delivered by envelopes
 * in stage 1 (see the file header).
 */
export function deriveChannelEpochKey(
  identity: UserIdentity,
  channelId: string,
  epoch: number,
): Uint8Array {
  const { ed25519Secret } = identityPrivateKeys(identity);
  return hkdf(
    sha256,
    ed25519Secret,
    encoder.encode(`${EPOCH_SALT_PREFIX}|${epoch}`),
    encoder.encode(channelId),
    32,
  );
}

function derivePostKey(
  epochKey: Uint8Array,
  channelId: string,
  epoch: number,
  postId: string,
): Uint8Array {
  return hkdf(
    sha256,
    epochKey,
    encoder.encode(`${channelId}|${epoch}`),
    encoder.encode(`${CHANNEL_POST_VERSION}|${postId}`),
    32,
  );
}

function postAdditionalData(
  channelId: string,
  epoch: number,
  postId: string,
  createdAt: number,
): Uint8Array {
  return encoder.encode(
    `${CHANNEL_POST_VERSION}|${channelId}|${epoch}|${postId}|${createdAt}`,
  );
}

function postSigningPayload(
  channelId: string,
  epoch: number,
  postId: string,
  createdAt: number,
  enc: ChannelPostCiphertext,
): Uint8Array {
  return encoder.encode(
    [
      CHANNEL_POST_VERSION,
      channelId,
      String(epoch),
      postId,
      String(createdAt),
      enc.iv,
      enc.ct,
    ].join('|'),
  );
}

type SealedPayload = Pick<
  ChannelPost,
  | 'title'
  | 'text'
  | 'image'
  | 'images'
  | 'imageBadge'
  | 'video'
  | 'videoThumbnail'
  | 'videoDuration'
  | 'poll'
  | 'sticker'
  | 'comments'
>;

function payloadOf(post: ChannelPost): SealedPayload {
  const payload: SealedPayload = { title: post.title, text: post.text };
  if (post.image !== undefined) payload.image = post.image;
  if (post.images !== undefined) payload.images = post.images;
  if (post.imageBadge !== undefined) payload.imageBadge = post.imageBadge;
  if (post.video !== undefined) payload.video = post.video;
  if (post.videoThumbnail !== undefined) payload.videoThumbnail = post.videoThumbnail;
  if (post.videoDuration !== undefined) payload.videoDuration = post.videoDuration;
  if (post.poll !== undefined) payload.poll = post.poll;
  if (post.sticker !== undefined) payload.sticker = post.sticker;
  if (post.comments !== undefined) payload.comments = post.comments;
  return payload;
}

async function aesGcmEncrypt(
  keyBytes: Uint8Array,
  iv: Uint8Array,
  plaintext: Uint8Array,
  additionalData: Uint8Array,
): Promise<Uint8Array> {
  const key = await crypto.subtle.importKey(
    'raw',
    keyBytes as BufferSource,
    { name: 'AES-GCM' },
    false,
    ['encrypt'],
  );
  const ciphertext = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv: iv as BufferSource, additionalData: additionalData as BufferSource },
    key,
    plaintext as BufferSource,
  );
  return new Uint8Array(ciphertext);
}

async function aesGcmDecrypt(
  keyBytes: Uint8Array,
  iv: Uint8Array,
  ciphertext: Uint8Array,
  additionalData: Uint8Array,
): Promise<Uint8Array> {
  const key = await crypto.subtle.importKey(
    'raw',
    keyBytes as BufferSource,
    { name: 'AES-GCM' },
    false,
    ['decrypt'],
  );
  const plaintext = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: iv as BufferSource, additionalData: additionalData as BufferSource },
    key,
    ciphertext as BufferSource,
  );
  return new Uint8Array(plaintext);
}

/**
 * Replaces the payload of a channel post with `enc` + `sig` and keeps only
 * open metadata (ids, timestamps, counters, reactions, pin state). The
 * returned record is what may be written to localStorage.
 */
export async function sealChannelPost(
  identity: UserIdentity,
  channelId: string,
  post: ChannelPost,
  epoch = INITIAL_CHANNEL_EPOCH,
): Promise<SealedChannelPost> {
  const signing = deriveChannelSigningKey(identity, channelId);
  const epochKey = deriveChannelEpochKey(identity, channelId, epoch);
  const postKey = derivePostKey(epochKey, channelId, epoch, post.id);
  const createdAt = post.createdAt ?? 0;
  const iv = crypto.getRandomValues(new Uint8Array(IV_BYTES));
  const ciphertext = await aesGcmEncrypt(
    postKey,
    iv,
    encoder.encode(JSON.stringify(payloadOf(post))),
    postAdditionalData(channelId, epoch, post.id, createdAt),
  );
  const enc: ChannelPostCiphertext = {
    iv: bufferToBase64(iv),
    ct: bufferToBase64(ciphertext),
  };
  const sig = bufferToBase64(
    ed25519.sign(
      postSigningPayload(channelId, epoch, post.id, createdAt, enc),
      signing.secretKey,
    ),
  );

  const {
    title: _title,
    text: _text,
    image: _image,
    images: _images,
    imageBadge: _imageBadge,
    video: _video,
    videoThumbnail: _videoThumbnail,
    videoDuration: _videoDuration,
    poll: _poll,
    sticker: _sticker,
    comments: _comments,
    ...open
  } = post;
  void _title;
  void _text;
  void _image;
  void _images;
  void _imageBadge;
  void _video;
  void _videoThumbnail;
  void _videoDuration;
  void _poll;
  void _sticker;
  void _comments;

  return {
    ...open,
    title: '',
    text: '',
    enc,
    e: epoch,
    sig,
    signingPub: signing.publicKey,
  };
}

/**
 * Verifies the record signature and decrypts the payload. Returns `null` when
 * the record was tampered with, belongs to another identity or cannot be
 * decrypted. Plaintext posts are returned unchanged.
 */
export async function openChannelPost(
  identity: UserIdentity,
  post: ChannelPost,
): Promise<ChannelPost | null> {
  if (!isSealedChannelPost(post)) return post;
  const channelId = post.channelId ?? '';
  if (!channelId) return null;
  const signing = deriveChannelSigningKey(identity, channelId);
  if (post.signingPub !== signing.publicKey) return null;
  return openChannelPostWithEpochKey(
    post,
    deriveChannelEpochKey(identity, channelId, post.e),
  );
}

/**
 * Opens a sealed post with a `K_e` that was received in a key envelope (the
 * subscriber path) instead of derived from the author identity. `signingPub`
 * is pinned by the channel certificate; when omitted the one in the record is
 * used, which is only safe for the author's own device.
 */
export async function openChannelPostWithEpochKey(
  post: ChannelPost,
  epochKey: Uint8Array,
  signingPub: string = post.signingPub ?? '',
): Promise<ChannelPost | null> {
  if (!isSealedChannelPost(post)) return post;
  const channelId = post.channelId ?? '';
  if (!channelId || !signingPub) return null;
  try {
    if (post.signingPub !== signingPub) return null;

    const createdAt = post.createdAt ?? 0;
    const valid = ed25519.verify(
      base64ToBuffer(post.sig) as Uint8Array,
      postSigningPayload(channelId, post.e, post.id, createdAt, post.enc),
      base64ToBuffer(signingPub) as Uint8Array,
    );
    if (!valid) return null;

    const postKey = derivePostKey(epochKey, channelId, post.e, post.id);
    const plaintext = await aesGcmDecrypt(
      postKey,
      base64ToBuffer(post.enc.iv) as Uint8Array,
      base64ToBuffer(post.enc.ct) as Uint8Array,
      postAdditionalData(channelId, post.e, post.id, createdAt),
    );
    const payload = JSON.parse(decoder.decode(plaintext)) as SealedPayload;

    const {
      enc: _enc,
      e: _e,
      sig: _sig,
      signingPub: _signingPub,
      ...open
    } = post;
    void _enc;
    void _e;
    void _sig;
    void _signingPub;

    return { ...open, ...payload };
  } catch {
    return null;
  }
}

/** Opens every sealed post it can; unreadable records stay sealed. */
export async function openChannelPosts(
  posts: ChannelPost[],
  identity: UserIdentity,
): Promise<ChannelPost[]> {
  return Promise.all(
    posts.map(async (post) => (isSealedChannelPost(post) ? (await openChannelPost(identity, post)) ?? post : post)),
  );
}

/**
 * Seals plaintext posts of owned channels before they are written to storage.
 * Posts of channels the user does not own (mock/followed channels) are left as
 * is: their keys arrive with the envelope delivery in stage 1.
 */
export async function sealOwnedChannelPosts(
  posts: ChannelPost[],
  ownedChannelIds: ReadonlySet<string>,
  identity: UserIdentity,
  /** Current epoch per channel; omitted channels start at epoch 1. */
  epochs: ReadonlyMap<string, number> = new Map(),
): Promise<ChannelPost[]> {
  return Promise.all(
    posts.map(async (post) => {
      if (isSealedChannelPost(post)) return post;
      const channelId = post.channelId;
      if (!channelId || !ownedChannelIds.has(channelId)) return post;
      const requested = epochs.get(channelId);
      const epoch =
        typeof requested === 'number' && Number.isInteger(requested) && requested >= 1
          ? requested
          : INITIAL_CHANNEL_EPOCH;
      return sealChannelPost(identity, channelId, post, epoch);
    }),
  );
}

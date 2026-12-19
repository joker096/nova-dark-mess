import {
  OneTimePreKey,
  PreKeyBundle,
  SignedPreKey,
  UserIdentity,
  createOneTimePreKey,
  createPreKeyBundle,
  createSignedPreKey,
  verifyPreKeyBundle,
} from '../crypto/identity';
import {
  RatchetMessagePayload,
  RatchetState,
  createInboundRatchetSession,
  createOutboundRatchetSession,
  ratchetDecryptMessage,
  ratchetEncryptMessage,
} from '../crypto/ratchet';
import { encodePqSecret, generatePqKemKeyPair } from '../crypto/postQuantum';
import { P2PConnectionState, P2PMessengerChannel } from './webrtc';
import { P2PSignalingClient, SignalingMessage } from './signaling';
import { MeshRelay } from './relay';
import { TransportManager } from '../network/TransportManager';
import { withChatLifecycleLock } from '../storage/chatLifecycleLock';

export interface P2PStorage {
  loadPreKeyStore<T>(owner: string): Promise<T | null>;
  savePreKeyStore(owner: string, store: unknown): Promise<void>;
  loadSession<T>(chatId: string): Promise<T | null>;
  saveSession(chatId: string, session: unknown): Promise<void>;
  /** Atomically commits a ratchet advance together with its durable ciphertext outbox. */
  saveSessionAndPendingPayloads?(
    sessionKey: string,
    session: unknown,
    pendingKey: string,
    payloads: RatchetMessagePayload[],
    preKeyStore?: PreKeyStoreState,
  ): Promise<void>;
  loadPendingPayloads?(peerFingerprint: string): Promise<RatchetMessagePayload[] | null>;
  /** True only while the encrypted direct-chat index still contains this peer. */
  isPeerContactActive?(peerFingerprint: string): Promise<boolean>;
  savePendingPayloads?(peerFingerprint: string, payloads: RatchetMessagePayload[]): Promise<void>;
}

export interface PreKeyStoreState {
  signedPreKey: SignedPreKey;
  /** Recently rotated signed prekeys, kept so in-flight sessions can still decrypt. */
  previousSignedPreKeys?: SignedPreKey[];
  oneTimePreKeys: OneTimePreKey[];
  nextPreKeyId: number;
  /** ML-KEM-768 encapsulation key advertised in bundles (base64). */
  pqKemPublicKey?: string;
  /** ML-KEM-768 secret key (prefixed, base64) used to decapsulate handshakes. */
  pqKemSecretKey?: string;
}

type P2PMessageHandlerResult = boolean | void | { afterCommit?: () => void | Promise<void> };

export interface P2PManagerOptions {
  identity: UserIdentity;
  signalingUrl?: string;
  signaling?: P2PSignalingClient;
  storage?: P2PStorage;
  /** True only for an installed gateway bot that is an active member of a group.
   *  This is separate from direct-contact membership and is rechecked under the
   *  shared peer lifecycle lock before each encrypted send. */
  isPeerBotGroupMember?: (fingerprint: string) => boolean | Promise<boolean>;
  relay?: MeshRelay;
  /** Return true when the callback durably committed the message, or defer side effects until the ratchet commit succeeds. */
  onMessage?: (
    fromFingerprint: string,
    plaintext: string,
    updatedSession: RatchetState,
    updatedPreKeyStore?: PreKeyStoreState,
  ) => P2PMessageHandlerResult | Promise<P2PMessageHandlerResult>;
  onPeerStateChange?: (state: P2PConnectionState) => void;
  onError?: (error: Error, peerFingerprint?: string) => void;
  /** Cached prekey bundles older than this are refreshed before re-keying. */
  bundleMaxAgeMs?: number;
  /** Optional multi-backend transport used as fallback when WebRTC/DataChannel
   *  is unavailable or blocked. */
  transportManager?: TransportManager;
  /** ICE servers and privacy policy used by peer data channels. */
  iceServers?: RTCIceServer[];
  icePolicy?: 'direct' | 'relay-only';
  /**
   * Called every time a peer's prekey bundle is registered (first sight or
   * replacement, including a refresh requested by either side). The client
   * wires this to the peer key journal so bot and peer key rotations are
   * recorded the same way (docs/bots-roadmap.md B4).
   */
  onPeerBundle?: (fingerprint: string, bundle: PreKeyBundle) => void;
}

interface PeerRecord {
  fingerprint: string;
  removed: boolean;
  bundle: PreKeyBundle | null;
  bundleUpdatedAt: number;
  session: RatchetState | null;
  channel: P2PMessengerChannel | null;
  pendingPayloads: RatchetMessagePayload[];
  flushingPendingPayloads: boolean;
  pendingPayloadsLoaded: boolean;
  pendingPayloadsLoad: Promise<void> | null;
  pendingPayloadsPersist: Promise<void> | null;
  pendingFlush: Promise<void> | null;
  sendLock: Promise<void> | null;
  /** Serializes inbound ratchet advances for this peer. */
  receiveLock: Promise<void> | null;
  /** Shared lock for inbound decrypts and outbound ratchet advances. */
  ratchetLock: Promise<void> | null;
  pendingX3dhHeader: RatchetMessagePayload['x3dh'] | null;
  preKeyRequestSent: boolean;
  preKeyRequestSentAt: number;
}

const PREKEY_STORAGE_OWNER = 'self';
const ONE_TIME_PREKEY_COUNT = 100;
const DEFAULT_BUNDLE_MAX_AGE_MS = 5 * 60 * 1000;
const BUNDLE_REFRESH_TIMEOUT_MS = 2000;
const MAX_PREVIOUS_SIGNED_PREKEYS = 2;
const MAX_RECEIVED_PACKET_IDS = 4096;

function getRatchetPacketId(payload: RatchetMessagePayload): string {
  return `${payload.senderFingerprint}|${payload.recipientFingerprint}|${payload.ephemeralPublicKey}|${payload.sequenceNumber}`;
}

function parseDeliveryAck(plaintext: string): { type: 'p2p_delivery_ack'; packetId: string } | null {
  try {
    const value = JSON.parse(plaintext) as { type?: unknown; packetId?: unknown };
    return value.type === 'p2p_delivery_ack' && typeof value.packetId === 'string' && value.packetId.length > 0
      ? { type: 'p2p_delivery_ack', packetId: value.packetId }
      : null;
  } catch {
    return null;
  }
}

export class P2PManager {
  private readonly identity: UserIdentity;
  private readonly signaling: P2PSignalingClient;
  private readonly storage?: P2PStorage;
  private readonly isPeerBotGroupMember?: P2PManagerOptions['isPeerBotGroupMember'];
  private readonly relay?: MeshRelay;
  private readonly transportManager?: TransportManager;
  private iceServers?: RTCIceServer[];
  private icePolicy: 'direct' | 'relay-only';
  private readonly onMessage?: P2PManagerOptions['onMessage'];
  private readonly onPeerStateChange?: (state: P2PConnectionState) => void;
  private readonly onError?: (error: Error, peer?: string) => void;
  private readonly onPeerBundle?: (fingerprint: string, bundle: PreKeyBundle) => void;
  private readonly peers = new Map<string, PeerRecord>();
  private readonly blockedPeers = new Set<string>();
  private readonly bundleWaiters = new Map<string, Array<(bundle: PreKeyBundle) => void>>();
  private readonly bundleMaxAgeMs: number;
  private unsubscribeSignaling: (() => void) | null = null;
  private preKeyStore: PreKeyStoreState | null = null;
  private initialized = false;
  private closed = false;

  constructor(options: P2PManagerOptions) {
    this.identity = options.identity;
    this.signaling = options.signaling ?? new P2PSignalingClient({ url: options.signalingUrl });
    this.storage = options.storage;
    this.isPeerBotGroupMember = options.isPeerBotGroupMember;
    this.relay = options.relay;
    this.transportManager = options.transportManager;
    this.iceServers = options.iceServers;
    this.icePolicy = options.icePolicy ?? 'direct';
    this.onMessage = options.onMessage;
    this.onPeerStateChange = options.onPeerStateChange;
    this.onError = options.onError;
    this.onPeerBundle = options.onPeerBundle;
    this.bundleMaxAgeMs = options.bundleMaxAgeMs ?? DEFAULT_BUNDLE_MAX_AGE_MS;

    this.unsubscribeSignaling = this.signaling.onMessage((message) => {
      void this.handleSignalingMessage(message);
    });

    this.relay?.onDeliver((envelope) => {
      if (envelope.sealed) {
        void this.enqueueIncomingPayload(
          envelope.origin,
          envelope.payload as RatchetMessagePayload
        ).catch((err) => {
          this.onError?.(err instanceof Error ? err : new Error(String(err)), envelope.origin);
        });
      }
    });
  }

  public async initialize(): Promise<void> {
    if (this.closed) throw new Error('P2P manager is closed.');
    if (this.initialized) return;
    await this.ensurePreKeys();
    if (this.closed) throw new Error('P2P manager is closed.');
    // Prekey requests are signaling messages: without a connected client they
    // sit in the outbox forever and the first send can never build a session.
    await this.signaling.connect();
    if (this.closed) {
      this.signaling.close();
      throw new Error('P2P manager is closed.');
    }
    this.initialized = true;
  }

  private createPreKeyStore(): PreKeyStoreState {
    const oneTimePreKeys: OneTimePreKey[] = [];
    for (let i = 0; i < ONE_TIME_PREKEY_COUNT; i += 1) {
      oneTimePreKeys.push(createOneTimePreKey(1 + i));
    }
    return {
      signedPreKey: createSignedPreKey(this.identity, 1),
      previousSignedPreKeys: [],
      oneTimePreKeys,
      nextPreKeyId: 1 + ONE_TIME_PREKEY_COUNT,
    };
  }

  private async ensurePreKeys(): Promise<PreKeyStoreState> {
    if (this.preKeyStore) return this.preKeyStore;

    let store = this.storage
      ? await this.storage.loadPreKeyStore<PreKeyStoreState>(PREKEY_STORAGE_OWNER)
      : null;

    if (!store || !store.signedPreKey || store.oneTimePreKeys.length === 0) {
      store = this.createPreKeyStore();
      await this.persistPreKeys(store);
    } else if (!Array.isArray(store.previousSignedPreKeys)) {
      store.previousSignedPreKeys = [];
    }

    this.preKeyStore = store;
    return store;
  }

  private async persistPreKeys(store: PreKeyStoreState): Promise<void> {
    if (this.storage) {
      await this.storage.savePreKeyStore(PREKEY_STORAGE_OWNER, store);
    }
  }

  public async getPreKeyBundle(): Promise<PreKeyBundle> {
    const store = await this.ensurePreKeys();
    const bundle = createPreKeyBundle(this.identity, store.signedPreKey, store.oneTimePreKeys[0]);
    // Advertise the PQ encapsulation key so initiators run the hybrid
    // handshake. Absent for identities created before PQ roll-out, which
    // negotiate the classical path honestly.
    const pqKem = await this.ensurePqKeyPair();
    return pqKem ? { ...bundle, pqKem } : bundle;
  }

  /**
   * Lazily generate (and persist) the ML-KEM-768 keypair. Returns only the
   * public half; the secret half stays in the prekey store.
   */
  private async ensurePqKeyPair(): Promise<string | null> {
    try {
      const store = await this.ensurePreKeys();
      if (store.pqKemPublicKey && store.pqKemSecretKey) {
        return store.pqKemPublicKey;
      }
      const pair = generatePqKemKeyPair();
      store.pqKemPublicKey = pair.publicKey;
      store.pqKemSecretKey = encodePqSecret(pair.secretKeyRaw);
      await this.persistPreKeys(store);
      return store.pqKemPublicKey;
    } catch (error) {
      // PQ key generation must never break the classical path.
      this.onError?.(error instanceof Error ? error : new Error(String(error)));
      return null;
    }
  }

  public async rotateSignedPreKey(): Promise<PreKeyBundle> {
    const store = await this.ensurePreKeys();
    const previous = [store.signedPreKey, ...(store.previousSignedPreKeys ?? [])].slice(
      0,
      MAX_PREVIOUS_SIGNED_PREKEYS
    );
    store.previousSignedPreKeys = previous;
    store.signedPreKey = createSignedPreKey(this.identity, store.signedPreKey.keyId + 1000);
    await this.persistPreKeys(store);
    return createPreKeyBundle(this.identity, store.signedPreKey, store.oneTimePreKeys[0]);
  }

  private getPeer(fingerprint: string): PeerRecord {
    if (this.closed) throw new Error('P2P manager is closed.');
    if (this.blockedPeers.has(fingerprint)) {
      throw new Error('This P2P contact has been removed. Add the contact again before messaging.');
    }
    let peer = this.peers.get(fingerprint);
    if (!peer) {
      peer = {
        fingerprint,
        removed: false,
        bundle: null,
        bundleUpdatedAt: 0,
        session: null,
        channel: null,
        pendingPayloads: [],
        flushingPendingPayloads: false,
        pendingPayloadsLoaded: false,
        pendingPayloadsLoad: null,
        pendingPayloadsPersist: null,
        pendingFlush: null,
        sendLock: null,
        receiveLock: null,
        ratchetLock: null,
        pendingX3dhHeader: null,
        preKeyRequestSent: false,
        preKeyRequestSentAt: 0,
      };
      this.peers.set(fingerprint, peer);
    }
    return peer;
  }

  public registerPeerBundle(fingerprint: string, bundle: PreKeyBundle): boolean {
    if (this.closed || this.blockedPeers.has(fingerprint)) return false;
    if (!verifyPreKeyBundle(bundle)) {
      this.onError?.(new Error('Peer prekey bundle verification failed'), fingerprint);
      return false;
    }
    const peer = this.getPeer(fingerprint);
    peer.bundle = bundle;
    peer.bundleUpdatedAt = Date.now();
    // A bundle arrived: allow a later refresh request again.
    peer.preKeyRequestSent = false;

    // Journaling must never break transport. A failing observer is reported
    // through onError and the bundle stays usable for this session.
    try {
      this.onPeerBundle?.(fingerprint, bundle);
    } catch (error) {
      this.onError?.(error instanceof Error ? error : new Error(String(error)), fingerprint);
    }

    const waiters = this.bundleWaiters.get(fingerprint);
    if (waiters && waiters.length > 0) {
      this.bundleWaiters.delete(fingerprint);
      waiters.splice(0).forEach((resolve) => resolve(bundle));
    }

    // A contact bundle is the point at which this peer becomes addressable
    // after app startup. Resume any durable ciphertext left by a previous
    // process even when the user does not compose another message.
    void this.flushPending(peer).catch((error) => {
      this.onError?.(error instanceof Error ? error : new Error(String(error)), fingerprint);
    });
    return true;
  }

  /**
   * Returns the cached pre-key bundle for a peer, or `null` when none has been
   * registered yet. Used by the key-change journal so `checkPeerKey` can
   * compare against the bundle received over the real transport instead of the
   * local demo peer.
   */
  public getPeerBundle(fingerprint: string): PreKeyBundle | null {
    return this.getPeer(fingerprint).bundle ?? null;
  }

  private async loadSession(peer: PeerRecord, refresh = false): Promise<RatchetState | null> {
    if (!refresh && peer.session) return peer.session;
    if (!this.storage) return peer.session;
    if (refresh) {
      peer.session = null;
      peer.pendingX3dhHeader = null;
    }
    const saved = await this.storage.loadSession<RatchetState & {
      _p2pPendingX3dhHeader?: RatchetMessagePayload['x3dh'];
    }>(`p2p:${peer.fingerprint}`);
    if (saved) {
      const { _p2pPendingX3dhHeader, ...ratchetState } = saved;
      peer.session = ratchetState as RatchetState;
      peer.pendingX3dhHeader = _p2pPendingX3dhHeader ?? null;
    }
    return peer.session;
  }

  private async saveSession(peer: PeerRecord): Promise<void> {
    if (this.storage && peer.session) {
      await this.storage.saveSession(`p2p:${peer.fingerprint}`, {
        ...peer.session,
        _p2pPendingX3dhHeader: peer.pendingX3dhHeader,
      });
    }
  }

  /**
   * Apply privacy preferences to future and currently active peer channels.
   * Existing channels are restarted so enabling relay-only cannot leave a
   * previously direct ICE connection alive in the background.
   */
  public async updateNetworkOptions(options: {
    iceServers?: RTCIceServer[];
    icePolicy: 'direct' | 'relay-only';
  }): Promise<void> {
    if (this.closed) return;
    const nextServers = options.iceServers ? [...options.iceServers] : undefined;
    const changed = this.icePolicy !== options.icePolicy
      || JSON.stringify(this.iceServers ?? []) !== JSON.stringify(nextServers ?? []);
    if (!changed) return;

    this.iceServers = nextServers;
    this.icePolicy = options.icePolicy;

    const activePeers = [...this.peers.values()].filter((peer) => peer.channel !== null);
    await Promise.all(activePeers.map(async (peer) => {
      peer.channel?.close();
      peer.channel = null;
      try {
        await this.connect(peer.fingerprint, peer.bundle ?? undefined);
      } catch (error) {
        this.onError?.(
          error instanceof Error ? error : new Error(String(error)),
          peer.fingerprint,
        );
      }
    }));
  }

  public async connect(peerFingerprint: string, bundle?: PreKeyBundle): Promise<void> {
    await this.initialize();
    if (bundle && !this.registerPeerBundle(peerFingerprint, bundle)) return;

    const peer = this.getPeer(peerFingerprint);
    await this.ensurePendingPayloadsLoaded(peer);
    if (peer.channel) return;

    const channel = new P2PMessengerChannel(
      this.identity.fingerprint,
      peerFingerprint,
      this.signaling,
      { iceServers: this.iceServers, icePolicy: this.icePolicy }
    );

    channel.onMessage((data) => {
      void this.handleRawPayload(peerFingerprint, data);
    });
    channel.onStateChange((state) => {
      this.onPeerStateChange?.(state);
      if (state.status === 'connected') {
        void this.flushPending(peer);
      }
    });

    peer.channel = channel;

    if (!peer.bundle) {
      await this.requestPreKeyBundle(peerFingerprint);
    }

    const shouldInitiate = this.identity.fingerprint < peerFingerprint && Boolean(peer.bundle);
    if (shouldInitiate) {
      await channel.connectAsInitiator();
    } else {
      await channel.connectAsResponder();
    }
  }

  private async requestPreKeyBundle(peerFingerprint: string, force = false): Promise<void> {
    const peer = this.getPeer(peerFingerprint);
    // Retry a dropped request after a short delay instead of sticking with a
    // single attempt forever: the first signaling message can be lost if the
    // peer's socket is not registered yet.
    if (
      peer.preKeyRequestSent &&
      !force &&
      Date.now() - peer.preKeyRequestSentAt < 3000
    ) {
      return;
    }
    peer.preKeyRequestSent = true;
    peer.preKeyRequestSentAt = Date.now();
    await this.signaling.sendSignal({
      type: 'prekey_request',
      senderFingerprint: this.identity.fingerprint,
      targetFingerprint: peerFingerprint,
      payload: {},
    });
  }

  /**
   * Asks the peer for its current prekey bundle and waits briefly for the reply.
   * Used before re-keying so a rotated signed prekey is never reused from cache.
   * Resolves with `null` when the peer does not answer in time.
   */
  public async refreshPeerBundle(
    peerFingerprint: string,
    timeoutMs: number = BUNDLE_REFRESH_TIMEOUT_MS
  ): Promise<PreKeyBundle | null> {
    const peer = this.getPeer(peerFingerprint);
    const waiters = this.bundleWaiters.get(peerFingerprint) ?? [];

    const response = new Promise<PreKeyBundle | null>((resolve) => {
      const waiter = (bundle: PreKeyBundle) => {
        clearTimeout(timer);
        resolve(bundle);
      };
      const timer = setTimeout(() => {
        const current = this.bundleWaiters.get(peerFingerprint) ?? [];
        this.bundleWaiters.set(
          peerFingerprint,
          current.filter((entry) => entry !== waiter)
        );
        resolve(null);
      }, timeoutMs);
      waiters.push(waiter);
      this.bundleWaiters.set(peerFingerprint, waiters);
    });

    peer.preKeyRequestSent = false;
    await this.requestPreKeyBundle(peerFingerprint, true);
    return response;
  }

  private isBundleStale(peer: PeerRecord): boolean {
    if (!peer.bundle) return true;
    return Date.now() - peer.bundleUpdatedAt > this.bundleMaxAgeMs;
  }

  private async handleSignalingMessage(message: SignalingMessage): Promise<void> {
    if (message.targetFingerprint !== this.identity.fingerprint) return;

    if (message.type === 'prekey_request') {
      const bundle = await this.getPreKeyBundle();
      await this.signaling.sendSignal({
        type: 'prekey_bundle',
        senderFingerprint: this.identity.fingerprint,
        targetFingerprint: message.senderFingerprint,
        payload: bundle,
      });
      return;
    }

    if (message.type === 'prekey_bundle') {
      const bundle = message.payload as PreKeyBundle;
      if (this.registerPeerBundle(message.senderFingerprint, bundle)) {
        await this.connect(message.senderFingerprint);
      }
    }
  }

  private async createOutboundSession(peer: PeerRecord): Promise<RatchetState> {
    if (!peer.bundle) {
      throw new Error(`No prekey bundle registered for ${peer.fingerprint}`);
    }
    const { state, header } = await createOutboundRatchetSession(this.identity, peer.bundle);
    peer.session = state;
    peer.pendingX3dhHeader = header;
    await this.saveSession(peer);
    return state;
  }

  private async ensureOutboundSession(peer: PeerRecord): Promise<RatchetState> {
    const existing = await this.loadSession(peer);
    if (existing) return existing;
    return this.createOutboundSession(peer);
  }

  private async enqueueIncomingPayload(
    peerFingerprint: string,
    payload: RatchetMessagePayload,
  ): Promise<void> {
    const peer = this.getPeer(peerFingerprint);
    const previous = peer.receiveLock ?? Promise.resolve();
    let tracked: Promise<void>;
    const operation = previous
      .catch(() => undefined)
      .then(() => this.handleIncomingPayload(peerFingerprint, payload));
    tracked = operation.finally(() => {
      if (peer.receiveLock === tracked) peer.receiveLock = null;
    });
    peer.receiveLock = tracked;
    return tracked;
  }

  private async handleRawPayload(peerFingerprint: string, raw: string): Promise<void> {
    try {
      const payload = JSON.parse(raw) as RatchetMessagePayload;
      await this.enqueueIncomingPayload(peerFingerprint, payload);
    } catch (err) {
      this.onError?.(err instanceof Error ? err : new Error(String(err)), peerFingerprint);
    }
  }

  private async withPeerLifecycleLock<T>(peer: PeerRecord, operation: () => Promise<T>): Promise<T> {
    const assertOpen = () => {
      if (this.closed || peer.removed) throw new Error('P2P manager is closed.');
    };
    assertOpen();
    const isActive = this.storage?.isPeerContactActive;
    if (!isActive) return operation();

    return withChatLifecycleLock(peer.fingerprint, async () => {
      assertOpen();
      const isDirectContactActive = await isActive(peer.fingerprint);
      const isActiveBotGroupMember = this.isPeerBotGroupMember
        ? await this.isPeerBotGroupMember(peer.fingerprint)
        : false;
      if (!isDirectContactActive && !isActiveBotGroupMember) {
        this.blockedPeers.add(peer.fingerprint);
        peer.removed = true;
        peer.channel?.close();
        peer.channel = null;
        throw new Error('This P2P contact has been removed. Add the contact again before messaging.');
      }
      return operation();
    });
  }

  private async withRatchetLock<T>(peer: PeerRecord, operation: () => Promise<T>): Promise<T> {
    const previous = peer.ratchetLock ?? Promise.resolve();
    let release!: () => void;
    const gate = new Promise<void>((resolve) => { release = resolve; });
    const queued = previous.catch(() => undefined).then(() => gate);
    peer.ratchetLock = queued;
    await previous.catch(() => undefined);
    try {
      return await this.withPeerLifecycleLock(peer, async () => {
      const locks = typeof navigator !== 'undefined'
        ? (navigator as Navigator & {
            locks?: { request<T>(name: string, callback: () => Promise<T>): Promise<T> };
          }).locks
        : undefined;
      // Browsers without Web Locks cannot safely share one ratchet across tabs.
      // Keep non-browser runtimes (Node tests/gateways) on the instance-local lock.
      if (!locks && typeof window !== 'undefined') {
        throw new Error('Cross-context P2P ratchet locking is unavailable; refusing an unsafe ratchet mutation.');
      }
      const run = async (): Promise<T> => {
        // The lock serializes tabs, but each manager still has its own cache.
        // Refresh shared state only after acquiring the origin-wide lock.
        if (this.storage) {
          await this.loadSession(peer, true);
          if (this.storage.loadPendingPayloads) {
            const saved = await this.storage.loadPendingPayloads(this.pendingPayloadStorageKey(peer));
            peer.pendingPayloads = Array.isArray(saved) ? saved : [];
            peer.pendingPayloadsLoaded = true;
          }
        }
        return operation();
      };
      return locks
        ? await locks.request(`nova-p2p-ratchet:${peer.fingerprint}`, run)
        : await run();
      });
    } finally {
      release();
      if (peer.ratchetLock === queued) peer.ratchetLock = null;
    }
  }

  private async handleIncomingPayload(
    peerFingerprint: string,
    payload: RatchetMessagePayload
  ): Promise<void> {
    if (
      payload.senderFingerprint !== peerFingerprint ||
      payload.recipientFingerprint !== this.identity.fingerprint
    ) {
      throw new Error('Encrypted payload routing metadata mismatch');
    }

    const peer = this.getPeer(peerFingerprint);
    const packetId = getRatchetPacketId(payload);
    let shouldAcknowledge = false;
    let shouldFlushPending = false;
    let afterCommit: (() => void | Promise<void>) | undefined;

    await this.withRatchetLock(peer, async () => {
      const persistedSession = await this.loadSession(peer);
      const receivedIds = persistedSession?._p2pReceivedPacketIds ?? [];

      // Check durable packet identity before decrypting. A retry arrives with an
      // already-consumed ratchet key, so attempting decryption first would fail.
      if (receivedIds.includes(packetId)) {
        shouldAcknowledge = payload.deliveryAckFor === undefined && payload.requireDeliveryAck !== false;
        return;
      }

      let session = persistedSession;

      const resetGeneration = payload.x3dh?.generation ?? 0;
      if (resetGeneration > 0) {
        const currentGeneration = session?.sessionGeneration ?? 0;
        if (resetGeneration <= currentGeneration) {
          throw new Error('Stale session reset rejected');
        }
        session = null;
      }

      let updatedPreKeyStore: PreKeyStoreState | undefined;
      if (!session) {
        if (!payload.x3dh) {
          throw new Error('No ratchet session and no X3DH header');
        }
        const store = await this.ensurePreKeys();
        const signedPreKey = [store.signedPreKey, ...(store.previousSignedPreKeys ?? [])].find(
          (key) => key.keyId === payload.x3dh!.signedPreKeyId
        );
        if (!signedPreKey) throw new Error('Unknown signed prekey');
        const oneTimePreKey =
          payload.x3dh.oneTimePreKeyId === undefined
            ? null
            : store.oneTimePreKeys.find((key) => key.keyId === payload.x3dh!.oneTimePreKeyId) ?? null;
        if (!oneTimePreKey && payload.x3dh.oneTimePreKeyId !== undefined) {
          throw new Error('One-time prekey already consumed');
        }

        session = await createInboundRatchetSession(this.identity, signedPreKey, oneTimePreKey, payload.x3dh, {
          localPqSecret: store?.pqKemSecretKey,
        });

        if (oneTimePreKey) {
          updatedPreKeyStore = {
            ...store,
            oneTimePreKeys: store.oneTimePreKeys.filter((key) => key.keyId !== oneTimePreKey.keyId),
          };
        }
      }

      const { plaintext, updatedState } = await ratchetDecryptMessage(session, payload);
      updatedState._p2pReceivedPacketIds = [...receivedIds, packetId].slice(-MAX_RECEIVED_PACKET_IDS);
      peer.session = updatedState;

      try {
        if (payload.deliveryAckFor !== undefined) {
          const ack = parseDeliveryAck(plaintext);
          if (!ack || ack.packetId !== payload.deliveryAckFor) {
            throw new Error('Invalid authenticated P2P delivery acknowledgement');
          }

          await this.ensurePendingPayloadsLoaded(peer);
          const nextQueue = peer.pendingPayloads.filter(
            (pending) => getRatchetPacketId(pending) !== ack.packetId
          );
          // The ACK, ratchet advance, outbox removal, and one-time-prekey
          // consumption are one durable state transition. A crash between
          // separate writes could otherwise replay a consumed prekey or lose
          // the ACK while keeping the old queue.
          await this.persistSessionAndPendingPayloads(peer, updatedState, nextQueue, updatedPreKeyStore);
          if (updatedPreKeyStore) this.preKeyStore = updatedPreKeyStore;
          peer.pendingPayloads = nextQueue;
          peer.session = updatedState;
          shouldFlushPending = true;
        } else {
          const callbackResult = plaintext
            ? await this.onMessage?.(peerFingerprint, plaintext, updatedState, updatedPreKeyStore)
            : false;
          const committedWithMessage = callbackResult === true;
          if (
            callbackResult !== null &&
            typeof callbackResult === 'object' &&
            typeof callbackResult.afterCommit === 'function'
          ) {
            afterCommit = callbackResult.afterCommit;
          }
          if (!committedWithMessage) {
            // Persist inbound ratchet advancement, the existing durable
            // ciphertext outbox, and one-time-prekey consumption together.
            // Control-frame side effects are deferred until this commit succeeds.
            await this.persistSessionAndPendingPayloads(
              peer,
              updatedState,
              peer.pendingPayloads,
              updatedPreKeyStore,
            );
          }
          if (updatedPreKeyStore) this.preKeyStore = updatedPreKeyStore;
          shouldAcknowledge = payload.requireDeliveryAck !== false;
        }
      } catch (error) {
        peer.session = persistedSession;
        throw error;
      }
    });

    // Control-frame effects (receipt/file dispatch) must never run before
    // the ratchet state and packet replay marker are durable.
    if (afterCommit && !peer.removed) {
      try {
        await afterCommit();
      } catch (error) {
        this.onError?.(error instanceof Error ? error : new Error(String(error)), peerFingerprint);
      }
    }

    // A received ACK may have unblocked the next FIFO item. Continue draining
    // only after the ACK/session/outbox transaction has committed.
    if (shouldFlushPending && !peer.removed) {
      void this.flushPending(peer).catch((error) => {
        this.onError?.(error instanceof Error ? error : new Error(String(error)), peerFingerprint);
      });
    }

    // Send ACK only after leaving the ratchet lock: sendMessage acquires the
    // same lock to advance the outbound chain.
    if (shouldAcknowledge && !peer.removed) {
      const ack = JSON.stringify({ type: 'p2p_delivery_ack', packetId });
      void this.sendMessage(peerFingerprint, ack, { deliveryAckFor: packetId, requireDeliveryAck: false }).catch((error) => {
        this.onError?.(error instanceof Error ? error : new Error(String(error)), peerFingerprint);
      });
    }
  }

  /**
   * Starts a fresh X3DH session with the peer so message keys derived before an
   * edit or a delete-for-everyone are never reused.
   *
   * The reset reuses the peer's cached pre-key bundle and deliberately omits the
   * one-time prekey (already consumed). It is announced in-band by a generation
   * counter inside the signed X3DH header, so no extra signaling round trip is
   * required. Returns false when the reset cannot start yet (no bundle known, or
   * the first handshake has not been sent) — the caller can retry after the bundle
   * request completes.
   */
  public async rekeySession(peerFingerprint: string): Promise<boolean> {
    const peer = this.getPeer(peerFingerprint);
    if (peer.pendingX3dhHeader) return false;

    if (!peer.bundle) {
      await this.requestPreKeyBundle(peerFingerprint);
      return false;
    }

    // Pull the peer's current bundle before re-keying: if it rotated its signed
    // prekey, the cached one would be rejected as unknown. Fall back to the cache
    // when the peer cannot answer right now.
    if (this.isBundleStale(peer)) {
      const refreshed = await this.refreshPeerBundle(peerFingerprint);
      if (refreshed) peer.bundle = refreshed;
    }

    return this.withRatchetLock(peer, async () => {
      if (peer.removed || peer.pendingX3dhHeader) return false;
      // Never replace a ratchet session while an earlier ciphertext is still
      // awaiting its authenticated delivery ACK. The receiver's ACK is
      // encrypted with the current session and must be accepted before reset.
      await this.ensurePendingPayloadsLoaded(peer);
      if (peer.pendingPayloads.length > 0) return false;
      const session = await this.loadSession(peer);
      const generation = (session?.sessionGeneration ?? 0) + 1;
      const { state, header } = await createOutboundRatchetSession(
        this.identity,
        { ...peer.bundle!, oneTimePreKey: undefined },
        { generation }
      );

      peer.session = state;
      peer.pendingX3dhHeader = header;
      await this.saveSession(peer);
      return true;
    });
  }

  /** Re-keys every peer with a known bundle; returns how many were re-keyed. */
  public async rekeyAllSessions(): Promise<number> {
    let rekeyed = 0;
    for (const peer of this.peers.values()) {
      if (await this.rekeySession(peer.fingerprint)) rekeyed += 1;
    }
    return rekeyed;
  }

  public async sendMessage(
    peerFingerprint: string,
    plaintext: string,
    options: { deliveryAckFor?: string; requireDeliveryAck?: boolean; resolveWhenQueued?: boolean } = {},
  ): Promise<boolean> {
    await this.initialize();
    const peer = this.getPeer(peerFingerprint);
    const previousSend = peer.sendLock ?? Promise.resolve();
    let releaseSend!: () => void;
    const sendLock = new Promise<void>((resolve) => { releaseSend = resolve; });
    peer.sendLock = sendLock;
    await previousSend;

    try {
      await this.withRatchetLock(peer, async () => {
      if (peer.removed) throw new Error('This P2P contact has been removed.');
      await this.ensurePendingPayloadsLoaded(peer);
      // Do not wait for a network flush here. A new message must be durably
      // appended behind the in-flight head so the flush can drain it in FIFO order.
      if (!(await this.loadSession(peer)) && !peer.bundle) {
        await this.requestPreKeyBundle(peerFingerprint);
        throw new Error(`Waiting for prekey bundle from ${peerFingerprint}`);
      }

      const session = await this.ensureOutboundSession(peer);
      const pendingHeader = peer.pendingX3dhHeader;
      const { payload, updatedState } = await ratchetEncryptMessage(
        session,
        plaintext,
        this.identity.fingerprint,
        peerFingerprint,
        pendingHeader ?? undefined
      );
      if (options.deliveryAckFor !== undefined) payload.deliveryAckFor = options.deliveryAckFor;
      payload.requireDeliveryAck = options.requireDeliveryAck !== false;

      // Serialize the durable ratchet/outbox commit with ACK writes from an
      // active flush. No network send occurs before this commit completes.
      const nextQueue = [...peer.pendingPayloads, payload];
      await this.persistSessionAndPendingPayloads(peer, updatedState, nextQueue);
      peer.session = updatedState;
      peer.pendingX3dhHeader = null;
      peer.pendingPayloads = nextQueue;
      });
    } finally {
      releaseSend();
      if (peer.sendLock === sendLock) peer.sendLock = null;
    }

    if (this.closed || peer.removed) return false;
    // Protocols with their own receipt (group frames, file chunks, bot traffic)
    // may treat a durable local outbox commit as acceptance. Do not make them
    // retry the same logical frame merely because an earlier ACK-required item
    // currently owns the flush. The queued ciphertext remains FIFO and durable.
    if (options.resolveWhenQueued) {
      // An active flush already owns the FIFO head. Calling flushPending again
      // can race its completion and immediately retransmit an ACK-required head
      // before the recipient ACK arrives. The active loop will observe appended
      // ACK-less frames if it can advance; otherwise the authenticated ACK will
      // restart the queue later.
      if (!peer.pendingFlush) {
        void this.flushPending(peer).catch((error) => {
          this.onError?.(error instanceof Error ? error : new Error(String(error)), peer.fingerprint);
        });
      }
      return true;
    }
    // An active flush will observe the appended item after its current send.
    // Do not join it here: that would deadlock callers that append during a
    // transport operation. Otherwise start and await a new flush.
    if (peer.pendingFlush) return false;
    await this.flushPending(peer);
    return peer.pendingPayloads.length === 0;
  }

  private pendingPayloadStorageKey(peer: PeerRecord): string {
    return `p2p_pending:${this.identity.fingerprint}:${peer.fingerprint}`;
  }

  private async ensurePendingPayloadsLoaded(peer: PeerRecord): Promise<void> {
    if (peer.pendingPayloadsLoaded) return;
    if (peer.pendingPayloadsLoad) return peer.pendingPayloadsLoad;

    peer.pendingPayloadsLoad = (async () => {
      const saved = await this.storage?.loadPendingPayloads?.(this.pendingPayloadStorageKey(peer));
      if (Array.isArray(saved)) peer.pendingPayloads = saved;
      peer.pendingPayloadsLoaded = true;
    })().finally(() => {
      peer.pendingPayloadsLoad = null;
    });
    await peer.pendingPayloadsLoad;
  }

  private async persistSessionAndPendingPayloads(
    peer: PeerRecord,
    session: RatchetState,
    payloads: RatchetMessagePayload[],
    preKeyStore?: PreKeyStoreState,
  ): Promise<void> {
    if (!this.storage) return;
    const sessionKey = `p2p:${peer.fingerprint}`;
    const pendingKey = this.pendingPayloadStorageKey(peer);

    if (this.storage.saveSessionAndPendingPayloads) {
      // The X3DH header for this message is now inside the durable ciphertext.
      // Serialize the transaction with queue ACK writes so neither can overwrite
      // the other's newer snapshot.
      await this.serializePendingPersistence(peer, () =>
        this.storage!.saveSessionAndPendingPayloads!(
          sessionKey,
          { ...session, _p2pPendingX3dhHeader: null },
          pendingKey,
          payloads,
          preKeyStore,
        ));
      return;
    }

    // Compatibility path for non-production adapters. Keep its writes ordered
    // with queue ACKs; production IndexedDB uses the atomic transaction above.
    await this.serializePendingPersistence(peer, async () => {
      await this.storage!.saveSession(sessionKey, session);
      if (this.storage!.savePendingPayloads) {
        await this.storage!.savePendingPayloads(pendingKey, payloads);
      }
      if (preKeyStore) {
        await this.storage!.savePreKeyStore('self', preKeyStore);
      }
    });
  }

  private async serializePendingPersistence(
    peer: PeerRecord,
    operation: () => Promise<void>,
  ): Promise<void> {
    const previousWrite = peer.pendingPayloadsPersist ?? Promise.resolve();
    const write = previousWrite.catch(() => undefined).then(operation);
    peer.pendingPayloadsPersist = write;
    try {
      await write;
    } finally {
      if (peer.pendingPayloadsPersist === write) peer.pendingPayloadsPersist = null;
    }
  }

  private async persistPendingPayloads(peer: PeerRecord, payloads: RatchetMessagePayload[] = peer.pendingPayloads): Promise<void> {
    if (!this.storage?.savePendingPayloads) return;
    const snapshot = payloads.slice();
    await this.serializePendingPersistence(peer, () =>
      this.storage!.savePendingPayloads!(
        this.pendingPayloadStorageKey(peer),
        snapshot,
      ));
  }

  private async dispatchPayload(
    peer: PeerRecord,
    payload: RatchetMessagePayload,
    enqueueOnFailure = true,
  ): Promise<boolean> {
    if (this.storage?.isPeerContactActive) {
      return this.withPeerLifecycleLock(peer, () =>
        this.dispatchPayloadUnlocked(peer, payload, enqueueOnFailure),
      );
    }
    return this.dispatchPayloadUnlocked(peer, payload, enqueueOnFailure);
  }

  private async dispatchPayloadUnlocked(
    peer: PeerRecord,
    payload: RatchetMessagePayload,
    enqueueOnFailure = true,
  ): Promise<boolean> {
    if (this.closed || peer.removed) return false;
    // Preserve FIFO order: while an earlier payload is waiting for delivery,
    // newer messages join the same queue instead of overtaking it.
    if (enqueueOnFailure && (peer.flushingPendingPayloads || peer.pendingPayloads.length > 0)) {
      peer.pendingPayloads.push(payload);
      await this.persistPendingPayloads(peer);
      if (!peer.flushingPendingPayloads && peer.channel?.currentState.status === 'connected') {
        void this.flushPending(peer);
      }
      return false;
    }

    const serialized = JSON.stringify(payload);
    try {
      if (peer.channel?.sendData(serialized)) return true;
    } catch (error) {
      this.onError?.(error instanceof Error ? error : new Error(String(error)), peer.fingerprint);
    }

    try {
      if (this.relay?.send(peer.fingerprint, payload)) return true;
    } catch (error) {
      this.onError?.(error instanceof Error ? error : new Error(String(error)), peer.fingerprint);
    }

    if (this.transportManager) {
      const data = new TextEncoder().encode(serialized);
      try {
        // This is asynchronous: await it before reporting delivery. A rejected
        // send must remain queued rather than becoming an unhandled rejection.
        await this.transportManager.send(data);
        return true;
      } catch (error) {
        this.onError?.(error instanceof Error ? error : new Error(String(error)), peer.fingerprint);
      }
    }

    if (enqueueOnFailure && !peer.removed) {
      peer.pendingPayloads.push(payload);
      await this.persistPendingPayloads(peer);
    }
    return false;
  }

  /** Retry durable outboxes for known and restored contacts after connectivity returns. */
  public async resumePendingDeliveries(peerFingerprints: readonly string[] = []): Promise<void> {
    if (this.closed) return;
    // Peer records are intentionally in-memory. Recreate records for encrypted
    // contacts after process restart so their persisted outboxes are discovered.
    const peers = new Map(this.peers);
    for (const fingerprint of peerFingerprints) {
      if (!fingerprint) continue;
      try {
        peers.set(fingerprint, this.getPeer(fingerprint));
      } catch (error) {
        this.onError?.(
          error instanceof Error ? error : new Error(String(error)),
          fingerprint,
        );
      }
    }

    await Promise.all([...peers.values()].filter((peer) => !peer.removed).map(async (peer) => {
      try {
        await this.flushPending(peer);
      } catch (error) {
        this.onError?.(
          error instanceof Error ? error : new Error(String(error)),
          peer.fingerprint,
        );
      }
    }));
  }

  private async flushPending(peer: PeerRecord): Promise<void> {
    if (this.closed || peer.removed) return;
    if (peer.pendingFlush) return peer.pendingFlush;

    // Publish the in-flight promise before the first await. Callers can reach
    // this method concurrently while the persisted outbox is still loading
    // (for example bundle registration and the first send). If the lock is
    // assigned only after loading, both callers can start a transport flush.
    const flush = (async () => {
      try {
        await this.ensurePendingPayloadsLoaded(peer);
        if (peer.removed || peer.pendingPayloads.length === 0) return;

        peer.flushingPendingPayloads = true;
        // Keep queued items in place until each send succeeds. If connectivity
        // drops mid-flush, the current and all later payloads remain retryable.
        while (!this.closed && !peer.removed && peer.pendingPayloads.length > 0) {
          const payload = peer.pendingPayloads[0];
          const packetId = getRatchetPacketId(payload);
          if (!(await this.dispatchPayload(peer, payload, false)) || peer.removed) return;

          // A message can be ratchet-encrypted and durably appended while this
          // transport send is in flight. Wait for that commit before applying
          // the ACK, otherwise this flush can shift an old queue snapshot and
          // let the concurrent send restore an already-delivered ciphertext.
          while (peer.sendLock) {
            const activeSend = peer.sendLock;
            await activeSend;
            if (peer.sendLock === activeSend) break;
          }

          if (payload.deliveryAckFor !== undefined || payload.requireDeliveryAck === false) {
            await this.withRatchetLock(peer, async () => {
              // withRatchetLock refreshes the durable outbox and may replace
              // payload objects with fresh deserialized instances. Match the
              // queue head by its stable ratchet packet ID, never by reference.
              const currentHead = peer.pendingPayloads[0];
              if (!currentHead || getRatchetPacketId(currentHead) !== packetId) return;
              const nextQueue = peer.pendingPayloads.slice(1);
              await this.persistPendingPayloads(peer, nextQueue);
              peer.pendingPayloads = nextQueue;
            });
          } else {
            // Transport acceptance is not recipient delivery. A cross-context
            // refresh may replace the payload object while retaining the same
            // packet; keep it queued until the authenticated ACK arrives.
            const currentHead = peer.pendingPayloads[0];
            if (currentHead && getRatchetPacketId(currentHead) === packetId) return;
          }
        }
      } finally {
        peer.flushingPendingPayloads = false;
        if (peer.pendingFlush === flush) peer.pendingFlush = null;
      }
    })();
    peer.pendingFlush = flush;
    return flush;
  }

  /** Forget one peer after its in-flight sends and outbox persistence have settled. */
  public async removePeer(fingerprint: string): Promise<void> {
    const peer = this.peers.get(fingerprint);
    this.blockedPeers.add(fingerprint);
    if (!peer) return;

    peer.removed = true;
    peer.channel?.close();
    peer.channel = null;
    await Promise.allSettled([
      peer.sendLock ?? Promise.resolve(),
      peer.receiveLock ?? Promise.resolve(),
      peer.ratchetLock ?? Promise.resolve(),
      peer.pendingPayloadsLoad ?? Promise.resolve(),
    ]);
    await Promise.allSettled([
      peer.pendingFlush ?? Promise.resolve(),
      peer.pendingPayloadsPersist ?? Promise.resolve(),
    ]);
    // A flush may have queued its final ACK persistence while settling.
    await Promise.allSettled([peer.pendingPayloadsPersist ?? Promise.resolve()]);
    peer.pendingPayloads = [];
    peer.session = null;
    peer.pendingX3dhHeader = null;
    if (this.peers.get(fingerprint) === peer) this.peers.delete(fingerprint);
  }

  /**
   * Remove a bot's group-only P2P session when it leaves every group. A bot
   * that is also a direct contact keeps its independent direct-chat session.
   * The outbox and ratchet snapshot are cleared under the shared lifecycle
   * lock so pre-removal group frames cannot be delivered after a later re-add.
   */
  public async removeGroupPeer(fingerprint: string): Promise<void> {
    if (this.closed) return;
    await withChatLifecycleLock(fingerprint, async () => {
      const isDirectContact = await this.storage?.isPeerContactActive?.(fingerprint);
      if (isDirectContact) return;
      await this.removePeer(fingerprint);
      await Promise.all([
        this.storage?.saveSession?.(`p2p:${fingerprint}`, null),
        this.storage?.savePendingPayloads?.(
          `p2p_pending:${this.identity.fingerprint}:${fingerprint}`,
          [],
        ),
      ]);
    });
  }

  /** Permit a peer again only after the user explicitly re-adds the contact. */
  public allowPeer(fingerprint: string): void {
    if (this.closed) return;
    this.blockedPeers.delete(fingerprint);
  }

  public getPeerState(fingerprint: string): P2PConnectionState | null {
    return this.peers.get(fingerprint)?.channel?.currentState ?? null;
  }

  public listPeers(): string[] {
    return Array.from(this.peers.keys());
  }

  public close(): void {
    if (this.closed) return;
    this.closed = true;
    this.unsubscribeSignaling?.();
    this.unsubscribeSignaling = null;
    this.peers.forEach((peer) => {
      peer.removed = true;
      peer.channel?.close();
    });
    this.peers.clear();
    this.signaling.close();
    this.relay?.close();
  }
}

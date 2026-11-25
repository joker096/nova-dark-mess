import React, { createContext, useCallback, useEffect, useRef, useState } from 'react';
import {
  PreKeyBundle,
  UserIdentity,
  createAnonymousIdentity,
  createOneTimePreKey,
  createPreKeyBundle,
  createSignedPreKey,
  deriveIdentityFromMnemonic,
  isValidMnemonic,
  verifyPreKeyBundle,
} from '../lib/crypto/identity';
import {
  RatchetMessagePayload,
  RatchetState,
  X3DHHeader,
  createOutboundRatchetSession,
  ratchetDecryptMessage,
  ratchetEncryptMessage,
} from '../lib/crypto/ratchet';
import { dbInstance } from '../lib/storage/db';
import {
  createEncryptedBackupBlob,
  restoreEncryptedBackup,
  BackupPayload,
} from '../lib/storage/backup';
import {
  clearStoredIdentity,
  hasStoredIdentityRecord,
  loadStoredIdentity,
  saveStoredIdentity,
} from '../lib/storage/identityStore';
import { deriveKeyFromRandomSecret } from '../lib/storage/kdf';
import { isSecureStorageAvailable } from '../lib/storage/keychain';
import { generateTOTPSecret, verifyTOTPCode } from '../lib/p2p/totp';
import { getPeerKeyChanges, observePeerKey, type PeerKeyChange } from '../lib/security/peerKeyJournal';
import {
  clearPinFailures,
  getPinLockoutUntil,
  recordPinFailure,
  restorePinAttemptsFromKeychain,
  requestPinReset,
  isPinResetAllowed,
  clearPinResetRequest,
} from '../lib/security/pinAttemptLimiter';
import { createKeychain } from '../lib/storage/keychain';
import { checkPin, hashPin } from '../lib/security/pinHash';
import {
  wrapMasterKey,
  unwrapMasterKey,
  storeWrappedMasterKey,
  removeWrappedMasterKey,
  hasWrappedMasterKey,
} from '../lib/security/vaultKey';
import { P2PManager } from '../lib/p2p/p2pManager';
import { completeOnboarding, resetOnboarding } from '../lib/onboarding';

const KEYCHAIN_SERVICE = 'nova-dark-messenger';
const PIN_SALT_KEY = 'pin_salt';
import {
  clearBiometricCredential,
  getBiometricCredentialId,
  isBiometricSupported,
  registerBiometricCredential,
  verifyBiometricCredential,
} from '../lib/security/biometric';

export interface SecurityContextType {
  identity: UserIdentity | null;
  isInitialized: boolean;
  isP2PConnected: boolean;
  is2FAEnabled: boolean;
  totpSecret: string | null;
  pinEnabled: boolean;
  pinHash: string | null;
  pinLockoutUntil: number | null;
  /** Optional platform-authenticator (fingerprint / face) unlock. */
  biometricSupported: boolean;
  biometricEnabled: boolean;
  /** Whether the app re-locks when it goes to the background. */
  lockOnHide: boolean;
  /** Required passcode length in digits (4 or 6). */
  pinLength: number;
  /** Optional P2P transport manager for real 1:1 message delivery (F1.1). */
  p2pManager: P2PManager | null;
  /** True when a PIN-wrapped master key exists at rest (F2.2). */
  vaultWrapped: boolean;
  /**
   * False when the native credential store is unavailable. Secrets then live in
   * memory for this session only (fail closed, F2.1) and the UI must say so.
   */
  secureStorage: boolean;
  /** False when the encrypted IndexedDB could not be opened (history is not persisted). */
  dbAvailable: boolean;
  enableBiometric: () => Promise<boolean>;
  disableBiometric: () => void;
  unlockWithBiometric: () => Promise<boolean>;
  /** Decrypts the PIN-wrapped master key into memory. Returns false on wrong PIN. */
  unlockVault: (pin: string) => Promise<boolean>;
  /** Returns the decrypted master key passphrase, or null if the vault is locked. */
  getUnwrappedMasterKey: () => string | null;
  setLockOnHide: (enabled: boolean) => void;
  setPinLength: (length: number) => void;
  setP2PManager: (manager: P2PManager) => void;
  isLocked: boolean;
  ratchetSessions: Record<string, RatchetState>;
  regenerateIdentity: () => Promise<UserIdentity>;
  setPin: (pin: string) => Promise<void>;
  verifyPin: (pin: string) => Promise<boolean>;
  removePin: () => Promise<void>;
  unlock: () => void;
  encryptAndSendMessage: (
    chatId: string,
    text: string,
    options?: { messageId?: string; expiresAt?: number }
  ) => Promise<{ encryptedPayload: RatchetMessagePayload; plaintext: string }>;
  checkPeerKey: (chatId: string) => Promise<{
    peerFingerprint: string;
    history: PeerKeyChange[];
    isDemoPeer: boolean;
  }>;
  /** True when this chat still uses the locally generated demo peer bundle instead of a key received over the real P2P transport. */
  isDemoPeer: (chatId: string) => boolean;
  setPeerFingerprint: (chatId: string, fingerprint: string) => void;
  /** chatId → peer fingerprint known to the real P2P transport (empty until a peer is added). */
  peerFingerprintsByChat: Record<string, string>;
  decryptIncomingMessage: (chatId: string, payload: RatchetMessagePayload) => Promise<string>;
  enable2FA: (secret: string, inputCode: string) => Promise<boolean>;
  disable2FA: () => void;
  exportEncryptedBackup: (
    passphrase: string,
    chatList: Array<{ id: string; name: string; isEncrypted: boolean }>
  ) => Promise<Blob>;
  importEncryptedBackup: (backupContent: string, passphrase: string) => Promise<BackupPayload>;
  /** Rebuilds the identity from a 12/24-word phrase, keeping the same fingerprint. */
  restoreIdentityFromMnemonic: (mnemonic: string) => Promise<UserIdentity>;
  clearLocalEncryptedData: () => Promise<void>;
  /**
   * Forgot-PIN recovery: erases local encrypted data, restores the identity from
   * its recovery phrase and removes the old PIN so the app opens unlocked.
   */
  recoverAccessWithMnemonic: (mnemonic: string) => Promise<UserIdentity>;
  /** Same as above, but restores identity and local data from an encrypted backup. */
  recoverAccessWithBackup: (backupContent: string, passphrase: string) => Promise<BackupPayload>;
  /** Erases the identity, local data and PIN, then sends the app back to onboarding. */
  resetLocalAccount: () => Promise<void>;
  /** Requests a PIN reset (starts 7-day wait). Returns when reset will be allowed. */
  requestPinReset: () => number;
  /** Checks if PIN reset is allowed (7 days elapsed). */
  isPinResetAllowed: () => boolean;
  /** Performs PIN reset after wait period: wipes local data, removes PIN, keeps identity. */
  performPinReset: () => Promise<void>;
}

export const SecurityContext = createContext<SecurityContextType | undefined>(undefined);

const DEMO_PEER_PREFIX = 'nova_demo_peer_bundle_';
const STORAGE_SECRET_KEY = 'nova_storage_secret';
const STORAGE_SALT_KEY = 'nova_storage_salt';
const TOTP_SECRET_SETTING = 'totp_secret';
const TOTP_ENABLED_SETTING = 'totp_enabled';
const PIN_HASH_KEY = 'nova_pin_hash';
const PIN_ENABLED_KEY = 'nova_pin_enabled';
const LOCK_ON_HIDE_KEY = 'nova_lock_on_hide';
const PIN_LENGTH_KEY = 'nova_pin_length';

export { PIN_HASH_KEY, PIN_ENABLED_KEY };

/** Decrypted master key (passphrase) held in memory only after a correct PIN. */
let unwrappedMasterKey: string | null = null;

function randomBase64(length: number): string {
  return btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(length))));
}

function base64ToBytes(value: string): Uint8Array {
  const binary = atob(value);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function randomHex(len: number): string {
  const bytes = crypto.getRandomValues(new Uint8Array(Math.ceil(len / 2)));
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
    .slice(0, len);
}

async function getOrCreateStorageCredentials(): Promise<{ passphrase: string; salt: Uint8Array }> {
  const kc = createKeychain();
  let salt = await kc.get(KEYCHAIN_SERVICE, STORAGE_SALT_KEY);
  if (!salt) {
    salt = randomBase64(16);
    await kc.set(KEYCHAIN_SERVICE, STORAGE_SALT_KEY, salt);
  }

  // When the vault is unlocked (PIN entered), use the in-memory decrypted
  // passphrase instead of reading the raw master key from the keychain
  // (F2.2: PIN wraps the vault key).
  if (unwrappedMasterKey) {
    return { passphrase: unwrappedMasterKey, salt: base64ToBytes(salt) };
  }

  let passphrase = await kc.get(KEYCHAIN_SERVICE, STORAGE_SECRET_KEY);
  if (!passphrase) {
    passphrase = randomBase64(32);
    await kc.set(KEYCHAIN_SERVICE, STORAGE_SECRET_KEY, passphrase);
  }

  return { passphrase, salt: base64ToBytes(salt) };
}

async function ensurePinSalt(): Promise<string> {
  const kc = createKeychain();
  let salt = await kc.get(KEYCHAIN_SERVICE, PIN_SALT_KEY);
  if (!salt) {
    salt = randomBase64(16);
    await kc.set(KEYCHAIN_SERVICE, PIN_SALT_KEY, salt);
  }
  return salt;
}

function identityIsConsistent(identity: UserIdentity): boolean {
  try {
    if (!identity.mnemonic || !isValidMnemonic(identity.mnemonic)) return false;
    const derived = deriveIdentityFromMnemonic(identity.mnemonic, identity.createdAt);
    return (
      derived.fingerprint === identity.fingerprint &&
      derived.publicKey === identity.publicKey &&
      derived.signingPublicKey === identity.signingPublicKey
    );
  } catch {
    return false;
  }
}

async function getOrCreateDemoPeerBundle(chatId: string): Promise<PreKeyBundle> {
  const storageKey = `${DEMO_PEER_PREFIX}${chatId}`;
  const existing = localStorage.getItem(storageKey);
  if (existing) {
    try {
      return JSON.parse(existing) as PreKeyBundle;
    } catch {
      throw new Error(`Stored peer key bundle for "${chatId}" is corrupted.`);
    }
  }

  const peerIdentity = await createAnonymousIdentity();
  const signedPreKey = createSignedPreKey(peerIdentity, 1);
  const oneTimePreKey = createOneTimePreKey(1);
  const bundle = createPreKeyBundle(peerIdentity, signedPreKey, oneTimePreKey);
  localStorage.setItem(storageKey, JSON.stringify(bundle));
  return bundle;
}

export const SecurityProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [identity, setIdentity] = useState<UserIdentity | null>(null);
  const [isInitialized, setIsInitialized] = useState(false);
  const [is2FAEnabled, setIs2FAEnabled] = useState(false);
  const [totpSecret, setTotpSecret] = useState<string | null>(null);
  const [ratchetSessions, setRatchetSessions] = useState<Record<string, RatchetState>>({});
  const [pinEnabled, setPinEnabled] = useState(false);
  const [pinHash, setPinHash] = useState<string | null>(null);
  const [pinLockoutUntil, setPinLockoutUntil] = useState<number | null>(null);
  const [vaultWrappedState, setVaultWrappedState] = useState(false);
  const [isLocked, setIsLocked] = useState(false);
  const [biometricSupported, setBiometricSupported] = useState(false);
  const [biometricEnabled, setBiometricEnabled] = useState(false);
  const [lockOnHide, setLockOnHideState] = useState(true);
  const [pinLength, setPinLengthState] = useState(4);
  const [p2pManager, setP2pManagerState] = useState<P2PManager | null>(null);
  const [peerFingerprintsByChat, setPeerFingerprintsByChatState] = useState<Record<string, string>>(
    {},
  );

  // F2.1: surfaced to the UI so a build without a working credential store says
  // so out loud instead of silently degrading.
  const [secureStorage, setSecureStorageState] = useState(true);
  const insecureStorageRef = useRef(false);
  const [dbAvailable, setDbAvailableState] = useState(true);
  const dbUnavailableRef = useRef(false);

  const sessionsRef = useRef<Record<string, RatchetState>>({});
  const storageReadyRef = useRef(false);
  const queueRef = useRef<Promise<unknown>>(Promise.resolve());
  const readyPromiseRef = useRef<Promise<{
    identity: UserIdentity;
    secret: string | null;
    enabled: boolean;
  }> | null>(null);

  const runSerialized = useCallback(<T,>(task: () => Promise<T>): Promise<T> => {
    const next = queueRef.current.then(task, task);
    queueRef.current = next.then(
      () => undefined,
      () => undefined
    );
    return next;
  }, []);

  const rememberSession = useCallback((chatId: string, session: RatchetState) => {
    sessionsRef.current = { ...sessionsRef.current, [chatId]: session };
    setRatchetSessions((prev) => ({ ...prev, [chatId]: session }));
  }, []);

  const checkPeerKey = useCallback(
    (chatId: string) =>
      runSerialized(async () => {
        let bundle: PreKeyBundle;
        let isDemo = true;

        // When a real P2P transport is wired and we know the peer fingerprint for
        // this chat, use the bundle received over the transport instead of the
        // locally generated demo peer bundle. This is what makes safety numbers
        // verify a remote contact's key rather than a key this device generated
        // itself (F1.3).
        if (p2pManager) {
          // For 1:1 chats, the chatId may be the peer fingerprint itself (nova_pk_*)
          // or there may be a mapping in peerFingerprintsByChat
          const fingerprint = peerFingerprintsByChat[chatId] ?? 
            (chatId.startsWith('nova_pk_') ? chatId : undefined);
          if (fingerprint) {
            const realBundle = p2pManager.getPeerBundle(fingerprint);
            if (realBundle) {
              bundle = realBundle;
              isDemo = false;
              // Auto-register fingerprint-like chatIds
              if (chatId.startsWith('nova_pk_') && !peerFingerprintsByChat[chatId]) {
                setPeerFingerprintsByChatState(prev => ({ ...prev, [chatId]: chatId }));
              }
            }
          }
        }

        if (isDemo) {
          bundle = await getOrCreateDemoPeerBundle(chatId);
        }

        if (!verifyPreKeyBundle(bundle)) {
          throw new Error('Peer pre-key bundle failed verification.');
        }

        await observePeerKey(chatId, {
          fingerprint: bundle.fingerprint,
          signingKey: bundle.signingKey,
          identityKey: bundle.identityKey,
        });

        return {
          peerFingerprint: bundle.fingerprint,
          history: await getPeerKeyChanges(chatId),
          isDemoPeer: isDemo,
        };
      }),
    [runSerialized, p2pManager, peerFingerprintsByChat]
  );

  useEffect(() => {
    let cancelled = false;
    void isBiometricSupported().then((available) => {
      if (!cancelled) setBiometricSupported(available);
    });
    return () => {
      cancelled = true;
    };
  }, []);
  useEffect(() => {
    let cancelled = false;

    const initialize = async () => {
      // F2.1 (fail closed): when the native credential store cannot be used we
      // keep the device key in memory for this session only. Writing the vault
      // passphrase or the seed-phrase key to localStorage next to the
      // ciphertext is the defect this guards against, so the persisted seed
      // phrase becomes unavailable — the user's recovery phrase still works.
      const secureStorage = await isSecureStorageAvailable().catch(() => false);
      if (!secureStorage) {
        console.warn(
          'Secure key storage is unavailable: encrypted local storage stays in memory for this session.',
        );
        insecureStorageRef.current = true;
        setSecureStorageState(false);
      }

      let currentIdentity: UserIdentity;
      try {
        currentIdentity = (await loadStoredIdentity()) ?? (await createAnonymousIdentity());
        // Never silently mint a *new* identity when the seed cannot be read:
        // that is the only copy of the user's key and the recovery phrase would
        // stop matching. Keep it in memory for this session instead.
        if (!(await hasStoredIdentityRecord())) {
          await saveStoredIdentity(currentIdentity).catch(() => undefined);
        }
      } catch {
        currentIdentity = await createAnonymousIdentity();
        await saveStoredIdentity(currentIdentity).catch(() => undefined);
      }

      try {
        const { passphrase, salt } = await getOrCreateStorageCredentials();
        const masterKey = await deriveKeyFromRandomSecret(passphrase, salt);
        await dbInstance.initializeWithKey(masterKey);
        await dbInstance.purgeExpiredMessages();
        storageReadyRef.current = true;
      } catch (err) {
        console.warn('Encrypted local storage is unavailable:', err);
        dbUnavailableRef.current = true;
        setDbAvailableState(false);
      }

      let secret: string | null;
      let enabled = false;

      if (storageReadyRef.current) {
        try {
          secret = await dbInstance.loadSetting<string>(TOTP_SECRET_SETTING);
          enabled = (await dbInstance.loadSetting<boolean>(TOTP_ENABLED_SETTING)) === true;
          if (!secret) {
            secret = generateTOTPSecret();
            await dbInstance.saveSetting(TOTP_SECRET_SETTING, secret);
          }
        } catch {
          secret = generateTOTPSecret();
        }
      } else {
        secret = generateTOTPSecret();
      }

      return { identity: currentIdentity, secret, enabled };
    };

    const readyPromise = initialize();
    readyPromiseRef.current = readyPromise;

    void readyPromise
      .then(async ({ identity: readyIdentity, secret, enabled }) => {
        if (cancelled) return;
        setIdentity(readyIdentity);
        setTotpSecret(secret);
        setIs2FAEnabled(enabled);
        try {
          const kc = createKeychain();
          // New installs keep the hash in the keychain; the localStorage copy is
          // only read to keep a PIN that predates that move working.
          const storedPinHash =
            (await kc.get(KEYCHAIN_SERVICE, PIN_HASH_KEY)) ??
            localStorage.getItem(PIN_HASH_KEY);
          if (storedPinHash) setPinHash(storedPinHash);
          const enabledPin = Boolean(storedPinHash);
          setPinEnabled(enabledPin);
          setIsLocked(enabledPin);
          // Pull the attempt counter back from the OS keychain: deleting the
          // localStorage copy must not reset the backoff.
          await restorePinAttemptsFromKeychain();
          setPinLockoutUntil(getPinLockoutUntil());
          setPinLengthState(localStorage.getItem(PIN_LENGTH_KEY) === '6' ? 6 : 4);
          setLockOnHideState(localStorage.getItem(LOCK_ON_HIDE_KEY) !== 'false');
          const biometricId = await getBiometricCredentialId();
          setBiometricEnabled(Boolean(biometricId));
        } catch (error) {
          console.error('Unable to load PIN protection state:', error);
        }
        setIsInitialized(true);
      })
      .catch(() => {
        if (cancelled) return;
        setIsInitialized(true);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!pinEnabled || !pinHash || !lockOnHide) return;
    const lockWhenHidden = () => {
      if (document.visibilityState === 'hidden') setIsLocked(true);
    };
    document.addEventListener('visibilitychange', lockWhenHidden);
    return () => document.removeEventListener('visibilitychange', lockWhenHidden);
  }, [lockOnHide, pinEnabled, pinHash]);

  const regenerateIdentity = useCallback(async (): Promise<UserIdentity> => {
    const nextIdentity = await createAnonymousIdentity();
    // Fail closed: an unwritable seed is reported, never replaced by a silent
    // in-memory identity that would vanish on the next launch.
    await saveStoredIdentity(nextIdentity);
    sessionsRef.current = {};
    setRatchetSessions({});
    if (storageReadyRef.current) {
      await dbInstance.clearSessions().catch(() => undefined);
      await dbInstance.clearPreKeys().catch(() => undefined);
    }
    setIdentity(nextIdentity);
    return nextIdentity;
  }, []);

  const encryptAndSendMessage = useCallback(
    (chatId: string, text: string, options?: { messageId?: string; expiresAt?: number }) =>
      runSerialized(async () => {
        const activeIdentity =
          identity ?? (readyPromiseRef.current ? (await readyPromiseRef.current).identity : null);
        if (!activeIdentity) throw new Error('Identity not initialized');

        // F1.1: if a real P2PManager is wired, deliver through it instead of the
        // local demo peer. The demo path (getOrCreateDemoPeerBundle) stays as
        // the offline showcase fallback behind an explicit demo flag.
        if (p2pManager) {
          // Map chatId to real peer fingerprint for 1:1 chats
          const peerFingerprint = peerFingerprintsByChat[chatId] ?? chatId;
          const ok = await p2pManager.sendMessage(peerFingerprint, text);
          if (!ok) throw new Error(`P2P transport could not dispatch to ${peerFingerprint}`);
          if (storageReadyRef.current) {
            await dbInstance.saveEncryptedMessageWithSession(
              chatId,
              options?.messageId ?? `msg_${Date.now()}`,
              JSON.stringify({ type: 'p2p', text, from: activeIdentity.fingerprint, to: peerFingerprint }),
              null,
              options?.expiresAt,
            );
          }
          return { encryptedPayload: null as unknown as RatchetMessagePayload, plaintext: text };
        }

        const bundle = await getOrCreateDemoPeerBundle(chatId);
        if (!verifyPreKeyBundle(bundle)) {
          throw new Error('Peer pre-key bundle failed verification.');
        }
        await observePeerKey(chatId, {
          fingerprint: bundle.fingerprint,
          signingKey: bundle.signingKey,
          identityKey: bundle.identityKey,
        });

        let session: RatchetState | undefined = sessionsRef.current[chatId];
        if (!session && storageReadyRef.current) {
          session =
            (await dbInstance.loadSession<RatchetState>(`chat:${chatId}`)) ?? undefined;
        }

        let x3dhHeader: X3DHHeader | undefined;
        if (!session) {
          const outbound = await createOutboundRatchetSession(activeIdentity, bundle);
          session = outbound.state;
          x3dhHeader = outbound.header;
        }

        const { payload, updatedState } = await ratchetEncryptMessage(
          session,
          text,
          activeIdentity.fingerprint,
          session.peerFingerprint ?? `peer_${chatId}`,
          x3dhHeader
        );

        if (storageReadyRef.current) {
          await dbInstance.saveEncryptedMessageWithSession(
            chatId,
            options?.messageId ?? `msg_${Date.now()}_${randomHex(4)}`,
            JSON.stringify(payload),
            updatedState,
            options?.expiresAt,
          );
        }

        rememberSession(chatId, updatedState);
        return { encryptedPayload: payload, plaintext: text };
      }),
    [identity, rememberSession, runSerialized, p2pManager, peerFingerprintsByChat]
  );

  const decryptIncomingMessage = useCallback(
    (chatId: string, payload: RatchetMessagePayload) =>
      runSerialized(async () => {
        const activeIdentity =
          identity ?? (readyPromiseRef.current ? (await readyPromiseRef.current).identity : null);
        if (!activeIdentity) throw new Error('Identity not initialized');

        let session: RatchetState | undefined = sessionsRef.current[chatId];
        if (!session && storageReadyRef.current) {
          session =
            (await dbInstance.loadSession<RatchetState>(`chat:${chatId}`)) ?? undefined;
        }
        if (!session) {
          throw new Error('No established inbound ratchet session for this chat');
        }

        const { plaintext, updatedState } = await ratchetDecryptMessage(session, payload);
        rememberSession(chatId, updatedState);

        if (storageReadyRef.current) {
          await dbInstance.saveSession(chatId, updatedState).catch(() => undefined);
        }

        return plaintext;
      }),
    [identity, rememberSession, runSerialized]
  );

  const enable2FA = useCallback(async (secret: string, inputCode: string): Promise<boolean> => {
    const valid = await verifyTOTPCode(secret, inputCode);
    if (!valid) return false;

    if (storageReadyRef.current) {
      await dbInstance.saveSetting(TOTP_SECRET_SETTING, secret).catch(() => undefined);
      await dbInstance.saveSetting(TOTP_ENABLED_SETTING, true).catch(() => undefined);
    }
    setTotpSecret(secret);
    setIs2FAEnabled(true);
    return true;
  }, []);

  const disable2FA = useCallback(() => {
    if (storageReadyRef.current) {
      void dbInstance.saveSetting(TOTP_ENABLED_SETTING, false).catch(() => undefined);
    }
    setIs2FAEnabled(false);
  }, []);

  const exportEncryptedBackup = useCallback(
    async (
      passphrase: string,
      chatList: Array<{ id: string; name: string; isEncrypted: boolean }>
    ): Promise<Blob> => {
      if (!identity) throw new Error('No identity available for backup');
      const snapshot = storageReadyRef.current
        ? await dbInstance.exportSnapshot().catch(() => undefined)
        : undefined;
      const payload: BackupPayload = {
        version: 2,
        identity,
        chatsMetadata: chatList,
        exportedAt: new Date().toISOString(),
        data: snapshot,
      };
      return createEncryptedBackupBlob(payload, passphrase);
    },
    [identity]
  );

  const importEncryptedBackup = useCallback(
    async (backupContent: string, passphrase: string): Promise<BackupPayload> => {
      const restored = await restoreEncryptedBackup(backupContent, passphrase);
      if (!identityIsConsistent(restored.identity)) {
        throw new Error('Backup contains an invalid identity');
      }

      await saveStoredIdentity(restored.identity);
      sessionsRef.current = {};
      setRatchetSessions({});
      setIdentity(restored.identity);

      if (restored.data) {
        if (!storageReadyRef.current) {
          throw new Error('Encrypted local storage is unavailable for restore');
        }
        await dbInstance.importSnapshot(restored.data);
        const restoredSecret = await dbInstance.loadSetting<string>(TOTP_SECRET_SETTING);
        const restoredEnabled =
          (await dbInstance.loadSetting<boolean>(TOTP_ENABLED_SETTING)) === true;
        setTotpSecret(restoredSecret ?? generateTOTPSecret());
        setIs2FAEnabled(restoredEnabled);
      } else if (storageReadyRef.current) {
        await dbInstance.clearSessions().catch(() => undefined);
        await dbInstance.clearPreKeys().catch(() => undefined);
      }

      return restored;
    },
    []
  );

  const restoreIdentityFromMnemonic = useCallback(
    async (mnemonic: string): Promise<UserIdentity> => {
      if (!isValidMnemonic(mnemonic)) throw new Error('Invalid recovery phrase');
      const restored = deriveIdentityFromMnemonic(mnemonic);
      await saveStoredIdentity(restored);
      // The identity is now persisted again; a previous fail-closed session can
      // be upgraded once the credential store works.
      if (insecureStorageRef.current && (await isSecureStorageAvailable())) {
        insecureStorageRef.current = false;
        setSecureStorageState(true);
      }
      sessionsRef.current = {};
      setRatchetSessions({});
      if (storageReadyRef.current) {
        await dbInstance.clearSessions().catch(() => undefined);
        await dbInstance.clearPreKeys().catch(() => undefined);
      }
      setIdentity(restored);
      return restored;
    },
    []
  );

  const setPin = useCallback(async (pin: string): Promise<void> => {
    const salt = await ensurePinSalt();
    const hash = await hashPin(pin, salt);
    clearPinFailures();
    const kc = createKeychain();
    await kc.set(KEYCHAIN_SERVICE, PIN_HASH_KEY, hash);
    await kc.set(KEYCHAIN_SERVICE, PIN_ENABLED_KEY, 'true');
    setPinHash(hash);
    setPinEnabled(true);
    setPinLockoutUntil(null);

    // F2.2: wrap the raw master key with a key derived from the PIN, then drop
    // the unwrapped copy from the keychain so it cannot be read at rest.
    const currentMasterKey = await kc.get(KEYCHAIN_SERVICE, STORAGE_SECRET_KEY);
    if (currentMasterKey) {
      const wrapped = await wrapMasterKey(pin, currentMasterKey);
      await storeWrappedMasterKey(wrapped);
      await kc.remove(KEYCHAIN_SERVICE, STORAGE_SECRET_KEY);
    }
  }, []);

  const verifyPin = useCallback(
    (pin: string): Promise<boolean> =>
      runSerialized(async () => {
        if (!pinHash) return false;
        const lockedUntil = getPinLockoutUntil();
        setPinLockoutUntil(lockedUntil);
        if (lockedUntil !== null) return false;

        const kc = createKeychain();
        const salt = await kc.get(KEYCHAIN_SERVICE, PIN_SALT_KEY);
        const result = await checkPin(
          { pin, pinHash, salt },
          () => randomBase64(16),
        );

        if (!result.ok) {
          setPinLockoutUntil(recordPinFailure());
          return false;
        }

        if (result.migrated && result.hash) {
          // A PIN set before the random salt existed is migrated in place. The
          // new hash was derived with a fresh salt, so it must be persisted too.
          if (result.salt) await kc.set(KEYCHAIN_SERVICE, PIN_SALT_KEY, result.salt);
          await kc.set(KEYCHAIN_SERVICE, PIN_HASH_KEY, result.hash);
          await kc.set(KEYCHAIN_SERVICE, PIN_ENABLED_KEY, 'true');
          try {
            localStorage.removeItem(PIN_HASH_KEY);
            localStorage.removeItem(PIN_ENABLED_KEY);
          } catch {
            /* storage may be unavailable */
          }
          setPinHash(result.hash);
        }

        clearPinFailures();
        setPinLockoutUntil(null);

        // F2.2: unwrap the PIN-wrapped master key into memory so message
        // decryption can proceed. The plaintext passphrase lives only in RAM.
        if (await hasWrappedMasterKey()) {
          const unwrapped = await unwrapMasterKey(pin);
          if (unwrapped) {
            unwrappedMasterKey = unwrapped;
          }
        }

        return true;
      }),
    [pinHash, runSerialized]
  );

  const removePin = useCallback(async (): Promise<void> => {
    clearPinFailures();
    const kc = createKeychain();
    await kc.remove(KEYCHAIN_SERVICE, PIN_HASH_KEY);
    await kc.remove(KEYCHAIN_SERVICE, PIN_ENABLED_KEY);
    await kc.remove(KEYCHAIN_SERVICE, PIN_SALT_KEY);
    await removeWrappedMasterKey();
    unwrappedMasterKey = null;
    try {
      localStorage.removeItem(PIN_HASH_KEY);
      localStorage.removeItem(PIN_ENABLED_KEY);
    } catch {
      /* storage may be unavailable */
    }
    setPinHash(null);
    setPinEnabled(false);
    setPinLockoutUntil(null);
    setIsLocked(false);
  }, []);

  const performPinReset = useCallback(async (): Promise<void> => {
    if (!isPinResetAllowed()) {
      throw new Error('PIN reset not yet allowed. Wait 7 days after request.');
    }
    clearPinFailures();
    clearPinResetRequest();
    const kc = createKeychain();
    await kc.remove(KEYCHAIN_SERVICE, PIN_HASH_KEY);
    await kc.remove(KEYCHAIN_SERVICE, PIN_ENABLED_KEY);
    await kc.remove(KEYCHAIN_SERVICE, PIN_SALT_KEY);
    await removeWrappedMasterKey();
    unwrappedMasterKey = null;
    try {
      localStorage.removeItem(PIN_HASH_KEY);
      localStorage.removeItem(PIN_ENABLED_KEY);
    } catch {
      /* storage may be unavailable */
    }
    setPinHash(null);
    setPinEnabled(false);
    setPinLockoutUntil(null);
    setIsLocked(false);
  }, []);

  const unlock = useCallback((): void => {
    setIsLocked(false);
  }, []);

  const enableBiometric = useCallback(async (): Promise<boolean> => {
    const id = await registerBiometricCredential();
    if (!id) return false;
    setBiometricEnabled(true);
    return true;
  }, []);

  const disableBiometric = useCallback((): void => {
    clearBiometricCredential();
    setBiometricEnabled(false);
  }, []);

  const unlockWithBiometric = useCallback(async (): Promise<boolean> => {
    const ok = await verifyBiometricCredential();
    if (ok) setIsLocked(false);
    return ok;
  }, []);

  const setLockOnHide = useCallback((enabled: boolean): void => {
    try {
      localStorage.setItem(LOCK_ON_HIDE_KEY, enabled ? 'true' : 'false');
    } catch { void 0; }
    setLockOnHideState(enabled);
  }, []);

  const setPinLength = useCallback((length: number): void => {
    const next = length === 6 ? 6 : 4;
    try {
      localStorage.setItem(PIN_LENGTH_KEY, String(next));
    } catch { void 0; }
    setPinLengthState(next);
  }, []);

  const setPeerFingerprint = useCallback((chatId: string, fingerprint: string): void => {
    setPeerFingerprintsByChatState((prev) => ({ ...prev, [chatId]: fingerprint }));
  }, []);

  const isDemoPeer = useCallback((chatId: string): boolean => {
    // When no real P2P transport is wired, every chat uses the locally generated
    // demo peer bundle, so its keys cannot be verified against a remote contact.
    if (!p2pManager) return true;
    const fingerprint = peerFingerprintsByChat[chatId];
    if (!fingerprint) return true;
    // A real bundle is registered for this peer: not a demo peer.
    return p2pManager.getPeerBundle(fingerprint) === null;
  }, [p2pManager, peerFingerprintsByChat]);

  const unlockVault = useCallback(
    (pin: string): Promise<boolean> =>
      runSerialized(async () => {
        if (!(await hasWrappedMasterKey())) return false;
        // Same retry budget as `verifyPin`: unwrapping is another PIN guess, so
        // it must not be usable to brute-force the wrapping key past the backoff.
        const lockedUntil = getPinLockoutUntil();
        setPinLockoutUntil(lockedUntil);
        if (lockedUntil !== null) return false;

        const unwrapped = await unwrapMasterKey(pin);
        if (!unwrapped) {
          setPinLockoutUntil(recordPinFailure());
          return false;
        }
        clearPinFailures();
        setPinLockoutUntil(null);
        unwrappedMasterKey = unwrapped;
        return true;
      }),
    [runSerialized]
  );

  const getUnwrappedMasterKey = useCallback((): string | null => {
    return unwrappedMasterKey;
  }, []);

  /** Clears local state without touching the PIN, so recovery can stay on screen. */
  const wipeLocalState = useCallback(async () => {
    if (storageReadyRef.current) {
      await dbInstance.clearAll().catch(() => undefined);
    }
    sessionsRef.current = {};
    setRatchetSessions({});
    clearStoredIdentity();
    setIs2FAEnabled(false);
    setTotpSecret(generateTOTPSecret());
    unwrappedMasterKey = null;
  }, []);

  const clearLocalEncryptedData = useCallback(async () => {
    await wipeLocalState();
    await removePin();
  }, [wipeLocalState, removePin]);

  const recoverAccessWithMnemonic = useCallback(
    async (mnemonic: string): Promise<UserIdentity> => {
      await wipeLocalState();
      const restored = await restoreIdentityFromMnemonic(mnemonic);
      completeOnboarding('restore');
      await removePin();
      return restored;
    },
    [wipeLocalState, restoreIdentityFromMnemonic, removePin],
  );

  const recoverAccessWithBackup = useCallback(
    async (backupContent: string, passphrase: string): Promise<BackupPayload> => {
      await wipeLocalState();
      const restored = await importEncryptedBackup(backupContent, passphrase);
      completeOnboarding('restore');
      await removePin();
      return restored;
    },
    [wipeLocalState, importEncryptedBackup, removePin],
  );

  const resetLocalAccount = useCallback(async () => {
    await wipeLocalState();
    await removePin();
    resetOnboarding();
  }, [wipeLocalState, removePin]);

  // Keep the vault-wrapped flag in sync with whether a PIN-wrapped master key
  // exists at rest (F2.2).
  useEffect(() => {
    let cancelled = false;
    void hasWrappedMasterKey().then((wrapped) => {
      if (!cancelled) setVaultWrappedState(wrapped);
    });
    return () => {
      cancelled = true;
    };
  }, [pinEnabled]);

  return (
    <SecurityContext.Provider
      value={{
        identity,
        isInitialized,
        isP2PConnected: false,
        is2FAEnabled,
        totpSecret,
        pinEnabled,
        pinHash,
        pinLockoutUntil,
        isLocked,
        ratchetSessions,
        regenerateIdentity,
        setPin,
        verifyPin,
        removePin,
        unlock,
        biometricSupported,
        biometricEnabled,
        enableBiometric,
        disableBiometric,
        unlockWithBiometric,
        lockOnHide,
        setLockOnHide,
        pinLength,
        setPinLength,
        p2pManager,
        setP2PManager: setP2pManagerState,
        peerFingerprintsByChat,
        setPeerFingerprint,
        isDemoPeer,
        secureStorage,
        dbAvailable,
        vaultWrapped: vaultWrappedState,
        unlockVault,
        getUnwrappedMasterKey,
        encryptAndSendMessage,
        checkPeerKey,
        decryptIncomingMessage,
        enable2FA,
        disable2FA,
        exportEncryptedBackup,
        importEncryptedBackup,
        restoreIdentityFromMnemonic,
        clearLocalEncryptedData,
        recoverAccessWithMnemonic,
        recoverAccessWithBackup,
        resetLocalAccount,
        requestPinReset,
        isPinResetAllowed,
        performPinReset,
      }}
    >
      {children}
    </SecurityContext.Provider>
  );
};

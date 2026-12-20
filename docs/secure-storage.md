# Secure storage & deletion guarantees

Scope: where Nova Dark Messenger keeps data at rest, what "delete" actually
means on each platform we ship, and what a native secure-storage design would
have to change. This is the remaining work of roadmap Phase 1.5.

The honest summary up front: message content is encrypted at rest. On desktop
and iOS the passphrase that unlocks it lives in the OS credential store; on
Android it is encrypted with an AES-256 key held by AndroidKeyStore and written
to an app-private file. The Android JNI keychain has now passed its automated
set/get/remove startup probe and a PIN-protected cold-process-restart flow on a
GitHub-hosted Android API 35 x86_64 emulator (19 Dec 2026, Android E2E run
#1623, source HEAD `813a3489`). A physical handset and direct inspection of
the Keystore alias/file contents remain unverified. In the browser build the
key and ciphertext share origin storage. Deleted records are not guaranteed to
be physically erased on any platform. Neither is a data-loss bug — both are
the difference between "hidden from another app" and "unrecoverable from the
device".

## What is stored today

| Data | Where | Protection |
| --- | --- | --- |
| Messages, chats, sessions, drafts, media metadata | IndexedDB `NovaDarkMessengerDB` v2 (`src/lib/storage/db.ts`, stores such as `encrypted_messages`) | AES-GCM per record with the app master key |
| Storage passphrase + salt | OS keychain accounts (`nova_storage_secret` / `nova_storage_salt`), minted once per install by `getOrCreateStorageCredentials()` in `src/context/SecurityContext.tsx`. Inside the app shell there is no fallback: if the native store is unavailable the app runs with in-memory keys and says so in Settings. Only the browser dev build uses localStorage `nova_keychain_*` | Keychain/Keystore on a device. The AES-GCM key is derived from them at startup and kept only in memory |
| PIN hash (and salt, enabled flag) | OS keychain accounts; legacy `nova_pin_hash` / `nova_pin_enabled` / `nova_pin_length` localStorage entries are migrated when read | Argon2id (`32 MiB`, 2 passes, parallelism 1) with a per-device random salt; old PBKDF2-SHA-256 (600,000 iterations, including the fixed `nova-pin-v1` salt) is verified once and upgraded on successful PIN entry (`src/lib/security/pinHash.ts`) |
| PIN attempt state | `nova_pin_attempts_v1` and reset-request timestamp (localStorage) | Plain JSON, not cryptographically protected. A person who can clear or modify app/WebView storage can reset or alter the retry counter; this is a usability backoff, not a hardware-enforced anti-brute-force boundary (`src/lib/security/pinAttemptLimiter.ts`) |
| Peer key baseline, theme, onboarding, premium license | origin-local storage | none |

Only the browser development build stores both the passphrase and ciphertext in
origin storage. The packaged Tauri app has no localStorage fallback: when its
native credential store is unavailable, the app fails closed and keeps any
session-only key material in memory rather than writing it beside ciphertext.
AES-GCM at rest protects records from casual inspection, but a rooted device or
compromised running process remains outside that guarantee. Desktop, iOS and
Android now have native OS credential-store paths. Android's runtime round trip
is verified on a CI emulator; physical-device inspection and confirmation of
the key's hardware backing remain open (caveat 1).

`src/lib/storage/keychain.ts` is where that gap is being closed. Inside the
Tauri shell, `createKeychain()` returns an OS-backed store:
`src-tauri/src/keychain.rs` exposes `keychain_get`, `keychain_set` and
`keychain_remove`, backed by the `keyring` crate on Windows/macOS/Linux
(Credential Manager, Keychain, Secret Service), the Security framework on iOS
(generic-password items), and AndroidKeyStore over JNI on Android. The storage
passphrase and salt, the device secret that decrypts the seed phrase, and the
PIN hash/salt all go through it. Values written by older builds under
`nova_keychain_*` are moved into the OS store on first read and the localStorage
copy is dropped.

On Android the JVM is captured from the WebView in `setup` via
`with_webview` + `jni_handle().exec(...)` and stored as a `JavaVM`; there is no
public Tauri `AndroidApp`/`activity()` API. `keychain_available()` returns `true`
there only after that handle is captured. The full native picture, including the
JNI rules and build checks, is in
[docs/TAURI-ANDROID-GUIDE.md](TAURI-ANDROID-GUIDE.md).

Two caveats matter for the guarantee above:

1. **Android runtime is verified on a CI emulator; physical-device inspection remains open.**
   The backend asks AndroidKeyStore to generate a per-account, non-exportable
   AES-256 key (`KeyGenerator` + `KeyGenParameterSpec`, GCM, no padding) and
   encrypts the value
   with `AES/GCM/NoPadding`, and writes
   `MAGIC | u32 BE iv_len | iv | ciphertext` to
   `<filesDir>/keystore/<hex(account)>.bin`. The key is not exported by this
   code. Android may protect it in a TEE/StrongBox or use a software-backed
   provider depending on the device; this code neither requests StrongBox nor
   checks `KeyInfo`/attestation, so hardware backing is not yet verified.
   `remove` deletes both the blob and alias. On 19 Dec 2026, Android E2E run
   [#1623](https://github.com/joker096/nova-dark-mess/actions/runs/50476793655)
   passed on source HEAD `813a3489`. Startup's `isSecureStorageAvailable()`
   probe exercised native set/get/remove; the end-to-end scenario then created a
   PIN, force-stopped the app process, cold-launched it, verified the PIN lock,
   rejected an incorrect PIN, accepted the correct PIN, and restored a P2P
   contact from the encrypted vault. This proves the runtime round trip and PIN
   persistence on the CI emulator, not on a physical handset and not by direct
   inspection of `<filesDir>/keystore/*.bin` or the AndroidKeyStore alias. If a
   native call throws, `keychain.ts` raises; see below.
2. **Errors fail closed (since 2026-11-20).** `keychain.ts` has no localStorage
   branch inside the Tauri shell: `keychain_available() === false`, a missing
   `invoke` bridge or any native error throws `KeychainUnavailableError`, and
   `SecurityContext` then keeps key material in memory for the session, reports
   `secureStorage: false`, and Settings shows a warning. The raw master key is
   therefore never written next to the ciphertext, even when the Keystore call
   fails. Two deliberate exceptions remain: a pre-keychain `nova_keychain_*`
   copy is still read once so an existing install is not locked out (and is
   deleted after the OS store accepts it), and an existing but undecryptable
   identity record is never replaced by a freshly minted identity.

The browser build is a development target with no OS store at all, and
`android:allowBackup` is now `false` in the generated manifest, so Android auto
backup no longer copies the WebView directory off-device. The CI emulator confirms the native path and cold-start PIN flow. Treat this as
runtime evidence for the emulator only; the physical device's backing level
(TEE, StrongBox or software provider) and direct inspection of the encrypted
blob/alias remain outstanding.

## What deletion means today

Two mechanisms exist, and both are best effort by design:

1. **In-memory wipe** — `secureWipe` / `secureWipeMessage`
   (`src/lib/security/secureWipe.ts`) overwrite sensitive fields (text, media
   URLs, poll, location, sticker, reply reference) and zero out `ArrayBuffer`s
   and typed arrays in place. JavaScript strings are immutable and
   interned, so a wiped string object may still exist in the heap until the GC
   reclaims it. The wipe shortens the window; it does not scrub the heap.
2. **Persistent cleanup** — `purgeExpiredMessages()` in
   `src/lib/storage/db.ts` deletes expired encrypted records on startup, before
   storage reads and exports, and from the active chat. Deleting an IndexedDB
   record removes the key/value from the object store; the underlying bytes on
   disk are another matter.

Coverage: `src/lib/security/secureWipe.test.ts`,
`src/lib/security/pinAttemptLimiter.test.ts` for the retry/backoff logic, and
`tests/secure-wipe.e2e.ts` for the wipe / expiry paths in a real browser.

### Platform deletion guarantees

"Deleted" means the record is unreachable through the storage API on every
engine we ship on. It never means the bytes are gone:

| Platform | Engine / backing store | Guarantee |
| --- | --- | --- |
| Android | Chromium WebView, origin-private storage | App-private directory; deletion removes entries from the WebView's LevelDB/SQLite files. Those files are rewritten in place, so old pages can survive in free blocks, and the flash translation layer plus wear leveling can keep stale copies indefinitely. `android:allowBackup` is `false` in the manifest, so auto-backup does not copy app data off-device; app-private files remain readable on a rooted device. |
| iOS | WKWebView, WebKit origin storage | Same class of guarantee: file-level deletion inside the app container, FTL may retain pages. iCloud device backups include the container unless excluded. |
| Windows | WebView2 (Chromium) | Storage lives under the user profile; deletion is file-level. Anything that snapshots the profile (backup, shadow copy) captured the ciphertext with the key. |
| macOS | WKWebView | As iOS, inside `~/Library`. Time Machine keeps previous versions. |
| Linux | WebKitGTK | As above, under `~/.local/share`. |

Consequences we should state plainly in user-facing text: "disappearing"
messages leave the device no later than the next purge, but recovery of
old pages by a forensic tool with physical access is not prevented. No
overwrite-on-delete is possible from JavaScript or from a WebView API.

## Assessment: what a native secure-storage design would look like

Three candidate directions, from cheapest to most invasive:

**A. OS key store for the storage passphrase (recommended first).**
Keep IndexedDB and its AES-GCM records, but move `nova_storage_secret` out of
localStorage into the platform credential store (through the existing
`keychain.ts` seam) and fail closed if it is missing rather than minting a new
one — a fresh secret would silently orphan every stored message. Effect: reading storage no longer
yields the key, which is the single highest-value change here. Tauri has a
stronghold plugin (an encrypted vault file unlocked by a password or a
device-protected secret) and the platform keyring backends
(Android Keystore / iOS Keychain / Windows Credential Manager / libsecret).
Status: desktop (`keyring`), iOS (Security framework) and Android (AES key in
AndroidKeyStore, encrypted blob in `filesDir`) are implemented, and since
2026-11-20 the seam fails closed (no localStorage write on a device). Android
has passed the CI-emulator round trip and PIN-protected process-restart check
from caveat 1. Remaining cost: physical-device verification and direct
inspection of the encrypted blob/Keystore alias; existing installs already
migrate on first read.

**B. Encrypted database file instead of IndexedDB.**
SQLCipher or an equivalent encrypted SQLite via Tauri's SQL plugin. Effect:
the whole database is opaque, sizes and record boundaries included; deletion
can additionally `VACUUM`/`secure_delete`, which at least removes record bytes
from free pages. Cost: rewrite of `db.ts` and the migrations, plus keeping the
web build (no SQLite) working — a dual backend is a permanent maintenance tax.

**C. Platform-hardened deletion.**
Set `android:allowBackup="false"` (or a backup rules file that excludes the
WebView directory), exclude the container from iCloud backups, and document
that `VACUUM`-style scrubbing is unavailable on the WebView path. Effect: no
new crypto, no new dependency, and it closes the "ciphertext left the device in
a backup" hole that currently exists by default. Cost: release builds must be
re-verified on a device.

Recommended order: C, then A, then consider B only if the product ever needs
to argue forensic resistance rather than at-rest secrecy.

## Validation plan

- Unit: `secureWipe` / `purgeExpiredMessages` behaviour is covered; add a case
  asserting that a wiped record is actually gone from the store, not merely
  flagged in memory.
- Browser e2e: `tests/secure-wipe.e2e.ts` already drives the expiry path; keep
  it as the regression gate for any storage change.
- Device checks per platform, recorded in `docs/android-ios-verification-plan.md`:
  1. write a message with a 5 s timer, let it expire, confirm it is absent from
     storage inspection (devtools for web, WebView remote debugging for
     Android, Safari Web Inspector for iOS);
  2. confirm the master key is absent from `localStorage` after design A lands;
  3. confirm an Android release build still has `android:allowBackup="false"`
     and produces no app data in an auto-backup (`bmgr` / `adb backup` check);
  4. **CI emulator verified 2026-12-19:** `keychain_available()` and the
     startup native set/get/remove probe succeeded; the Android E2E cold-start
     test force-stopped/relaunched the app, verified the PIN gate, rejected a
     wrong PIN, accepted the correct PIN and restored the encrypted P2P contact
     (run #1623, HEAD `813a3489`).
  5. **Physical-device follow-up still open:** inspect
     `<filesDir>/keystore/*.bin` to confirm ciphertext-only contents and verify
     the alias is a `SecretKeyEntry` in AndroidKeyStore on a supported handset.

## Wording constraints

Until physical-device key-store inspection and deletion hardening are verified,
no copy may claim hardware-backed protection on every handset, physical
erasure, "no trace", or forensic resistance. Disappearing messages may be
described as leaving the device and its storage API, and the in-memory wipe as
best effort.

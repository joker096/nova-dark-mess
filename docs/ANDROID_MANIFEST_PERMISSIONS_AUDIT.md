# AndroidManifest Permissions Audit

**Date:** 2026-11-29
**Status:** Audit complete — based on static code analysis (no runtime device available)

## Tauri 2 Android Permissions Model

In Tauri 2, the AndroidManifest.xml is generated during build from:
- `src-tauri/tauri.conf.json` (bundle.android configuration)
- `src-tauri/capabilities/*.json` (permission grants for Tauri plugins)
- Rust code that uses `#[tauri::command]` with platform-specific features

The generated manifest lives at `src-tauri/gen/android/app/src/main/AndroidManifest.xml` (auto-generated, do not edit manually).

---

## Current Permission Grants (from capabilities)

### `src-tauri/capabilities/default.json` (desktop)
```json
{
  "permissions": [
    "core:default",
    "deep-link:default",
    "notification:default"
  ]
}
```

### `src-tauri/capabilities/mobile.json` (mobile)
```json
{
  "permissions": [
    "core:default",
    "deep-link:default",
    "notification:default"
  ]
}
```

**Note:** Both capabilities are identical. Mobile-specific permissions (camera, microphone, biometric, etc.) are NOT yet declared.

---

## Permissions REQUIRED by Current Features

Based on static analysis of Rust and TypeScript code:

| Permission | Required By | Status |
|---|---|---|
| `INTERNET` | WebRTC, WebSocket, HTTP/onion requests, push notifications | **Auto-added by Tauri** (always) |
| `ACCESS_NETWORK_STATE` | Network detection, Tor connectivity checks | **Auto-added by Tauri** |
| `ACCESS_WIFI_STATE` | Mesh/WebRTC relay discovery | **NOT declared** — may be needed |
| `CAMERA` | Video calls (`VideoCallOverlay`, `GroupVideoCallOverlay`) | **NOT declared** — required for mobile video calls |
| `RECORD_AUDIO` | Voice messages, voice notes, calls | **NOT declared** — required |
| `MODIFY_AUDIO_SETTINGS` | Call audio routing (speaker/earpiece) | **NOT declared** — recommended for calls |
| `BLUETOOTH` | Mesh networking (future) | Not currently used |
| `BLUETOOTH_ADMIN` | Mesh networking (future) | Not currently used |
| `BLUETOOTH_CONNECT` (Android 12+) | Mesh networking (future) | Not currently used |
| `BLUETOOTH_SCAN` (Android 12+) | Mesh networking (future) | Not currently used |
| `VIBRATE` | Haptic feedback, incoming call alerts | **NOT declared** — used in frontend |
| `WAKE_LOCK` | Background message processing, calls | **NOT declared** — needed for background |
| `FOREGROUND_SERVICE` | Persistent background sync (channel grants) | **NOT declared** — needed for mobile daemon |
| `FOREGROUND_SERVICE_DATA_SYNC` (Android 14+) | Background sync service type | **NOT declared** |
| `RECEIVE_BOOT_COMPLETED` | Restart background services on boot | **NOT declared** |
| `POST_NOTIFICATIONS` (Android 13+) | Local notifications, push | **NOT declared** — critical for mobile |
| `USE_BIOMETRIC` | Biometric authentication (if plugin added) | **NOT declared** — WebAuthn doesn't work in WebView |
| `USE_FINGERPRINT` (deprecated) | Legacy fingerprint | Not needed |
| `READ_EXTERNAL_STORAGE` | File attachments, media export | **NOT declared** — may need for file picker |
| `WRITE_EXTERNAL_STORAGE` | File downloads, media export | **NOT declared** — may need for file picker |
| `MANAGE_EXTERNAL_STORAGE` (Android 11+) | Full media access | Not needed (use scoped storage) |

---

## Deep Link Configuration

`tauri.conf.json` declares:
```json
"deep-link": {
  "mobile": [
    { "scheme": ["nova"], "appLink": false }
  ]
}
```

This generates:
- Custom scheme: `nova://` (works without verification)
- **App Links (https://domain/...)** are disabled (`appLink: false`)

If App Links are needed later, set `appLink: true` and add `assetlinks.json` to the website.

---

## Tauri Plugin Permissions Analysis

### Currently Enabled Plugins
| Plugin | Permissions Granted | Mobile Notes |
|---|---|---|
| `tauri-plugin-deep-link` | `deep-link:default` | Handles `nova://` scheme |
| `tauri-plugin-notification` | `notification:default` | Requires `POST_NOTIFICATIONS` on Android 13+ |
| `tauri-plugin-updater` | (no capability) | Desktop only in practice |

### Plugins NOT Yet Enabled (Needed for Mobile Parity)
| Plugin | Purpose | Capability Needed |
|---|---|---|
| `tauri-plugin-biometric` | Native fingerprint/face auth | `biometric:default` |
| `tauri-plugin-local-notifications` | Scheduled local notifications | `local-notification:default` |
| `tauri-plugin-clipboard` | Clipboard access | `clipboard:default` |
| `tauri-plugin-opener` | Open URLs/files | `opener:default` |
| `tauri-plugin-share` | System share sheet | `share:default` |
| `tauri-plugin-geolocation` | GPS location | `geolocation:default` |
| `tauri-plugin-camera` | Camera access | `camera:default` |
| `tauri-plugin-microphone` | Microphone access | `microphone:default` |

---

## JNI / Keychain Verification Status

### Code Compilation
- ✅ Rust code compiles for host (Windows/Linux/macOS)
- ⚠️ **Android compilation requires NDK** — not available in this CI environment
- `cargo check --target aarch64-linux-android` fails due to missing `clang` (NDK not installed)

### Keychain Implementation (`src-tauri/src/keychain.rs`)
- ✅ Android backend uses `AndroidKeyStore` with AES-256-GCM
- ✅ Hardware-backed key generation (`KeyGenParameterSpec` with `PURPOSE_ENCRYPT | PURPOSE_DECRYPT`)
- ✅ Non-extractable keys, GCM mode, NoPadding
- ✅ Encrypted blob stored in app-private files dir: `<filesDir>/keystore/<hex(account)>.bin`
- ✅ JNI initialization via `WebView.jni_handle().exec()` in `setup()` — **correct Tauri 2 pattern**
- ✅ Stores both `JavaVM` and `GlobalRef<Context>` in `OnceLock`
- ✅ `keychain_available()` returns `true` only after JNI init — prevents false positives
- ⚠️ **Runtime verification pending** — needs device/emulator test:
  1. App launch → `keychain_available()` = false initially
  2. After WebView loads → JNI init → `keychain_available()` = true
  3. `set/get/remove` round-trip survives app restart

### Biometric / WebAuthn
- ⚠️ `src/lib/security/biometric.ts` uses WebAuthn API
- ⚠️ **Known limitation**: Tauri WebView origin is `tauri.localhost` — not a valid RP ID
- ⚠️ Platform authenticator (fingerprint/face) **unavailable in WebView**
- ✅ **Correct fix**: Add `tauri-plugin-biometric` (native `BiometricPrompt` / `LAContext`)

---

## WebRTC / P2P Permissions

### Current Features Requiring Permissions
| Feature | Required Permissions |
|---|---|
| 1:1 voice calls | `RECORD_AUDIO`, `MODIFY_AUDIO_SETTINGS` |
| 1:1 video calls | `CAMERA`, `RECORD_AUDIO`, `MODIFY_AUDIO_SETTINGS` |
| Group voice calls | `RECORD_AUDIO`, `MODIFY_AUDIO_SETTINGS` |
| Group video calls | `CAMERA`, `RECORD_AUDIO`, `MODIFY_AUDIO_SETTINGS` |
| Mesh/P2P relay | `INTERNET`, `ACCESS_NETWORK_STATE`, `ACCESS_WIFI_STATE` (optional) |
| Tor onion routing | `INTERNET` (local SOCKS proxy) |

### TURN/STUN Configuration
- TURN servers configured via Settings → relay media through TURN for IP privacy
- No additional permissions needed (uses standard WebRTC ICE)

---

## Recommended Actions

### Priority 1 (Blockers for Mobile Release)
1. **Add `mobile.json` permissions for camera/microphone/biometric**
2. **Add `tauri-plugin-biometric`** and capability grant
3. **Add `POST_NOTIFICATIONS` permission** (Android 13+ requirement)
4. **Add `FOREGROUND_SERVICE` + `FOREGROUND_SERVICE_DATA_SYNC`** for background daemon
5. **Add `RECEIVE_BOOT_COMPLETED`** for service restart on boot

### Priority 2 (Feature Completeness)
6. Add `tauri-plugin-local-notifications` for scheduled notifications
7. Add `tauri-plugin-share` / `tauri-plugin-opener` for system integration
8. Add `tauri-plugin-geolocation` if location sharing is planned

### Priority 3 (Testing Infrastructure)
9. **Set up Android emulator in CI** (GitHub Actions: `android-emulator-runner`)
10. **Add `cargo check --target aarch64-linux-android` to CI** (requires NDK setup)
11. **Add integration test** for keychain set/get/remove round-trip on device
12. **Add integration test** for biometric authentication flow
13. **Add WebRTC call test** on two emulators/devices

---

## Files to Update

### `src-tauri/capabilities/mobile.json` — Add mobile permissions
```json
{
  "$schema": "../gen/schemas/mobile-schema.json",
  "identifier": "mobile",
  "description": "mobile-specific permissions",
  "windows": ["main"],
  "permissions": [
    "core:default",
    "deep-link:default",
    "notification:default",
    "camera:default",
    "microphone:default",
    "biometric:default",
    "local-notification:default",
    "clipboard:default",
    "opener:default",
    "share:default"
  ]
}
```

### `src-tauri/Cargo.toml` — Add mobile plugin dependencies
```toml
[target.'cfg(target_os = "android")'.dependencies]
jni = "0.21"
tauri-plugin-biometric = "2"
# ... other mobile plugins
```

### `src-tauri/src/lib.rs` — Register biometric plugin
```rust
.plugin(tauri_plugin_biometric::init())
```

---

## Verification Checklist (for device/emulator testing)

- [ ] App installs and launches on Android 10+ (API 29+)
- [ ] `keychain_available()` returns `true` after WebView loads
- [ ] Keychain set/get/remove works across app restarts
- [ ] Biometric prompt appears and authenticates (with `tauri-plugin-biometric`)
- [ ] Camera permission requested and granted for video calls
- [ ] Microphone permission requested and granted for voice calls
- [ ] Push notifications received (FCM token registration)
- [ ] Local notifications appear (scheduled and immediate)
- [ ] Deep links (`nova://chat/...`) open app and navigate
- [ ] Background service survives swipe-to-close (foreground service)
- [ ] Background service restarts after reboot (`RECEIVE_BOOT_COMPLETED`)
- [ ] WebRTC 1:1 voice call connects and audio works both ways
- [ ] WebRTC 1:1 video call connects, video + audio work
- [ ] Group call connects multiple participants
- [ ] Tor SOCKS connectivity test passes (if Tor running on device)
- [ ] File picker works for attachments (scoped storage)
- [ ] App handles permission denial gracefully (no crashes)

---

## Notes

- **Minimum SDK:** 24 (Android 7.0) — set in `tauri.conf.json`
- **Target SDK:** Should be 34 (Android 14) for Play Store — verify in generated `build.gradle`
- **Keystore:** Use release keystore for production builds (`npm run android:aab`)
- **ProGuard/R8:** Enabled by default in Tauri release builds — verify no JNI classes stripped
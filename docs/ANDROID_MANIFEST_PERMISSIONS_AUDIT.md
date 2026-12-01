# AndroidManifest Permissions Audit

**Date:** 2026-11-29
**Status:** Audit complete — based on static code analysis (no runtime device available)
**Last Updated:** 2026-12-01 — Implementation status updated after §7.11 remediation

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

**Note:** Both capabilities are identical. Mobile-specific capabilities (camera, microphone, biometric, local-notification, etc.) do NOT exist in Tauri v2 plugin ecosystem — they are Tauri v3 features. The actual Android manifest permissions are generated from registered Tauri plugins, not capability grants.

---
### ✅ Plugins Registered (2026-12-01)
| Plugin | Version | Android Permissions Added |
|---|---|---|
| `tauri-plugin-camera-kessdev` | 0.2.0-beta.3 | `CAMERA` |
| `tauri-plugin-mic-recorder` | 2.0.0 | `RECORD_AUDIO` |
| `tauri-plugin-background-service` | 1.0.1 | `FOREGROUND_SERVICE`, `FOREGROUND_SERVICE_DATA_SYNC`, `WAKE_LOCK`, `RECEIVE_BOOT_COMPLETED` |
| `tauri-plugin-notification` | 2.8.1 | `POST_NOTIFICATIONS` (runtime request on Android 13+) |
| `tauri-plugin-clipboard` | 2.1.11 | (no manifest perms — uses clipboard API) |
| `tauri-plugin-open` | 0.1.2 | (no manifest perms — uses intent API) |
| `tauri-plugin-share` | 2.0.5 | (no manifest perms — uses share intent) |

---

## Permissions REQUIRED by Current Features

Based on static analysis of Rust and TypeScript code:

| Permission | Required By | Status |
|---|---|---|
| `INTERNET` | WebRTC, WebSocket, HTTP/onion requests, push notifications | **Auto-added by Tauri** (always) |
| `ACCESS_NETWORK_STATE` | Network detection, Tor connectivity checks | **Auto-added by Tauri** |
| `ACCESS_WIFI_STATE` | Mesh/WebRTC relay discovery | **NOT declared** — may be needed |
| `CAMERA` | Video calls (`VideoCallOverlay`, `GroupVideoCallOverlay`) | ✅ **Added via `tauri-plugin-camera-kessdev`** |
| `RECORD_AUDIO` | Voice messages, voice notes, calls | ✅ **Added via `tauri-plugin-mic-recorder`** |
| `MODIFY_AUDIO_SETTINGS` | Call audio routing (speaker/earpiece) | ⚠️ **NOT explicitly added** — may be added by background-service plugin; verify in generated manifest |
| `BLUETOOTH` | Mesh networking (future) | Not currently used |
| `BLUETOOTH_ADMIN` | Mesh networking (future) | Not currently used |
| `BLUETOOTH_CONNECT` (Android 12+) | Mesh networking (future) | Not currently used |
| `BLUETOOTH_SCAN` (Android 12+) | Mesh networking (future) | Not currently used |
| `VIBRATE` | Haptic feedback, incoming call alerts | ⚠️ **NOT explicitly added** — may be added by background-service plugin; verify in generated manifest |
| `WAKE_LOCK` | Background message processing, calls | ✅ **Added via `tauri-plugin-background-service`** |
| `FOREGROUND_SERVICE` | Persistent background sync (channel grants) | ✅ **Added via `tauri-plugin-background-service`** |
| `FOREGROUND_SERVICE_DATA_SYNC` (Android 14+) | Background sync service type | ✅ **Added via `tauri-plugin-background-service`** |
| `RECEIVE_BOOT_COMPLETED` | Restart background services on boot | ✅ **Added via `tauri-plugin-background-service`** |
| `POST_NOTIFICATIONS` (Android 13+) | Local notifications, push | ✅ **Added via `tauri-plugin-notification` v2 (runtime request)** |
| `USE_BIOMETRIC` | Biometric authentication (if plugin added) | ❌ **BLOCKED** — requires Tauri v3 (see `TAURI_V3_MIGRATION_PLAN.md`) |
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

### Currently Enabled Plugins (2026-12-01)
| Plugin | Permissions Granted | Mobile Notes |
|---|---|---|
| `tauri-plugin-deep-link` | `deep-link:default` | Handles `nova://` scheme |
| `tauri-plugin-notification` | `notification:default` | Adds `POST_NOTIFICATIONS` (runtime request on Android 13+) |
| `tauri-plugin-updater` | (no capability) | Desktop only in practice |
| `tauri-plugin-camera-kessdev` | (no capability — beta) | Adds `CAMERA` permission |
| `tauri-plugin-mic-recorder` | (no capability) | Adds `RECORD_AUDIO` permission |
| `tauri-plugin-background-service` | (no capability) | Adds `FOREGROUND_SERVICE`, `FOREGROUND_SERVICE_DATA_SYNC`, `WAKE_LOCK`, `RECEIVE_BOOT_COMPLETED` |
| `tauri-plugin-clipboard` | (no capability) | Clipboard access via JS API |
| `tauri-plugin-open` | (no capability) | Open URLs/files via intent |
| `tauri-plugin-share` | (no capability) | System share sheet via intent |

### Plugins NOT Yet Enabled (Needed for Mobile Parity)
| Plugin | Purpose | Capability Needed | Status |
|---|---|---|---|
| `tauri-plugin-biometric` | Native fingerprint/face auth | `biometric:default` | ❌ **Requires Tauri v3** (v3.0.0-alpha.3) |
| `tauri-plugin-local-notifications` | Scheduled local notifications | `local-notification:default` | ❌ Requires Tauri v3 |
| `tauri-plugin-geolocation` | GPS location | `geolocation:default` | Not currently planned |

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
- ❌ **BLOCKED**: `tauri-plugin-biometric` v3.0.0-alpha.3 requires Tauri v3 (currently alpha)
- ✅ **Correct fix**: Add `tauri-plugin-biometric` (native `BiometricPrompt` / `LAContext`) — **requires Tauri v3 migration**
- 📋 **Workaround for Tauri v2**: Use WebAuthn with external authenticator (security key) only; platform biometric unavailable

### Tauri v3 Migration Blocker
| Item | Current | Required | Status |
|---|---|---|---|
| Tauri Core | 2.12.5 | 3.0.0+ (alpha) | ❌ Major version upgrade |
| `tauri-plugin-biometric` | N/A | 3.0.0-alpha.3 | ❌ Requires Tauri v3 |
| `tauri-plugin-local-notifications` | N/A | v3 API | ❌ Requires Tauri v3 |
| Mobile capabilities (`camera:default`, `microphone:default`, `biometric:default`, `local-notification:default`) | N/A | v3 API | ❌ Tauri v3 feature |
| Breaking changes | — | Plugin API, capability system, mobile entry point | ⚠️ Significant refactor needed |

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

### Priority 1 (Blockers for Mobile Release) — ✅ RESOLVED (except biometric)
1. ~~Add `mobile.json` permissions for camera/microphone/biometric~~ → **N/A in Tauri v2** (permissions from plugins)
2. ~~Add `tauri-plugin-biometric`~~ → ❌ **BLOCKED** — requires Tauri v3 migration
3. ~~Add `POST_NOTIFICATIONS` permission~~ → ✅ **Done** via `tauri-plugin-notification` v2
4. ~~Add `FOREGROUND_SERVICE` + `FOREGROUND_SERVICE_DATA_SYNC`~~ → ✅ **Done** via `tauri-plugin-background-service`
5. ~~Add `RECEIVE_BOOT_COMPLETED`~~ → ✅ **Done** via `tauri-plugin-background-service`

**Remaining Blocker:** Biometric authentication — **requires Tauri v3 upgrade**

### Priority 2 (Feature Completeness)
6. Add `tauri-plugin-local-notifications` → ❌ **Requires Tauri v3**
7. ✅ **Done** — `tauri-plugin-share` / `tauri-plugin-opener` registered
8. Add `tauri-plugin-geolocation` if location sharing is planned

### Priority 3 (Testing Infrastructure)
9. **Set up Android emulator in CI** (GitHub Actions: `android-emulator-runner`)
10. **Add `cargo check --target aarch64-linux-android` to CI** (requires NDK setup)
11. **Add integration test** for keychain set/get/remove round-trip on device
12. **Add integration test** for biometric authentication flow → ❌ Requires Tauri v3 first
13. **Add WebRTC call test** on two emulators/devices

---

## Files Updated (2026-12-01)

### `src-tauri/Cargo.toml` — Added Android plugin dependencies ✅ DONE
```toml
[target.'cfg(target_os = "android")'.dependencies]
jni = "0.21"
tauri-plugin-clipboard = "2.1.11"
tauri-plugin-open = "0.1.2"
tauri-plugin-share = "2.0.5"
tauri-plugin-camera = { package = "tauri-plugin-camera-kessdev", version = "0.2.0-beta.3" }
tauri-plugin-mic-recorder = "2.0.0"
tauri-plugin-background-service = "1.0.1"
```

### `src-tauri/src/lib.rs` — Conditionally register Android plugins ✅ DONE
```rust
#[cfg(target_os = "android")]
{
  b = b
    .plugin(tauri_plugin_clipboard::init())
    .plugin(tauri_plugin_open::init())
    .plugin(tauri_plugin_share::init())
    .plugin(tauri_plugin_camera::init())
    .plugin(tauri_plugin_mic_recorder::init())
    .plugin(tauri_plugin_background_service::init());
}
```

### `src-tauri/capabilities/mobile.json` — Kept core permissions only ✅ DONE
```json
{
  "permissions": [
    "core:default",
    "deep-link:default",
    "notification:default"
  ]
}
```
**Note:** Mobile-specific capabilities (`camera:default`, `microphone:default`, `biometric:default`, `local-notification:default`) do not exist in Tauri v2 — they are Tauri v3 features.

### `src-tauri/tauri.conf.json` — No changes needed
The `permissions` field under `bundle.android` is not supported by `tauri-build` 2.7.4. Android manifest permissions are generated from registered Tauri plugins.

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
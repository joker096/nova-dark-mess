# Tauri v3 Migration Plan — Unblock Biometric Auth

**Goal:** Migrate from Tauri v2.12.5 to Tauri v3 (alpha) to enable `tauri-plugin-biometric` and mobile capabilities (`camera:default`, `microphone:default`, `biometric:default`, `local-notification:default`).

**Blocker:** §7.11 biometric auth requires Tauri v3.

---

## Current State (Tauri v2.12.5)

| Component | Version | Status |
|---|---|---|
| `tauri` | 2.12.5 | ✅ Stable |
| `tauri-build` | 2.7.4 | ✅ Stable |
| `tauri-plugin-notification` | 2.8.1 | ✅ Stable |
| `tauri-plugin-deep-link` | 2.6.3 | ✅ Stable |
| `tauri-plugin-updater` | 2 | ✅ Stable |
| `tauri-plugin-log` | 2 | ✅ Stable |
| **Android plugins (v2-compatible)** | | |
| `tauri-plugin-camera-kessdev` | 0.2.0-beta.3 | ✅ Works |
| `tauri-plugin-mic-recorder` | 2.0.0 | ✅ Works |
| `tauri-plugin-background-service` | 1.0.1 | ✅ Works |
| `tauri-plugin-clipboard` | 2.1.11 | ✅ Works |
| `tauri-plugin-open` | 0.1.2 | ✅ Works |
| `tauri-plugin-share` | 2.0.5 | ✅ Works |

---

## Tauri v3 Target Versions (Alpha)

| Component | v3 Version | Notes |
|---|---|---|
| `tauri` | 3.0.0-alpha.x | Breaking changes |
| `tauri-build` | 3.0.0-alpha.x | Breaking changes |
| `tauri-plugin-biometric` | 3.0.0-alpha.3 | **Required for biometric** |
| `tauri-plugin-notification` | 3.0.0-alpha.x | New API |
| `tauri-plugin-local-notifications` | 3.0.0-alpha.x | **New in v3** |
| `tauri-plugin-clipboard-manager` | 3.0.0-alpha.x | Replaces clipboard |
| `tauri-plugin-opener` | 3.0.0-alpha.x | Replaces open |
| Mobile capabilities | v3 feature | `camera:default`, `microphone:default`, `biometric:default`, `local-notification:default` |

---

## Breaking Changes Summary (from Tauri v2 → v3)

### 1. Plugin API Changes
- Plugin registration: `.plugin(Plugin::new())` → new trait-based system
- Commands: `#[tauri::command]` signature changes
- Event system: `Emitter` trait changes

### 2. Capability System Overhaul
- `mobile.json` capabilities now supported: `camera:default`, `microphone:default`, `biometric:default`, `local-notification:default`
- New permission schema format

### 3. Mobile Entry Point
- `#[cfg_attr(mobile, tauri::mobile_entry_point)]` may change
- Android/iOS setup different

### 4. Android Manifest Generation
- `bundle.android.permissions` field may be supported in tauri-build v3
- Plugin-driven permissions more reliable

### 5. Rust Version
- Tauri v3 requires Rust 1.85+ (currently 1.90 ✅)

---

## Migration Steps

### Phase 1: Preparation (1-2 days)
1. **Create migration branch**: `tauri-v3-migration`
2. **Update Cargo.toml** with v3 alpha versions
3. **Update tauri.conf.json** for v3 schema
4. **Update package.json** for `@tauri-apps/api` v3

### Phase 2: Core Migration (3-5 days)
1. **Fix lib.rs** — new plugin registration API
2. **Update all plugins** to v3 equivalents:
   - `tauri-plugin-notification` v3
   - `tauri-plugin-clipboard-manager` v3
   - `tauri-plugin-opener` v3
   - `tauri-plugin-biometric` v3
   - `tauri-plugin-local-notifications` v3
   - Find v3-compatible camera/mic plugins
3. **Update capabilities/mobile.json** with new capabilities
4. **Update tauri.conf.json** with `bundle.android.permissions`

### Phase 3: Android-Specific (2-3 days)
1. **Verify JNI/keychain** still works with v3
2. **Test Android build** with NDK
3. **Verify manifest permissions** generated correctly
4. **Test biometric flow** on device/emulator

### Phase 4: Testing & Polish (2-3 days)
1. **Desktop build** — Windows/macOS/Linux
2. **Mobile build** — Android (iOS later)
3. **Integration tests** — login, chat, call
4. **Biometric E2E test** — enroll, authenticate, fallback

---

## Risk Assessment

| Risk | Impact | Mitigation |
|---|---|---|
| Plugin ecosystem immature | High | Some plugins may not have v3 versions yet |
| Breaking API changes | High | Allocate 5-7 days for core migration |
| Android build breakage | Medium | Test early with NDK |
| iOS build breakage | Medium | Test after Android works |
| CI/CD pipeline updates | Low | Update GitHub Actions workflows |

---

## Alternative: Stay on v2 + Workaround

If v3 migration is too risky/time-consuming:

1. **WebAuthn with external authenticator** — Use security keys (YubiKey) instead of platform biometric
2. **Document limitation** — "Platform biometric requires Tauri v3; use security key for now"
3. **Plan v3 migration for Q1 2027** — When v3 reaches stable

---

## Decision Point

**Recommendation:** Proceed with v3 migration since:
- Biometric is a hard blocker for mobile release
- v3 alpha is usable (plugins exist)
- Migration effort: ~10-14 days
- Unblocks: biometric, local notifications, mobile capabilities, better manifest control

**Next Step:** Create migration branch and start Phase 1.

---

## References

- [Tauri v3 RFC](https://github.com/tauri-apps/tauri/discussions)
- [tauri-plugin-biometric v3](https://crates.io/crates/tauri-plugin-biometric/3.0.0-alpha.3)
- [tauri-plugin-local-notifications](https://crates.io/crates/tauri-plugin-local-notifications)
- [Mobile capabilities design](https://tauri.app/v3/guides/mobile/capabilities)
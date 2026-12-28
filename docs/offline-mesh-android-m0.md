# Android Offline Mesh M0 — BLE discovery prototype

**Status:** implementation in progress in PR #168. This is a developer-facing native prototype, not a shipped chat feature.

## Scope of this milestone

M0 implements the Android BLE discovery path intended to let nearby Nova devices discover one another while the app is open. The native plugin starts BLE scanning and a non-connectable BLE advertisement containing only a fixed Nova service UUID. Reciprocal discovery on two physical phones has not yet been verified. It also reports whether the handset advertises support for Wi-Fi Direct and Wi-Fi Aware.

This milestone does **not** send messages, establish a GATT connection, form a Wi-Fi Direct/Aware data link, route across multiple hops, or run in the background. The app must be visible and the screen is kept awake for the explicitly started discovery session. Discovery stops when the Activity is stopped or destroyed.

## What the radio advertisement reveals

The BLE advertisement contains the Nova Mesh service UUID so compatible devices can filter for it. It contains no user name, account ID, public-key fingerprint, persistent device identifier, or message data. The Android Bluetooth address is used only inside the native process to deduplicate repeated scan callbacks; the WebView receives a session-scoped hash derived from that address and a fresh random salt. The address is not returned, persisted, or logged, and the salt is cleared when the session stops.

The service UUID is a public marker: a nearby radio observer can infer that a device is advertising this Nova service. This prototype must not be described as untraceable or anonymous. Discovery is also unauthenticated at M0; a scan result is not proof that a peer is trusted.

## Android permissions

| OS version | Runtime permission needed for M0 BLE discovery |
| --- | --- |
| Android 12 / API 31 and later | `BLUETOOTH_SCAN`, `BLUETOOTH_ADVERTISE`, and `BLUETOOTH_CONNECT` |
| Android 7–11 / API 24–30 | `ACCESS_FINE_LOCATION`, required by the platform for BLE scanning on these versions (the app's current minimum SDK is API 24) |

On Android 12+, the scan permission is declared with `neverForLocation`; Nova does not request location to calculate coordinates and does not read location from BLE results. On Android 7–11, the platform still gates BLE scanning behind the legacy location permission. The app requests permissions only when a user explicitly starts the discovery flow.

The M0 probe only detects Wi-Fi Direct and Wi-Fi Aware support; it does not start either transport. The normal install-time `ACCESS_WIFI_STATE` permission is used only to query Wi-Fi Aware availability. Runtime permissions for Wi-Fi data links, including `NEARBY_WIFI_DEVICES` on Android 13+ and the relevant legacy location permission on earlier versions, will be added with the later data-link milestone rather than requested prematurely.

## Native API

The Android-only Tauri plugin exposes:

- `getCapabilities`: Android API level, BLE scanner/advertiser availability, Bluetooth enabled state, Wi-Fi Direct/Aware support, and current permission state.
- `checkPermissions` / `requestPermissions`: Tauri-managed runtime permission state and user prompt.
- `startNearby`: start BLE scanning and advertising after permissions are granted; returns a temporary session ID.
- `stopNearby`: stop both BLE operations, clear the session salt and restore the original screen-awake flag.

The discovery cache is in-memory only, capped at 256 peer handles, and expires inactive entries after 60 seconds. A peer handle is stable only within the current discovery session.

Events:

- `peer-discovered`: a session-scoped opaque peer handle and local observation timestamp.
- `session-state`: starting, advertising, or stopped state.
- `session-error`: a generic error code and platform status code, without device identifiers.

The TypeScript wrapper is under `src/lib/offlineMesh/native.ts`. Android E2E invokes `getCapabilities` through the real Tauri IPC bridge and verifies that the plugin reports no background scanning, no stable identity advertisement, and no active radio session before any permission prompt. No screen or user-facing feature claim is added in M0.

## Validation status

Automated validation covers the TypeScript bridge and the rotation of session-scoped peer handles. Android CI must compile the native plugin. **Physical-device status: not yet verified.** A two-physical-device test remains mandatory before M0 can be marked complete:

1. Install the same debug build on two Android phones with BLE support.
2. Turn off mobile data, Wi-Fi internet, and any VPN; leave Bluetooth on.
3. Grant the runtime permission appropriate to each OS version.
4. Start nearby discovery on both phones while keeping the app visible.
5. Confirm each phone receives a peer-discovered event from the other, then stop the sessions.
6. Confirm discovery stops when either app is backgrounded and that a new session produces a different peer handle.

Emulator success is not a substitute for this radio test. Hardware, OEM BLE stack, and permission behaviour still need verification across more than one device family.

## Next milestones

- **M1 — Android direct offline 1:1:** BLE discovery, authenticated identity handshake, and a Wi-Fi Direct/Aware data path on supported handsets. Exchange a real encrypted text message with cellular data and internet Wi-Fi disabled.
- **M2 — Durable local outbox and secure receipts:** persist encrypted outgoing packets locally, retry when a known peer is reachable, deduplicate safely across process restarts, and acknowledge only after the recipient's durable commit.
- **M3 — Opt-in multi-hop forwarding:** forward opaque end-to-end ciphertext with rotating discovery identifiers, bounded TTL/hop count, replay and loop defence, quotas, battery policy, and explicit router consent.
- **M4 — Transport hardening:** verify lifecycle handling, battery use, replay resistance, abuse controls, congestion behaviour, and recovery under radio interruptions.
- **M5 — Files and group traffic:** add resumable chunked file delivery and group traffic only after text delivery and queue invariants are stable. Cross-platform adapters and Android/iOS interoperability require their own device-specific validation.

The existing P2P encryption, identity, restore, relay, and delivery paths are not modified by M0.

## Platform references

- [Android Bluetooth permissions](https://developer.android.com/develop/connectivity/bluetooth/bt-permissions)
- [Android BLE overview](https://developer.android.com/develop/connectivity/bluetooth/ble/ble-overview)
- [Android Wi-Fi Direct](https://developer.android.com/develop/connectivity/wifi/wifip2p)
- [Android Wi-Fi Aware](https://developer.android.com/develop/connectivity/wifi/wifi-aware)
- [Tauri mobile plugin development](https://v2.tauri.app/develop/plugins/develop-mobile/)

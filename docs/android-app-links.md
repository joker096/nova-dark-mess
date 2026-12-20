# Android App Links

Canonical web origin: `https://app.130.49.175.224.nip.io`  
Android package: `com.messanger.e2e`  
Association resource: `/.well-known/assetlinks.json`

## Current state

The live app host currently falls back to the SPA for this URL. The repository
now ships `public/.well-known/assetlinks.json`, so the next static frontend
build will publish a real JSON statement list instead of returning HTML.

The committed file is intentionally an empty JSON array (`[]`). This is valid
JSON and deliberately makes **no Android app association claim**. Verified
Android App Links are not complete until the real Play App Signing certificate
fingerprint is added and the new frontend build is deployed.

## Obtain the correct certificate

In Google Play Console open **App integrity → App signing key certificate** and
copy its **SHA-256 certificate fingerprint**. Do not use the Upload key
certificate from `.env.example`: Play App Signing and Upload keys serve
different purposes. No fingerprint is guessed or substituted here.

Add a statement to `public/.well-known/assetlinks.json` in this shape, replacing
the example string with the exact colon-separated SHA-256 fingerprint from
Play Console:

```json
[
  {
    "relation": ["delegate_permission/common.handle_all_urls"],
    "target": {
      "namespace": "android_app",
      "package_name": "com.messanger.e2e",
      "sha256_cert_fingerprints": [
        "<PLAY_APP_SIGNING_CERTIFICATE_SHA256>"
      ]
    }
  }
]
```

The test suite checks the package name, relation and SHA-256 fingerprint shape.
The build check ensures Vite copies the exact source file to
`dist/.well-known/assetlinks.json`.

## Verify after the frontend is deployed

The URL must return HTTP 200, a JSON content type and a JSON array (never the
SPA HTML). On an Android device/emulator with the app installed, run:

```bash
adb shell pm verify-app-links --re-verify com.messanger.e2e
adb shell pm get-app-links com.messanger.e2e
```

Until the Play App Signing fingerprint is added and the new frontend is
published, the manifest filter only names the canonical host; the OS cannot
verify the domain-to-app association.

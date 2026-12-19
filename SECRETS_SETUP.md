# GitHub Secrets & Variables Setup for Nova Dark Messenger

## Required GitHub Secrets

### Android Publishing
| Secret | Description | Required | Notes |
|--------|-------------|----------|-------|
| `ANDROID_KEYSTORE_BASE64` | Base64-encoded upload keystore (`play-upload-key.jks`) | **Yes** | Play Store ties all future uploads to this key's SHA-1 |
| `ANDROID_KEYSTORE_PASSWORD` | Keystore password | **Yes** | |
| `ANDROID_KEY_ALIAS` | Key alias | **Yes** | Must be `messandanger` (matches Play upload key) |
| `ANDROID_KEY_PASSWORD` | Key password | **Yes** | Can be same as keystore password |
| `PLAY_STORE_SERVICE_ACCOUNT` | Google Play service account JSON | **Yes** | Used by `r0adkll/upload-google-play@v1` for AAB upload |

### iOS Publishing (release.yml → deploy-app-store)
| Secret | Description | Required | Notes |
|--------|-------------|----------|-------|
| `APP_STORE_CONNECT_ISSUER_ID` | App Store Connect issuer ID | **Yes** | From App Store Connect > Users and Access > Keys |
| `APP_STORE_CONNECT_API_KEY_ID` | App Store Connect API key ID | **Yes** | |
| `APP_STORE_CONNECT_API_PRIVATE_KEY` | App Store Connect API private key (base64 or PEM) | **Yes** | Used by `apple-actions/upload-testflight-build@v1` |

### iOS Publishing (ios.yml → build-ios)
| Secret | Description | Required | Notes |
|--------|-------------|----------|-------|
| `APPLE_ID` | Apple ID email | **Yes** | For `xcodebuild` signing |
| `TEAM_ID` | Apple Developer Team ID | **Yes** | |
| `PROVISIONING_PROFILE` | Base64-encoded .mobileprovision | **Yes** | For code signing |
| `SIGNING_CERTIFICATE` | Base64-encoded .p12 certificate | **Yes** | For code signing |

> **Note**: Two iOS workflows exist with different signing approaches:
> - `ios.yml`: Traditional Xcode signing (Apple ID + provisioning profile + certificate)
> - `release.yml` → `deploy-app-store`: App Store Connect API (for TestFlight upload only)
> Both may be needed depending on your release process.

### Docker Publishing
| Secret | Description | Required | Notes |
|--------|-------------|----------|-------|
| `DOCKERHUB_USERNAME` | Docker Hub username | Optional | For `docker/login-action@v3` |
| `DOCKERHUB_TOKEN` | Docker Hub access token | Optional | For `docker/login-action@v3` |

### Automatically Available
| Secret | Description |
|--------|-------------|
| `GITHUB_TOKEN` | Provided by GitHub Actions automatically |

---

## Required GitHub Variables

| Variable | Value | Description |
|----------|-------|-------------|
| `ANDROID_APPLICATION_ID` | `com.messanger.e2e` | Package identifier from `tauri.conf.json` |

---

## Keystore Details (Play Upload Key)

The Play Store upload key is **not stored in the repository**. You must provide `play-upload-key.jks` externally.

**Expected key properties:**
- **Alias**: `messandanger`
- **SHA-1**: `5E:1B:A8:21:E0:80:EE:36:C8:27:FE:CE:9E:83:59:F4:AC:46:90:E4`
- **SHA-256**: `13:36:84:83:A8:79:06:AD:1A:61:97:86:91:03:9A:BA:DE:F0:70:E7:1C:9B:52:8E:E4:73:A2:73:A3:9F:86:3D`

**Verification command:**
```bash
keytool -list -v -keystore play-upload-key.jks -storepass <password> -alias messandanger
```

**To generate ANDROID_KEYSTORE_BASE64:**
```bash
# Linux/macOS
base64 -w 0 play-upload-key.jks

# Windows PowerShell
[Convert]::ToBase64String([IO.File]::ReadAllBytes("play-upload-key.jks"))
```

---

## Debug Keystore (In Repository)

The `debug.keystore` is committed for local development:
- **Path**: `debug.keystore`
- **Password**: `android`
- **Alias**: `androiddebugkey`
- **SHA-1**: `CE:04:1B:1B:FE:98:BB:B0:A0:FF:FF:F0:AC:F6:4C:A0:97:F8:F0:10`

Used by `keystore.properties`:
```
storeFile=debug.keystore
storePassword=android
keyAlias=androiddebugkey
keyPassword=android
```

---

## First-Time Play Store Setup

1. **Create/upload keystore**: Generate `play-upload-key.jks` with alias `messandanger`
2. **First AAB upload**: Must be done manually via Play Console (web UI)
3. **Configure secrets**: Add all Android secrets to GitHub repository settings
4. **Subsequent releases**: Automated via `release.yml` → `deploy-play-store` job

---

## Workflow Files Using These Secrets

| Workflow | Secrets Used |
|----------|--------------|
| `.github/workflows/android-release.yml` | `ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, `ANDROID_KEY_PASSWORD` |
| `.github/workflows/release.yml` → `deploy-play-store` | `PLAY_STORE_SERVICE_ACCOUNT` |
| `.github/workflows/release.yml` → `deploy-app-store` | `APP_STORE_CONNECT_ISSUER_ID`, `APP_STORE_CONNECT_API_KEY_ID`, `APP_STORE_CONNECT_API_PRIVATE_KEY` |
| `.github/workflows/release.yml` → `build-docker` | `DOCKERHUB_USERNAME`, `DOCKERHUB_TOKEN` |
| `.github/workflows/ios.yml` | `APPLE_ID`, `TEAM_ID`, `PROVISIONING_PROFILE`, `SIGNING_CERTIFICATE` |
| `.github/workflows/android-debug.yml` | (none — debug builds use debug.keystore) |

---

## Important Notes

1. **Never commit secrets** to the repository - use GitHub Secrets UI only
2. **Play upload key is immutable**: If lost, you must request an upload key reset in Play Console (7-day process)
3. **Service account permissions**: Grant "Release Manager" role in Play Console for the service account
4. **First release is manual**: The workflow expects the first AAB to already exist in Play Console
5. **GitHub tools limitation**: The connected GitHub tools cannot write secrets - they must be added manually in Repository Settings → Secrets and variables → Actions
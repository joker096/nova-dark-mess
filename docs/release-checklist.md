# Release Checklist — Mess&Anger

Use this checklist for a mobile release. A green PR build is not a signed release and does not publish to Google Play.

## 1. Source and validation

- [ ] Work from the intended release commit; record its full SHA.
- [ ] Keep the PR open and Draft until review is complete; do not release from an unmerged feature branch.
- [ ] CI passes on the exact commit: TypeScript, lint, tests, dependency/security audits and secret scan.
- [ ] Android Emulator E2E passes on the same exact commit; retain the APK and UI review pack.
- [ ] Review the current screenshots and confirm onboarding, PIN, navigation, chat and settings are usable.
- [ ] Run the ARM64 debug APK on a physical Android device; verify onboarding, contact creation, messaging, PIN after restart, calls, microphone/camera permissions and voice messages.
- [ ] Separately test the seven-day PIN reset on a disposable account; confirm the documented vault wipe and identity-retention behavior before relying on it.
- [ ] Confirm payment UI and payment actions remain disabled for this launch.

## 2. Android identity, version and signing

- [ ] Keep the published package ID `com.messanger.e2e`; changing it creates a different Play app.
- [ ] Last completed Google Play publication: `1.0.81` / versionCode `1000081` (9 Dec 2026). Version `1.0.87` / versionCode `1000087` is already uploaded and under review; the next upload must use at least `1.0.88` / versionCode `1000088`.
- [ ] Confirm the final versionCode is greater than the highest code already uploaded in Play Console.
- [ ] Use only the registered Play upload key (alias `messandanger`; SHA-1 and SHA-256 enforced by the release script). Never generate a replacement key without an official Play upload-key reset.
- [ ] Configure the required GitHub Actions secrets before attempting a signed release: `ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, `ANDROID_KEY_PASSWORD`.
- [ ] Run Android Build & Deploy with `channel=release` only after the exact source commit is approved.
- [ ] Inspect the resulting AAB: package ID, versionCode, upload certificate fingerprint, signature verification and 16-KB native-library alignment.

## 3. Google Play Internal Testing

- [ ] Configure the Internal Testing track and its tester email list or Google Group in Play Console.
- [ ] Keep `publishToPlay=false` for build-only runs. For the first store upload, explicitly choose `channel=release`, `track=internal`, `publishToPlay=true`.
- [ ] Supply the exact current `main` SHA that has successful push-triggered CI and Android E2E runs.
- [ ] Confirm the signed AAB is uploaded to Internal Testing, then verify the release status and opt-in link in Play Console.
- [ ] Install via the opt-in link on a real device; test both a clean install and update from the previous Play version where available.
- [ ] Record tester feedback, crash reports, Android vitals and backend/relay health before considering Production.

## 4. iOS release readiness — deferred for Android-first phase

iOS Simulator checks are intentionally skipped for the current Android-first release candidate and are not an Android release gate. Before a separate iOS release, configure Apple signing/distribution credentials, create a signed archive, and install/test that build.

## 5. Publishing

- [ ] Do not publish to Google Play Production or App Store without explicit release approval.
- [ ] Keep Google Play Developer API credentials separate from upload-key credentials; the service-account JSON is needed only for automated Play publishing.
- [ ] Publish only the reviewed AAB from the approved source SHA. Production requires an explicit `track=production` selection.
- [ ] Record the store submission result and monitor crashes and backend health after release.

> Detailed Android AAB build instructions: `docs/deploy-aab.md`.

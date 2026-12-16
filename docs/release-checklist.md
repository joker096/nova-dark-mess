# Release Checklist — Mess&Anger

Use this checklist for a mobile release. A green PR build is not a signed release and does not publish to Google Play.

## 1. Source and validation

- [ ] Work from the intended release commit; record its full SHA.
- [ ] Keep the PR open and Draft until review is complete; do not release from an unmerged feature branch.
- [ ] CI passes on the exact commit: TypeScript, lint, tests, dependency/security audits and secret scan.
- [ ] Android Emulator E2E passes on the same exact commit; retain the APK and UI review pack.
- [ ] iOS Simulator build, install and launch pass on the same exact commit; retain the simulator review pack.
- [ ] Review the current screenshots and confirm onboarding, PIN, navigation, chat and settings are usable.
- [ ] Confirm payment UI and payment actions remain disabled for this launch.

## 2. Android identity, version and signing

- [ ] Keep the published package ID `com.messanger.e2e`; changing it creates a different Play app.
- [ ] Last completed Google Play publication: `1.0.81` / versionCode `1000081` (9 Dec 2026). The current working release `1.0.87` / versionCode `1000087` is already uploaded and under review; the next upload must use at least `1.0.88` / versionCode `1000088`, even before the current rollout starts.
- [ ] Confirm the final versionCode is greater than the highest code already uploaded in Play Console.
- [ ] Restore and use only the existing Play upload key (alias `messandanger`; expected SHA-1 is enforced by the release script). Never generate a replacement key without an official Play upload-key reset.
- [ ] Configure the required GitHub Actions secrets before attempting a signed release: `ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, `ANDROID_KEY_PASSWORD`.
- [ ] Run the Android Build & Deploy workflow with `channel=release` only after the exact source commit is approved.
- [ ] Inspect the resulting AAB: package ID, versionCode, upload certificate fingerprint, signature verification and 16-KB native-library alignment.

## 3. iOS release readiness

- [ ] Treat Simulator success as build/runtime validation only; it does not create a signed App Store IPA.
- [ ] Configure Apple signing and distribution credentials separately before attempting an App Store release.
- [ ] Validate the signed archive and install/test the resulting build before submission.

## 4. Publishing

- [ ] Do not publish to Google Play Production or App Store without explicit release approval.
- [ ] Keep Google Play Developer API credentials separate from upload-key credentials; the service-account JSON is needed only for automated Play publishing.
- [ ] Publish only the reviewed AAB from the approved source SHA.
- [ ] Record the store submission result and monitor crashes and backend health after release.

> Detailed Android AAB build instructions: `docs/deploy-aab.md`.

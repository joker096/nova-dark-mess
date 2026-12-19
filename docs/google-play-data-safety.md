# Google Play Data safety — release draft

App: Mess&Anger (com.messanger.e2e)  
Reviewed branch: feat/free-launch-payments-paused  
Purpose: evidence-based draft inventory for the Play Console Data safety form. This is not a submitted declaration. Recheck it against the final signed AAB, enabled environment flags, and every configured service endpoint before submission.

## Release configuration assumptions

The free-launch build must have:

- VITE_PAYMENTS_ENABLED=false
- PREMIUM_PURCHASES_ENABLED=false on the server
- VITE_AD_SERVER_ENABLED=false and no VITE_AD_SERVER_URL
- no production relay, signaling, TURN, push, Supabase, WebDAV/S3 or Google Drive integration enabled unless the corresponding data flow below is included in the declaration and privacy policy.

The client requires both an explicit ad-server enable flag and a non-empty URL before it requests paid ad campaigns, sends impression events, or fetches statistics. The default release path displays local demo cards and stores hide/dismiss preferences and local ad interaction history on the device.

## Data-flow inventory to verify

| Data / Play category candidate | Off-device flow and purpose | Release treatment |
|---|---|---|
| Source IP address and request metadata | Relay, signaling, moderation, hosting and configured service endpoints receive network traffic metadata. Used for routing, rate limiting, abuse prevention and service delivery. Hosting/reverse-proxy access logs may have their own retention. | Treat as collected where received by service operators; disclose relevant providers and purposes. |
| Pseudonymous public-key fingerprint / routing identifiers | Sent to signaling, relay and moderation services to route messages, manage presence and apply sanctions. | Not an email/phone/name account. Still assess as device or other IDs / app activity metadata; do not classify as E2E message content. |
| Opaque message and attachment ciphertext | May transit a relay or other transport. The payload is encrypted on the sender device and intended for the recipient. | Exclusion from collected-data disclosure is conditional: use Google's E2E exclusion only if neither developer nor any intermediary can read the content and only sender/recipient hold the necessary keys. |
| Optional Presence metadata | When explicitly enabled, sends a signed presence identifier (or hash), signing public key, signature, timestamp and TTL to the configured relay. | Optional. Relay can derive the pseudonymous fingerprint from the public key. Presence expires in memory after its configured TTL (45 seconds–5 minutes). |
| Moderation report data | Report target ID, reason, optional note and case ID are sent to moderation infrastructure. The note is encrypted to a moderation key for authorized human review; this is not the same as private-chat E2E encryption. | Disclose as user-generated content / app activity or the closest available Play data types. Include moderation and abuse-prevention purposes and retention. |
| Device/install identifier and order metadata | Legacy-only: a previously created Premium or gift order may still be completed; an already issued device-bound licence may be validated. The app may send an order/licence identifier and pseudonymous device identifier to the first-party API. | New Premium/gift purchases are disabled by default. Do not state that all payment processing is removed while legacy paths remain. Payment provider may process payment credentials for an order created before the pause. |
| Approximate / precise location | Android requests coarse/fine location for the user-invoked Mesh Map. The GPS fix is kept in device memory; location explicitly shared in a chat is end-to-end encrypted to recipients. Map tile requests may expose source IP to the tile provider, not the GPS fix. | Confirm no location coordinates are sent to a developer-controlled endpoint. E2E location messages may qualify for Google's E2E exclusion only if the criteria above are met. |
| Camera / microphone media | Android camera and microphone permissions support user-initiated voice/video calls and capture. Call media uses the app's encrypted peer transport; any TURN provider forwards encrypted packets when configured. | Verify every call/media path and external provider before deciding whether content is excluded as E2E encrypted. Permissions alone do not prove collection. |
| Local analytics and crash records | Consent-controlled app analytics and crash records are stored in app-local storage; no external analytics SDK or upload path was identified in this review. | On-device-only processing is not collected under Google's guidance. Recheck for any new SDK or crash-report endpoint before release. |
| Contacts, recovery phrase, chat history, PIN, keys, local preferences | Kept locally or used to derive/encrypt data on-device. No Android READ_CONTACTS permission is declared. | Do not disclose as collected unless the final build or a connected provider transmits them off-device. E2E message content requires the strict E2E test above. |

## Android manifest and backup settings reviewed

The generated Android manifest declares INTERNET, CAMERA, RECORD_AUDIO, MODIFY_AUDIO_SETTINGS, ACCESS_COARSE_LOCATION and ACCESS_FINE_LOCATION. It does not declare READ_CONTACTS in the reviewed file. The application sets android:allowBackup=false.

Permission usage must still be checked against runtime flows and the final merged manifest in the release AAB.

## Deletion and retention

- Local identity, chat history and local app data can be cleared in Settings. This does not erase copies already delivered to recipients or records retained by a service provider.
- Relay envelopes are intended to expire on recipient acknowledgement or configured TTL (the documented default is up to 7 days).
- Presence is in-memory with a configured TTL (45 seconds–5 minutes).
- Moderation reports and appeal records may be retained for up to 12 months after case closure.
- Legacy order, receipt and signed licence records may be retained for fulfilment, fraud prevention or legal/accounting obligations.
- Hosting and reverse-proxy logs may have a separate operator-controlled retention period.
- User-configured WebDAV/S3 or Google Drive backups are separate third-party transfers; include them if they are reachable in the release build and explain that the user chooses the destination.

The app does not require creation of a conventional email/phone-based account. Confirm the exact Play Console account-deletion answers for the current identity/onboarding model. The externally hosted deletion page must load without authentication and give users a clear way to request deletion of eligible server-side records.

## Play Console answers — do not submit until release verification

1. Review every dependency/SDK and embedded WebView. Google requires disclosure for user data transmitted by app code, SDKs and controlled WebViews, not only data sent to the developer's own server.
2. Declare all non-exempt data that leaves the device, including data sent directly to third parties. User data handled only on-device is not collected for this form.
3. Apply Google's E2E-encryption exclusion only after confirming no developer or intermediary can decrypt the payload and only sender and recipient hold the required keys.
4. State whether data is encrypted in transit based on all active endpoints (HTTPS/WSS, configured backup providers, map tiles, payment provider, TURN and push).
5. Confirm whether server-side data can be deleted on request and which legal/security records may be retained.
6. Verify the public Privacy Policy and deletion URL from a clean browser without login or regional restrictions.
7. Submit the declaration in Play Console only after the final AAB and release environment are frozen.

## Primary Google Play references

- https://support.google.com/googleplay/android-developer/answer/10787469
- https://support.google.com/googleplay/android-developer/answer/13327111
- https://support.google.com/googleplay/android-developer/answer/9859455

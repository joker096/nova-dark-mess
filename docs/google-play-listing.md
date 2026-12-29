# Google Play Console — данные для публикации (copy-paste готово)

Приложение: **Nova Dark Messenger**
Package ID: `com.messanger.e2e` (уже опубликован в Google Play; debug-сборки: `com.messanger.e2e.debug`)
Последняя завершённая публикация в Play Console: 1.0.81 (versionCode 1000081, 9 декабря 2026). Текущая рабочая версия: 1.0.87 (versionCode 1000087), загружена и находится на проверке. Следующая допустимая загрузка: 1.0.88 (versionCode 1000088); не переиспользовать versionCode уже загруженной версии.
AAB собирается через `scripts/deploy-android.ps1 -Version <x.y.z> -Channel release`
(нужны `KEYSTORE_PASSWORD` / `KEY_PASSWORD` из `.env`, см. android.yml).

**Подпись (важно).** Google Play Console приняла запрос на сброс Upload Key.
Новый Upload Key с alias `messandanger` должен начать действовать
13 декабря 2026 года в 14:14 (Asia/Tbilisi). До активации не загружайте AAB.
Новый сертификат:

- SHA-1: `FB:7A:94:21:B4:CE:82:1D:7B:43:94:2B:4F:BF:08:BB:C5:68:3D:44`
- SHA-256: `EB:4E:9B:87:7D:A0:3E:CF:F2:A6:0D:D4:91:C0:A2:39:61:60:08:58:8A:A4:BA:47:D7:E5:F9:90:EE:B5:F8:AC`

Приватный файл `messandanger-upload-2026.jks` хранится вне репозитория.
Сертификат App Signing Google не менялся; для релизной загрузки используется
только новый одобренный Upload Key. Не загружайте AAB до активации нового ключа.

---

## 1. Основной листинг (Store listing)

**App name** (до 30 символов):
```
Nova Dark Messenger
```

**Short description** (до 80 символов, en-US):
```
Encrypted P2P messenger with no phone number. Your keys, your chats.
```

**Full description** (до 4000 символов, en-US):
```
Nova Dark Messenger is a privacy-first messenger built on a simple idea: your
identity is a cryptographic key, not a phone number.

NO PHONE NUMBER OR CONTACT UPLOAD
• Register with a self-generated keypair (BIP-39 seed phrase you keep)
• Find people by fingerprint, QR code or a nova:// invite link
• Human-readable handles derived from your public key — no central registry
• No phone numbers, emails or contact lists are ever requested or uploaded

END-TO-END ENCRYPTED, LOCAL-FIRST
• 1:1 chats secured by the Double Ratchet (X3DH + X25519 + AES-256-GCM)
• Group chats up to 50 members with Sender Keys encryption and re-keying
• Message history stays on your device in encrypted storage
• Sealed sender and optional metadata minimization resist traffic analysis
• Safety numbers, QR key verification and emoji fingerprints

P2P-FIRST, OPTIONAL RELAY
• Direct WebRTC DataChannels when peers can establish a connection
• Optional relay/signaling endpoint for store-and-forward, calls and presence
• Relay operators cannot read end-to-end encrypted message content, but may see
  routing identifiers, source IP and traffic timing
• Presence sharing is off by default; when enabled, the relay receives a
  signed identifier and online timing metadata. Hashing does not hide the
  identity from the relay operator
• No FCM/APNs push delivery is currently implemented

GROUPS, CHANNELS, COMMUNITIES
• Group chats with roles, admin tools and join approvals
• Invite links and QR invites with request/approve flow
• Broadcast channels with scheduled posts, comments and reactions
• Communities: a channel plus its discussion group, moderated locally

RICH MESSAGING
• Text, voice memos with waveform, photos, documents (chunked P2P transfer
  with SHA-256 integrity and resume), stickers and sticker packs
• Polls, location sharing and live location with geofencing
• Reactions, replies, threads, pinned messages, folders
• Disappearing messages, view-once media, scheduled messages
• Voice and video calls over WebRTC (P2P, no call server)
• Stories, multi-device sync by QR (encrypted history transfer)

PRIVACY & SECURITY CONTROLS
• App lock with PIN and TOTP-based 2FA
• Encrypted .nova-backup export/import, plus optional encrypted cloud backup
  to your own WebDAV/S3 endpoint — keys never leave the device
• Per-chat notification settings and sound choice
• Analytics and crash reporting are off by default; local analytics stays on-device

Nova is open about its trade-offs: it deliberately excludes phone-number
registration, cloud message storage and third-party push services (FCM/APNs).
If you value ownership of your identity and your history, this is your
messenger.

Support: https://app.130.49.175.224.nip.io/
Source of truth for the crypto stack: X25519, Ed25519, AES-256-GCM,
Double Ratchet, X3DH — well-reviewed primitives only.
```

**Russian (ru-RU) short description:**
```
Шифрованный P2P-мессенджер без номера телефона: ключи вместо личностей.
```
**ru-RU full description** — переведите full description выше (структура 1:1);
заголовки блоков: «НИКАКИХ ЛИЧНЫХ ДАННЫХ», «СКВОЗНОЕ ШИФРОВАНИЕ, ЛОКАЛЬНО-ПЕРВЫЙ ПОДХОД»,
«ВСЁ РАБОТАЕТ БЕЗ СЕРВЕРА», «ГРУППЫ, КАНАЛЫ, СООБЩЕСТВА», «БОГАТЫЙ ОБМЕН СООБЩЕНИЯМИ»,
«КОНТРОЛЬ ПРИВАТНОСТИ И БЕЗОПАСНОСТИ».

---

## 2. Графика (графические ресурсы)

| Актив | Требование | Источник / как получить |
|---|---|---|
| App icon (512×512 PNG, 32-bit) | ≤1 МБ | ✅ готово: `play/icon-512.png` (512×512, непрозрачный, 25 КБ, из `src-tauri/icons/app-icon.png`) |
| Feature graphic 1024×500 | JPG/PNG 24-bit без альфы, без текста по краям | ✅ готово: `play/feature-graphic.png` (1024×500, 24-bit, тёмный фон #0b0c10, светлый логотип по центру) |
| Phone screenshots | min 2, рекомендовано 8; 16:9 или 9:16, 320–3840 px | ✅ готово 4 шт.: `play/screenshots/` (1080×1920 PNG, 9:16, ≤ 0.43 МБ): список чатов в папке Personal, чат с опросом/стикером/геолокацией, канал с календарём недели, настройки темы и Premium. Сняты с запущенного веб-слоя приложения в headless-браузере (эмулятор не понадобился) |
| 7" tablet screenshots | опционально | те же кадры с планшетного эмулятора |
| Promo video | опционально | YouTube-ссылка |

**Рекомендованные кадры скриншотов (в этом порядке):**
1. Список чатов (папки + stories) — главный экран.
2. Открытый чат с реакциями, reply и стикером.
3. Диалог ключей/QR (safety number + верификация).
4. Группа: участники, роли, приглашение по ссылке.
5. Канал/сообщество.
6. История/сторис.
7. Меш-карта (тёмная, с маркерами).
8. Настройки приватности (PIN/2FA/шифрование бэкапа).

Команда для съёмки: запустить debug-APK на эмуляторе,
`adb exec-out screencap -p > shotN.png` (портрет 1080×2340).

---

## 3. Классификация контента (Content rating questionnaire)

Ответы, дающие рейтинг **Everyone 3+** (IARC):
- Violence/фобии/насилие: нет.
- Sexual content: нет.
- Language: нет.
- Controlled substances: нет.
- User-generated content / обмен между пользователями: **ДА** — чат, группы, каналы.
  - Вопрос «Does your app allow sharing content?» → да, но: есть блокировка/удаление
    участниками, жалобы обрабатываются локально (нет серверного модератора по дизайну).
  - «Can users share location?» → да, по явному действию пользователя.
- Телефон, email и контакты не требуются; для отдельных функций могут передаваться псевдонимные ID устройства/пользователя (см. Data safety).
- Целевая аудитория: 13+ (мессенджер не адресован детям; выберите 18+/13+
  в разделе Target audience, но НЕ отмечайте «приложение для детей»).

---

## 4. Data safety (раздел «Данные о безопасности»)

**Не выбирайте «No, this app doesn't collect or share any user data».**
В коде есть два необязательных сценария передачи идентификаторов на first-party API:

| Тип данных | Когда передаётся | Назначение и хранение |
|---|---|---|
| Device or other IDs | При покупке Premium | Случайный install/device ID передаётся для создания заказа и привязки лицензии; order/receipt records сохраняются на сервере |
| User IDs | Только при включённом Presence | Fingerprint или хешированный presence ID, signing public key, подпись и timestamp передаются relay; heartbeat хранится в памяти по TTL 45 секунд – 5 минут |
| Location | Только локальная карта либо явная отправка в E2E-чат | Approximate location fix для карты остаётся в памяти устройства; location-сообщение шифруется и отправляется выбранному получателю по действию пользователя |
| Messages, photos, audio | При отправке сообщения/медиа | E2E payload недоступен relay и разработчику; Google исключает корректно реализованное E2E-содержимое из сбора |

Рекомендуемая техническая позиция для заполнения формы (проверьте по фактической конфигурации релиза и договору с оператором):

- **Collection:** Yes — optional Device or other IDs для Premium и optional User IDs для opt-in Presence; purpose: App functionality, а для заказов также Fraud prevention, security, and compliance.
- **Sharing:** No third-party sharing by default. Пользователь может сам указать внешний relay или WebDAV/S3 endpoint; это отдельный user-initiated transfer. PaymentO получает платёжные данные на своей hosted checkout-странице; приложение не должно читать или сохранять карточные реквизиты.
- **Encryption in transit:** TLS для API/relay; E2E для сообщений, вложений и location-сообщений.
- **Location:** не объявляйте как collected только из-за разрешения, если координаты действительно остаются на устройстве; отправка координат в чате — явное действие пользователя и E2E.
- **Retention:** Presence — только RAM/TTL (45 секунд – 5 минут); Premium order/receipt/license records имеют отдельную серверную финансовую/антифрод-политику хранения. Укажите реальный срок после проверки production retention.
- **IP/network metadata:** relay/API видит source IP на сетевом уровне; проверьте access logs reverse proxy и хостинга и укажите фактический срок хранения в Privacy Policy.

Google Play считает передачу данных с устройства сбором, но делает исключения для on-device processing, эфемерной обработки и настоящего E2E-шифрования. Перед публикацией проверьте все категории и цели по официальному руководству: https://support.google.com/googleplay/android-developer/answer/10787469

**Открытые пункты до отправки формы:** подтвердить production relay URL, reverse-proxy access logs, retention заказов/лицензий и наличие веб-пути запроса удаления серверных order records. Не заявляйте удаление серверных платёжных доказательств, пока не определена их обязательная retention-политика.

---

## 5. Разрешения (Permissions declaration)

В AndroidManifest.xml заявлены:

- INTERNET — P2P, API, relay и загрузка картографических тайлов.
- CAMERA — QR-сканирование и проверка ключей; камера не обязательна для установки.
- RECORD_AUDIO + MODIFY_AUDIO_SETTINGS — голосовые сообщения и звонки; микрофон не обязателен для установки.
- ACCESS_COARSE_LOCATION — только для кнопки «Показать моё местоположение» на Mesh Map; разрешение запрашивается после действия пользователя, фонового отслеживания нет. `ACCESS_FINE_LOCATION` намеренно не объявляется: приблизительной геолокации достаточно для локального маркера карты.

Это также исключает необходимость в точной геолокации и Android Location Button для одноразового точного доступа по требованиям Google Play, вступающим в силу 27 января 2027 года.

Не заявлены: READ_CONTACTS, READ_PHONE_STATE, READ_SMS и background location.

Для формы Play Console:
- Camera: QR invite scanning / key verification.
- Microphone: voice messages and calls.
- Location: optional, user-initiated in-app map; no background location.

---

## 6. Прочие обязательные поля

| Поле | Значение |
|---|---|
| App category | Communication |
| Tags | `messaging`, `privacy`, `encrypted` |
| Contact email | (ваш email поддержки) |
| Contact phone / website | https://app.130.49.175.224.nip.io/ |
| Privacy policy URL | `https://app.130.49.175.224.nip.io/privacy.html` — deploy and verify before submission |
| Account deletion URL | `https://app.130.49.175.224.nip.io/delete-account.html` — deploy and verify before submission |
| Countries | по умолчанию все; исключите страны с блокировкой E2EE по вашему усмотрению |
| Release type | Production (первый релиз можно Internal testing → закрытый тест) |

### Черновик Privacy Policy (EN, опубликовать по постоянному URL)

```
Nova Dark Messenger Privacy Policy
Last updated: 2026-12-07

Nova does not require a phone number, email address or contact upload. The
cryptographic identity keypair and recovery phrase are generated and stored
on the user's device. Message content and user-shared media are end-to-end
encrypted; the relay operator cannot read their contents.

What stays on your device: your private identity keys and recovery phrase,
encrypted message history, local analytics and settings. A location fix used
by the Mesh Map is held in device memory and is not automatically sent to a
server. The app requests approximate location only; it does not request precise
GPS location.

Network metadata: direct peer connections may expose network addresses to
the peer. If you enable Presence, the configured relay receives a signed
presence identifier, signing public key, timestamp and TTL. Hashing the
identifier does not make it anonymous to the relay operator because the
signing key can be linked to the account fingerprint. Presence entries are
held in memory for their selected TTL (45 seconds to 5 minutes). The relay
also sees the source IP needed to serve the request; hosting or reverse-proxy
logs may have separate retention rules.

Relay delivery: if you configure or use a relay, it can see routing identifiers,
queue metadata, source IP and traffic timing, but not end-to-end encrypted
message contents. A relay you choose yourself is operated under that
provider's own privacy policy. No relay is required for local-only use.

Location: the app requests approximate location only after you tap the in-app
locate control. The map's approximate location fix is kept in memory. If you explicitly send a
location in a chat, it is end-to-end encrypted and delivered to the selected
recipient(s).

Premium: when you start a Premium checkout, the app sends a random install
device ID and order metadata to the first-party API to create and verify the
entitlement. Payment details are entered on PaymentO's hosted checkout page;
Nova does not receive card or bank credentials. PII-stripped order, receipt
and signed-license records may be retained for payment verification, fraud
prevention and legal/accounting obligations.

Optional backups: if you configure your own WebDAV/S3 destination, encrypted
backup data is sent to that destination under its operator's terms.

Deletion: local encrypted data can be cleared in the app. Server-side payment
and receipt records may be retained for the legally required or documented
fraud-prevention period. Contact the publisher for requests concerning
server-side records; the exact retention period and request URL must be
published before release.

Children: Nova is not directed at children under 13.

Contact: (replace with a monitored support email before publication)
```

---

## 7. Порядок публикации

1. Собрать AAB: `.env` с ключами → `powershell -File scripts/deploy-android.ps1 -Version 1.0.59 -Channel release -SkipLint` (артефакт появится в `dist/android/`).
2. Play Console → Create app → заполнить листинг по §1, загрузить графику §2.
3. App content: content rating §3, data safety §4, permissions §5, privacy policy URL §6.
4. Первый прогон: **Internal testing** track → загрузить AAB → добавить 10–20 тестеров по email-списку → проверить установку, `nova://` deep link, камеру, микрофон.
5. Затем Production: полный rolling release.

### Чек-лист перед заливкой AAB
- [ ] `com.messanger.e2e` без `.debug` суффикса в release-сборке (проверить `applicationId` в `build.gradle` после сборки).
- [ ] Подписано новым Upload Key `messandanger-upload-2026.jks` (SHA-1 `FB:7A:94:…:3D:44`, alias `messandanger`); в Play Console подтверждена активация после 13 декабря 2026, 14:14 (Asia/Tbilisi).
- [ ] `versionCode` увеличен относительно прошлой загрузки (Tauri ставит из `version`).
- [ ] Внутри AAB не попали secrets: `npm run check:secrets` + gitleaks в CI уже проверяют.
- [ ] Скриншоты сняты с реального билда, feature graphic без изношенного текста.

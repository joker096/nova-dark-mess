# Nova Dark Messenger

Защищённый тёмный мессенджер с end-to-end шифрованием, каналами, историями и mesh-сетью.

## Быстрый старт

```bash
npm run android:aab        # release AAB для Google Play
npm run android:release    # поднять версию и собрать release-сборку Android
npm run tauri:dev:android  # запуск на устройстве/эмуляторе в dev-режиме
cd src-tauri && cargo tauri android build --debug
```

## Возможности

- **E2E-шифрование** (X3DH + Double Ratchet) — только получатель может прочитать сообщение
- **Каналы** — создание, подписка, посты с отложенной публикацией, реакции
- **Истории** — 24-часовые истории с обложками и реакциями
- **Mesh-радаар** — визуализация узлов mesh-сети со статусом, задержкой и пропускной способностью
- **Папки чатов** — кастомные иконки (в т.ч. премиум), группировка чатов
- **Настройки** — темы, размер шрифта, уведомления, 2FA, шифрование бэкапа, очистка данных
- **Премиум** — подписка **$3.90 / 30 дней** через **PaymentO** (без криптовалюты и привязки карт в приложении): премиум-иконки папок, цвета сообщений, премиум-обои и стикерпаки
- **Анонимные криптоплатежи** — Monero (XMR), Bitcoin Lightning (LN), USDT TRC20 — **без KYC, без IP-логирования, Tor-only эндпоинты**
- **Локальные настройки** — всё в `localStorage`, никаких облачных синхронизаций
- **Паник-вайп** — мгновенное удаление всех данных при тряске/горячих клавишах
- **Исчезающие сообщения v2** — таймеры на чат, пер-сообщение, скриншот-детекшн
- **RTL поддержка** — арабский, иврит, персидский (30 языков всего)
- **Коллаборация** — курсоры в реальном времени, белая доска (типы готовы)
- **Post-quantum** — ML-KEM-768 гибридный KEM
- **Админ-панель** — организации, политики, аудит-логи, GDPR-экспорт, удержание, ретеншн
- **Боты** — локальный рантайм, децентрализованный поиск через DHT, аналитика
- **Локальное хранение** — всё хранится в `localStorage` на устройстве, ничего не уходит на внешние серверы

## Технологический стек

- React 19 + Vite + Tailwind CSS 4
- i18next (30 языков: en, ru, uk, de, es, tr, id, vi, ar, th, he, fa, zh, zh-TW, ja, ko, hi, bn, hu, cs, sk, ro, el, bg, sl, fr, pt, it, pl, nl, sv)
- Tauri 2.x (обёртка под Android / iOS / десктоп)
- @noble/curves, @noble/hashes, @scure/bip39 — криптография
- Post-quantum: ML-KEM-768 (гибридный X25519+ML-KEM)
- OpenMono — локальный моноширинный шрифт интерфейса (`public/fonts`, без Google Fonts)
- SQLite (Tauri) / IndexedDB (Web) — локальное хранение

## Деплой мобильных версий

Все скрипты лежат в `scripts/`.

### Требования

| Платформа | Можно на Windows | Требуется |
|-----------|------------------|-----------|
| Android (AAB / APK) | ✅ Да | JDK 17/21, Android SDK (API 34, NDK), `ANDROID_HOME`, keystore для релиза |
| iOS (IPA) | ❌ Нет | Только **macOS + Xcode 15+**, Apple Developer Program ($99/год) |

### Сборка Android

```powershell
# Релизный AAB (для Google Play). Ключ один — play-upload-key.jks,
# параметры читаются из keystore.properties/.env, явные аргументы не нужны.
.\scripts\deploy-android.ps1 -Version 1.0.1 -Channel release

# Отладочный APK
.\scripts\deploy-android.ps1 -Version 1.0.1 -Channel debug
```

### Сборка iOS (только на Mac)

```powershell
.\scripts\deploy-ios.ps1 -Version 1.0.1 -Channel release
```

На Windows iOS-сборка невозможна локально — используйте GitHub Actions (см. `.github/workflows/ios.yml`, runner `macos-latest`) или локальный Mac.

### Ченджлог

При каждом деплоё скрипт `release-notes.ps1` автоматически дописывает запись в `RELEASE_NOTES.md` с версией, датой, платформой и каналом.

### Release-сборка и R8

В release включён R8, поэтому всё, что вызывается из Rust по JNI-имени, должно быть защищено keep-правилом в `src-tauri/gen/android/app/proguard-rules.pro`. Сейчас там `com.messanger.e2e.PushBridge`. При добавлении нового JNI-моста добавьте и keep-правило: иначе release-сборка падает с `ClassNotFoundException` в нативном потоке без сообщения в интерфейсе, а debug-сборка при этом работает.

### GitHub Actions

- `.github/workflows/android.yml` — Windows runner, теги `v*`
- `.github/workflows/ios.yml` — macOS runner, теги `v*`
- `.github/workflows/api-docs.yml` — TypeDoc → GitHub Pages
- `.github/workflows/localization.yml` — Crowdin sync

Секреты для репозитория:
- `ANDROID_KEYSTORE_PATH`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, `ANDROID_KEY_PASSWORD`
- `APPLE_ID`, `TEAM_ID`
- `CROWDIN_PROJECT_ID`, `CROWDIN_TOKEN` — для локализации
- `MINISIGN_PRIVATE_KEY`, `MINISIGN_PASSWORD`, `MINISIGN_PUBLIC_KEY` — для автоапдейтера

## Анонимные криптоплатежи (Premium)

### Поддерживаемые криптовалюты

| Валюта | Сеть | Приватность | Скорость | Комиссия |
|--------|------|-------------|----------|----------|
| **Monero (XMR)** | Mainnet | Полная (ring sigs, stealth addresses) | ~2 мин (10 подтверждений) | ~$0.01 |
| **Bitcoin Lightning** | Lightning Network | Псевдо-анонимная (onion routing) | Мгновенно (1 conf) | ~1-5 sat/vB |
| **USDT TRC20** | Tron | Псевдо-анонимная | ~3 мин (1 conf) | ~$0.5-1 |

### Архитектура приватности

- **Нет IP-логирования** — сервер не сохраняет `req.ip`, rate-limit по `paymentId`
- **Нет device fingerprinting** — `deviceId` хешируется SHA-256 перед сохранением
- **Tor-only enforcement** — заголовки `X-Forwarded-For: 127.0.0.1`, `X-Anonymous: true`, `X-Tor: true`
- **Ephemeral storage** — платежи в памяти (`Map`), TTL 60 мин, автоочистка
- **QR-коды** — SVG-генерация на сервере для Monero/Lightning/USDT
- **Webhook endpoints** — `/api/anonymous/payment/webhook/:currency` для Monero/Lightning/USDT

### Настройка сервера (`.env`)

```bash
# Анонимные платежи
ANONYMOUS_PAYMENT_ONION_URL=http://your-service.onion
TOR_PROXY_URL=socks5://127.0.0.1:9050

# Monero (monero-wallet-rpc)
MONERO_RPC_URL=http://127.0.0.1:18081/json_rpc

# Bitcoin Lightning (LND/CLN)
LIGHTNING_RPC_URL=http://127.0.0.1:10009
LIGHTNING_MACAROON_PATH=/path/to/admin.macaroon
LIGHTNING_TLS_CERT_PATH=/path/to/tls.cert

# USDT TRC20 (TronGrid)
TRONGRID_API_URL=https://api.trongrid.io
TRONGRID_API_KEY=your_api_key

# Tor
TOR_PROXY_URL=socks5://127.0.0.1:9050
TOR_CONTROL_PORT=9051
TOR_CONTROL_PASSWORD=your_password
```

### Запуск нод криптовалют

#### Monero (monero-wallet-rpc)

```bash
# Установка
wget https://downloads.getmonero.org/cli/monero-linux-x64-v0.18.3.3.tar.bz2
tar -xvf monero-linux-x64-v0.18.3.3.tar.bz2
cd monero-x86_64-linux-gnu-v0.18.3.3

# Запуск RPC кошелька
./monero-wallet-rpc \
  --wallet-file /path/to/wallet \
  --password your_password \
  --rpc-bind-port 18081 \
  --rpc-bind-ip 127.0.0.1 \
  --disable-rpc-ban \
  --confirm-external-bind
```

В production: настройте systemd unit, Tor hidden service для RPC.

#### Bitcoin Lightning (LND)

```bash
# lnd.conf
[Application Options]
rpclisten=127.0.0.1:10009
restlisten=127.0.0.1:8080
tlsextraip=127.0.0.1
tlsextradomain=localhost
no-macaroons=false
macaroonpath=/path/to/admin.macaroon
tlscertpath=/path/to/tls.cert

# Запуск
lnd --configfile=/path/to/lnd.conf
```

Создайте invoice через `lncli addinvoice --amt=150000 --memo="Premium Monthly"`.

#### USDT TRC20 (TronGrid)

```bash
# В .env
TRONGRID_API_URL=https://api.trongrid.io
TRONGRID_API_KEY=your_trongrid_api_key

# Для webhook verification
TRONGRID_WEBHOOK_SECRET=your_webhook_secret
```

Настройте webhook в TronGrid dashboard на `/api/anonymous/payment/webhook/usdt_trc20`.

### Tor Hidden Service

```bash
# /etc/tor/torrc
HiddenServiceDir /var/lib/tor/nova_payment/
HiddenServicePort 80 127.0.0.1:8080
HiddenServicePort 443 127.0.0.1:8443

# Перезапуск
sudo systemctl restart tor

# Получить .onion адрес
sudo cat /var/lib/tor/nova_payment/hostname
```

Добавьте в `.env`:
```bash
ANONYMOUS_PAYMENT_ONION_URL=http://your-service.onion
TOR_PROXY_URL=socks5://127.0.0.1:9050
```

### Клиентская интеграция

```typescript
import { useAnonymousPayments } from '@/lib/payments/anonymous';

const { createPayment, checkStatus, activateLicense, settings } = useAnonymousPayments();

// Создать платёж
const payment = await createPayment('premium_monthly_xmr', 'xmr');
// { paymentId, address, amount, currency, qrCode, expiresAt, confirmationsRequired }

// Проверить статус
const status = await checkStatus(payment.paymentId);
// { status: 'pending' | 'confirming' | 'confirmed' | 'expired', confirmations, license }

// Активировать лицензию
const result = await activateLicense(payment.paymentId, status.license);
```

### Локальные настройки (без облака)

Настройки хранятся только в `localStorage` под ключом `nova_anonymous_settings`:

```json
{
  "preferredCurrency": "xmr",
  "autoConvertFiat": true,
  "showFiatEquivalent": true,
  "torOnlyPayments": true,
  "noIpLogging": true,
  "noDeviceFingerprinting": true,
  "noCloudSync": true,
  "paymentNotifications": true,
  "paymentSound": true,
  "pinRequiredForPayments": true,
  "biometricForPayments": false
}
```

Сброс: `localStorage.removeItem('nova_anonymous_settings')`.

---

## Продвинутая приватность

### Паник-вайп (Panic Wipe)

Мгновенное удаление **всех** локальных данных:

- **Триггеры**: тряска устройства (accelerometer > 25 m/s²) или горячие клавиши `Ctrl+Shift+W`
- **Что удаляется**: `localStorage`, `sessionStorage`, `IndexedDB`, cookies, кэш
- **Подтверждение**: настраиваемое диалоговое окно
- **API**: `performPanicWipe({ confirmPassword })` в `src/lib/privacy/advanced.ts`

Настройка в PrivacyTab → "Паник-вайп".

### Исчезающие сообщения v2

- **Пер-чат таймеры**: настройка в настройках чата (от 5 сек до 1 года)
- **Пер-сообщение**: переопределение таймера для конкретного сообщения
- **Скриншот-детекшн**: флаг в UI при обнаружении скриншота (Clipboard API + PrintScreen key)
- **Автоочистка**: фоновый таймер, проверка каждую минуту
- **API**: `setDisappearingConfig(chatId, { enabled, timerSeconds, applyToNewMessages })`

### RTL и сложные скрипты

Поддерживаемые RTL языки: **Арабский (ar)**, **Иврит (he)**, **Персидский (fa)**.

- Автоматическое зеркалирование UI через `dir="rtl"` на `<html>`
- CSS: `src/styles/rtl.css` (flexbox, grid, positioning, icons, forms, tables)
- Шрифты: Noto Sans Arabic / Hebrew / Persian (system fallback)
- Включение: выбор языка в настройках → автоматическое применение RTL

### Post-Quantum готовность

Гибридный KEM: **X25519 + ML-KEM-768** (NIST FIPS 203)

- `src/lib/crypto/postQuantum.ts` — `generatePqKeyPair()`, `pqEncrypt()`, `pqDecrypt()`
- Интеграция в X3DH handshake (`src/lib/crypto/ratchet.ts`)
- Путь миграции: Signal PQXDH, следим за NIST стандартами
- Ключи: 1184 байта (public) + 2400 байт (private) для ML-KEM-768

---

## Админ-панель и соответствие (Compliance)

### Админ-таб в настройках

Вкладка **Admin** (⌘7) доступна владельцам организаций:

| Раздел | Функции |
|--------|---------|
| **Обзор** | Инфо об org, участники, быстрая статистика |
| **Участники** | Приглашение, удаление, смена ролей (owner/admin/member) |
| **Политики** | Фीचр-флаги, ретеншн (дни), безопасность (PIN, биометрия, сессия), сеть (Tor/Relay), боты, звонки |
| **Аудит-лог** | Фильтры (action, resource, дата), экспорт JSON/CSV |
| **GDPR** | Экспорт данных (JSON/зашифрованный JSON), Art. 15/20 |
| **Ретеншн** | Политики (delete/archive/anonymize), scope, планировщик |
| **Legal Holds** | Создание/снятие холдов, scope all/specific |

### Политики организации (OrganizationPolicies)

```typescript
interface OrganizationPolicies {
  allowedFeatures: Record<string, boolean>;
  disallowedFeatures: string[];
  messageRetentionDays: number;        // 0 = навсегда
  mediaRetentionDays: number;
  autoDeleteExpired: boolean;
  allowDataExport: boolean;
  exportRequiresApproval: boolean;
  requireBiometricUnlock: boolean;
  requirePasscode: boolean;
  maxFailedAttempts: number;
  sessionTimeoutMinutes: number;
  allowedTransportModes: string[];      // ['direct', 'tor', 'relay']
  requireTorForExternal: boolean;
  allowBotInstallation: boolean;
  allowedBotCategories: string[];
  requireBotApproval: boolean;
  allowGroupCalls: boolean;
  maxGroupCallParticipants: number;
  allowScreenShare: boolean;
  allowCallRecording: boolean;
}
```

### GDPR Экспорт

```bash
# Клиентский запрос
POST /api/anonymous/payment/gdpr/export
{ "format": "json" | "encrypted_json" }

# Ответ: { downloadUrl, expiresAt }
# Скачивание через downloadUrl (30 дней TTL)
```

### Ретеншн-политики

```json
{
  "name": "Auto-delete old messages",
  "appliesTo": "messages",
  "scope": "all",
  "retentionDays": 90,
  "action": "delete",
  "enabled": true
}
```

Запуск: кнопка "Run Retention Now" или автоматически каждый день.

### Legal Holds

```json
{
  "name": "Litigation hold 2024",
  "appliesTo": "messages",
  "scope": "specific",
  "specificIds": ["chat_123", "chat_456"],
  "custodianFingerprints": ["nova_pk_abc..."],
  "issuedBy": "legal@company.com"
}
```

Блокирует удаление сообщений под холдом (перекрывает ретеншн).

| Характеристика | Nova Dark Messenger | Типичные мессенджеры |
|----------------|---------------------|----------------------|
| Шифрование | E2E (X3DH + Double Ratchet), ключи на устройстве | Часто только доставка до сервера |
| Хранение данных | Только локально (`localStorage`), шифрованный бэкап | Облако производителя |
| Аккаунт | Не обязателен, работа без регистрации | Обязательный номер телефона |
| Каналы | Свои каналы с отложенными постами и реакциями | Ограниченные или платные |
| Mesh-сеть | Визуализация узлов, задержек, маршрутов | Нет |
| Премиум | Оплата через PaymentO ($3.90 / 30 дней), чек без PII | Подписка через карту/магазин |
| Визуальный стиль | Тёмная тема по умолчанию, акцентный оранжевый | Светлая/тёмная на выбор |
| Языки | 10 языков, включая ru/uk/ar/th | Обычно 3–5 основных |

## Виртуальные устройства для превью

**Android Emulator** (Windows/macOS/Linux):
- Android Studio → Device Manager → Create device (Pixel 7 / Galaxy S23)
- Системный образ: API 34 (Android 14), x86_64
- Проверка: `adb install dist\android\NovaDarkMessenger-<версия>-debug.apk`

**iOS Simulator** (только macOS):
- Xcode → Open Developer Tool → Simulator
- Устройства: iPhone 15, iPhone 15 Pro Max, iPad Air

## Скриншоты маркетов

Требуемые разрешения:
- iPhone SE: 375×667 (обязательно для App Store)
- iPhone 12–15: 390×844
- iPhone 15 Pro Max: 430×932
- iPad Air: 820×1180
- Pixel 7: 1080×2400 (Google Play)

## Производительность

Старт приложения оптимизирован под мобильные устройства:

- Экраны (`ChatScreen`, `ChatsScreen`, `ChannelScreen`, `AnonymousMessenger`, `MeshMap`, настройки и т.д.) грузятся лениво и отдельными чанками — в `index.html` для них нет `modulepreload`.
- Нет фоновой предзагрузки всех экранов после старта: чанк подгружается при переходе на экран.
- Чанки группирует Rolldown: оболочка стартует только со своими модулями, тяжёлые экраны и их иконки подгружаются при переходе.
- Шрифт OpenMono обрезан до реально используемых символов (латиница, кириллица, пунктуация, валюты, стрелки, геометрические символы): ~77 КБ на вес вместо ~213 КБ. На старте загружаются 4 веса — ~300 КБ вместо ~830 КБ.
- Каталог стикеров (включая таблицу эмодзи) грузится вместе с пикером, а не в стартовом чанке.
- Из итогового CSS вырезаны ~480 блоков `@supports (color: color-mix(…))` (~72 КБ), которыми Tailwind v4 дублирует уже существующие hex-фолбэки полупрозрачных цветов; вендорные префиксы и сам фолбэк остаются. CSS 320 → 249 КБ raw, ~39 → ~35 КБ gzip.

Проверено на production-сборке (Chromium, 390×844, CPU throttle ×4): стартовый JS уменьшился с 2339 КБ до ~960 КБ, тяжёлые экранные чанки на старте больше не загружаются (было 6), шрифтов на старте ~300 КБ вместо ~830 КБ. First paint меняется в пределах погрешности — основной выигрыш в объёме, стоимости парсинга и размере приложения, а не в FCP.

Размер и состав бандла: `ANALYZE=true npm run build` (отчёт в `dist/stats.html`).

## Разработка

```bash
npm install
npm run dev        # запуск на http://localhost:3000
npm run lint       # проверка типов
npm test           # прогон тестов (vitest)
npm run build      # production-сборка в dist/
npm run audit:i18n # аудит переводов
```

## Структура проекта

---

---

## Боты (Bot Platform)

### Локальный рантайм (L1)

- **Файл**: `src/lib/bots/runtime.ts`, `src/lib/bots/session.ts`
- **Песочница**: JS-модули без `eval`, `Function`, `fs`, `net` — только разрешённый API
- **Права**: декларативные (`read_messages`, `send_messages`, `inline_keyboard`, `media`, `mention_only`, `manage_bots`)
- **Хранение**: изолированный IndexedDB на бота (`bot_${botId}_*`)

### Шлюз (L2/L3) — `packages/bot-gateway/`

- **HTTP API**: `/api/bot/*` (webhook, long-polling)
- **Подпись**: Ed25519, проверка `X-Bot-Signature`
- **Совместимость**: Telegram Bot API subset (`sendMessage`, `editMessage`, `answerCallbackQuery`, `setWebhook`)

### Каталог и децентрализованный поиск

- **Локальный каталог**: `src/lib/bots/catalog.ts` + `BotStoreModal.tsx`
- **Децентрализованный поиск**: `src/lib/bots/discovery.ts` — DHT-голосование манифестов
- **Хук**: `useBotDiscovery` — объединение локального + найденных ботов

### Аналитика

- **Дашборд**: `AdvancedTab` → Bot Analytics
- **Метрики**: сообщения, команды, колбэки, ошибки, дневная активность (Chart.js)
- **Ротация секретов**: UI для вебхук-секретов

### Пример бота

```typescript
// manifest.ts
export const manifest = {
  id: 'my_bot',
  name: 'My Bot',
  username: 'mybot',
  description: 'Demo bot',
  commands: [
    { command: 'start', description: 'Start bot' },
    { command: 'echo', description: 'Echo message' }
  ],
  permissions: ['read_messages', 'send_messages']
};

// index.ts
export default async function handler(ctx) {
  if (ctx.message?.text === '/start') {
    await ctx.reply('Hello! I am an anonymous bot.');
  }
}
```

---

## Документация и локализация

### API Документация (TypeDoc)

```bash
npm run docs:api
# Вывод: docs/api/
```

Автодеплой: `.github/workflows/api-docs.yml` → GitHub Pages (`https://joker096.github.io/nova-dark-mess/api/`)

Конфиг: `typedoc.json`, `tsconfig.docs.json` (`skipErrorChecking: true`)

### Storybook

```bash
npm run storybook
# http://localhost:6006
```

8 историй: `NovaButton`, `NovaIconButton`, `NovaPillButton`, `NovaToggle`, `NovaModal`, `NovaToast`, `NovaInput`, `NovaCard`

### Локализация (Crowdin)

```yaml
# crowdin.yml
project_id: "YOUR_PROJECT_ID"
api_token_env: CROWDIN_TOKEN

files:
  - source: /src/locales/en.json
    translation: /src/locales/%two_letters_code%.json
```

30 языков: en, ru, uk, de, es, tr, id, vi, ar, he, fa, th, fr, pt, it, pl, nl, sv, zh, zh-TW, ja, ko, hi, bn, hu, cs, sk, ro, el, bg, sl

Авто-синхрон: `.github/workflows/localization.yml` (ежедневно в 02:00 UTC)
- Upload sources → Crowdin
- Download translations → PR

### Добавление языка

1. `src/locales/XX.json` (копия en.json + перевод)
2. В `src/i18n.ts` добавить лоадер: `XX: () => import('./locales/XX.json')`
3. В `src/context/LanguageContext.tsx` добавить в `SUPPORTED_LANGUAGES`
4. `npm run audit:i18n` — проверка покрытия

---

## Производительность и мониторинг

### Анализ бандла

```bash
ANALYZE=true npm run build
# Отчёт: dist/stats.html
```

### Ключевые метрики (production build)

| Метрика | Значение |
|---------|----------|
| Main bundle (gz) | ~96 KB (was 424 KB) |
| ChatScreen (gz) | 59 KB (was 116 KB, **-50%**) |
| CSS (gz) | 35 KB |
| Lazy chunks | 24 новых чанка |
| First paint | ~pogрешность |
| Bundle size target | < 300 KB gz |

### Оптимизации

| Метод | Эффект |
|-------|--------|
| `manualChunks` (Vite) | vendor/libs/screens разделены |
| `React.lazy` + `Suspense` | 24 компонента ChatScreen лениво |
| Mock data lazy | только в DEV |
| Font subset | OpenMono 77 KB vs 213 KB |
| CSS purge | -480 `@supports` блоков |
| Icon chunk | @tabler/icons-react → отдельный чанк |

### Размер чанков (gzipped)

```
main                    23 KB
react-vendor            66 KB
screen-chat             59 KB  ← was 116 KB
screen-channel          60 KB
screen-meshmap          48 KB
screen-chats            36 KB
lib-p2p                 21 KB
lib-ui                  26 KB
hooks                   24 KB
context                 125 KB  ← SecurityContext (требует рефактора)
```

---

## Безопасность и аудит

### План аудита (Q1 2027)

| Область | Бюджет | Статус |
|---------|--------|--------|
| Crypto (X3DH, Double Ratchet, Sender Keys) | $30-50k | RFP готов |
| P2P (WebRTC, DHT, Relay) | $20-30k | RFP готов |
| Bot sandbox | $15-25k | RFP готов |
| Full pentest | $40-60k | RFP готов |

RFP: `docs/security-audit-rfp.md`

### Accessibility (WCAG 2.1 AA)

- 9/9 E2E тестов проходят (`e2e/accessibility.spec.ts`)
- Skip links, ARIA labels, keyboard nav, focus indicators, color contrast, reduced motion, live regions
- Реальное тестирование: NVDA, JAWS, VoiceOver, TalkBack, Orca — требуется ручное тестирование

### Screen Reader Testing

```bash
# Windows: NVDA (free)
# macOS: VoiceOver (встроен)
# iOS: VoiceOver (Settings → Accessibility)
# Android: TalkBack (Settings → Accessibility)
# Linux: Orca
```

---

## Roadmap (Q1 2027+)

| Quarter | Focus | Key Deliverables |
|---------|-------|------------------|
| **Q1** | Platform maturity | iOS TestFlight, desktop installers, auto-update, real a11y testing |
| **Q2** | P2P scale + Bot ecosystem | DHT/relay for >10 peers, bot discovery, Mini Apps store |
| **Q3** | Collaboration + Security audit | Whiteboard, cursors, crypto audit report |
| **Q4** | Enterprise + i18n | Admin controls, compliance exports, 30 locales |

**Non-goals**: Централизованные каталоги, облачные бэкапы, алгоритмическая лента, криптовалюта/токены, реклама, серверная модерация.

---

## Вклад в проект

```bash
# Разработка
npm install
npm run dev

# Тесты
npm test
npm run lint

# Документация
npm run docs:api
npm run storybook

# Локализация
npm run audit:i18n

# Сборка
npm run build
ANALYZE=true npm run build  # анализ бандла
```

### Code Style

- TypeScript strict (38 pre-existing errors, core clean)
- ESLint + Prettier + Husky
- Conventional commits
- No `any`, explicit types

---

## Лицензия

Частный проект. Распространение через Google Play и Apple App Store.

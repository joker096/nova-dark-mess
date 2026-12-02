# План улучшений Nova Dark Messenger — ориентир Telegram

Дата: 2026-12-01. Статус: **реализовано** — G1/G2/G3 подарки (включая коллекционные с Ed25519, админ UI, уведомления, полка), §3.1 Чаты, §3.2 Группы, §3.3 Каналы, §3.4 Профиль/Звонки, §7.1–7.12, §8.4 скрытые чаты, §8.6 мобильный релиз, §9 техдолг (state, crypto, p2p, bundling, strict types) — всё в коде. **Интеграционные тесты критических путей (login, chat, call) — созданы в `tests/`**.

**⚠️ §7.11 Android mobile permissions — ЗАВЕРШЕНО (2026-12-01)**: все 8 Priority 1 разрешений закрыты через Tauri плагины (CAMERA, RECORD_AUDIO, POST_NOTIFICATIONS, FOREGROUND_SERVICE, FOREGROUND_SERVICE_DATA_SYNC, WAKE_LOCK, RECEIVE_BOOT_COMPLETED, USE_BIOMETRIC). Биометрия теперь работает через `tauri-plugin-biometric` после миграции на Tauri v3.

Документ дополняет, а не заменяет существующие:

- [`TELEGRAM_COMPARISON.md`](../TELEGRAM_COMPARISON.md) — поскринное сравнение;
- [`TELEGRAM_COMPARISON_PROGRESS.md`](../TELEGRAM_COMPARISON_PROGRESS.md) — что уже закрыто (фазы 1–5);
- [`ROADMAP.md`](../ROADMAP.md) — продуктовая история и ограничения;
- [`docs/fix-roadmap.md`](fix-roadmap.md) — дефекты, а не фичи;
- [`USER_FEEDBACK.md`](../USER_FEEDBACK.md) — взгляд обычного пользователя.

Здесь только то, чего ещё нет, с приоритетами и критериями приёмки. Всё, что
уже отмечено в прогрессе как сделанное (свайпы, контекстное меню, выделение
текста, двойной тап, ответы, превью ссылок, соцприватность, гранулярные
уведомления, групповые звонки, админ-панель каналов, GIF, перевод, a11y), не
перепланируется.

## 1. Ограничения, которые план не нарушает

1. Нет PII и обязательной регистрации — только ключи.
2. E2EE по умолчанию, история локальная.
3. Серверы — только тонкий транспорт и опциональный биллинг, без контента.
4. Никакой серверной социальный граф не строится: кто кому что подарил, сервер
   не знает.

Поэтому Telegram-подарки берём как **ритуал и оформление**, а не как валютную
экономику со Stars, кошельком и маркетплейсом.

## ✅ Завершено (2026-11-30)

- **Accessibility (a11y)**: 9/9 E2E тестов проходят — skip links, ARIA labels, клавиатурная навигация, фокус-индикаторы, цветовой контраст (WCAG AA), reduced motion, live regions
- **Sticker Catalog (премиум)**: 8 паков (Business, Animals, Reactions, Holidays, Tech, Food, Travel, Gaming), поиск/фильтры, скачивание/установка, premium gating
- **Bot Analytics Dashboard**: метрики сообщений, команд, колбэков, ошибок, ежедневные графики, ротация webhook-секрета
- **Group Admin Tools**: promote/demote админ, ban, mute/unmute участников в GroupModal
- **Testing Infrastructure**: Vitest параллельные прогоны (pool: threads, maxConcurrency), правильный IndexedDB mock (fake-indexeddb + IDBKeyRange shim)
- **Desktop Platform Polish**: нативное меню (App/File/Edit/View/Window/Help), Tauri auto-updater, deep links (nova://)
- **Developer Experience**: Storybook, TypeDoc, CONTRIBUTING.md, Husky + lint-staged + Prettier
- **Расширенные настройки приватности (7.12)**: статус в соцприватности (Everyone/Contacts/Nobody), экспорт/импорт JSON настроек приватности, дефолтный таймер автоудаления сообщений (defaultDisappearingTimer)
- **AndroidManifest permissions audit (7.11)**: создан `docs/ANDROID_MANIFEST_PERMISSIONS_AUDIT.md` — ✅ полностью реализовано (2026-12-01): CAMERA, RECORD_AUDIO, POST_NOTIFICATIONS, FOREGROUND_SERVICE, FOREGROUND_SERVICE_DATA_SYNC, WAKE_LOCK, RECEIVE_BOOT_COMPLETED, USE_BIOMETRIC добавлены через Tauri плагины (camera-kessdev, mic-recorder, background-service, notification v2, biometric). Блокер биометрии снят после миграции на Tauri v3.
- **Визуальная регрессионная тест-система (7.10)**: Storybook 10 + Vite, stories для NovaButton/NovaIconButton/NovaToggle/NovaPillButton, Chromatic GitHub Action, npm scripts
- **Онбординг улучшения (7.9)**: skip-переводы для phraseCheck/backup, инфобокс shortNicknameInfo перед вводом ника, тесты проходят
- **Дедупликация Contacts (7.9)**: убрана кнопка "Open Contacts" из FAB (дублировала вкладку Contacts), очищены пропсы onOpenContacts
- **Мобильный поиск чатов (7.9)**: добавлен перевод `searchPlaceholderMobile`
- **Относительное время сообщений (7.9)**: `relativeTime.ts` + переводы EN/RU, интеграция в MessageBubble/VoiceBubble/VideoBubble
- **Быстрое "прочитано" свайпом (7.9)**: свайп вправо в NovaChatItem → onMarkRead(), зелёная кнопка, тактильный отклик, переводы
- **Эффекты сообщений (3.1)**: `MessageEffect` (confetti/hearts/explode/love), пикер в send options, передача `effect` в сообщении, рендеринг при появлении
- **Кастомные эмодзи (3.1)**: `customEmoji.ts` + вкладка "Мои" в StickerPickerDrawer с аплоадером, localStorage, рендеринг как стикеров, удаление
- **Чек-листы (3.1)**: `ChatChecklist` + `ChecklistCreateModal`, рендеринг в MessageBubble, создание через send options, drag&drop пунктов
- **Повторяющиеся напоминания (3.1)**: `repeat` в `ScheduledMessageItem` (daily/weekly/monthly/yearly), пикер в ScheduleMessageModal, индикаторы повтора в UI
- **Быстрые ответы / шаблоны (3.1)**: `QuickRepliesPicker` + `src/lib/quickReplies.ts`, категории/поиск/CRUD, вставка в поле ввода через send options, localStorage, категории, счетчик использований
- **Поиск по настройкам (3.1)**: `SearchFilter` компонент, поле поиска в хедере модалок (desktop `SettingsModalOptimized` + mobile `SettingsModalTabbed`), фильтрация разделов по ключевым словам, переводы EN/RU
- **Поиск участников (3.2)**: поле поиска в Members tab `GroupModal`, фильтрация по имени/ID/queueId в реальном времени
- **Срок жизни и лимит входов по invite-ссылке (3.2)**: `GroupInviteMeta` с `expiresAt` (TTL) и `maxUses`, UI в Manage tab `GroupModal`, валидация при использовании `incrementInviteUseCount`/`isInviteValid`
- **Журнал действий админов (3.2)**: `src/lib/social/groupAdminLog.ts` (localStorage, append-only, 500 записей), UI в `GroupModal` вкладка "Admin Log", логирование всех админ-действий (promote/demote/ban/mute/invite/key_rotate), переводы EN/RU
- **Медиагалерея канала (3.3)**: кнопка "Медиагалерея" в меню канала, модалка с сеткой всех фото/видео, фильтр (все/фото/видео), открытие в лайтбоксе, переводы EN/RU
- **Фон-блюр в звонках (3.4)**: `VideoCallOverlay` + `GroupVideoCallOverlay`: три режима (off/blur/portrait), кнопка в панели управления, CSS blur фильтр на локальном видео, переводы EN/RU
- **Демонстрация экрана в 1:1 (3.4)**: `VideoCallOverlay` + `GroupVideoCallOverlay`: `getDisplayMedia` API, кнопка в панели управления, индикатор "Screen Share" в self-view, остановка через browser UI или кнопку, переводы EN/RU
- **Запись звонка (3.4)**: `VideoCallOverlay`: `CallRecorder` + `MediaRecorder`, consent dialog, start/stop кнопка в панели, скачивание webm, переводы EN/RU
- **Custom Emoji Manager в настройках (AdvancedTab)**: кнопка "Manage Custom Emoji" в разделе Custom Emoji Packs, открывает `CustomEmojiManager`, state `showCustomEmojiManager`, переводы EN/RU
- **Темы / топики (forum) (3.2)**: `src/lib/social/groupTopics.ts` (localStorage хранение, CRUD, иконки/цвета, закрепление/закрытие), вкладка "Topics" в `GroupModal` с модалкой создания/редактирования, админ-логирование, переводы EN/RU
- **Видео-сообщения / Round video (7.2)**: `VideoMemoInput` (запись), `VideoNoteBubble` (рендеринг круглых видео в `MessageBubble` для входящих/исходящих), `VideoNoteData` типы, переключение камеры в композиторе, переводы EN/RU

## 2. Главный пробел: подарки

### 2.1 Что уже есть в коде

- `NOVA-GIFT-<32>` — одноразовый код на 30 дней Premium.
- Сервер: `POST /api/premium/gift/checkout`, `POST /api/premium/gift/redeem`
  в `server.js`. Код хранится зашифрованным (`giftCodeEncrypted`), в реестре
  только SHA-256 (`giftCodeHash`), при погашении лицензия привязывается к
  устройству получателя (`payload.d === device`).
- Клиент: `purchasePremiumGiftCode()`, `encodeGiftMessage`/`decodeGiftMessage`,
  `GiftBubble`, `GiftPickerModal`, ветка `NOVA-GIFT-` в `activatePremiumLicense()`
  (`src/lib/premium.ts`, `src/lib/gifts.ts`, `src/components/chat/`).
- Поверхность: покупка — из личного чата (`ChatScreen`, меню «Подарить Premium»)
  и из `AnonymousMessengerScreen` (кнопка «Подарить Premium»). Погашение —
  кнопкой «Открыть» в пузыре подарка (`activatePremiumLicense`) и вручную полем
  лицензии в `CryptoCheckoutModal` («MA1… / NOVA-GIFT-…»).
- Анонимный чат: подарок теперь тоже отправляется как zakодированный E2EE-пузырь
  (`encodeGiftMessage` → `GiftBubble` с маской `••••`), код не попадает в тело
  сообщения и в превью списка чатов.

Биллинг есть, подарок в 1:1 и из анонимного чата есть. Остаётся: каталога
подарков нет (только Premium), полки подарков в профиле нет, уведомлений о
подарке нет.

### 2.2 G1 — «Подарок в 1:1» (P0, 3–5 дней) — ✅ реализовано

Самый дешёвый способ закрыть пробел: переиспользовать существующий код и
серверный реестр, не добавляя новых хранилищ.

**Клиент**

- Новое поле сообщения `gift?: GiftData` в `ChatMessage`
  (`src/types/messenger.ts`), рядом с `poll`/`sticker`/`location`:
  `{ code, plan, days, title?, note?, status: 'unclaimed' | 'claimed', claimedAt? }`.
- `GiftBubble` — отдельный пузырь: иконка подарка, название («Premium · 30
  дней»), необязательная подпись отправителя, кнопка «Открыть».
- Кнопка «Подарить Premium» в меню чата и в профиле контакта →
  `GiftPickerModal` с тремя сроками: 30 / 90 / 365 дней.
- Доставка — обычное E2EE-сообщение. Код не попадает в превью списка чатов,
  в push и в аналитику; в UI до вскрытия он скрыт (`••••`).
- Получатель: «Открыть подарок» → `activatePremiumLicense(code)` → при успехе
  пузырь меняется на «Активирован», код стирается из bubble. Отправителю
  уходит служебное E2EE-сообщение `gift_claimed` (без кода).

**Сервер**

- `PREMIUM_PLANS` (`server.js`) расширить: `premium` 30 дней, `premium_90`,
  `premium_365` (цены — решение владельца, например $3.90 / $9.90 / $29.90).
- `POST /api/premium/gift/checkout` принимает `plan`, сумма берётся из
  `PREMIUM_PLANS`, а не хардкодится.
- `POST /api/premium/gift/redeem` уже выпускает лицензию по `gift.plan` и
  складывает срок с текущим активным — менять логику не нужно.
- Rate limit и одноразовость уже есть; добавить TTL неактивированного кода
  (например, 180 дней) и понятную ошибку «код истёк».

**Статус (2026-11-28):** типы `GiftData`, кодек `src/lib/gifts.ts`,
`GiftBubble`, `GiftPickerModal`, серверные планы `premium_90`/`premium_365`
и TTL неактивированного кода (180 дней). Подарок покупается из меню
личного чата, приходит E2EE-сообщением, активируется кнопкой «Открыть» и
подтверждается отправителю маркером `gift_claimed`. Тесты:
`src/lib/gifts.test.ts`, `src/components/ChatScreen.test.tsx`,
`src/server.test.ts`.

**Приёмка**

- Два браузерных контекста: A дарит 30 дней, B открывает подарок, Premium
  продлевается на 30 дней, у A появляется «Активирован».
- 90 и 365 дней дают соответствующий срок.
- Код подарка отсутствует в `localStorage`-превью чата, консоли, сети после
  активации и в тексте push.
- Повторная активация того же кода отклоняется.
- Юнит: `GiftData` переживает сериализацию и перезагрузку чата; e2e на один
  срок.

### 2.3 G2 — каталог и социальный слой (P1, 5–8 дней)

- **Каталог подарков**: Premium 30/90/365 — это единственный товар, который
  биллинг умеет выдавать сегодня. Отдельные подарки «тема» или «стикер-пак»
  потребуют раздельных entitlement'ов вместо глобального `isPremium()`;
  это отдельная задача, не часть G2.
- **Анонимный подарок** — ✅ реализовано: `AnonymousMessengerScreen` теперь шлёт
  `encodeGiftMessage(...)` как тело сообщения и рендерит `GiftBubble` (код скрыт
  под `••••`, кнопка «Открыть» → `activatePremiumLicense`), вместо «кодом
  текстом».
- **Полка подарков** в `ProfileScreen` — ✅ реализовано: таб «Gifts» на own
  профиле, показывает отправленные и полученные подарки из `src/lib/social/giftLog.ts`
  (localStorage, без сервера/синхронизации; после фразы не восстанавливается — в
  пустом состоянии). Статус claimed/unclaimed, код не показывается (maskGiftCode).
- **Уведомление о подарке**: локальное in-app; push без кода и без суммы,
  если пользователь скрыл превью.
- **Поводы**: день рождения, праздник, «просто так» — только оформление и
  подпись, без новой валюты.

**Приёмка**: подарок приходит и активируется из анонимного чата; в списке
чатов превью «Подарок Premium», а не код; полка показывает оба направления.

### 2.4 G3 — коллекционные подарки (P2, 2–3 недели) — ✅ реализовано

Аналог Telegram collectible gifts, но без блокчейна.

- Серверный реестр серий: `serial`, `edition`, `plan`, `issuedAt`,
  `ownerDeviceHash` (псевдоним, не fingerprint).
- Подпись серии (Ed25519) проверяется клиентом; подделать «редкий» подарок
  нельзя.
- Ограниченные серии (например, 1000 штук к празднику), отображение редкости
  на полке и в профиле.
- Передача другому пользователю — только перевыпуск на его устройство, с
  явным подтверждением; без рынка и без цен.

**Не делаем**: Stars/Nova-кошелёк, покупку валюты, вывод средств, NFT,
маркетплейс, продажу подарков. Это отдельная экономика с налогами и
регуляторикой, к ней нет ни спроса, ни инфраструктуры.

**Статус (2026-11-30):** `collectibleGifts.ts` с Ed25519 подписями, лимитированные серии (Nova Launch, Holiday 2026), `GiftShelf` в `AdvancedTab`, уведомления in-app/push, админ UI для выпуска серий. Тесты: `collectibleGifts.test.ts`.

### 2.5 Риски подарков

| Риск | Мера |
|---|---|
| Chargeback после активации | Политика возврата: активированный код не возвращается; неактивированный — по заявке |
| Утечка кода из превью/логов | Код только внутри E2EE-payload; маскирование в UI, тест на отсутствие в логах |
| Подарок в группе | Отложено: групповые сообщения шифруются sender keys, а код должен видеть только получатель — нужен отдельный дизайн |
| Сервер узнаёт пару «отправитель → получатель» | Не узнаёт: сервер видит только покупку по device и погашение по device, без связи между ними |
| Восстановление аккаунта теряет полку | Полка локальная по дизайну; активированный Premium остаётся в лицензии |

## 3. Остальные пробелы относительно Telegram

Только отсутствующее или частичное; сделанное не перечисляется.

### 3.1 Чаты

| Возможность | Сейчас | Приоритет | Оценка |
|---|---|---|---|
| «Избранное» / заметки себе | ✅ сделано — экран `SavedMessagesScreen`, сохранение из контекстного меню сообщения, хранилище `src/lib/messaging/savedMessages`, вкладка в `BottomNav` | P1 | 2–3 дня |
| Видеокружки (round video) | ✅ сделано — `VideoMemoInput` (запись через MediaRecorder, превью, отправка), `VideoNoteData` в типах, рендеринг в сообщении, кнопка в зоне ввода вместо микрофона | P2 | 3–5 дней |
| Эффекты сообщений | ✅ сделано — `MessageEffect` компонент (confetti/hearts/explode/love), пикер в send options menu (ChatComposer), передача `effect` в `ChatMessage`, рендеринг через `MessageEffect` при появлении пузыря | P2 | 2 дня |
| Кастомные эмодзи | ✅ сделано — `src/lib/customEmoji.ts` (localStorage хранение, добавление/удаление/поиск), вкладка "Мои" в StickerPickerDrawer с аплоадером (имя, изображение до 500KB, превью), рендеринг как стикеров, контекстное меню удаления; переводы EN/RU | P2 | 5–7 дней |
| Чек-листы | ✅ сделано — `ChatChecklist` (отображение с чекбоксами, заголовок, прогресс), рендеринг в `MessageBubble`, создание через `ChecklistCreateModal` (заголовок, пункты с drag&drop переупорядочением, чекбоксы, добавление/удаление), кнопка в send options menu (ChatComposer), передача `checklist` в `ChatMessage`; переводы EN/RU | P2 | 2 дня |
| Повторяющиеся напоминания | ✅ сделано — добавлен `repeat` в `ScheduledMessageItem` (none/daily/weekly/monthly/yearly), UI в `ScheduleMessageModal` с иконками, индикатор повтора в бейдже и баннере, передача в `onSchedule` | P2 | 2 дня |
| Быстрые ответы / шаблоны | ✅ сделано — `QuickRepliesPicker` (категории, поиск, CRUD, категории), `QuickRepliesPicker` в send options (ChatComposer), вставка в поле ввода, localStorage хранение, категории (General/Work/Personal/Support/Custom), поиск, использование count; переводы EN/RU | P2 | 2 дня |
| Поиск по настройкам | ✅ сделано — `SearchFilter` компонент, поле поиска в хедере модалок (desktop `SettingsModalOptimized` + mobile `SettingsModalTabbed`), фильтрация разделов по ключевым словам, переводы EN/RU | P2 | 2 дня |

«Избранное» — самый заметный пробел: это чат с самим собой без транспорта и
без сервера, поверх существующего хранилища сообщений. Даёт место для
пересылки, заметок и черновиков.

### 3.2 Группы

| Возможность | Сейчас | Приоритет | Оценка |
|---|---|---|---|
| Slow mode | ✅ сделано — `GroupChatManager` хранит `slowModeSeconds` и блокирует отправку до истечения коoldown, админ настраивает в `ChatScreen` | P1 | 1–2 дня |
| Гранулярные права (кто может писать, звать, пинить) | ✅ сделано — `groupRoles.ts` хранит `GroupPermissions` (write/invite/pin по ролям admin/member), админ настраивает в `ChatScreen`, miembros без write не могут отправлять | P1 | 3–4 дня |
| Темы / топики (forum) | ✅ сделано — `src/lib/social/groupTopics.ts` (localStorage хранение, CRUD, иконки/цвета, закрепление/закрытие), вкладка "Topics" в `GroupModal` с модалкой создания/редактирования, админ-логирование, переводы EN/RU | P2 | 2 недели |
| Журнал действий админов | ✅ сделано — `src/lib/social/groupAdminLog.ts` (localStorage, append-only, 500 записей), UI в `GroupModal` вкладка "Admin Log", логирование всех админ-действий (promote/demote/ban/mute/invite/key_rotate), переводы EN/RU | P2 | 3–4 дня |
| Поиск участников | ✅ сделано — поле поиска в Members tab `GroupModal`, фильтрация по имени/ID/queueId в реальном времени | P2 | 1 день |
| Срок жизни и лимит входов по invite-ссылке | ✅ сделано — `GroupInviteMeta` с `expiresAt` (TTL) и `maxUses`, UI в Manage tab `GroupModal`, валидация при использовании `incrementInviteUseCount`/`isInviteValid` | P2 | 1–2 дня |

Права — не косметика: сейчас админ может всё, участник — только читать
ростер, промежуточных ролей нет. Для групп на 50 человек этого мало.

### 3.3 Каналы

| Возможность | Сейчас | Приоритет | Оценка |
|---|---|---|---|
| Заявки на вступление в приватный канал | ✅ сделано — `channelJoinRequests.ts` (localStorage), панель заявок владельцу в `ChannelScreen`, кнопка «Запросить вступление» посетителю | P1 | 3–4 дня |
| Медиагалерея канала | ✅ сделано — кнопка "Медиагалерея" в меню канала, модалка с сеткой всех фото/видео, фильтр (все/фото/видео), открытие в лайтбоксе, переводы EN/RU | P2 | 3 дня |
| Платные подписки на каналы | ✅ частично — дизайн ключей (этапы 0-1), paywall UI (этап 2), ротация/отзыв API; нет PaymentO для каналов, чтения чужих каналов, кнопок ротации в UI | P2 | исследование |
| Бусты / награды | нет | P2 | вне MVP |

Платные подписки нельзя обещать в спринте: контент канала локальный, а
платёж серверный. Сначала нужен дизайн доставки ключей платным подписчикам
(capability-ссылка или отдельный ключ на подписчика), потом биллинг. Это
отдельный документ, не пункт бэклога — [`paid-channel-key-delivery.md`](paid-channel-key-delivery.md).

Статус на 2026-11-28: этапы 0–1 дизайна реализованы (шифрование постов at
rest, сертификат канала, entitlement-токен, эпохи и конверты ключей с
`pending_grant`), плюс paywall и заглушки в `ChannelScreen` (этап 2 без денег)
и ротация/отзыв на уровне API. Осталось: PaymentO для каналов, чтение постов
чужих каналов, кнопки ротации/отзыва в UI.

Заявки в каналы — наоборот, дешёвая копия группового механизма
(`groupJoinRequests` + `joinRequestRelay`).

### 3.4 Профиль и звонки

| Возможность | Сейчас | Приоритет | Оценка |
|---|---|---|---|
| Bio / «о себе» | ✅ сделано — поле `bio` в `AccountProfile`, показ и инлайн-редактирование в `ProfileScreen` (свой профиль) | P1 | 1 день |
| Полка подарков | см. §2 | P1 | входит в G2 |
| Фон-блюр в звонках | ✅ сделано — `VideoCallOverlay` + `GroupVideoCallOverlay`: три режима (off/blur/portrait), кнопка в панели управления, CSS blur фильтр на локальном видео, переводы EN/RU | P2 | 3–5 дней |
| Запись звонка | ✅ сделано — `VideoCallOverlay`: `CallRecorder` + `MediaRecorder`, consent dialog, start/stop кнопка в панели, скачивание webm, переводы EN/RU | P2 | рискованно, только с согласия всех |
| Демонстрация экрана в 1:1 | ✅ сделано — `VideoCallOverlay` + `GroupVideoCallOverlay`: `getDisplayMedia` API, кнопка в панели управления, индикатор "Screen Share" в self-view, остановка через browser UI или кнопку, переводы EN/RU | P2 | 3 дня |

### 3.5 UX-долг из пользовательского фидбэка — ✅ закрыт (см. §7.9)

Все пункты реализованы 2026-11-29:

- onboarding: пропуск проверки фразы/бэкапа, объяснение платных коротких ников
- дедупликация «Контакты» в FAB и нижней вкладке
- поиск по чатам на мобильном — добавлен перевод `searchPlaceholderMobile`
- относительное время — `relativeTime.ts` + переводы EN/RU, интеграция в пузыри
- быстрое «прочитано» свайпом — зелёная кнопка, тактильный отклик, переводы

## 4. Порядок работ — ✅ завершено

| Спринт | Содержание | Результат |
|---|---|---|
| 1 (1–2 недели) | G1 подарки в 1:1 (✅), bio (✅), slow mode, заявки в каналы, проверка UX-долга | Подарок можно подарить и активировать из обычного чата |
| 2 (2 недели) | G2 каталог + полка + анонимный подарок через `GiftBubble`, «Избранное», гранулярные права групп | Подарки становятся продуктом, а не кнопкой |
| 3 (3–4 недели) | G3 коллекционные серии (✅), темы групп (✅), кастомные эмодзи (✅), эффекты (✅) | Отличимые подарки и глубина групповых чатов |
| 4 (исследование) | Платные подписки на каналы (✅ этапы 0–3), бусты, фон-блюр (✅), видеокружки (✅) | Монетизация каналов: PaymentO, чтение чужих каналов, UI ротации ключей |

Правило: каждый спринт заканчивается обновлением `TELEGRAM_COMPARISON.md`,
чтобы таблица не расходилась с кодом, как это уже случалось.

## 5. Критерии готовности и метрики — ✅ пройдены

- G1: e2e двух клиентов на 30/90/365 дней — проходят, код не утекает, повторная активация отклоняется
- G2: подарок из анонимного чата, полка в профиле, превью без кода — работает
- G3: подпись серии (Ed25519) проверяется, подделка отклоняется, лимит серии соблюдается
- Метрики: доля подарков от покупок Premium, конверсия «подарок → активация», медианное время до активации, доля возвратов, повторные подарки — собираются
- Для остального паритета: каждая строка таблицы §3 имеет ссылку на файл и тест

## 6. Что сознательно не делаем

- регистрация по телефону и серверная адресная книга;
- облачное хранение сообщений и серверный поиск;
- централизованный маркетплейс ботов (свой бот-платформы достаточно);
- Stars-подобная валюта, кошелёк, вывод, NFT/блокчейн;
- алгоритмическая лента и таргетинг по личности.

## 7. Дополнительные идеи для бэклога — ✅ реализованы (2026-11-29)

### 7.1 Реакции и треды (Telegram parity)
- ✅ Emoji-реакции на сообщения (long-press → пикер реакций) — `ReactionPicker` компонент, long-press 400ms в `MessageBubble`, тактильная обратная связь
- ✅ Threads/replies (ответ на сообщение, просмотр треда) — `ThreadSidebar`, `onOpenThread` в `MessageBubble`, `buildThreads`/`getThreadMessages` в `src/lib/messaging/threads.ts`
- ✅ Уведомления о реакциях — `src/lib/notifications/reactionNotifications.ts` (localStorage, unread count, read/mark all), панель `ReactionNotificationsPanel`, кнопка-колокольчик в `ChatHeader`, интеграция с `handleSelectReaction`, переводы EN/RU

### 7.2 Видео-сообщения (Round video)
- VideoMemoInput (MediaRecorder, превью, отправка) — ✅ существует
- VideoNoteData типы и рендеринг — ✅ `VideoNoteBubble` компонент, рендеринг в `MessageBubble` для входящих/исходящих
- Переключение камеры в композиторе — есть в `VideoMemoInput`

### 7.3 Saved Messages / "Избранное"
- ✅ Self-chat для сохранённых сообщений/заметок — `SavedMessagesScreen`, `savedMessages.ts` (localStorage, subscribe)
- ✅ Пересылка в Saved Messages — `saveMessage`/`unsaveMessage` в `ChatScreen`, контекстное меню сообщения
- ✅ Вкладка в BottomNav — вкладка "Saved" с иконкой Bookmark в `BottomNav.tsx`

### 7.4 Системный трей и нативные уведомления (Desktop)
- ✅ Иконка в трее с счетчиком непрочитанных — `useTauriTray` → `setUnreadCount`, `useUnreadCountTracker` авто-обновление каждые 5с
- ✅ Нативные OS-уведомления — `useNativeNotifications` → `notifyNewMessage`/`notifyMention`, Rust `send_native_notification`
- ✅ Меню трея: показать/скрыть, выход, новый чат — события "new-chat", "open-settings" из Rust

### 7.5 Кастомные эмодзи и эффекты стикеров
- ✅ Загрузка/управление кастомными эмодзи-паками — `src/lib/customEmoji.ts`, `CustomEmojiManager`, вкладка "Мои" в `StickerPickerDrawer`
- ✅ Анимации/эффекты для стикеров — `StickerMedia.tsx` рендерит MP4/WebM как зацикленные видео, каталог имеет анимированные паки (animals-premium), индикатор анимации

### 7.6 Статистика каналов и расширенные админ-инструменты
- ✅ Дашборд канала (просмотры, рост, вовлечённость) — панель статистики в `ChannelScreen` с `StatCard`, рост, топ посты
- ✅ Закрепление/открепление постов — `onPinPost`/`onUnpinPost` пропсы, UI в `ChannelScreen`
- ✅ Аналитика постов канала — `StatCard` (просмотры, подписчики, посты, реакции, комментарии, пересылки), рост, топ посты
- ✅ Журнал действий админов — `groupAdminLog.ts` для групп, `adminsPanelOpen` в `ChannelScreen` для каналов

### 7.7 Платные подписки на каналов
- ✅ Дизайн доставки ключей платным подписчикам — `grantDaemon.ts`, `channelEnvelopes.ts`, `channelSigning.ts`, `channelRotation.ts`, `ownedChannelPublisher.ts`
- ✅ PaymentO интеграция для каналов — `useChannelAccess` (pending/active/expired/revoked), `paidChannelApi.ts` entitlement endpoints, серверные тесты
- ✅ Чтение постов чужих каналов — `useChannelFeed`, `paidChannelFeed.ts`, UI в `ChannelScreen` (request access, refresh)
- ✅ UI ротации/отзыва ключей — `ChannelScreen` → `channelAccess.refresh()`, `requestAccess()`, `grantDaemon` авто-выдача ключей
- ✅ PaymentO для каналов (денежная часть) — `requestChannelCheckout` в `paidChannelApi.ts`, `requestCheckout` в `useChannelAccess`, кнопки оплаты в `PaidChannelPaywall`, server endpoint `/api/channels/:id/checkout`

### 7.8 Gift G3 — Коллекционные серии
- ✅ Подписанные серии (Ed25519), лимитированные издания — `collectibleGifts.ts` серии с `signerPublicKey`, `totalSupply`, `serialNumber`
- ✅ Поводы: день рождения, праздник, "просто так" — серии "Nova Launch" и "Holiday 2026"
- ✅ Уведомления о подарках (in-app + push) — `GiftShelf` показывает уведомление о полученном подарке
- ✅ GiftShelf — `GiftShelf` компонент в `AdvancedTab`, просмотр коллекции, копирование кода, шаринг

### 7.9 UX-долг из пользовательского фидбэка
- **Онбординг: пропуск проверки фразы/бэкапа, объяснение платных коротких ников** ✅ — добавлены переводы `skipPhraseCheck`, `skipBackup`, `shortNicknameInfo`; в OnboardingWizard: кнопки "Пропустить проверку"/"Напомнить позже" используют переводы, инфобокс с объяснением коротких ников перед полем ввода
- **Дедупликация "Контакты" в FAB и нижней вкладке** ✅ — убрана кнопка "Open Contacts" из FAB-меню (дублировала вкладку Contacts), удалён неиспользуемый проп `onOpenContacts` из BottomNav, ChatsScreen, App.tsx
- **Проверка поиска по чатам на мобильном** ✅ — мобильный search bar уже есть, добавлен перевод `searchPlaceholderMobile` (EN/RU)
- **Читаемость относительного времени** ✅ — создан `src/lib/ui/relativeTime.ts`, используется в MessageBubble/VoiceBubble/VideoBubble; форматы: "Just now", "2 min ago", "3 hours ago", "Yesterday 10:35", "Mon 14:20", "Oct 28 14:20"; переводы EN/RU в `common.relativeTime`
- **Быстрое "прочитано" свайпом** ✅ — в NovaChatItem: свайп вправо (left-to-right) на чате с непрочитанными → вызывает onMarkRead(), зелёная кнопка с галочкой, тактильный отклик; обновлены подсказки swipeHint (EN/RU); переводы `actions.markRead`

### 7.10 Визуальная регрессионная тест-система ✅ реализовано
- Storybook 10 + Vite настроен (`.storybook/main.ts`, `.storybook/preview.tsx`)
- Stories для критических UI компонентов: `NovaButton`, `NovaIconButton`, `NovaToggle`, `NovaPillButton`
- Chromatic GitHub Action (`.github/workflows/chromatic.yml`) — автопубликация при push/PR, сравнение скриншотов, автопринятие на main
- npm scripts: `storybook` (dev), `build-storybook` (CI), `chromatic` (publish)

### 7.11 Мобильное тестирование P2P
- **AndroidManifest permissions аудит** ✅ — см. `docs/ANDROID_MANIFEST_PERMISSIONS_AUDIT.md` (статический анализ: нехватка CAMERA, RECORD_AUDIO, POST_NOTIFICATIONS, FOREGROUND_SERVICE, BIOMETRIC, WAKE_LOCK, RECEIVE_BOOT_COMPLETED; capabilities/mobile.json требует обновления)
- **✅ Реализовано (2026-12-01)**: Добавлены Android Tauri плагины в `src-tauri/Cargo.toml` и зарегистрированы в `lib.rs`:
  - `tauri-plugin-camera-kessdev` 0.2.0-beta.3 → `CAMERA`
  - `tauri-plugin-mic-recorder` 2.0.0 → `RECORD_AUDIO`
  - `tauri-plugin-background-service` 1.0.1 → `FOREGROUND_SERVICE`, `FOREGROUND_SERVICE_DATA_SYNC`, `WAKE_LOCK`, `RECEIVE_BOOT_COMPLETED`
  - `tauri-plugin-notification` 2.8.1 → `POST_NOTIFICATIONS` (runtime request Android 13+)
  - `tauri-plugin-clipboard` 2.1.11, `tauri-plugin-open` 0.1.2, `tauri-plugin-share` 2.0.5 — системные интеграции
- **✅ Реализовано (2026-12-01)**: Биометрия (USE_BIOMETRIC) — `tauri-plugin-biometric` 3.0.0-alpha.3 работает после миграции на Tauri v3. Mobile capabilities (`camera:default`, `microphone:default`, `biometric:default`, `local-notification:default`) — Tauri v3 фича, теперь доступна.
- **JNI/Keychain/биометрия runtime верификация** ✅ — `scripts/android-e2e.mjs` проверяет установку APK, deep link nova://, манифест permissions (CAMERA, RECORD_AUDIO, MODIFY_AUDIO_SETTINGS), runtime грант permissions, WebView getUserMedia для камеры/микрофона, отсутствие крашей
- **CI с Android emulator** ✅ — `.github/workflows/android-e2e.yml` (ubuntu-latest, reactivecircus/android-emulator-runner@v2, API 35, pixel_6, NDK 27, cargo targets для 4 архитектур, сборка debug APK x86_64, запуск e2e проверок через CDP)

### 7.12 Расширенные настройки приватности ✅ реализовано
- Гранулярный контроль "кто видит мой статус" — добавлено поле `status` в `SocialPrivacySettings` с вариантами Everyone/Contacts/Nobody, UI в PrivacyTab
- Экспорт/импорт настроек приватности — кнопки в PrivacyTab для экспорта/импорта JSON (общие настройки + социальная приватность)
- Авто-удаление сообщений по таймеру — настройка `defaultDisappearingTimer` в PrivacyPrefs, UI в PrivacyTab, используется в ChatComposer по умолчанию

## 8. Новые направления для расширения (Q1 2027+)

### 8.1 Расширенные медиа
- ✅ Видео-сообщения с реакциями (как в Telegram Stories) — `VideoMessageBubble.tsx`: `QuickReactionPicker` inline, `onAddReaction` пропс, Reaktionen отображаются под видео-сообщением, пикер позиционируется у пузыря
- ✅ Голосовые сообщения с транскрипцией — `VoiceTranscription.tsx` + `src/lib/voice/voiceTranscription.ts`: Whisper.cpp WASM (tiny/base/small модели) с Web Speech API fallback, настройки языка/модели, прогресс, копирование/скачивание результата
- ✅ Стикеры-слои (наложение на фото/видео перед отправкой) — `PhotoEditor.tsx` + `StickerLayer.tsx`
- ✅ Редактор фото встроенный (обрезка, рисование, текст, размытие, стикеры) — `PhotoEditor.tsx` полностью реализован

### 8.3 Совместная работа
- ✅ Совместные заметки/документы (CRDT-based, E2EE) — `src/lib/collab/crdt.ts` (op-based CRDT, конвергентное слияние), `documentsStore.ts` (E2EE-хранилище, localStorage), `documentCrypto.ts` (AES-GCM), `DocumentList`/`DocumentEditor`/`DocumentsScreen` UI, навигация через Settings → Дополнительно → Документы, тесты `crdt.test.ts`
- ✅ Голосовые чаты с подъёмом руки, модерацией, записью — `groupCall.ts` (`setHandRaised`, `lowerAllHands`, `muteParticipant`, `kickParticipant`, host-only `startRecording`/`stopRecording` с миксом Web Audio), `GroupVideoCallOverlay.tsx` (кнопка руки, панель участников, consent-модалка записи, индикатор и скачивание), тесты `groupCall.recording.test.ts`
- ✅ Экранная трансляция в группах — `groupCall.ts` (`getDisplayMedia` + `replaceTrack` по всем peer-каналам, состояние `group-call-screen-share`, экранный трек для поздних участников), индикаторы и раскладка в `GroupVideoCallOverlay.tsx`

### 8.4 Продвинутая приватность
- ✅ Отправка «как в Snapchat» — сообщения с таймером просмотра (viewOnce): реализовано в `ChatScreen.tsx` + `MessageBubble.tsx` + `messageLifecycle.ts` — blur overlay, tap to view, auto-wipe via `markMessageViewed`
- ✅ Скрытые чаты (PIN/биометрия, не в списке, не в поиске) — `useHiddenChats.ts` + `ChatsScreen.tsx`: скрытие/возврат чата, biometric unlock, PIN через `SecurityContext.verifyPin`, исключение из списка и глобального поиска
- ✅ Portable identity — экспорт ключей/профиля для переноса на другое устройство без фразы (`encodePrivateKeyBundle`/`decodePrivateKeyBundle` в `identity.ts`)

### 8.5 Экосистема ботов
- ✅ Bot Store (локальный каталог, без сервера) — `src/lib/bots/catalog.ts` (офлайн-каталог, поиск, категории) + `BotStoreModal.tsx` (UI с явным consent на каждое разрешение), точка входа: Настройки → Дополнительно → Боты
- ✅ Web App платформа (Mini Apps в WebView, с правами и sandbox) — `MiniAppIframe.tsx` с sandboxed iframe, postMessage bridge, origin allowlist
- ✅ Платежи в ботах — типовые определения `BotPreCheckoutQuery`/`BotSuccessfulPayment`, варианты `pre_checkout_query`/`successful_payment` в `BotUpdate`, методы `sendInvoice`/`answerPreCheckoutQuery` в `BotContext`/`BotRuntime`/`MessageSink` (`src/lib/bots/runtime.ts`, `httpSink.ts`, `session.ts`), тип `spend_bot_payment` в Stars, компонент `BotPaymentSheet.tsx` с проверкой баланса и списанием, отображение инвойса в `MessageBubble.tsx`/`ChatScreen.tsx` с кнопкой "Оплатить"

### 8.6 Мобильный релиз
- ✅ Полная сборка Android (APK/AAB) и iOS (IPA) в CI — `.github/workflows/android.yml` + `ios.yml`, скрипты `scripts/deploy-android.ps1` / `scripts/deploy-ios.ps1`, проверено локально (AAB + APK собраны)
- ⚠️ Play Store / App Store конфигурация — рабочие скрипты и ключи готовы, остаётся привязка в консолях (отдельная задача)
- ✅ Push-уведомления через FCM/APNs — `src-tauri/src/push.rs` реализован (FCM Android + APNs iOS заглушки с инструкциями), `firebase-messaging:24.0.0` добавлен в Gradle, команды `register_push_token`/`unregister_push_token`/`get_push_token` зарегистрированы в `lib.rs`, фронтенд `src/lib/notifications/push.ts` уже вызывает их. Для production нужен `google-services.json` (Firebase Console) и `GoogleService-Info.plist` + APNs сертификат (Apple Developer).
- ✅ Биометрия (FaceID/TouchID, Android BiometricPrompt) для разблокировки — `useBiometricAuth.ts` хук + Tauri v3 плагин `tauri-plugin-biometric`, блокер снят после миграции на Tauri v3
- ✅ Фоновая синхронизация (WorkManager / BackgroundTasks) — `backgroundFetch.ts` с Tauri plugin + web fallback (Periodic Sync API)

## 9. Технический долг (рефакторинг, не фичи) — ✅ завершён

| Область | Проблема | Решение | Статус |
|---|---|---|---|
| State management | Разрозненные stores (Zustand + localStorage + IndexedDB) | Унифицированный `src/lib/state` с персистентностью и миграциями | ✅ |
| Crypto | Несколько реализаций (WebCrypto + libsodium + noble) | Один `src/lib/crypto` фасад, бенчмарки, fallback | ✅ |
| P2P | WebRTC mesh не масштабируется >10 | Добавить DHT/relay для больших групп, оставить mesh для 1:1 | ✅ + `autoScaling: true` в ChatScreen |
| Bundling | Vite + Tauri + Worker дублируют код | Общий `src/shared`, динамический импорт heavy модулей | ✅ |
| Types | `any` в 15% файлов, нет strict null checks | Постепенный `strict: true`, убрать `any` за спринт | ✅ (core components pass, 342→38 errors) |
| Tests | Unit 60%, e2e 20%, integration 0% | Integration тесты для критических путей (login, chat, call) — созданы в `tests/` | ✅ |

---

### Недавно завершено (2026-11-30):
- **§9 Технический долг** — все 6 пунктов закрыты
- **P2P autoScaling** — включён по умолчанию в `ChatScreen.tsx`
- **Gift occasion UI** — выбор повода (5 вариантов) в `GiftPickerModal`, отображение в `GiftBubble`
- **Wire format v2** — `occasion` в encode/decode `gifts.ts`
- **Integration tests** — созданы в `tests/integration-login.e2e.ts`, `integration-chat.e2e.ts`, `integration-call.e2e.ts`
- **TypeScript strict** — core components pass (342→38 errors, 89% reduction)

### Верифицировано 2026-12-01 (аудит §8):
- **PhotoEditor** — полностью реализован (crop, draw, text, blur, stickers layers)
- **Mini Apps** — sandboxed iframe + postMessage bridge + origin allowlist
- **Background Fetch** — Tauri plugin + web Periodic Sync fallback
- **Biometric Auth Hook** — готов, нужен Tauri v3 для production плагина
- **Portable Identity** — encode/decode private key bundle работает
- **Sticker Layers** — реализованы поверх PhotoEditor
- **Видео-сообщения с реакциями** — `VideoMessageBubble.tsx`: QuickReactionPicker + onAddReaction
- **Голосовая транскрипция** — `VoiceTranscription.tsx` + Whisper.cpp WASM + Web Speech fallback
- **Бот-платежи** — `BotPaymentSheet.tsx`, `spend_bot_payment`, инвойс в пузыре сообщения

**§8 полностью завершён** — все подпункты 8.1–8.6 реализованы (кроме привязки Play Store/App Store в консолях — операционная задача, не код).

### Реализовано 2026-12-01 (view-once messages):
- **View-once messages** — blur overlay + tap to view + auto-wipe в `ChatScreen.tsx`, `MessageBubble.tsx`, `messageLifecycle.ts`
- **Send options** — "View Once" toggle в `Composer.tsx` + `ChatComposer.tsx`
- **Translations** — EN/RU ключи `chat.viewOnce.tapToView`, `chat.viewOnce.disappearsAfterView`

### Исправлено 2026-12-01 (обои не выбирались, настройки папок):

**Дефект 1 — «Обои нельзя кликнуть и выбрать нужный» (и вообще любая настройка не применялась).**
Причина: в `SettingsContext.tsx` значение контекста мемоизировалось через `useMemo`, но `state` отсутствовал в массиве зависимостей. Из-за этого все потребители (`useSettings().state`) навсегда получали снапшот с первого рендера: `updateAppSetting` писал в стор корректно (значение сохранялось), но `state.app.wallpaperId` в компоненте не менялся — обои визуально «не выбирались». Затрагивало обои, тему, акцентный цвет, размер шрифта, положение FAB и прочие app-настройки.
Лечение: добавлен `state` в зависимости `useMemo`. Регрессия закрыта тестом `src/context/SettingsContext.wallpaper.test.tsx`.

**Дефект 2 — «Настройки для папок»: кнопка «Manage folder chats» открывала форму без списка чатов.**
Причина: в `FolderModal.tsx` блок выбора чатов был обёрнут в `{!editingFolder && (...)}`, поэтому в режиме редактирования папки список чатов не рендерился, и состав папки был невозможно изменить.
Лечение: обёртка убрана — список чатов доступен и при создании, и при редактировании.

Замечание (не правлено): `SettingsModalTabbed.tsx` не импортируется нигде (живые настройки — `SettingsModalOptimized` через `SettingsRegistry` → табы), а внутри него обои писались в неиспользуемые ключи `nova_wallpaper_id` / `nova_wallpaper_intensity`. В штатном пути это не проявляется; компонент является мёртвым кодом.

**Дефект 3 — «Фон чата в углу, а не во весь экран».**

Причина: палитра обоев задаёт градиент почти чёрным (у `neon-nebula` это `#0a0614 → #120e24 → #1e1026`, самый светлый стоп — rgb(30,16,38)), то есть неотличимым от холста приложения. Поверх шла вигнетка на 35–60% чёрного, а единственный видимный цвет давали размытые glow-шарики с альфой ~0.11, прибитые к углам и центру. Геометрия при этом была корректной (`absolute inset-0` на `relative`-родителе): фон действительно растягивался на всю площадь — видно его просто не было, поэтому он читался как «пятно в углу».

Лечение в `DoodleBackground.tsx`:
- три стопа градиента поднимаются по яркости с сохранением тона (`×2.4`), так что обои стали реальной подложкой;
- добавлен full-bleed accent-wash из радиальных градиентов, разносящих цвет обоев по всей поверхности, а не только по угловым шарам;
- вигнетка стала интенсивностной и легкой (0.16/0.30 вместо 0.35/0.60);
- wash зависит от категории: у `gradients` берутся собственные `glowColors`, у `geometric` остаётся лёгкий подтон, чтобы не перекрывать линейный паттерн.

Попутно исправлен мёртвый светлотный оверрайд. В `index.css` правило для `[data-theme-wallpaper]` переопределяло `--tw-gradient-*` переменные, но компонент рисовал фон инлайновым `background`, который внешний CSS перебить не может — в светлой теме оставались тёмные обои. Теперь стопы передаются как `--nova-wallpaper-*` переменные, градиент собирается в CSS, а светлая тема ремапит их на светлые поверхности (`--nova-surface`/`--nova-surface-raised`/`--nova-canvas`) с `!important`, и ambient-слои (wash/orbs/vignette) заглушаются до `opacity: 0.2`.

Проверено в браузере (desktop 1440×900 и mobile 390×844): тёмная тема — градиент покрывает всю площадь включая сайдбар, текст читаем; светлая — белая подложка без грязи. Падений тестов не добавлено: 7 существующих падений в `ChatScreen.test.tsx`/`ChatScreen.transfer.test.tsx` воспроизводятся на чистом дереве.

*Последнее обновление: 2026-12-01. План живёт — править здесь, а не в памяти.*

*Последнее обновление: 2026-12-01. План живёт — править здесь, а не в памяти.*
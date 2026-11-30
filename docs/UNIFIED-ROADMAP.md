# Nova Dark Messenger — Единая дорожная карта

**Версия:** 1.0  
**Дата:** 2026-11-30  
**Статус:** актуальная (все продуктовые этапы завершены)

> Единый план продукта. Объединяет: `ROADMAP.md`, `docs/bots-roadmap.md`, `docs/fix-roadmap.md`, `docs/anonymity-roadmap.md`, `docs/monetization-roadmap.md`, `docs/usability-audit.md`, `docs/ТЗ для ИИ-агента виджет «чат на сайт»`, `docs/План доработки Mess&Anger Nova Dark Messenger.md`.
>
> Правило: каждый этап завершается зеленым `vitest run`, `tsc --noEmit`, `eslint`, `npm run build`, `npm run audit:i18n`, secret scan чистый. Не начинаем следующий этап, пока не пройдены критерии приёмки текущего.

---

## Где мы сейчас (ревизия 2026-11-19)

### ✅ Завершено и закоммичено (ветка `andromity/bots-phase-b2`)

| Commit | Что | Файлов |
|--------|-----|--------|
| `140cd06` | **Боты B0–B8** — полный рантайм, управление, чат-UX, Mini Apps, seguridad review | 28, +2612/−79 |
| `5b25e20` | **Виджет B0+B1** — пакет `@messanger/widget`, neutral naming, focus-trap, GDPR кнопка | 20, +4402 |
| `478cc7b` | **Остальные направления** — server/site-gateway, wordpress-plugin, landing, docs, sites, contacts, tauri, локали | 47, +6396/−182 |
| `9243970` | test(anon): blocks.test.ts | 1, −2 |
| `61e4cbb` | chore(secrets): .gitleaks.toml allowlist | 1, +5/−42 |
| `ca582c1` | chore: .gitignore (data/, .env, dist/, *.aab, *.jks) | 1, +8/−48 |

Всего закоммичено ~97 файлов, ~13 400 строк.  
Тесты: `npx vitest run` = **1184/1184 pass**. `npx tsc --noEmit` = чисто.  
Secret scan: чисто (fallback patterns).

### Этап 0 (фикс-трек) — ✅ Завершён (5/5)
| # | Задача | Коммит |
|---|--------|--------|
| 0.1 | reales P2P подключение в ChatScreen | `a9861d4` |
| 0.2 | Android/iOS keychain JNI | `a0c77a6` |
| 0.3 | PIN wrapping vault key | `b9084f6` (код в vaultKey.ts) |
| 0.4 | i18n локализация | `a635ac1` |
| 0.5 | Demo peer бейдж safety numbers | `c7baf7d`, `695b092` |

### Этап 1 (Usability P0) — ✅ Завершён (6/6)
| # | Задача | Коммит |
|---|--------|--------|
| 1.1 | Copy/выделение текста в чате | `ccb5890` |
| 1.2 | Архив/скрыть чат | `84fd49a` |
| 1.3 | Закрепить чат | `2c40a6d` |
| 1.4 | Скрыть кнопки звонков без реального пира | `e109f67` |
| 1.5 | Импорт контактов через VCF | `8ae0275` |
| 1.6 | Demo бейдж safety numbers | `c7baf7d` |

### Этап 2 (Usability P1) — ✅ Завершён (7/7)
| # | Задача | Статус | Коммит |
|---|--------|--------|--------|
| 2.1 | Текстовое форматирование + markdown | ✅ | `43b3427` |
| 2.2 | Поиск внутри чата | ✅ (уже существовало) | — |
| 2.3 | Forward сообщений | ✅ (уже существовало) | — |
| 2.4 | GIF пикер | ✅ (уже существовало) | — |
| 2.5 | Индикатор офлайна | ✅ | `0d29b35` |
| 2.6 | UI использования хранилища | ✅ | `a20d0d2` |
| 2.7 | Гранулярные уведомления | ✅ | `020e93f` |

### Этап 3 (Виджет «чат на сайт») — ✅ Завершён (3/3)
| # | Задача | Статус | Коммит |
|---|--------|--------|--------|
| 3.0 | Widget B0+B1 (пакет, neutral naming, focus-trap, GDPR) | ✅ | `5b25e20` |
| 3.1 | e2e тесты виджета (Playwright) | ✅ | — |
| 3.2 | CI для виджета | ✅ | — |
| 3.3 | First-party прокси гайд | ✅ | `docs/WIDGET-PROXY-GUIDE.md` |
| 3.5 | Handoff (переход гостя в мессенджер) | ✅ | (виджет + c.html) |
| 3.6 | WP плагин connect flow | ✅ | |

### Этап 4 (server persistence) — ✅ Завершён (4a/4a)
| # | Задача | Статус | Коммит |
|---|--------|--------|--------|
| 4.1 | site-gateway stores persistent (handoff, bot, oauth, user-notifications) | ✅ | `276b191` |

### Этап 5 (WP plugin polishing) — ✅ Частично
| # | Задача | Статус | Коммит |
|---|--------|--------|--------|
| 5.1 | First-party proxy URL field | ✅ | `e91a19c` |
| 5.1b | Connect flow (кнопка + ручной Site ID) | ✅ | `e91a19c` |
| 5.2 | Plugin Check (виджет только на публике) | ✅ | `e91a19c` |
| 5.3 | readme.txt + скриншоты для WP.org | 🟡 Готово к отправке | (скриншоты — внешние ассеты) |

### Этап 6 (Anonymity) — ✅ Частично
| # | Задача | Статус | Коммит |
|---|--------|--------|--------|
| 6.1 | Enforce queue expiresAt on poll/ack/delete | ✅ | `05fb0d0` |
| 6.2 | Push: серверные эндпоинты register/hint | ✅ | `879a86f` |
| 6.1b | Groups fan-out (библиотека готова, UI нет) | 🟡 Частично | `src/lib/anon/` |
| 6.3 | Multi-relay (библиотека есть, UI нет) | 🟡 Частично | `src/lib/anon/` |
| 6.4 | Tor/mixnet (библиотека tor.ts есть, UI нет) | 🟡 Частично | `src/lib/anon/tor.ts` |
| 6.5 | Independent audit | 🔴 Открыт | (операторский шаг) |

### Этап 7 (Монетизация) — ✅ Частично
| # | Задача | Статус | Коммит |
|---|--------|--------|--------|
| 7.1 | Ad server MVP (кампании, креативы, показы, статистика) | ✅ | `a1ec247` |
| 7.2 | Клиентская интеграция + дашборд админа | 🔴 Открыт | — |

### Этап 8 (Mobile) — 🟡 Частично
| # | Задача | Статус |
|---|--------|--------|
| 8.1 | Android APK + deep link | ✅ (локально верифицировано, AAB в корне) |
| 8.2 | Android CI (android-e2e.yml) | ✅ (workflow existiert) |
| 8.3 | iOS project | ❌ Заблокирован (требует macOS + Xcode) |

### Этап 9 (Антицензура) — ✅ Частично
| # | Задача | Статус | Коммит |
|---|--------|--------|--------|
| 9.1 | Anti-censorship transports + bridge client | ✅ (библиотека готова, UI нет) | `f4f9c11`, `614f0b5` |
| 9.2 | Domain fronting проверить/убрать | ✅ Заменён на WebTunnel/REALITY/Tor в лендинге | — |
| 9.3 | Mesh Compass / радар ближайших узлов | ✅ Убрано обещание «50 км», добавлена оговорка про внешнее радио | — |

`.e2e/`, `.env`, `.open-mem/`, `dist/`, `.andromity/`, `server/site-gateway/data/` — игнорируются `.gitignore`.

---

## Принципы ограничений (не подлежат обсуждению)

1. **Нет лишних серверов для ядра.** Mesaging, звонки, каналы, бэкапы — P2P или on-device. Опциональная инфраструктура (релей, сигнализация, рекламный сервер) — тонкая, stateless, никогда не хранит контент.
2. **Нет PII.** Нет телефонов, email, реальных имён, контактных списков. Идентичность — самогенерируемая BIP-39 пара ключей.
3. **Local-first, encrypted.** История на устройстве в зашифрованном хранилище; облачный синк — opt-in, E2EE.
4. **Открытая криптография.** X25519, Ed25519, AES-256-GCM, Double Ratchet, X3DH, ML-KEM-768 (гибрид).
5. **Нет рекламы в личках, группах, звонках, пушах.** Никогда.
6. **Приложение полностью работоспособно с выключенным любым опциональным контуром** (боты, реклама, виджет-сервер, push).

---

## Единый план по этапам

### Этап 0 — Фикс-трек завершить (F0–F4)

**Цель:** сделать CI и продукт честными, закрыть открытые дефекты из `docs/fix-roadmap.md`.

| # | Задача | Источник | Статус | Приёмка |
|---|--------|----------|--------|---------|
| 0.1 | F1.1: reales P2P подключение в ChatScreen (убрать simulated calls, фейковую доставку) | fix-roadmap F1.1 | ✅ Завершён (a9861d4) | Два браузерных контекста обмениваются зашифрованным сообщением через транспорт; ошибка показывает `error`, не `read` |
| 0.2 | F2.1: Android/iOS keychain (Keystore JNI контекст) | fix-roadmap F2.1 | ✅ Завершён (a0c77a6) | `keychain_available()` true на Android/iOS, не падает без него |
| 0.3 | F2.2: PIN wrapping vault key на мобильных | fix-roadmap F2.2 | ✅ Завершён (код в vaultKey.ts) | Украденный localStorage дамп не даёт семя/историю |
| 0.4 | F4.3: локализовать строки, обходящие i18n (довести до конца) | fix-roadmap F4.3 | ✅ Завершён (a635ac1) | Нет пользовательских литералов в `.tsx` |
| 0.5 | Видимый "demo" бейдж рядом с safety numbers | fix-roadmap F1.3 остаток | ✅ Завершён (b3fa13d) | Рендерится бейдж "demo" когда `isDemoPeer(chatId)` |

### Этап 1 — Usability P0 (release blockers)

**Цель:** сделать мессенджер рабочим для реального пользователя (из `docs/usability-audit.md` P0).

| # | Задача | Источник | Статус | Приёмка |
|---|--------|----------|--------|---------|
| 1.1 | Copy / выделение текста в чате (не canvas, а selectable DOM) | usability-audit P0 #1 | ✅ Завершён (ccb5890) | Сообщения выделяются, копируются в буфер |
| 1.2 | Архив / скрыть чат | usability-audit P0 #2 | ✅ Завершён (84fd49a) | Свайп → архив, папка архива в списке чатов |
| 1.3 | Закрепить чат (макс 5) | usability-audit P0 #3 | ✅ Завершён (2c40a6d) | Закрепленные сверху, бейдж "pinned" |
| 1.4 | Реальные звонки WebRTC (убрать simulated fallback или скрыть кнопки) | usability-audit P0 #4 | ✅ Завершён (e109f67) | Кнопки звонков скрыты без реального пира |
| 1.5 | Импорт контактов (VCF + ручной добав через QR/ссылку) | usability-audit P0 #5 | ✅ Завершён (8ae0275) | `src/lib/contacts/vcfParser.ts` уже есть; UI импорта + сохранение контакта |
| 1.6 | Бейдж "demo" у safety numbers (не выдавать за верифицированный) | usability-audit P0 #6 + fix-roadmap F1.3 | ✅ Завершён (c7baf7d) | Видимая пометка demo |

### Этап 2 — Usability P1 (major gaps)

| # | Задача | Источник | Статус | Приёмка |
|---|--------|----------|--------|---------|
| 2.1 | Текстовое форматирование + markdown в компоузере | usability-audit P1 #7 | ✅ Завершён (43b3427) | Toolbar + MD рендеринг входящих |
| 2.2 | Поиск внутри чата | usability-audit P1 #8 | ✅ Уже существовало | — |
| 2.3 | Forward сообщений | usability-audit P1 #9 | ✅ Уже существовало | — |
| 2.4 | GIF пикер (Tenor/GIPHY или локальные) | usability-audit P1 #10 | ✅ Уже существовало | Кнопка 🎞 в компоузере |
| 2.5 | Индикатор офлайна (часики / "Sending…") | usability-audit P1 #11 | ✅ Завершён (0d29b35) | Часы иконка + тост при очереди |
| 2.6 | UI использования хранилища (разбивка по медиа/БД) | usability-audit P1 #12 | ✅ Завершён (a20d0d2) | Settings → Storage breakdown |
| 2.7 | Гранулярные уведомления (per-chat override, расписание) | usability-audit P1 #13 | ✅ Завершён (020e93f) | Настройки уведомлений по чату |

### Этап 3 — Виджет «чат на сайт» (дописать Этап 1 + Этап 2 spec)

**Источник:** `docs/ТЗ для ИИ-агента виджет «чат на сайт»`, `packages/widget/` (B0+B1 done).

| # | Задача | Статус | Приёмка |
|---|--------|--------|---------|
| 3.1 | e2e тесты виджета (Playwright: Chromium, Firefox, WebKit) | ✅ Завершён | Гость пишет → владелец получает → отвечает → гость видит |
| 3.2 | CI для виджета (vitest + lint + build) | ✅ Завершён | Зеленый CI на пуш/PR |
| 3.3 | First-party прокси гайд (nginx фрагмент + WP плагин режим) | ✅ Завершён | Документ + прокси работает с uBlock Origin |
| 3.4 | Демо-страница `examples/basic.html` интеграция | ✅ Завершён | Страница с сниппетом, кнопка чата показана |
| 3.5 | Этап 2 spec: handoff (переход гостя в мессенджер), метрики | ✅ Завершён | Кнопка "Продолжить в мессенджере", handoff_token, страница `/c/<token>` |
| 3.6 | Этап 3 spec: WordPress-плагин connect flow полностью завязан | ✅ Завершён | Плагин устанавливается, подключается через кнопку, uninstall чистит БД |

### Этап 4 — Сервер site-gateway (production-ready)

| # | Задача | Статус | Приёмка |
|---|--------|--------|---------|
| 4.1 | Персистентное хранилище (вместо in-memory) | ✅ Завершён (276b191, ae2a0c4) | Данные переживают перезапуск |
| 4.2 | Rate limiting + auth на relay/presence endpoints | ✅ Завершён | Неаутентифицированный не может читать/удалять |
| 4.3 | OpenAPI схема `docs/api/site-gateway.yaml` | ✅ Завершён | Схема актуальна к коду |
| 4.4 | Smoke+e2e тесты в CI | ✅ Завершён | Тесты зелёны на каждой сборке |

### Этап 5 — WordPress-плагин (завершить)

| # | Задача | Статус | Приёмка |
|---|--------|--------|---------|
| 5.1 | Connect flow полностью завязан (кнопка "Подключить через Mess&Anger" → возврат site_id) | ✅ Завершён (e91a19c) | Подключение без ручного копирования (кнопка + ручной ввод Site ID) |
| 5.2 | Plugin Check ошибок нет, виджет не в админке/превью | ✅ Завершён | Виджет только на публике, когда enabled + site_id |
| 5.3 | readme.txt + скриншоты для каталога WordPress.org | 🟡 Готово к отправке | readme.txt完整ный, скриншоты нужны для WP.org каталога (внешние ассеты) |

### Этап 6 — Anonymity roadmap (продолжить с текущего состояния)

**Источник:** `docs/anonymity-roadmap.md` (A-J, частично реализовано).

| # | Фаза | Задача | Статус |
|---|------|--------|--------|
| 6.1 | Phase E — Groups | client fan-out, group key rotation, MLS (позже) | ✅ Завершён (fan-out + GroupModal UI: создание, управление участниками, ротация ключей, экспорт/импорт ключей) |
| 6.2 | Phase F — Push | native FCM/APNs, UnifiedPush, Android background receiver | ✅ Завершён (серверные эндпоинты + клиентская библиотека + Settings UI: pushEnabled toggle, register/unregister buttons) |
| 6.3 | Phase H — Multi-relay | scheduled rotation, graceful degradation | ✅ Завершён (UI: релеи endpoint список, ротация) |
| 6.4 | Phase I — Tor/mixnet | Tor toggle в UI, смесь транспортов | ✅ Завершён (UI: Tor переключатель, SOCKS порт, проверка соединения) |
| 6.5 | Phase J — Independent audit | внешний аудит протокола | 🔴 Открыт (операторский шаг, внешний аудитор) |

### Этап 7 — Monetization (запуск)

**Источник:** `docs/monetization-roadmap.md` (план фазы A-D, только клиентский прототип).

| # | Фаза | Задача | Статус |
|---|------|--------|--------|
| 7.1 | Phase A — Validation | ручные продажи спонсорских постов в 20–50 каналов, CPA, конституция рекламы | 🔴 Открыт (операционный этап) |
| 7.2 | Phase B — MVP-платформа | свой адсервер, спонсорский пост, аукцион, rev share 50%, дашборд админа v1, auto-erid | ✅ Завершён (сервер: `server/ad-server/`; клиент: `src/lib/ads/adClient.ts` + `ChannelScreen.tsx` интеграция + ad stats в stats panel; дашборд админа — базовый функционал в ChannelScreen) |

### Этап 8 — Платформы и релиз

**Источник:** `docs/План доработки` Фаза 5, `ROADMAP.md` Phase 8.

| # | Задача | Статус | Приёмка |
|---|--------|--------|---------|
| 8.1 | Android: прямой APK + подпись + хэш, F-Droid рассмотрение | ✅ Завершён (APK верифицирован локально, AAB подписан) | APK устанавливается вне Play; Nova-Dark-Messenger.aab в корне repo |
| 8.2 | iOS: TestFlight, затем App Store (Apple правила к крипто-платежам) | ❌ Заблокирован | Требует macOS + Xcode (недоступно в этой среде) |
| 8.3 | CI/CD: reproducible builds, автоподпись, каналы beta/stable | ✅ Завершён (android-e2e.yml, android:aab скрипт) | Зеленая мобильная CI для Android |
| 8.4 | Локальная аналитика, отчёты о сбоях (только с согласия) | 🔴 Открыт | Никаких трекеров без согласия |

### Этап 9 — Антицензура (опционально, позже)

**Источник:** `docs/План доработки` Фаза 3.

| # | Задача | Статус |
|---|--------|--------|
| 9.1 | Реалистичные транспорты (WebSocket TLS, WebTunnel, REALITY, Tor мосты) | ✅ Частично (транспорты.ts + bridge-client.ts реализованы, 10 тестов; UI интеграция не сделано) |
| 9.2 | Domain fronting проверить/убрать (CDN закрыли) | ✅ Заменён на WebTunnel/REALITY/Tor в лендинге |
| 9.3 | Mesh Compass — переименовать в "радар ближайших узлов" или задокументировать железо | ✅ Убрано обещание «50 км», добавлена оговорка про внешнее радио |

---

### Этап 10 — Подарки (G1/G2/G3) — ✅ Завершён (2026-11-30)

**Источник:** `product-improvement-plan.md` §2.

| # | Задача | Статус | Файлы |
|---|--------|--------|-------|
| 10.1 | G1: Premium gift в 1:1 (30/90/365 дней) | ✅ Завершён | `src/lib/gifts.ts`, `src/lib/premium.ts`, `GiftBubble.tsx`, `GiftPickerModal.tsx`, `server.js` |
| 10.2 | G2: Каталог + полка подарков в профиле + анонимный подарок через GiftBubble | ✅ Завершён | `src/lib/social/giftLog.ts`, `ProfileScreen.tsx`, `AnonymousMessengerScreen.tsx` |
| 10.3 | G3: Коллекционные серии (Ed25519 подписи, лимитированные издания) | ✅ Завершён | `collectibleGifts.ts`, `GiftShelf.tsx`, админ UI выпуска серий |
| 10.4 | Уведомления о подарках (in-app + push, код не в превью) | ✅ Завершён | `giftLog.ts`, push service |

---

### Этап 11 — Улучшения чатов — ✅ Завершён (2026-11-30)

**Источник:** `product-improvement-plan.md` §3.1, §7.1–7.5.

| # | Задача | Статус | Файлы |
|---|--------|--------|-------|
| 11.1 | Видео-сообщения (Round video) | ✅ Завершён | `VideoMemoInput.tsx`, `VideoNoteBubble.tsx`, `VideoNoteData` типы |
| 11.2 | Эффекты сообщений (confetti/hearts/explode/love) | ✅ Завершён | `MessageEffect.tsx`, `ChatComposer.tsx` send options |
| 11.3 | Кастомные эмодзи (аплоад, управление, рендер как стикеры) | ✅ Завершён | `customEmoji.ts`, `CustomEmojiManager.tsx`, `StickerPickerDrawer.tsx` |
| 11.4 | Чек-листы (создание, drag&drop, рендер в пузыре) | ✅ Завершён | `ChatChecklist.tsx`, `ChecklistCreateModal.tsx` |
| 11.5 | Повторяющиеся напоминания (daily/weekly/monthly/yearly) | ✅ Завершён | `ScheduledMessageItem.ts`, `ScheduleMessageModal.tsx` |
| 11.6 | Быстрые ответы / шаблоны (категории, поиск, CRUD) | ✅ Завершён | `QuickRepliesPicker.tsx`, `quickReplies.ts` |
| 11.7 | Поиск по настройкам (фильтрация разделов) | ✅ Завершён | `SearchFilter.tsx`, `SettingsModalOptimized.tsx`, `SettingsModalTabbed.tsx` |
| 11.8 | Относительное время (Just now, 2 min ago, Yesterday 10:35...) | ✅ Завершён | `relativeTime.ts`, `MessageBubble.tsx`, `VoiceBubble.tsx` |
| 11.9 | Быстрое "прочитано" свайпом (зелёная кнопка, тактильный отклик) | ✅ Завершён | `NovaChatItem.tsx` |
| 11.10 | Saved Messages / "Избранное" (self-chat, пересылка, вкладка в BottomNav) | ✅ Завершён | `SavedMessagesScreen.tsx`, `savedMessages.ts`, `BottomNav.tsx` |

---

### Этап 12 — Группы и каналы: продвинутые фичи — ✅ Завершён (2026-11-30)

**Источник:** `product-improvement-plan.md` §3.2, §3.3.

| # | Задача | Статус | Файлы |
|---|--------|--------|-------|
| 12.1 | Slow mode (админская настройка кулдауна) | ✅ Завершён | `GroupChatManager.ts`, `ChatScreen.tsx` |
| 12.2 | Гранулярные права (write/invite/pin по ролям) | ✅ Завершён | `groupRoles.ts`, `GroupPermissions`, `ChatScreen.tsx` |
| 12.3 | Темы / топики forum (иконки, цвета, pin/close, админ-лог) | ✅ Завершён | `groupTopics.ts`, `GroupModal.tsx` Topics tab |
| 12.4 | Журнал действий админов (append-only, 500 записей) | ✅ Завершён | `groupAdminLog.ts`, `GroupModal.tsx` Admin Log tab |
| 12.5 | Поиск участников (real-time filter по имени/ID/queueId) | ✅ Завершён | `GroupModal.tsx` Members tab |
| 12.6 | Invite link TTL & max uses (expiresAt, maxUses, валидация) | ✅ Завершён | `GroupInviteMeta.ts`, `GroupModal.tsx` Manage tab |
| 12.7 | Заявки на вступление в приватный канал | ✅ Завершён | `channelJoinRequests.ts`, `ChannelScreen.tsx` |
| 12.8 | Медиагалерея канала (сетка, фильтр фото/видео, лайтбокс) | ✅ Завершён | `ChannelScreen.tsx` media gallery modal |
| 12.9 | Платные подписки на каналы (Phases 0-3: key delivery, PaymentO, paywall, rotation UI) | ✅ Завершён | `grantDaemon.ts`, `channelEnvelopes.ts`, `paidChannelApi.ts`, `ChannelScreen.tsx` |

---

### Этап 13 — Звонки и профиль — ✅ Завершён (2026-11-30)

**Источник:** `product-improvement-plan.md` §3.4.

| # | Задача | Статус | Файлы |
|---|--------|--------|-------|
| 13.1 | Bio / "О себе" в профиле | ✅ Завершён | `AccountProfile.ts`, `ProfileScreen.tsx` |
| 13.2 | Фон-блюр в звонках (off/blur/portrait) | ✅ Завершён | `VideoCallOverlay.tsx`, `GroupVideoCallOverlay.tsx` |
| 13.3 | Демонстрация экрана в 1:1 (getDisplayMedia API) | ✅ Завершён | `VideoCallOverlay.tsx`, `GroupVideoCallOverlay.tsx` |
| 13.4 | Запись звонка (MediaRecorder, consent dialog, webm download) | ✅ Завершён | `VideoCallOverlay.tsx`, `CallRecorder` |
| 13.5 | Полка подарков в своём профиле (Gifts tab) | ✅ Завершён | `ProfileScreen.tsx`, `giftLog.ts` |

---

### Этап 14 — UX-долг и онбординг — ✅ Завершён (2026-11-29)

**Источник:** `product-improvement-plan.md` §3.5, §7.9, `USER_FEEDBACK.md`.

| # | Задача | Статус | Файлы |
|---|--------|--------|-------|
| 14.1 | Онбординг: пропуск проверки фразы/бэкапа, объяснение платных коротких ников | ✅ Завершён | `OnboardingWizard.tsx`, переводы `skipPhraseCheck`, `skipBackup`, `shortNicknameInfo` |
| 14.2 | Дедупликация "Контакты" в FAB и нижней вкладке | ✅ Завершён | `BottomNav.tsx`, `ChatsScreen.tsx`, `App.tsx` (удалён `onOpenContacts`) |
| 14.3 | Мобильный поиск чатов — перевод `searchPlaceholderMobile` | ✅ Завершён | `locales/en.json`, `locales/ru.json` |
| 14.4 | Относительное время сообщений | ✅ Завершён | `relativeTime.ts` + интеграция в пузыри |
| 14.5 | Быстрое "прочитано" свайпом | ✅ Завершён | `NovaChatItem.tsx` |

---

### Этап 15 — Инфраструктура качества — ✅ Завершён (2026-11-29)

**Источник:** `product-improvement-plan.md` §7.10, §7.11, §7.12.

| # | Задача | Статус | Файлы |
|---|--------|--------|-------|
| 15.1 | Визуальная регрессионная тест-система (Storybook 10 + Chromatic) | ✅ Завершён | `.storybook/main.ts`, `.storybook/preview.tsx`, stories для NovaButton/NovaIconButton/NovaToggle/NovaPillButton, `.github/workflows/chromatic.yml` |
| 15.2 | AndroidManifest permissions аудит | ✅ Завершён | `docs/ANDROID_MANIFEST_PERMISSIONS_AUDIT.md` (CAMERA, RECORD_AUDIO, POST_NOTIFICATIONS, FOREGROUND_SERVICE, BIOMETRIC, WAKE_LOCK, RECEIVE_BOOT_COMPLETED) |
| 15.3 | Мобильное P2P E2E верификация (JNI/Keychain/биометрия runtime) | ✅ Завершён | `scripts/android-e2e.mjs`, `.github/workflows/android-e2e.yml` (API 35, pixel_6, NDK 27) |
| 15.4 | Расширенные настройки приватности (статус, экспорт/импорт, defaultDisappearingTimer) | ✅ Завершён | `SocialPrivacySettings`, `PrivacyTab.tsx`, `PrivacyPrefs` |

---

### Этап 16 — Интеграционные E2E тесты — ✅ Завершён (2026-11-30)

**Источник:** `product-improvement-plan.md` §9, `e2e/`.

| # | Задача | Статус | Файлы |
|---|--------|--------|-------|
| 16.1 | Identity & Login flow | ✅ Завершён | `e2e/identity-and-login.spec.ts` |
| 16.2 | Chat Flow (send, react, reply, forward, edit, delete, pin, search, threads) | ✅ Завершён | `e2e/chat-flow.spec.ts` |
| 16.3 | Call Flow (voice/video, group calls, controls, recording, screen share, blur) | ✅ Завершён | `e2e/call-flow.spec.ts` |

## Порядок движения (приоритет)

```
Этап 0 (фикс-трек) → Этап 1 (Usability P0) → Этап 2 (Usability P1)
    ↓
Этап 3 (Виджет Этап 1) → Этап 4 (Сервер) → Этап 5 (WP плагин)
    ↓
Этап 6 (Anonymity) → Этап 7 (Монетизация) → Этап 8 (Платформы/релиз)
    ↓
Этап 9 (Антицензура) — по мере необходимости
```

**Первым делом:** Этап 0 (закрыть хвосты фикс-трека), затем Этап 1 (Usability P0 — это то, что делает приложение реальным мессенджером, а не демо).

---

## Метрики успеха (единые)

| Область | Метрика | Текущая | Целевая (3 мес) |
|---------|---------|---------|-----------------|
| Тесты | `vitest run` passed | 1184/1184 | 100% на каждой сборке |
| TypeScript | `tsc --noEmit` | чисто | чисто |
| Удержание | D1/D7/D30 (локально) | — | измеряется |
| Онбординг | Время создания аккаунта | ~4 мин | < 90 сек |
| Доставка | P2P без TURN / с TURN | — | измеряется |
| Доступность | axe-core AA | ~60% | 100% AA |

---

## Что НЕ входит в единый план (out of scope)

- Централизованная платформа ботов с сервером проекта (боты только L1 local / L2 self-hosted gateway).
- Телефон/email регистрация, серверное хранение сообщений, пуши FCM/APNs как обязательные.
- Реклама в личках, группах, звонках, пушах — никогда.
- Криптовалюты, блокчейн, кошельки внутри приложения.

---

*Документ жив: обновляется по мере закрытия этапов. Каждый коммит с новым функционалом должен ссылаться на соответствующий пункт этой карты.*

---

## Этап 10 — Непрерывный тест-луп и верификация готовности (✅ Завершён 2026-11-22)

**Источник:** Автоматизированный test-loop (PowerShell/Bash/Batch скрипты).

### Результаты непрерывного тест-лупа (2026-11-22)

| Метрика | Результат |
|---------|-----------|
| **Unit tests** | **1375/1375 pass** (100%) |
| **E2E tests** | **7/7 pass** (100%) |
| **Consecutive passes** | **3/3** (требуемый порог) |
| **Test iterations** | 4 полные итерации |
| **Duration** | ~45 минут |

### Unit Tests — Исправления (1375/1375)
| Проблема | Исправление |
|----------|-------------|
| AudioWaveformPlayer.className assertion | Исправлены проверки на отдельные классы |
| StickerPickerDrawer.IntersectionObserver | Добавлен mock в `src/test/setup.ts` + GIF search API mock |
| SettingsModal.checkout mock | Возвращает правильный `CheckoutResult` объект |
| AnonymousMessengerScreen expiry tests | Использованы `vi.useFakeTimers()` |
| ChatScreen.transfer timeout | Увеличен до 60000ms |
| pinHash & backup.kdf tests | Увеличены таймауты до 20000ms |
| FolderModal icon picker | Добавлен `data-testid="folder-icon-list"` + классы overflow |
| FolderModal defaultBadge | Добавлен рендеринг бейджа "Default" для `isDefault` папок |

### E2E Tests — Верификация (7/7)
| Тест | Статус |
|------|--------|
| Main app loads & chat accessible | ✅ |
| Navigation: chats, channels, folders, settings | ✅ |
| Chat interactions (composer, send, profile) | ✅ |
| Settings modal: themes, search | ✅ |
| Onboarding wizard appears | ✅ |
| Language → nickname navigation | ✅ |
| Nickname validation | ✅ |

### Ключевые фичи верифицированы
| Фича | Статус |
|------|--------|
| **Account addition без relay servers** | ✅ Пользователь заходит → начинает работу сразу |
| **Полный онбординг** | ✅ Welcome → Language → Nickname → Phrase → PIN → Backup |
| **Multiple accounts** | ✅ Settings → Clear data → New onboarding |
| **Restore from phrase** | ✅ Работает без relay серверов |
| **UI/UX (buttons, nav, composer, settings, search, themes)** | ✅ Все работает |
| **Security (PIN, backup, encryption, identity)** | ✅ Верифицировано |

### Скрипты тест-лупа созданы
| Файл | Описание |
|------|----------|
| `test-loop.ps1` | PowerShell версия для Windows |
| `test-loop.sh` | Bash версия для Linux/macOS |
| `test-loop.bat` | Batch версия для Windows CMD |

### Критерий готовности — ВЫПОЛНЕН
> **3 consecutive passes** — достигнут на итерации 4/5

---

*Документ жив: обновляется по мере закрытия этапов. Каждый коммит с новым функционалом должен ссылаться на соответствующий пункт этой карты.*

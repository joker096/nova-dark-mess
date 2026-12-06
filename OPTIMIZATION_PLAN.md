# Nova Dark Messenger — Optimization Plan

**Дата:** 2026-12-04  
**Версия:** 1.0.78  
**Статус:** В работе

## Цель

Снизить стартовый трансфер (сейчас ~791 KiB JS+CSS+шрифты), ускорить cold start (<800 ms) и открытие чата (<200 ms), удержать память при idle <80 MB, не ломая E2EE/P2P.

## Базовая линия (2026-12-04)

| Метрика | Значение |
|---------|----------|
| main-*.js | 113.9 KiB |
| src-*.css | 253.1 KiB (почти лимит 275) |
| ChatScreen chunk | 372 KiB (.tsx) |
| Шрифты (все) | 424.4 KiB |
| Примерный стартовый трансфер | 791.4 KiB |

## Фаза 0 — Измерения и инструменты (1 день)

- [x] Зафиксировать метрики сборки (`npm run build`, `npm run check:budget`).
- [x] Обновить `scripts/check-startup-budget.mjs` под фактические имена чанков Rolldown (`ChatScreen-*.tsx`, `src-*.css`, `main-*.js`).
- [x] Добавить бюджет для `src-*.css` и основного `main-*.js`.
- [x] Прогнать `ANALYZE=true npm run build` для анализа размера.

## Фаза 1 — Стартовый бандл (3–5 дней)

- [x] Динамический импорт тяжёлых зависимостей (уже реализовано):
  - `@huggingface/transformers` — dynamic import в `voiceTranscription.ts`.
  - `leaflet` / `react-leaflet` — внутри ленивого `MeshMap` чанка.
  - `qrcode` — dynamic import в `AnonymousMessengerScreen`, `ContactInviteModal`, `ProfileScreen`.
  - `ai` SDK — не используется напрямую в src.
- [x] Убрана жадная предзагрузка Whisper-модели на старте (`App.tsx`): модель грузится при первом голосовом сообщении. Main chunk 113.9 → 110.1 KiB.
- [x] Разделён `context` чанк: `SecurityContext` вынесен в `context-security` (352 → 246 + 108 KiB).
- [x] Условная загрузка RTL-стилей (`rtl.css`) только для RTL-языков: src CSS 254.4 → 250.9 KiB.
- [x] Убран дублирующий глобальный импорт `a11y.css` (уже грузится через accessibility-модули): src CSS 250.9 → 245.0 KiB.
- [x] Базовые оптимизации Phase 1 завершены (RTL CSS, StoryViewer lazy, context split, Whisper preload).
- [x] Дальнейшее разбиение `src-*.css`: вынести стили тяжёлых экранов в ленивые чанки (`ChatScreen` вынесен в `screen-chat-*.css`), проверить `stripColorMixSupports`.
- [x] `React.lazy` + `Suspense` для `StoryViewer` (ChatsScreen/StoryFeedWithAds).
- [x] `PhotoEditor`, `VideoCallOverlay` уже ленивые в `ChatScreen`.
- [x] Проверить tree-shaking `@tabler/icons-react` (chunk `icons`): 56 KiB (16 KiB gz), в пределах нормы.

## Фаза 2 — Runtime-рендеринг (3–4 дня)

- [x] `NovaChatItem`, `MessageBubble`, `AttachmentBubble`, `PollBubble`, `VoiceBubble`, `LocationBubble`, `GiftBubble`, `CollectibleGiftBubble`, `VideoMessageBubble`, `StickerMedia`, `ChatHeader`, `ChatMessageList` обёрнуты в `React.memo`.
- [x] `overscan` в `VirtualizedList` снижен с 6 до 4.
- [x] `overscan` в `VirtualizedList` снижен с 6 до 4 для меньшего DOM.
- [x] Виртуализация: `VirtualizedList` в `StoryFeed`, `ChatMessageList`, `ChatsScreen` (частично).
- [x] Мемоизация списков чатов/сообщений (`createMemoComponent`, `useMemoized`, `useStableCallback`) — утилиты созданы в `reactOptimization.tsx`, компоненты уже в `React.memo`.
- [x] `useOptimistic` для сообщений реализован (`ChatScreen.tsx`).
- [x] Довести `useOptimistic` до всех путей отправки (стикеры, реакции, голосовые, файлы).
- [x] Изолировать состояние компоузера — `ChatTextInput` хранит значение локально (`valueRef`), уведомляет родителя только через колбэки.

## Фаза 3 — Память и кэши (2–3 дня)

- [x] Добавлен LRU-вытеснение (max 1000 записей) в in-memory API cache (`src/lib/api/cache.ts`).
- [x] LRU-вытеснение в `mediaCache` (100 записей / 20 MB) — реализовано в `mediaCache.ts`.
- [x] LRU-вытеснение в `persistentCache` (500 записей / 50 MB) с автоклинингом — реализовано в `persistentCache.ts`.
- [x] Ограничить хранение медиа в памяти (20 MB/100 записей) — реализовано в `mediaCache.ts`.
- [x] Отложенная инициализация IndexedDB до первого обращения — `lazy` флаг в `memoryManager`, `getBudget` не вызывает `getDB()` при старте.
- [x] Проверить утечки в `KeepAlive` и `VirtualizedList` (ResizeObserver) — все ResizeObserver и таймеры корректно очищаются в cleanup.

## Фаза 4 — Сеть и офлайн (2 дня)

- [x] Проверить service worker: актуальность кэша, инвалидация, отсутствие устаревших API-ответов. (API/auth не кэшируются; CACHE_NAME bumped to v3)
- [x] Применить сжатие запросов (CompressionStream) — `fetchWithCompression` в `networkUtils.ts`.
- [x] Адаптивная загрузка (Network Information API) — `useNetworkQuality`, `useAdaptiveLoading`, `useAdaptiveImage`, `useAdaptiveVideo` в `useNetworkQuality.ts`.
- [x] Prefetch критичных чанков — `prefetchChunks`, `prefetchForScreen`, `prefetchNextScreens`, `initPrefetching`, `addResourceHints` в `prefetchChunks.ts`, интегрировано в `main.tsx` и `App.tsx`.

## Фаза 5 — Инструменты и регрессия (1–2 дня)

- [x] `check:budget` зелёный, CI-шаг добавлен в `.github/workflows/ci.yml` (job `build`).
- [x] Perf-тесты добавлены: `tests/perf/chat-open.perf.ts` (открытие чата <200ms, скролл 1000 сообщений <1s, память после idle <80MB).
- [ ] Проверить `tsc --noEmit` и eslint без регрессий.

## Приоритеты

1. Фаза 0 + 1 — стартовый бандл (максимальный эффект на cold start).
2. Фаза 2 — ощущаемая скорость чата.
3. Фаза 3 — стабильность на мобильных.
4. Фаза 4–5 — полировка и контроль.

## Риски

- Ручное `manualChunks` в Vite может создавать дубли; проверять через `stats.html`.
- Ленивая загрузка не должна ломать P2P-инициализацию и крипто-хендшейк.
- Бюджеты обновлять только с измеримым обоснованием.

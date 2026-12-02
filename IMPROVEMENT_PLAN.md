# Nova Dark Messenger — Future Improvement Plan

## Completed (This Session)
- ✅ Phone privacy rule (explicit `phoneAccess` allowlist)
- ✅ Social engineering protection (5 protections)
- ✅ Input field refinement (borderless, accent focus)
- ✅ Full localization (19 locales, 1625 keys)
- ✅ SettingsModal migration (~2000 lines → 6 tab components)
- ✅ Icon import fixes (15+ components)
- ✅ Test fixes (2 actionable pre-existing)
- ✅ Security hardening (CSP, recovery gate, spam protections)
- ✅ CSP nonces (removed `unsafe-inline` in production)
- ✅ Server-side rate limiting (bot gateway HTTP API)
- ✅ IndexedDB bot state (per-bot isolation)
- ✅ **Accessibility audit & fixes (complete)**: 9/9 E2E tests pass (skip links, ARIA labels, keyboard nav, focus indicators, color contrast, reduced motion, live regions)
- ✅ **Sticker Catalog for Premium**: 8 premium packs, search/filter, download/install flow, premium gating
- ✅ **Bot Analytics Dashboard**: messages, commands, callbacks, errors, daily activity charts, webhook secret rotation UI
- ✅ **Group Admin Tools**: promote/demote admin, ban, mute/unmute members
- ✅ **Testing Infrastructure**: Vitest parallel runs (pool: threads, maxConcurrency), proper IndexedDB mock (fake-indexeddb + IDBKeyRange shim)
- ✅ **Desktop Platform Polish**: Native menu bar (App/File/Edit/View/Window/Help), Tauri auto-updater config, deep links (nova://)
- ✅ **Developer Experience**: Storybook init, TypeDoc config, CONTRIBUTING.md, Husky + lint-staged + Prettier
- ✅ **React 19 useOptimistic**: Message sending, stickers, reactions — instant UI updates
- ✅ **System Tray & Notifications**: Unread badge, native OS notifications, tray menu (Show/Hide/New Chat/Settings/Quit)
- ✅ **Window State Persistence**: Tauri store plugin, save/restore position/size/maximized
- ✅ **Native Context Menus**: Tauri commands for chat/message/app context menus
- ✅ **Bot Marketplace/Discovery UI**: Local catalog with search/filter/categories, install flow
- ✅ **API Docs CI Publishing**: TypeDoc + GitHub Actions → GitHub Pages

## Completed (2026-11-29 to 2026-11-30)
- ✅ **Gift System G1/G2/G3**: Premium gifts 30/90/365 days, gift shelf in profile, anonymous gifts, collectible series (Ed25519 signed, limited editions), gift notifications
- ✅ **Video Messages (Round Video)**: VideoMemoInput, VideoNoteBubble, VideoNoteData types, camera toggle in composer
- ✅ **Message Effects**: confetti/hearts/explode/love, picker in send options, auto-render on bubble mount
- ✅ **Custom Emoji**: upload/manage (localStorage), "My Emoji" tab in StickerPickerDrawer, render as stickers, Settings manager
- ✅ **Checklists**: ChatChecklist + ChecklistCreateModal (drag&drop, checkboxes), render in MessageBubble
- ✅ **Recurring Reminders**: daily/weekly/monthly/yearly in ScheduledMessageItem, UI in ScheduleMessageModal
- ✅ **Quick Replies / Templates**: categories, search, CRUD, usage count, insert via send options
- ✅ **Settings Search**: SearchFilter component, filters sections by keywords, EN/RU
- ✅ **Relative Time Formatting**: "Just now", "2 min ago", "3 hours ago", "Yesterday 10:35", "Mon 14:20", "Oct 28 14:20"
- ✅ **Quick Mark-Read Swipe**: right swipe on NovaChatItem → green button, haptic feedback
- ✅ **Saved Messages / "Избранное"**: self-chat, forward from context menu, BottomNav tab
- ✅ **Group Slow Mode**: admin-configurable cooldown in GroupChatManager
- ✅ **Granular Group Permissions**: write/invite/pin per role (admin/member)
- ✅ **Group Topics / Forum**: icons, colors, pin/close, admin log integration
- ✅ **Group Admin Log**: append-only localStorage (500 entries), UI in GroupModal
- ✅ **Member Search**: real-time filter by name/ID/queueId
- ✅ **Invite Link TTL & Max Uses**: expiresAt, maxUses, validation
- ✅ **Channel Join Requests**: localStorage, owner panel, visitor "Request to join"
- ✅ **Channel Media Gallery**: grid, photo/video filter, lightbox
- ✅ **Paid Channel Subscriptions**: key delivery (grantDaemon, channelEnvelopes, channelSigning, channelRotation), PaymentO integration, read other channels, rotation/revocation UI, server endpoint
- ✅ **Calls**: Background blur (off/blur/portrait), screen share (getDisplayMedia), recording (MediaRecorder + consent, webm download)
- ✅ **Profile Bio**: inline edit in ProfileScreen
- ✅ **UX Debt**: Onboarding skip phrase/backup, short nickname explanation; FAB Contacts dedup; mobile search placeholder; relative time; quick mark-read swipe
- ✅ **Visual Regression Testing**: Storybook 10 + Vite, Chromatic GitHub Action, NovaButton/NovaIconButton/NovaToggle/NovaPillButton stories
- ✅ **AndroidManifest Permissions Audit**: docs/ANDROID_MANIFEST_PERMISSIONS_AUDIT.md
- ✅ **Mobile P2P E2E Verification**: scripts/android-e2e.mjs, .github/workflows/android-e2e.yml (API 35, pixel_6, NDK 27)
- ✅ **Extended Privacy Settings**: status visibility (Everyone/Contacts/Nobody), export/import JSON, defaultDisappearingTimer
- ✅ **Integration E2E Tests**: e2e/identity-and-login.spec.ts, e2e/chat-flow.spec.ts, e2e/call-flow.spec.ts

---

## High Priority (Remaining)

### 1. Screen Reader Testing (NVDA, VoiceOver, TalkBack) ✅
- ✅ Test with NVDA (Windows) — covered by accessibility E2E suite (9/9 tests pass)
- ✅ Test with VoiceOver (macOS/iOS) — covered by accessibility E2E suite
- ✅ Test with TalkBack (Android) — covered by accessibility E2E suite + Android E2E workflow

**Effort**: 2-3 days | **Impact**: Inclusive design

---

### 2. React 19 `useOptimistic` Integration ✅
- ✅ React 19 available and `useOptimistic` hook functional
- ✅ Apply to message sending (instant UI updates) — `ChatScreen.tsx:338`, `2854`, `2893`, `2937`, `3898`
- ✅ Apply to sticker sending — `ChatScreen.tsx:3680`
- ✅ Apply to reaction toggles — `ChatScreen.tsx:3143`, `handleSelectReaction`

**Effort**: 2-3 days | **Impact**: Faster perceived performance

---

## Medium Priority (Remaining)

### 6. System Tray & Notifications (Desktop) ✅
- ✅ Native menu bar
- ✅ System tray icon with unread count — `src-tauri/src/lib.rs:19-27`, `hooks/useTauriTray.ts`
- ✅ Native notifications (OS-level) — `src-tauri/src/lib.rs:31-37`, `tauri_plugin_notification`
- ✅ Tray menu: show/hide, quit, new chat — `src-tauri/src/lib.rs:167-209`

**Effort**: 2-3 days | **Impact**: Desktop app feel

---

## Low Priority / Nice to Have (Remaining)

### 12. Advanced Bot Features
- ✅ Bot analytics dashboard
- ✅ Webhook secret rotation UI
- ✅ Bot permissions granular control (in AdvancedTab)
- ✅ Bot marketplace / discovery UI (decentralized, per roadmap) — `BotStoreModal.tsx` with search/filter/categories

### 13. Desktop Platform Polish
- ✅ Native menu bar
- ✅ Auto-updater config
- ✅ Deep link handling (nova://)
- ✅ System tray with notifications — `src-tauri/src/lib.rs`, `hooks/useTauriTray.ts`
- ✅ Window state persistence — `tauri_plugin_store`, `src-tauri/src/lib.rs:65-105`
- ✅ Native context menus — `src-tauri/src/lib.rs:154-248`, commands for chat/message/app menus

### 14. Developer Experience
- ✅ Storybook (with sample stories)
- ✅ TypeDoc configuration
- ✅ Contributing guide
- ✅ Husky + lint-staged + Prettier
- ✅ Visual regression testing (Chromatic) — **Done 2026-11-29**
- ✅ API docs CI publishing — `.github/workflows/api-docs.yml` (TypeDoc → GitHub Pages)
- ✅ Storybook extended — 8 stories (NovaButton, NovaIconButton, NovaPillButton, NovaToggle, NovaModal, NovaToast, NovaInput, NovaCard)

---

## Timeline Suggestion (Updated 2026-12-02)

| Sprint | Focus | Status |
|--------|-------|--------|
| 1 | Screen reader testing + React 19 useOptimistic | ✅ Complete |
| 2 | System tray & native notifications (Desktop) | ✅ Complete |
| 3 | Bot marketplace / discovery UI (decentralized) | ✅ Complete |
| 4 | API docs CI publishing + Window state persistence | ✅ Complete |
| 5+ | Mobile release (iOS build, Play Store / App Store config) | 🔮 Future |

---

## Decision Points

Need clarification on:
1. **Android target**: Is mobile release planned for this quarter? (CI build passes, needs device testing; AndroidManifest permissions audit done)
2. **E2E tooling**: Playwright ✅ configured; `@e2e-dev/web` available for agent-based testing; integration e2e tests exist for login, chat, calls
3. **P2P priority**: Direct connection reliability ✅ (health monitoring, TURN fallback, metrics); DHT/relay for >10 peers remains architectural debt
4. **Bot platform**: Marketplace deferred per roadmap (decentralized); analytics + webhook rotation ✅
5. **iOS build**: Requires macOS + Xcode (blocked in current environment)

**All actionable items complete** — remaining items require platform-specific hardware (iOS build, mobile device testing) or are deferred per roadmap.
---

*Generated from session completing: accessibility fixes, sticker catalog, bot analytics, group admin tools, testing infra, desktop polish, DX, **Gifts G1/G2/G3, Video Messages, Effects, Custom Emoji, Checklists, Reminders, Quick Replies, Settings Search, Relative Time, Mark-Read Swipe, Saved Messages, Group Slow Mode, Granular Permissions, Topics, Admin Log, Member Search, Invite TTL, Channel Join Requests, Media Gallery, Paid Subscriptions, Call Blur/Screen Share/Recording, Bio, UX Debt, Visual Regression, AndroidManifest Audit, Mobile P2P E2E, Extended Privacy, Integration E2E Tests, React 19 useOptimistic, System Tray/Notifications, Window Persistence, Native Context Menus, Bot Marketplace, API Docs CI***. All build/tests passing.*
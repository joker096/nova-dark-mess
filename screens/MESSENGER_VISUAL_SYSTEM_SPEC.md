# Messenger visual system, component tree and SVG contract

> Scope: mobile-first Messenger UI in `joker096/nova-dark-mess`. This document complements `screens/CHAT_UX_SPEC.md`; it does not replace existing interaction/security behavior. Keep changes on `fix/security-ci-presence-android`. No production actions, merge, or AAB.

## 1. Product rules

- Messenger first: no AI actions, AI badges, decorative sparkle icons, or unexplained header controls.
- Every visible control has one clear action, an accessible name, a pressed/disabled/loading state where applicable, and a test selector for critical flows.
- Prefer one primary action per surface. Secondary and destructive actions belong in an overflow menu or contextual sheet.
- Do not use color alone for unread, online, delivery, error, or selection states.
- Use the existing theme tokens. Do not introduce per-component hardcoded colors or a second spacing/radius system.
- Preserve existing working flows and data contracts. Refactor only when it reduces duplication or fixes a verified defect.

## 2. Component tree

```text
MessengerApp
├── AppShell
│   ├── SafeAreaFrame
│   ├── MainRoute
│   │   ├── ChatsScreen
│   │   │   ├── ChatsHeader
│   │   │   │   ├── BrandMark (optional; never a large account/login title)
│   │   │   │   ├── HeaderActions
│   │   │   │   └── PremiumEntry (only if product policy enables it)
│   │   │   ├── NovaSearchField
│   │   │   ├── SearchSuggestions (visible only while search is focused/active)
│   │   │   ├── StoriesRail
│   │   │   ├── FolderTabs
│   │   │   ├── ChatList
│   │   │   │   └── ChatListItem
│   │   │   │       ├── Avatar + PresenceIndicator
│   │   │   │       ├── ChatIdentity
│   │   │   │       ├── LastMessagePreview
│   │   │   │       ├── DeliveryState
│   │   │   │       ├── UnreadBadge
│   │   │   │       └── Quiet/PinnedIndicators
│   │   │   ├── NewChatAction
│   │   │   └── ChatsMobileNavigation
│   │   └── ChatScreen
│   │       ├── ChatHeader
│   │       │   ├── BackButton (mobile)
│   │       │   ├── ChatIdentityButton
│   │       │   ├── ChatViewTabs (Chat / Gallery)
│   │       │   ├── HeaderActionGroup (Search / Call / More)
│   │       │   └── ChatMoreMenu
│   │       ├── ChatSearchPanel
│   │       ├── PinnedMessageBanner (only when pinned messages exist)
│   │       ├── MessageTimeline
│   │       │   ├── DateSeparator
│   │       │   ├── UnreadSeparator
│   │       │   ├── MessageGroup
│   │       │   │   ├── MessageBubble
│   │       │   │   ├── MessageMedia
│   │       │   │   ├── MessageMetadata
│   │       │   │   └── MessageContextActions
│   │       │   ├── TypingIndicator
│   │       │   └── ScrollToLatestButton
│   │       ├── ReplyOrEditContext
│   │       └── MessageComposer
│   │           ├── AttachmentMenuButton
│   │           ├── ComposerInput
│   │           ├── EmojiPickerButton
│   │           └── SendOrRecordButton
│   ├── OverlayHost
│   │   ├── ContextMenu / BottomSheet
│   │   ├── Dialog / ConfirmDialog
│   │   ├── Gallery / MediaViewer
│   │   ├── ProfilePanel
│   │   ├── FolderDialog
│   │   ├── SettingsDialog
│   │   └── CallOverlay
│   └── ToastHost
└── SharedUI
    ├── NovaButton / NovaIconButton
    ├── NovaInput / NovaSearchField
    ├── Avatar
    ├── Badge / PresenceIndicator
    ├── SegmentedControl / Tabs
    ├── Menu / Tooltip
    └── Icon (Lucide or approved Nova custom SVG)
```

### Component ownership

- `ChatsScreen`: list/search/folder/story state and navigation callbacks; must not own message-composer or call UI state.
- `ChatScreen`: active conversation state and message timeline; must not duplicate global navigation.
- `ChatHeader`: presentation and action callbacks only; no direct persistence.
- `NovaSearchField`: controlled input; parent owns query, result filtering and recent-search persistence.
- `MessageBubble`: render-only message body; message lifecycle actions are delegated to message action handlers.
- `OverlayHost`: one consistent portal/focus/escape/backdrop layer for dialogs and sheets.
- Keep heavy media, gallery, call and settings surfaces lazy-loaded where existing route architecture permits.

## 3. Layout and responsive contract

All values below are CSS px, not device pixels. Use 4 px spacing increments.

| Element | Desktop | Mobile |
|---|---:|---:|
| Main header | 64 | 56 |
| Chat header | 64 | 56 |
| Search field | 44 | 44 |
| Search icon | 20 | 20 |
| Icon button hit area | 40–44 | minimum 44 × 44 |
| Avatar in chat list | 44 | 44 |
| Avatar in chat header | 40 | 40 |
| Story avatar | 56 | 56 |
| Folder/tab height | 36 | 36 |
| Bottom navigation | hidden or rail | 64 + safe-area inset |
| Message composer minimum | 52 | 52 |
| Context menu row | 40–44 | 48–52 |
| Dialog corner radius | 20 | 20–24 |
| Field corner radius | 14 | 14 |
| Card corner radius | 16 | 16 |

Breakpoints:
- `< 640px`: one-column mobile; bottom navigation; chat header shows Back, identity, Call, More.
- `640–767px`: compact mobile/tablet; never squeeze labels or action hit areas.
- `768–1023px`: tablet split view where supported; secondary header actions may move into More.
- `>= 1024px`: desktop layout; full chat header actions and hover affordances.
- Prefer container width and available-space checks over assuming a device from user-agent.

Safe-area insets must be applied once at the shell edge. Do not add the same inset again inside each screen.

## 4. Search field anatomy

DOM order:
1. Search icon (decorative, `aria-hidden=true`).
2. Controlled `input[type=search]`, flexes and may shrink.
3. Clear button (only when query is non-empty).
4. Cancel button (only in active mobile search mode, if the parent provides `onCancel`).

Rules:
- Height 44–48; icon 20; horizontal input padding 12; input text 16 px to prevent mobile browser zoom.
- Placeholder is localized and contextual; do not hardcode English in the component.
- Clear has a 44 × 44 hit area and accessible label; it clears the value and returns focus to the input.
- Cancel is a separate trailing control and must never overlap Clear. Reserve trailing width in the input and use a flex layout rather than two absolutely positioned trailing controls.
- Escape closes suggestions first; when there are no suggestions, it clears the query only if that behavior is explicitly enabled by the parent.
- Enter submits/selects the best result; arrow keys navigate suggestions; Tab leaves the field normally.
- Search suggestions/recent chips appear only while focused or when the query is active; never permanently consume list height.
- Do not filter a large message corpus synchronously on every keystroke. Debounce remote work, use an indexed local search path, cancel stale requests and keep the input responsive.
- Empty, loading, no-results, error and populated states must each have explicit UI and tests.
- Keep the existing `NovaSearchField` API backward-compatible unless all call sites are migrated in the same change.

## 5. Chat list item anatomy

Order: Avatar → identity/verified status → last-message preview → time/unread state.
- Name: 14–15 px / 600; one line, ellipsis.
- Preview: 13–14 px / 400; one line, ellipsis. Sender prefix only for groups/channels; in direct chats show “You:” only for the current user's own last message.
- Time: 11–12 px; align top-right; localized relative/absolute format.
- Unread badge: compact, minimum 18 px high; show only unread count, not total chat count. Muted chats use a quiet indicator, not a second competing badge.
- Online indicator: 9–10 px dot with border against avatar; accessible text conveys online state. Do not show online dot with a contradictory “last seen” label.
- Pinned and muted indicators are secondary; avoid displaying both as large labels.
- Swipe actions must have an equivalent accessible context-menu route. Swipe must not trigger when the user is scrolling vertically or interacting with a nested control.

## 6. Chat header anatomy

Mobile order: Back → Avatar + name/status → Call → More.
Tablet/desktop: Avatar + name/status → Chat/Gallery tabs → Search → Call → Video (when space permits) → Pinned (only when present) → More.
- Never duplicate the avatar on both sides.
- Name/status area is one button opening profile/info.
- Status is either “online/typing” or “last seen …”; never both.
- Remove unexplained sparkle/AI controls. Theme/wallpaper lives in More → Appearance.
- Pinned banner is below the header only when there is at least one pinned message.
- Tooltips are supplemental; icon-only controls still require `aria-label`.

## 7. Message timeline and composer

- Message actions are not permanently visible beside every message. Desktop uses a floating action strip; mobile uses long-press bottom sheet and swipe-to-reply.
- Destructive actions are last in the menu, separated and clearly styled; delete always has undo or confirmation according to the existing lifecycle contract.
- Message time and delivery state remain grouped with the bubble/media, not detached in a separate row.
- Group consecutive messages from one author; avoid repeating avatar/name on every bubble.
- Composer left side has one attachment entry point. Right side changes between Record (empty draft) and Send (text/attachment). No ambiguous eye/clock icons in the primary row.
- Reply/edit context appears above the input and has an explicit close action.
- Sending is disabled only when there is no sendable content or an operation is in progress. Prevent duplicate sends.
- Recording controls need permission-denied, requesting, recording, locked, uploading, failed and cancelled states.

## 8. SVG and icon system

### Global SVG contract

- Inline SVG only; no remote icon fonts, no base64 SVG, no CSS-drawn icons for functional controls.
- Standard icon canvas: `viewBox="0 0 24 24"`, width/height set by CSS, `fill="none"`, `stroke="currentColor"`, `stroke-width="1.8"`, `stroke-linecap="round"`, `stroke-linejoin="round"`.
- Standard sizes: 16 (dense metadata only), 18 (compact secondary), 20 (default controls), 22 (primary navigation only when optical balance requires it).
- Use `vector-effect="non-scaling-stroke"` only when SVGs are scaled beyond the standard size.
- SVG is decorative inside a named button: `aria-hidden="true" focusable="false"`; the button owns the accessible name.
- Do not put click handlers on SVG/path. The button owns hit testing.
- Do not mix filled and outlined icon families in one action group. Filled shapes are reserved for active/selected state or status indicators.
- All icon colors inherit currentColor from semantic tokens; no literal per-icon colors.
- Align optical center, not just bounding-box center. Keep consistent 1.8 px strokes and rounded joins.

### Approved core icon registry

Use the existing `lucide-react` exports for these names; do not hand-copy third-party paths or create near-duplicate icons:
- Search: `Search`
- Clear/Close: `X`
- Back: `ArrowLeft`
- More: `MoreHorizontal`
- Call: `Phone`
- Video: `Video`
- Pinned: `Pin`
- Attachment: `Paperclip`
- Send: `Send`
- Voice record: `Mic`
- Emoji: `Smile`
- Photo: `Image`
- File: `FileText`
- Location: `MapPin`
- Reply: `Reply`
- Forward: `Forward`
- Copy: `Copy`
- Edit: `Pencil`
- Delete: `Trash2`
- Mute: `VolumeX`
- Notifications: `Bell`
- Security: `ShieldCheck`
- Profile: `UserRound`
- Add: `Plus`
- Check: `Check`, `CheckCheck`
- Loading: `Loader2`

### Canonical primitive paths for core custom glyphs

These paths are reserved for the Nova custom icon layer. All use the global 24 × 24 contract above. The existing `NovaTabIcons.tsx` base currently relies on SVG's default 2 px stroke (with local overrides of 1.45, 1.65, 1.5 and 1.25); preserve those measured existing weights unless a screenshot-backed optical review approves a coordinated change. Do not claim these existing navigation glyphs use 1.8 px.

| Icon | SVG path geometry |
|---|---|
| Search | `<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>` |
| Close | `<path d="m18 6-12 12M6 6l12 12"/>` |
| Back | `<path d="m15 18-6-6 6-6M9 12h12"/>` |
| More | `<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>` |
| Add | `<path d="M12 5v14M5 12h14"/>` |
| Send | `<path d="m22 2-7 20-4-9-9-4 20-7ZM22 2 11 13"/>` |
| Pin | `<path d="m16 3 5 5-4 1-4 4 1 4-2 2-3-6-6-3 2-2 4 1 4-4 1-4Z"/><path d="m9 15-6 6"/>` |
| Attachment | `<path d="m21.4 11.1-8.5 8.5a5 5 0 0 1-7.1-7.1l9.2-9.2a3.5 3.5 0 0 1 5 5l-9.2 9.2a2 2 0 0 1-2.8-2.8l8.5-8.5"/>` |
| Check | `<path d="m5 12 4 4L19 6"/>` |
| Double check | `<path d="m2 12 4 4L16 6M9 12l4 4L22 7"/>` |

### Existing Nova navigation glyphs

The existing `src/lib/ui/NovaTabIcons.tsx` is the source of truth for the custom bottom-navigation glyphs:
- `NovaChatGlyph`: speech bubble, two text strokes and small plus mark.
- `NovaChannelGlyph`: megaphone body, handle and two broadcast arcs.
- `NovaFoldersGlyph`: folder outline, top tab, divider and small star.
- `NovaSettingsGlyph`: rounded gear outline, inner ring and small center detail.

Keep their existing paths unchanged unless visual regression screenshots demonstrate a real defect. Their shared `viewBox` is `0 0 24 24`; stroke is `currentColor`; fill is none; caps/joins are rounded. Do not replace them with emoji or platform-dependent glyphs.

## 9. Interaction and state matrix

Every control must be reviewed in these states where relevant:
- Default, hover (desktop), pressed, keyboard focus-visible.
- Selected/active, disabled, loading/busy.
- Empty, populated, no-results, error.
- Permission not requested, granted, denied, permanently denied (camera/microphone).
- Offline, reconnecting, stale result, retry.
- Light theme and dark theme.
- Narrow 320/360/390/412 CSS px and tablet/desktop widths.
- Long localized strings, RTL, large text and system font scaling.

Use semantic buttons/inputs; preserve focus on clear; restore focus after dialogs; trap focus only while a modal is open; Escape closes the topmost overlay; Android Back closes the topmost overlay before navigating away.

## 10. Performance and correctness

- Avoid state in the root for transient row hover/press states; isolate it to the smallest component.
- Memoize expensive derived search indexes, not cheap string formatting.
- Debounce remote search; cancel superseded requests; never let an older response overwrite a newer query.
- Virtualize long chat lists and message timelines; lazy-load media below the fold.
- Animate only transform/opacity; honor `prefers-reduced-motion`.
- Avoid layout shift from avatars, images, skeletons and late-loading fonts by reserving dimensions.
- Do not add arbitrary timers to make screens appear ready. Wait for actual readiness signals.
- Measure Android emulator tap-to-visible response, scroll frame stability and screenshot output after each substantial UI change.

## 11. Verified follow-up findings in current source snapshot

1. `NovaSearchField` currently renders Clear as an absolutely positioned trailing button and Cancel as a separate trailing flex child. When both `showCancel` and a non-empty query are true, their hit areas can collide. Convert the trailing controls to a single flex group and add a regression test for the combined state.
2. `NovaSearchField` uses a 48 px outer field but 44 px inner input; keep one deliberate field height and ensure the clear/cancel group does not reduce the input below a usable width on 320 px screens.
3. `NovaSearchField` currently uses a hardcoded default placeholder and English accessible label (“Clear search”). Pass localized labels from the existing language context/call sites; do not introduce a second translation mechanism inside the primitive.
4. `src/theme/tokens.css` contains legacy and semantic aliases, plus repeated definitions of `--text-primary` and `--text-secondary`. Do not mass-delete tokens: map usage first, then consolidate in a separate safe change with visual tests for light/dark themes.
5. Existing bottom navigation glyphs are already custom inline SVGs; retain them. The rest of the UI uses `lucide-react`; use the approved registry rather than adding another icon package.

## 12. Definition of done

- Component tree and ownership remain explicit; no monolithic screen growth for unrelated features.
- Every icon has one semantic meaning, one approved source and a documented optical size.
- Search Clear/Cancel never overlap and work by touch, keyboard and screen reader.
- No unexplained/AI header controls or duplicated actions.
- Every destructive action has a safe confirmation/undo path.
- No clipping, invisible dialogs, blocked touch targets, console errors, crash or ANR on the Android emulator.
- Fresh screenshots show the actual visible UI states, not merely a DOM assertion or a hidden element.
- CI and Android E2E are green on the exact same current PR HEAD SHA. Do not merge or produce a release artifact as part of this task.


## 13. Follow-up implementation review (2026-12-08)

- ChatHeader rendered a green avatar status dot in the non-typing branch even when the contact status was offline. The avatar indicator is now conditional: typing/recording indicator while active, green online dot only when status matches `online`, and no avatar badge while offline. The text status remains visible.
- Header action glyphs were 12–14 px inside 44 px controls, making the symbols visually undersized. The protection shield, voice/video call, in-chat search, pinned messages and More glyphs are now 18–20 px while preserving their existing 44 px hit areas.
- Regression tests cover both online and offline avatar status using the existing contact fixture and restore fixture state after each assertion.
- The global search component fix remains in place: Clear and Cancel share a trailing flex group and have localized clear-label support.
- Do not consolidate duplicated CSS variables in `tokens.css` as part of this pass. The file has multiple semantic aliases, and a safe cleanup requires a complete usage map plus light/dark screenshot comparisons.

# Nova / Mess&Anger — Design System

## Product intent

Nova is a privacy-first messenger. Its interface should feel composed, quiet, immediate and trustworthy. Visual hierarchy must make conversation state and the next useful action obvious without turning each list row or control into a floating card.

## Visual identity: Velvet Monolith

The visual system is built from warm mineral neutrals and a single oxblood identity accent.

| Role | Color | Use |
|---|---|---|
| Obsidian | `#100D0B` | Dark canvas |
| Graphite | `#1B1714` | Headers, drawers and primary surfaces |
| Raised graphite | `#27211E` | Fields, incoming bubbles and selected layers |
| Warm ivory | `#F3ECE4` | Light canvas |
| Ivory surface | `#FBF7F1` | Light cards, dialogs and sheets |
| Oxblood | `#8F142D` | Primary brand action and selected navigation |
| Brass | `#B77936` | Relay / utility / caution state only |

Dark is the default theme. Light is warm stone and ivory, not blue-white. The default accent is crimson/oxblood; Sapphire, Amethyst and Emerald are optional user presets. Amber is never the default brand accent. Status colors (online, warning, danger) remain semantically distinct.

## Typography

Use local platform fonts only: system UI, Roboto on Android and the native system fallback on Apple platforms. No remote font dependency. Use a compact type hierarchy: display 28px, headline 22px, title 18px, body 16px, label 14px, supporting text 12px. Respect the app and Android system font scales up to 150%.

## Geometry and surfaces

- Spacing follows the 4/8/12/16/20/24/32/40/48 scale.
- Radii: 4px micro, 8px small controls, 10px fields, 12px grouped cards, 14px dialogs and featured surfaces.
- Avatars are circular; conversation rows stay approximately 72px tall with 44px avatars.
- Touch targets remain at least 44px.
- Lists use separators and restrained selected states, not repeated elevated cards.
- The bottom navigation has four persistent, labelled destinations. Hide zero badges; show positive counts and cap at 99+.
- Glass is used sparingly. Prefer opaque warm surfaces and subtle depth; avoid blur-heavy WebView effects.

## Screen and interaction rules

### Chats
Conversation rows show only known data: identity, preview, time, delivery/read state if available, and unread count when positive. Do not infer presence. Search and filters must compose without losing selection. Preserve list scroll and swipe state on navigation.

### Conversation
Keep header, timeline and composer hierarchy stable. Incoming and outgoing messages must be distinguishable with tone and alignment, not excessive gradients. Draft text must remain intact. Keyboard, focus, native insets and IME behavior are protected invariants for styling work.

### Channels
The feed is a readable editorial stream. Search, date navigation, post actions and moderation controls remain explicit. Empty and offline states explain the next action.

### Movie Catalog
Keep search above the featured film, then genres and the catalogue. Separate Popular from recent released titles. The recent-release rail accepts only valid ISO dates within the past 548 days; future releases must never be labelled as already released. Preserve TMDB diagnostics, poster loading and 320/360/390/412 width coverage.

### Profile and settings
Profile presents identity and contact actions first, then shared content. Settings are grouped by user task: language, appearance/accessibility, notifications, privacy/security, social privacy, storage/backup, and about. Search is the shortcut for users who already know the setting. Destructive actions stay isolated and explicit.

## State model and content quality

Every asynchronous surface should distinguish loading, loaded content, empty, offline and error states. Empty/error copy must explain what happened and the next useful action. Button labels, confirmation messages and completion feedback use the same verb. Avoid duplicate sources of truth for selected tabs, search, filters and modal state. Do not add untranslated strings.

## Accessibility and responsive verification

- Verify 320, 360, 390 and 412 CSS-pixel widths in dark and light themes.
- No horizontal overflow; preserve useful content at 130–150% text scaling.
- Respect reduced motion, focus-visible, screen readers and touch target minimums.
- Icon-only actions need localized accessible names.
- Test real Android screenshots and native keyboard behavior, not only DOM state.

## Engineering boundaries

React 19 + Vite + Tailwind CSS 4 in Tauri 2 WebView is the current runtime. Keep this stack. Do not port to Compose, SwiftUI or Capacitor as a visual redesign. Keep P2P protocols, cryptography, key/backup lifecycle, relay/signaling, queues, storage schemas and backend APIs unchanged. Android is the current verification priority; iOS may be skipped for this phase.

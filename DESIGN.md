# Nova Design System & UI Quality Gates

> Implementation-derived reference for Nova / Mess&Anger. This document records the current product language and the review rules for future UI work. When this document and the running source disagree, inspect the source and update this document; do not treat the prose as permission to invent or overwrite implementation values.

## 1. Source of truth

The canonical Nova visual layer is `src/theme/velvet-monolith.css`.

Relevant load order in `src/main.tsx`:

1. `src/index.css` — Tailwind v4, application base styles, `src/theme/tokens.css`, and accessibility CSS.
2. `src/styles/vow-design-system.css` — compatibility layer for older component names.
3. `src/theme/velvet-monolith.css` — canonical Nova tokens and final visual overrides.

Do not reorder these imports casually. The last layer deliberately maps older component styles to the current Nova palette and geometry.

### Legacy-token warning

`src/theme/tokens.css` still contains older values such as `--radius-md: 12px`, `--radius-xl: 20px`, `--radius-card: 20px`, and older shadow variables. These are compatibility-era tokens, not the canonical Nova radius scale. Likewise, the file contains the shared 4px-increment spacing scale. Use the canonical `--nova-*` variables for new Nova UI unless an existing component contract explicitly requires a legacy alias. Do not create another palette or another radius scale.

## 2. Product visual direction

**Default identity:** Obsidian-Crimson / Velvet Monolith.

- Dark: warm smoked obsidian and graphite, warm ivory text, restrained deep-crimson accents.
- Light: warm ivory / porcelain surfaces, graphite text and the same restrained crimson identity.
- Avoid introducing cold blue or pink as default surfaces or borders. Sapphire is an optional user-selected accent preset, not the default brand.
- Amber is reserved for relay / transport status and must not be confused with the P2P brand accent.
- Prefer crisp, compact hierarchy over oversized rounded cards, excessive blur, decorative gradients, or repeated containers around every content group.

## 3. Canonical foundations

### Typography

The canonical font stacks are local system stacks; do not add a remote font dependency without a separate product decision.

- Sans: `--nova-font-sans` in `src/theme/velvet-monolith.css`.
- Mono: `--nova-font-mono` in the same file, for technical identifiers and code-like content.

There is no separate canonical type-size token ramp in the current Nova sheet. Follow the existing component hierarchy and text utilities; do not claim an undocumented scale exists. Keep body and metadata readable at Android system font scaling.

### Geometry

| Token | Value |
|---|---:|
| `--nova-radius-xs` | 4px |
| `--nova-radius-sm` | 8px |
| `--nova-radius-md` | 10px |
| `--nova-radius-lg` | 12px |
| `--nova-radius-xl` | 14px |
| `--nova-radius-pill` | 9999px |
| `--nova-touch-min` | 44px |

Use pill geometry only where the shape has meaning (for example, badges or circular avatars). Text actions and ordinary panels should remain compact rectangles. Avatar and explicit icon-control circles are intentional exceptions.

### Spacing

`src/theme/tokens.css` currently defines the shared spacing scale in 4px increments:

| Token | Value |
|---|---:|
| `--space-1` | 4px |
| `--space-2` | 8px |
| `--space-3` | 12px |
| `--space-4` | 16px |
| `--space-5` | 20px |
| `--space-6` | 24px |
| `--space-7` | 28px |
| `--space-8` | 32px |
| `--space-10` | 40px |
| `--space-12` | 48px |
| `--space-16` | 64px |

Treat 4px as the base increment and 8px as a common grouping step; this is a 4px grid, not an 8px-only grid. Preserve intentional optical offsets and safe-area insets. Before changing repeated values, compare equivalent components and their tests.

### Motion

Canonical motion tokens:

| Token | Value |
|---|---:|
| `--nova-dur-press` | 120ms |
| `--nova-dur-fast` | 160ms |
| `--nova-dur-med` | 240ms |
| `--nova-dur-modal` | 280ms |
| `--nova-ease-spring` | `cubic-bezier(0.22, 1, 0.36, 1)` |
| `--nova-ease-snappy` | `cubic-bezier(0.2, 0.8, 0.2, 1)` |

Motion should communicate state, cause/effect, hierarchy, or continuity. Do not animate simply to decorate. Prefer compositor-friendly `transform` and `opacity`; avoid broad `transition-all` rules. Respect `prefers-reduced-motion` and the app's reduced-motion setting.

## 4. Theme and semantic colors

Themes are selected with `data-theme="dark"` or `data-theme="light"`. Accent presets are selected independently with `data-preset`.

### Dark — Smoked Obsidian

| Role | Value |
|---|---|
| Canvas | `#0c0a09` |
| Surface | `#1c1917` |
| Elevated surface | `#292524` |
| Primary text | `#F5F5F4` |
| Secondary text | `#D6D3D1` |
| Muted text | `#A8A29E` |
| Border | `rgba(255,255,255,0.10)` |

### Light — Warm Ivory

| Role | Value |
|---|---|
| Canvas | `#fafaf9` |
| Surface | `#ffffff` |
| Elevated surface | `#f5f5f4` |
| Primary text | `#1C1917` |
| Secondary text | `#57534E` |
| Muted text | `#78716C` |
| Border | `rgba(0,0,0,0.10)` |

### Accent presets

| Preset | Dark accent | Deep accent | Outgoing message gradient |
|---|---|---|---|
| Crimson (default) | `#881337` | `#4C0519` | `#9f1239 → #4c0519` |
| Sapphire | `#2C5EA8` | `#183663` | `#1E3E70 → #122647` |
| Amethyst | `#7A4BB8` | `#482973` | `#4B2C78 → #2D194A` |
| Emerald | `#1E825E` | `#104D37` | `#165941 → #0D3828` |

The light theme has separately tuned values for each preset in the canonical CSS. Always use the theme variables rather than copying the dark values into light-mode components.

### Semantic separation

- P2P brand accent: `--nova-accent`.
- Relay / transport amber: `--nova-relay-accent`, `--nova-relay-soft`, `--nova-relay-border`.
- Online and danger status: `--nova-status-online` and `--nova-status-danger`.
- Surface, text, border, focus, and bubble roles use their corresponding `--nova-*` semantic variables.

Do not use crimson as a substitute for relay state, and do not use color alone to communicate an important status.

## 5. Established component patterns

These patterns are present in the current CSS/component implementation; they are not invitations to restyle every screen independently.

- **Chat list rows:** `.nova-chat-list-row` uses a 72px minimum row height, 10px gap, 10px vertical / 12px horizontal padding, and 10px radius. The standard chat avatar is 44px.
- **Message bubbles:** the canonical chat-surface rule uses 14px corners with a 4px logical tail corner to distinguish incoming and outgoing messages.
- **Composer:** `src/components/chat/ChatComposer.tsx` owns the input and action row. The message textarea must retain a minimum 44px touch area and a persistent accessible name; its placeholder is not the only label.
- **Navigation and dialogs:** preserve the established mobile navigation structure, safe-area handling, focus visibility, modal focus management, and 44px-or-larger touch targets. Verify actual rendered dimensions when styles or font scaling change.

### Material hierarchy: glass controls, opaque content

- **Glass is reserved for persistent control/navigation layers** (for example, the bottom tab bar and a floating navigation/header control surface). Treat these as a distinct layer above the screen content, with a restrained translucent material, subtle edge/highlight, and a platform-appropriate blur.
- **Content surfaces remain opaque:** chat-list rows, folder/list items, message bubbles, cards, media tiles, and other information-bearing content must use solid semantic surface tokens. They must not inherit the navigation layer's translucency or backdrop blur.
- Do not apply `backdrop-filter` / `-webkit-backdrop-filter` to screen roots, scrolling containers, list wrappers, or content cards merely to create a global glass aesthetic. A glass control layer must not blur the list behind each row or make adjacent content bleed through.
- Keep the control layer visually separate from scrolling content and respect safe-area insets, stacking order, touch targets, and scroll reachability. Content must not be obscured by a fixed tab/navigation layer.
- **Android/WebView:** provide an opaque semantic fallback first; use a restrained blur only where supported and performant. Do not assume iOS material behavior or blur fidelity is available in Android WebView.
- **Review gate:** inspect dark and light themes, populated and empty lists, scrolling beneath fixed navigation, and narrow Android viewports. Verify computed backgrounds and backdrop-filter on both the control layer and representative content rows/cards. Expected result: glass only on controls; opaque content throughout.

Use semantic theme variables and existing component patterns before introducing a new bespoke style. Avoid wrapping simple related information into extra cards without a clear hierarchy benefit.

## 6. Required UX state coverage

A screen is a stateful system, not one polished screenshot. For each relevant screen or component, inspect the states its real behavior supports:

- Data: loading, first-run empty, filtered empty, populated, partial data, stale data, offline, permission denied, failed request, retry.
- Interaction: default, focus, pressed, selected, disabled, expanded/collapsed, in progress, completed.
- Forms: empty, editing, invalid, submitting, success, failure with preserved input.
- Content: long names, long messages, long translated strings, emoji, large counts, zero / one / many items, truncation and wrapping.
- Recovery: retry, undo, restore, reconnect, saved draft, and a clear next action after failure.

Do not invent a state or recovery action the implementation cannot provide. Record what is implemented, what is only specified, and what remains unknown separately.

## 7. Android-first accessibility and localization gates

Before considering a UI change complete:

1. Keep interactive targets at least 44px where practical; verify the clickable box, not only the visible icon.
2. Provide accessible names for icon-only controls and persistent labels for inputs. Do not rely on placeholder text or color alone.
3. Check keyboard focus order, visible focus, Escape/close behavior, and focus return for dialogs and menus.
4. Check reduced-motion behavior, TalkBack reading order, and meaningful labels for state changes.
5. Test narrow layouts and long content at representative widths: 320, 360, 390, and 412 CSS px; inspect tablet behavior separately.
6. Stress-test localization: long German/Russian strings, Japanese/CJK text, Arabic RTL, mixed-direction text, and emoji. Verify the app's supported locale set rather than assuming one language represents all.
7. Recheck at app/system text scales, including the established 85%, 100%, and 150% app text settings and combined Android system scaling where the screen supports it.

A design-file audit is not proof of runtime behavior. Use component tests for semantics and state logic, Android E2E for emulator-observed interactions/layout, and physical devices for behaviors the emulator cannot establish (especially radios, BLE, and nearby mesh communication).

## 8. Product-flow review method

Use this order for non-trivial UI work:

1. **User job:** state the user's goal and the screen's primary action.
2. **Flow:** inspect the entry, transitions, branches, exit, cancellation, and back navigation.
3. **States:** list the relevant success, empty, loading, offline, error, and recovery states before styling.
4. **Design system:** compare colors, typography, spacing, radius, surfaces, motion, and component behavior against this document and the source.
5. **Stress tests:** examine narrow viewports, long localized strings, RTL, large text, and large/partial data.
6. **Implementation:** make the smallest change that solves the evidenced problem; keep unrelated behavior untouched.
7. **Verification:** run targeted tests, CI, and Android E2E. Report the exact branch/commit and distinguish checks that passed from checks still running or skipped.
8. **User evidence:** after real usability sessions, record observed behavior separately from interpretation and hypotheses. Never invent participant findings, metrics, or quotes.

Figma Community methods that inform this workflow include Better Interface, Find Animation Opportunities, Superfuture Design Review, Usability Test Guide, Senior UI/UX Product Designer, Spacing Audit, Design System Documentation, UI State Expander, UX Flow Doctor, Accessibility Review, Content Stress Test, and Prototype to Production. Their Figma-specific operations are not assumed to run against the React/Tauri codebase; only their transferable review methods are applied here.

## 9. Non-regression boundaries

Visual and UX work must not silently alter:

- P2P identity or invite semantics.
- Encryption, key verification, cryptographic storage, or PIN/recovery behavior.
- Message delivery, acknowledgement, queues, retry semantics, or persistence.
- Relay routing or offline-mesh transport behavior.

Changes in those areas require their own scoped technical work and verification. Do not describe an offline-mesh capability as user-ready until direct authenticated transfer and physical-device testing prove it.

# Nova shared component API

This is a code-owned inventory of the shared UI primitives in `src/lib/ui/`. It records the implemented TypeScript API and observable interaction contract, not a speculative design proposal. The canonical visual tokens remain in `src/theme/velvet-monolith.css`; use those tokens rather than introducing per-screen values.

## Foundations

- Themes: `data-theme="dark"` and `data-theme="light"`.
- Accent presets: crimson (default), sapphire, amethyst and emerald. Theme and accent are independent.
- Radii: 4 / 8 / 10 / 12 / 14 px. Shared cards use `--nova-radius-xl` (14 px); compact buttons commonly use the 8 px radius token or `rounded-lg`.
- Product touch target: at least 44 × 44 px. A smaller icon glyph may sit inside the 44 px hit area.
- Focus: preserve a visible `:focus-visible` ring. Transitions should respect `prefers-reduced-motion` and remain inexpensive in Android WebView.

## Components

### `NovaButton`

**Purpose:** standard text/action button.

**API:** `variant` = `ghost | accent | accent-ghost | danger` (default `ghost`); `size` = `sm | md | lg` (default `md`); `badge`; `block`; `loading`; native button attributes and children.

**Behavior:** defaults to `type="button"`; `loading` disables repeat interaction, sets `aria-busy`, and hides the normal visible label while retaining it for screen readers. `sm` and `md` keep a 44 px minimum box; `lg` is 48 px. Focus ring and reduced-motion handling are built in.

### `NovaIconButton`

**Purpose:** compact icon-only or icon-plus-shortcut action.

**API:** required `label` and `icon`; `size` = `32 | 36 | 44` (default `36`); `variant` = `ghost | subtle | primary | danger`; `badge`; `active`; `loading`; `shortcut`; `showShortcut`.

**Behavior:** always exposes `aria-label` and `title` from `label`. The visual icon size may be 32/36/44 px, but the hit area has a 44 px minimum. Loading disables the control and exposes `aria-busy`; badge values of zero are hidden.

### `NovaInput`

**Purpose:** labelled single-line input with helper/error messaging.

**API:** native input attributes plus `label`, `error`, `helperText`, `placeholder` and `className`.

**Behavior:** creates an ID when one is not supplied, associates a visible label, sets `aria-invalid` on error, links helper/error content with `aria-describedby`, and announces errors through `role="alert"`. Field wrapper and input have a 44 px minimum height.

### `NovaToggle`

**Purpose:** full-row settings switch.

**API:** `label`, controlled `checked`, `onChange(checked)`, `size` = `sm | md | lg`, plus native button attributes.

**Behavior:** renders a button with `role="switch"` and `aria-checked`; uses `type="button"` by default. The row hit area is at least 44 px high and spans the available width. Keep the label descriptive and persistent.

### `NovaCard`

**Purpose:** non-interactive content container.

**API:** `variant` = `default | elevated | outline | accent`; `padding` = `none | sm | md | lg`; `hover`; native div attributes.

**Behavior:** uses the canonical 14 px `--nova-radius-xl` token. It does not add button semantics; interactive content inside it must retain its own semantic control and focus treatment.

### `NovaSelectableButton`

**Purpose:** selectable control for tabs, filters and option groups.

**API:** `selected`; `disabled`; `icon`; `label`; `accent` (default `true`); native button attributes and children.

**Behavior:** exposes `aria-pressed`, defaults to `type="button"`, and includes a visible focus ring. Selected states can use accent or neutral styling. The control has a 44 px minimum height; in horizontal lists, keep its width and text readable at narrow viewports.

### `NovaSearchField`

**Purpose:** controlled search input with optional clear and cancel actions.

**API:** required controlled `value` and `onChange(value)`; optional `placeholder`, `onFocus`, `onBlur`, `showCancel`, `cancelLabel`, `clearLabel`, `onCancel` and `autoFocus`.

**Behavior:** defaults are localized using `common.search`, `common.cancel` and `common.clear`; explicit caller labels take precedence. The input exposes a searchbox role and an accessible name; clear/cancel controls are native buttons with 48px and at least 44px targets. Clear resets the controlled value and returns focus to the input.

### `NovaTabBar`

**Purpose:** fixed bottom-level app navigation with icon-first tabs.

**API:** required `tabs` (`key`, `label`, `icon`, optional `badge`, `badgeMuted`, `disabled`), `activeTab` and `onTabChange(key)`; optional `fabSide` plus native div attributes.

**Behavior:** renders a horizontal `tablist` labelled by the localized `accessibility.primaryNavigation` key unless the caller supplies `aria-label`. Tabs expose accessible names, selected state and roving `tabIndex`. ArrowLeft/ArrowRight wrap; Home/End move to the first/last enabled tab and activate it. Disabled tabs are skipped. Tabs use a 48px height.

### `NovaSegmentedTabs`

**Purpose:** inline content or category tabs, with underline or pill styling.

**API:** required `tabs` (`key`, `label`, optional `count`, `disabled`), `activeTab` and `onTabChange(key)`; optional `variant` = `underline | pill` (default `underline`) and `fullWidth`.

**Behavior:** exposes `role="tablist"` and `role="tab"`, one Tab stop via roving `tabIndex`, and a visible focus ring. Each tab has an explicit accessible name; when a count is present it is announced with a separator (for example, “Files, 2”). ArrowLeft/ArrowRight wrap among enabled tabs; Home/End activate the first/last enabled tab. If the requested active tab is missing or disabled, the first enabled tab is selected. The indicator is hidden when no enabled tab exists.

### `NovaComposer`

**Purpose:** chat message composer with send, attachment, emoji, voice, reply and edit affordances.

**API:** required controlled `value`, `onChange(value)` and `onSend()`; optional `onAttach`, `onVoiceStart`, `onVoiceEnd`, `onEmojiClick`, `placeholder`, `disabled`, `maxLines` (default `5`), `showVoice` (default `true`), `replyTo`, `onCancelReply`, `editingMessage`, and `onCancelEdit`.

**Behavior:** Enter sends non-empty text unless an IME composition is active; Shift+Enter inserts a line break. Textarea height is capped at `44 × maxLines`. Attachment, emoji, send and reply/edit-cancel controls use 44 px hit areas. The forwarded ref exposes `focus()` and `blur()`.

**Localization:** action labels, reply/edit context, cancel actions and the default placeholder use the shared i18n keys. A caller-supplied `placeholder` still overrides the localized default.

### `NovaModal`

**Purpose:** centered modal dialog.

**API:** required `isOpen` and `onClose`; optional `title`; `showCloseButton` (default `true`); `closeOnOverlayClick` and `closeOnEscape` (both default `true`); `maxWidth` = `sm | md | lg | full` (default `md`).

**Behavior:** delegates overlay/focus behavior to `ModalOverlay`; close action uses the localized `accessibility.closeButton` label and a 44 px hit area. Max widths are 500 / 700 / 900 px / 95vw.

### `NovaBottomSheet`

**Purpose:** bottom-anchored mobile panel with drag-to-dismiss.

**API:** required `isOpen`, `onClose` and `children`; optional `title`, `subtitle`, `showHandle` (default `true`), `showCloseButton` (default `false`), `closeLabel`, `maxHeight` (default `85vh`), `snapPoints` and `defaultSnap`.

**Behavior:** renders a modal dialog in a portal, forwards its ref to the focus-trapped panel and supports Escape. `maxHeight` is applied as a runtime inline style (not a dynamically generated Tailwind class). The close action uses a localized fallback label and a 44 px hit area. Pointer drag-to-dismiss is limited to the visual handle, uses a 100 px downward threshold and resets safely on pointer cancellation; scrolling sheet content does not start a dismiss gesture.

**Known API gap:** `snapPoints` and `defaultSnap` are present in the public prop type but are not currently consumed by the implementation. Do not rely on snapping behavior until it is implemented and tested.

### `ScrollableRow`

**Purpose:** horizontally scrollable row for tabs, filters and compact option lists.

**API:** `children`, `className`, `gap` (default `"2"`; supported values are `0`, `0.5`, `1`, `1.5`, `2`, `2.5`, `3`, `3.5`, `4`, `5`, `6`, `8`) and `wheelScroll` (default `false`).

**Behavior:** uses horizontal overflow and hides the visual scrollbar. When `wheelScroll` is enabled, vertical/horizontal wheel input is mapped to horizontal scrolling only when content overflows. The row itself is not a tablist; callers must provide appropriate semantics and keyboard behavior for their children.

## Verification

- Unit and visual component tests live beside components and under `src/lib/ui/__visual__/`.
- Check both themes and all four accent presets.
- Check 320 / 360 / 390 / 412 dp widths, 130–150% text scale, RTL, keyboard/focus and reduced motion.
- Verify the actual Android WebView/emulator; DOM snapshots alone do not establish native touch, keyboard or TalkBack behavior.
- Record manual/assistive-technology checks separately from automated test results.

## Figma workflow

Use the connected Figma library for read-only inventory first, then pair component variants/properties with this code API. Run accessibility and design-code parity checks; classify discrepancies as design-owned, code-owned, intentional or requiring a decision. Never bulk-import Figma values over the code-owned canonical tokens without an explicit source-of-truth decision.
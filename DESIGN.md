# Nova / Mess&Anger design system

This is a code-owned reference for the current messenger UI. Values below are transcribed from the implementation; this file does not introduce new tokens or promise that every legacy screen has already migrated.

## Canonical source and load order

The visual source of truth is `src/theme/velvet-monolith.css`. Its opening comment identifies it as the single canonical visual spec.

The app loads styles in this order:

1. `src/index.css` (which imports `src/theme/tokens.css` and the accessibility stylesheet).
2. `src/styles/vow-design-system.css` (retained compatibility styling).
3. `src/theme/velvet-monolith.css` (canonical Nova palette, geometry, motion and aliases).

Use semantic `--nova-*` variables for new UI. The older `--*` and `--vow-*` names are compatibility surfaces, not a second design system. When changing a component, inspect selector specificity as well as import order: a later stylesheet does not automatically override every more-specific legacy selector.

## Theme model

Theme and accent are independent:

- Theme: `html[data-theme="dark"]` or `html[data-theme="light"]`.
- Accent preset: `data-preset="crimson"`, `"sapphire"`, `"amethyst"` or `"emerald"`.
- Crimson is the default preset.

### Core surfaces and text

| Semantic role | Dark — Smoked Obsidian | Light — Warm Ivory |
|---|---|---|
| Canvas | `#0c0a09` | `#fafaf9` |
| Surface | `#1c1917` | `#ffffff` |
| Elevated surface | `#292524` | `#f5f5f4` |
| Glass surface | `rgba(28, 25, 23, 0.92)` | `rgba(255, 255, 255, 0.88)` |
| Border | `rgba(255, 255, 255, 0.10)` | `rgba(0, 0, 0, 0.10)` |
| Primary text | `#F5F5F4` | `#1C1917` |
| Secondary text | `#D6D3D1` | `#57534E` |
| Muted text | `#A8A29E` | `#78716C` |

Use the semantic roles rather than repeating these literals in component styles.

### Accent presets

| Preset | Dark accent | Light accent |
|---|---|---|
| Crimson | `#881337` | `#881337` |
| Sapphire | `#2C5EA8` | `#234F91` |
| Amethyst | `#7A4BB8` | `#683CA3` |
| Emerald | `#1E825E` | `#176E4E` |

The theme also defines brighter accent text, deep accent tones, soft fills, focus rings and outgoing-message gradients. Use `--nova-accent`, `--nova-accent-bright`, `--nova-accent-deep`, `--nova-accent-soft` and the semantic aliases rather than hardcoding a preset.

### Separate semantic colours

Online and danger colours are status semantics, not brand accents. Relay/utility messaging deliberately keeps a warm amber identity (`--nova-relay-accent`: `#C7923E` in dark mode and `#966619` in light mode). Do not recolour relay status as the user's selected P2P accent.

## Typography

The canonical stacks are local system fonts:

- Sans: `-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif`.
- Monospace: `ui-monospace, "SFMono-Regular", Menlo, Consolas, "Roboto Mono", monospace`.

The canonical theme does not establish a global type-size scale. Preserve the screen's existing hierarchy and test long translated labels rather than inventing a new global scale.

## Geometry and touch

Canonical radius tokens:

| Token | Value |
|---|---:|
| `--nova-radius-xs` | 4px |
| `--nova-radius-sm` | 8px |
| `--nova-radius-md` | 10px |
| `--nova-radius-lg` | 12px |
| `--nova-radius-xl` | 14px |
| `--nova-radius-pill` | 9999px |

The baseline interaction target is `--nova-touch-min: 44px`. Components may be larger. Current examples include a 44px-minimum message composer control, 52px mobile primary-navigation buttons and 72px chat rows. These are component measurements, not extra global tokens.

The canonical theme does not define a replacement global spacing scale. Older spacing values remain in the imported legacy token file; do not treat them as a newly approved canonical scale without auditing their actual use.

## Safe areas

The theme exposes `--nova-safe-top`, `--nova-safe-bottom`, `--nova-safe-left` and `--nova-safe-right`, mapped to the platform safe-area environment values.

On Android, `html.native-safe-insets` sets those CSS variables to zero because the Tauri shell applies native WindowInsets. Avoid adding a second CSS inset on top of the native padding. Full-bleed backgrounds may extend behind system bars; interactive content must remain clear of them.

## Motion and reduced motion

Canonical durations:

| Token | Value |
|---|---:|
| `--nova-dur-press` | 120ms |
| `--nova-dur-fast` | 160ms |
| `--nova-dur-med` | 240ms |
| `--nova-dur-modal` | 280ms |

Canonical easing:

- Spring: `cubic-bezier(0.22, 1, 0.36, 1)`.
- Snappy: `cubic-bezier(0.2, 0.8, 0.2, 1)`.

Prefer opacity and transform for lightweight transitions in Android WebView. Respect `prefers-reduced-motion: reduce`; the theme includes targeted reduced-motion overrides for chat-list controls, profile tabs, composer transitions, modal motion and primary navigation. Do not assume that one rule currently disables every animation across the app.

## Component references

These are implementation examples, not a mandate to duplicate their markup:

- `src/components/ChatsMobileNavigation.tsx`: four primary destinations; the outer dock wrapper is pointer-transparent while the nav itself explicitly restores pointer events.
- `src/components/chat/ChatComposer.tsx`: the message input exposes an accessible name and a 44px minimum height.
- `src/theme/velvet-monolith.css`: chat rows use a 72px minimum height, 10px gap, 10px 12px padding and the canonical medium radius.
- `docs/design-system/component-api.md`: code-verified API, variants, states, accessibility contract and known gaps for shared Nova UI components.

## Change and review checklist

Before adding or changing a reusable UI pattern:

- Use the canonical semantic variables; avoid adding parallel palette or radius tokens.
- Check both themes and all four accent presets.
- Keep interactive targets at least 44px and preserve safe-area behaviour.
- Check 320, 360, 390 and 412dp layouts, plus long translated labels and large text.
- Verify the real Android WebView rendering; Figma or DOM inspection alone does not prove native touch, keyboard, TalkBack or runtime behaviour.
- Verify reduced-motion behaviour on the affected component.
- Keep relay amber semantics separate from the selected messenger accent.

Update this document in the same change that intentionally changes the canonical tokens. If a value is uncertain or only present in a legacy stylesheet, label it as legacy or leave it out.

## Figma Community skill workflow

Figma Community skills are review and authoring aids; they do not replace the code-owned source of truth above. The current canonical implementation remains `src/theme/velvet-monolith.css`, with this document and its tests describing the shipped contract. Do not bulk-import Figma values over the canonical tokens.

Use the following skills when a matching Figma file/library is connected:

- `design-system-inventory-figma`: make a read-only inventory of variables, modes, components and styles before proposing changes.
- `generate-component-doc-figma` and `component-properties-figma`: document component anatomy, variant/property APIs, interactive states, token bindings and accessibility notes.
- `analyze-component-set-figma`: map Figma variant axes to one code-side state machine (`:hover`, `:focus-visible`, `:active`, `:disabled`, `aria-*`) rather than duplicating components per state.
- `scan-code-accessibility-figma`: run a code-side accessibility scan against rendered HTML and map findings back to the paired design; treat it as a supplement to native Android touch, keyboard and TalkBack verification.
- `check-design-parity-figma`: compare each paired Figma component with its code implementation. Classify differences as intentional, code-owned, design-owned or requiring a decision; never silently choose a side.
- `audit-accessibility-figma` and `lint-design-figma`: audit focus/disabled/error states, labels, contrast, target size, non-colour status cues, reading order and responsive reflow. Apply the Android product target of at least 44×44px even where a lower WCAG minimum may technically pass.
- `apca-compliance-figma`: use APCA as an additional perceptual contrast signal, not as a replacement for the project's WCAG contrast checks.
- `export-tokens-figma`: inspect token exports as a diff/dry run first. Preserve semantic aliases, both themes, all four accent presets and the independent relay-amber semantic.
- `localeflow`: preserve stable localization keys, interpolation placeholders and locale coverage; never introduce English-only UI strings.

### Review sequence

1. Inventory the connected Figma library and confirm its file/library identity and modes. Re-discover node IDs every session rather than reusing stale IDs.
2. Document the component and its variants/states, then pair it with the existing React implementation.
3. Run design-system, accessibility and design-to-code parity reviews. Record manual checks separately from automated findings.
4. Apply only evidence-backed code-side changes that respect the canonical tokens and existing component API. Route ambiguous visual/API differences for a decision.
5. Verify the result in Android WebView at 320/360/390/412dp, large text, both themes, all accent presets, reduced motion and real touch/keyboard flows.

A Figma frame or screenshot is not proof of native Android behaviour. Emulator E2E, TalkBack/keyboard review and runtime checks remain independent release gates. Until a Figma file is connected and its ownership confirmed, use these skills as a checklist against the codebase; do not claim that a live Figma canvas was audited.


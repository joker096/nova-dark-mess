---
name: nova-mobile-ux
description: Project-specific mobile UX, visual-system, and interaction rules for Nova / Mess&Anger. Use when redesigning or implementing screens, components, navigation, chat, channels, Movie Catalog, profile, settings, accessibility, responsive layouts, or interaction logic in this repository.
---

# Nova Mobile UX — project skill

## Product and technical constraints

- Product: Nova / Mess&Anger, a privacy-first messenger with P2P chat, channels, stories, mesh status, and Movie Catalog.
- Runtime: React 19 + Vite + Tailwind CSS 4 inside Tauri 2 WebView. This is not a Capacitor/Ionic app and not a Jetpack Compose or SwiftUI UI.
- Keep the current stack. Do not introduce a UI framework, styling library, native UI rewrite, or new runtime dependency just for a redesign.
- Android is the priority for visual verification. iOS can remain skipped in the current phase.
- Do not touch P2P protocols, E2E cryptography, key lifecycle, queues, offline delivery, restore/backup semantics, relay/signaling, storage formats, or server APIs during visual work.
- Do not change Android IME handling, Tauri safe-area/inset plumbing, native Activity configuration, or system-bar behavior during a visual-only redesign. Treat the current native composer/IME E2E as a protected invariant.
- Preserve all working interactions, deep links, permissions, accessibility labels, automation test IDs, and state transitions unless the task explicitly asks to change them.
- Do not change main, Production, release signing, version codes, or publish/merge PRs without explicit approval. Keep the working PR Open + Draft.

## Visual direction: Obsidian-Crimson / Velvet Monolith

- Core surfaces: warm obsidian, graphite, raised charcoal, and warm ivory. Avoid cold blue surfaces and blue-grey borders.
- Accent: deep crimson / burgundy. Do not drift into pink, salmon, violet, or generic neon gradients.
- Amber is a restrained utility color for warnings, time-sensitive metadata, or secondary status; never a second primary brand.
- Dark theme is the primary treatment. Light theme is warm ivory/stone, not blue-white.
- Use a compact, deliberate geometry: 4/8/10/12/14 px radii for most controls and surfaces. Reserve full circles for avatars and icon affordances. Avoid oversized pills and floating-card overload.
- Prefer flat layered surfaces with subtle elevation and clearly differentiated hierarchy over blur-heavy glass. Reduce blur on Android WebView.
- Typography should use platform-native system fallbacks (Roboto / SF system / system-ui), stable text scale, and clear hierarchy. Do not download fonts without explicit reason.
- Crimson is for selected state and important actions; don't paint every icon, label, badge, or section with the accent.
- Use warm separators and spacing before adding decorative borders, gradients, labels, or motion.

## Interaction and product logic

- A control's label must predict its outcome. Use consistent action verbs across button, confirmation, toast, and resulting state.
- Every screen must have explicit loading, content, empty, offline, and error states where applicable. Empty/error states should explain the next useful action.
- Keep the primary action visually singular. Secondary and destructive actions must not compete with it.
- Destructive or irreversible changes require a clear consequence and deliberate confirmation. Don't add confirmation to safe reversible actions.
- Lists should preserve scroll position and selection when opening/closing detail views or returning from a modal.
- Search must have a clear action, accessible label, predictable clear/reset behavior, and sensible empty results. Filters must compose with search rather than silently replace it.
- Keep navigation destinations stable and easy to predict. On mobile, keep the four primary destinations (Chats, Channels, Movies, Profile) compact and persistent. Hide unread counters at zero; show positive counts and cap at 99+.
- Chat rows: readable name, message preview, time, delivery/read state when known, and unread count only when positive. Never invent presence or show “online” without real presence data.
- Chat composer: maintain draft, reply/attachment state, focus, and keyboard behavior. Do not modify its native IME/inset path in a style task.
- Movie Catalog: distinguish Popular from recent released titles; never label future releases as already released. Filter release rails by valid ISO date and current time. Region choice is per user and privacy-preserving; do not persist GPS coordinates or infer location from server IP.
- Settings should be grouped by user goal (appearance, privacy/security, notifications, storage/backup, language/accessibility, about), with current values visible and destructive actions isolated.
- Do not add English-only strings. Add/adjust translations in all maintained locales and keep locale budget checks green.

## Accessibility, responsive behavior, and motion

- Phone-first layout, tested at CSS widths 320, 360, 390, and 412 px; no horizontal overflow.
- Respect system text scaling (including 130–150%), reduced motion, keyboard focus, screen readers, and minimum touch targets.
- Prefer visible labels for primary navigation. Icon-only controls need localized accessible names and tooltips where useful.
- Use one coherent state model for selected tab, filters, unread badges, and modal/dialog open state. Avoid duplicate sources of truth and stale derived UI.
- Motion should explain state change. Avoid blanket entrance animations, parallax, or hover-only interactions on touch devices.

## Implementation and verification workflow

1. Read the screen, its tests, shared UI primitives, tokens, and related i18n strings before editing.
2. Identify whether a change is visual, behavioral, or both. Keep visual changes isolated from domain/security/network code.
3. Define or reuse semantic design tokens instead of scattering new literal colors, radii, or shadows.
4. Implement the smallest reusable component or token change that consistently improves the screen.
5. Add/update behavior tests for logic and visual/accessibility assertions for UI.
6. Run targeted unit tests, TypeScript, ESLint, i18n/locale budget, and Android E2E for changed flows.
7. Inspect actual Android screenshots in dark and light themes, not only DOM snapshots.
8. Report exact commit SHA, branch, PR state, tests, and any limitations. Never state success for a check that is still running.

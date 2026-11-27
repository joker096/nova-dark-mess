# Nova Dark Messenger — Visual Improvement Plan

## Executive Summary

The app has a solid dark-first design system with semantic CSS tokens, Tailwind v4, and a distinctive orange accent (#ff4e18). However, visual polish is uneven: some screens feel refined (Settings), others utilitarian (Chat, Chats list). This plan prioritizes high-impact, low-risk changes that elevate perceived quality without rewriting layout logic.

---

## 1. Design Token & Theme Hardening (Foundation)

### 1.1 Unify Token Sources
**Problem**: Two overlapping token systems — `src/index.css` (Nova tokens) and `src/theme/tokens.css` (legacy messenger tokens). Components mix both, causing inconsistencies in light mode.

**Fix**: 
- Deprecate `src/theme/tokens.css` (keep only for widget compat if needed)
- Migrate all components to `--nova-*` tokens from `index.css`
- Add missing semantic tokens: `--nova-surface-hover`, `--nova-surface-pressed`, `--nova-border-focus`

### 1.2 Light Theme Completeness Audit
**Current gaps**:
- Chat bubbles use hardcoded dark values in `chatTheme.ts` gradients
- Message media grid backgrounds don't adapt
- Avatar fallback colors
- Scrollbar thumbs in modals

**Fix**: 
- Define light-mode chat theme gradients in `index.css` (`[data-theme='light']`)
- Add `--nova-bubble-in`, `--nova-bubble-out`, `--nova-bubble-out-text` tokens for both themes
- Ensure all `bg-[#...]` utilities have `data-theme-preserve="dark"` or semantic token equivalents

### 1.3 Accent Color System
**Current**: 4 premium themes (default, sapphire, amethyst, emerald) defined in `chatTheme.ts` as Tailwind arbitrary values.

**Fix**: 
- Move theme gradients to CSS variables in `index.css`
- Add `--nova-chat-theme-{name}-from/to` for each theme + light variants
- This enables CSS-only theme switching and avoids `style={}` props

---

## 2. Chat Screen — Highest Visual Impact

### 2.1 Message Bubbles
| Issue | Fix | Effort |
|-------|-----|--------|
| Flat bubbles, no depth | Add subtle inner shadow + 1px highlight on top edge for outgoing | Low |
| No visual distinction for reply/forward context | Add left accent bar (3px) on quoted messages | Low |
| Timestamp alignment inconsistent | Unified meta row: `flex items-center gap-1 text-[11px] text-[var(--nova-text-muted)]` | Low |
| Deleted message placeholder abrupt | Keep current animation, add "This message was deleted" ghost text during collapse | Low |
| No grouping separator for same-sender consecutive messages | Add `--nova-bubble-group-gap: 2px` vs `--nova-bubble-gap: 8px`; collapse avatar/top-radius on grouped | Medium |

### 2.2 Media & Attachments
- **Image grid**: Add `aspect-square` + `object-cover` + hover zoom (scale 1.02)
- **Video**: Custom poster frame with play badge, not bare `<video>`
- **Voice notes**: Waveform visualization (canvas) instead of static bar — reuse `lib/audio/waveform.ts` if exists
- **Documents**: Icon by mime-type + size pill + download affordance

### 2.3 Chat Themes (Premium)
- Current gradients are solid → add subtle **mesh gradient** or **noise texture** (1px SVG pattern) for depth
- Theme picker in header: show live preview bubbles, not just color dots
- Sync theme to `localStorage` + broadcast to other tabs (already done)

### 2.4 Composer & Input
- **Focus state**: Current ring is generic → accent-colored ring matching `focus-visible` in `index.css`
- **Mic/attach buttons**: Add press scale (`.nova-pressable`) + haptic on mobile
- **Slash command menu**: Add icon column, group separators, keyboard hints

### 2.5 Header & Navigation
- **Search**: Inline results need better hierarchy — message preview + chat name + timestamp
- **Wallpaper picker**: Thumbnail grid with blur preview, not raw file input
- **Pinned messages carousel**: Card style with dismissal swipe

---

## 3. Chats List Screen

### 3.1 Chat Row Polish
| Current | Target |
|---------|--------|
| `space-y-2` rows | `space-y-1` + `divide-y divide-[var(--nova-border-subtle)]` for density option |
| Avatar: plain circle | Add online indicator ring (green dot, bottom-right, 8px with 2px canvas stroke) |
| Unread badge: basic pill | Badge with count → dot when >99, pulse animation on new message |
| Muted/archive icons: inline | Trailing icon column, consistent 20px width |
| Last message preview: truncates at 1 line | 2 lines on desktop, 1 on mobile; show attachment/type icon prefix |

### 3.2 Stories & Channels Bar
- **Stories**: Add gradient ring (accent → transparent) for unseen, gray for seen
- **Channels**: Distinct card style (rounded-xl, border, subtle bg) vs chat rows
- **Empty state**: Illustrated empty state with CTA ("Start a conversation")

### 3.3 Search & Filter
- Search chips: pill style with `bg-[var(--nova-overlay-medium)]`, accent border on active
- Filter bar: sticky, backdrop-blur, divider below

---

## 4. Settings Modal — Consistency & Delight

### 4.1 Tab Navigation
- Current: Custom `IconSegmented` — good, but add **keyboard shortcuts** (⌘1…⌘7) tooltip
- Active indicator: Keep accent bar, add subtle `bg-[var(--nova-accent-color)]/5` background

### 4.2 Section & Tile Primitives (`settingsPrimitives.tsx`)
- **SectionHeader**: Add optional `description` prop (muted text below label)
- **SettingsTile**: 
  - Standardize icon container: `w-9 h-9` rounded-xl, accent bg at 15% opacity
  - Trailing: switch/chevron/badge — unify sizing (20px icon, 24px touch target)
  - Add `hover:bg-[var(--nova-overlay-medium)]` + `active:scale-[0.99]` (already in `index.css`)
- **Danger tiles**: Red accent icon bg, red label — consistent

### 4.3 Specific Tabs
| Tab | Improvements |
|-----|--------------|
| **General** | Language picker: flag + native name + English name; Theme: radio cards with preview swatches |
| **Notifications** | Sound picker: play inline preview; Per-chat exceptions: searchable list with level badge |
| **Privacy** | Tor status: animated connecting/success/error states; Block list: avatar + name + unblock action |
| **Data** | Storage breakdown: visual chart (simple bars); Export: progress modal with steps |
| **Advanced** | Debug: collapsible sections; Logs: monospace, copy button, level filter |
| **About** | Version card: copy fingerprint, check update button with spinner |

### 4.4 Modal Chrome
- Backdrop: `bg-black/60 backdrop-blur-sm` (already)
- Container: `rounded-2xl` + `shadow-2xl` + `border border-[var(--nova-border-subtle)]`
- Close button: top-right, 36px hit area, hover `bg-[var(--nova-overlay-medium)]`

---

## 5. Avatar & Identity System

### 5.1 Avatar Component (create shared `Avatar.tsx`)
- Sizes: `xs(24) sm(32) md(40) lg(56) xl(80) 2xl(120)`
- **Fallback**: Generated gradient from fingerprint hash (deterministic, not random)
- **Status badge**: Online/offline ring, configurable position
- **Border**: `border-[var(--nova-border-subtle)]` for separation on similar backgrounds
- **Loading**: Skeleton pulse while image loads

### 5.2 Profile Screens
- Large avatar with edit affordance (camera badge on hover)
- Cover/banner image (optional) behind avatar
- QR code card: branded, shareable, dark/light aware

---

## 6. Micro-Interactions & Motion

### 6.1 Standardized Transitions (in `index.css`)
```css
:root {
  --nova-ease-out: cubic-bezier(0.22, 0.8, 0.24, 1);
  --nova-ease-spring: cubic-bezier(0.34, 1.56, 0.64, 1);
  --nova-duration-fast: 120ms;
  --nova-duration-base: 200ms;
  --nova-duration-slow: 300ms;
}
```

### 6.2 Apply Consistently
| Element | Transition |
|---------|------------|
| Buttons, tiles, rows | `scale 150ms var(--nova-ease-out), background-color 150ms ease` |
| Modals, sheets | `opacity 200ms ease, transform 200ms var(--nova-ease-out)` (slide up) |
| Tabs, segmented controls | `color 150ms ease, background-color 150ms ease` |
| Toasts, banners | `slide-in-from-bottom 200ms var(--nova-ease-out)` |
| List reorder | `transform 200ms var(--nova-ease-out)` (FLIP) |

### 6.3 Haptic Feedback (mobile)
- Light: tab switch, toggle, button press
- Medium: delete, send, pull-to-refresh
- Heavy: error, destructive confirm
- Use existing `lib/ui/haptics.ts`

---

## 7. Empty, Loading & Error States

### 7.1 Empty States (create `EmptyState.tsx`)
- **Illustration**: Simple SVG (inbox, search, contact, etc.)
- **Title + description**: Clear, actionable
- **Primary CTA**: Button or link
- **Variants**: `default`, `search`, `no-results`, `no-connection`

### 7.2 Loading States
- **Skeleton screens**: Match final layout structure (not generic bars)
- **Message list**: Shimmer on avatar + 2-3 lines of varying width
- **Settings**: Section-by-section reveal (staggered 50ms)
- **Images**: Blur-up (low-res → high-res) using `loading="lazy"`

### 7.3 Error States
- **Inline**: Red accent, icon, dismissible, retry action
- **Full-screen**: Illustration + "Something went wrong" + retry + support link
- **Network banner**: Top sticky, auto-dismiss on reconnect

---

## 8. Accessibility Polish

### 8.1 Focus Management
- All modals: `useFocusTrap` (already) + initial focus on first interactive
- Skip links: "Skip to main content" at top of app
- Focus visible: 2px accent ring + 2px offset (already in `index.css`)

### 8.2 Color Contrast
- Audit all `--nova-*` tokens against WCAG AA (4.5:1 text, 3:1 UI)
- Light theme: Ensure `--nova-text-secondary` ≥ 4.5:1 on `--nova-surface`
- Dark theme: `--nova-text-muted` ≥ 3:1 on `--nova-surface`

### 8.3 Reduced Motion
- `@media (prefers-reduced-motion: reduce)` already disables animations
- Ensure no critical info conveyed by motion alone

### 8.4 Screen Readers
- Message list: `role="log" aria-live="polite"`
- New message announcement: `aria-live="assertive"` for own messages
- Reaction picker: `role="dialog" aria-label="Reactions"`

---

## 9. Widget Chat (`packages/widget/chat.css`)

### 9.1 Visual Parity with Main App
- Use same token system (import `index.css` or share tokens via build)
- Match border radius, shadows, accent color
- Dark mode: match `--nova-canvas`, `--nova-surface`, `--nova-border-color`

### 9.2 Specific Fixes
- Header: backdrop-blur, border-bottom
- Messages: same bubble radii, tail radius, grouping
- Composer: same input styling, focus ring, send button
- Handoff: branded illustration, not plain text

---

## 10. Implementation Phasing

### Phase 1: Foundation (Week 1-2)
1. [ ] Unify token systems → single source in `index.css`
2. [ ] Complete light theme tokens (chat bubbles, media, scrollbars)
3. [ ] Add missing semantic tokens (hover, pressed, focus states)
4. [ ] Move chat theme gradients to CSS variables

### Phase 2: Chat Screen (Week 2-3)
1. [ ] Message bubble polish (depth, grouping, meta row)
2. [ ] Media grid + voice waveform + document cards
3. [ ] Theme picker with live preview
4. [ ] Composer focus/press states
5. [ ] Header search + wallpaper picker

### Phase 3: Chats List (Week 3-4)
1. [ ] Chat row density option + dividers
2. [ ] Online indicator, unread badge pulse
3. [ ] Stories ring, channel card style
4. [ ] Empty states, search chips

### Phase 4: Settings & Shared Primitives (Week 4)
1. [ ] `SettingsTile` / `SettingsSection` refinement
2. [ ] Tab keyboard shortcuts
3. [ ] Per-tab improvements (sounds, Tor status, storage chart)
4. [ ] Shared `Avatar` component rollout

### Phase 5: Motion & Accessibility (Week 5)
1. [ ] Standardized transition tokens + apply globally
2. [ ] Haptic integration
3. [ ] Skeleton screens for all async loads
4. [ ] Contrast audit + fixes
5. [ ] Focus management audit

### Phase 6: Widget & Polish (Week 5-6)
1. [ ] Widget visual parity
2. [ ] Cross-screen consistency audit
3. [ ] Performance: ensure 60fps animations, no layout shift
4. [ ] Documentation: design token reference, component usage

---

## 11. Success Metrics

| Metric | Target |
|--------|--------|
| Visual regression tests passing | 100% |
| Light theme contrast (WCAG AA) | All tokens pass |
| Animation frame rate (mobile) | ≥ 55 fps |
| Settings task completion (user test) | < 30s per common task |
| Chat density toggle adoption | > 20% of active users |
| Theme picker engagement | > 15% of premium users |

---

## 12. Risk Mitigation

- **Token migration**: Run codemod to replace `var(--color-*)` → `var(--nova-*)`; snapshot test all screens
- **Chat theme CSS variables**: Feature flag behind `VITE_NEW_CHAT_THEMES=1` for gradual rollout
- **Avatar component**: Export from `lib/ui`, import incrementally; keep old `Avatar.tsx` as alias during transition
- **Motion**: All new transitions behind `@media (prefers-reduced-motion: no-preference)`

---

## Appendix: File Map for Key Changes

```
src/
├── index.css                    # ← Main token source (extend)
├── theme/tokens.css             # ← Deprecate / migrate
├── lib/ui/
│   ├── appearance.ts            # ← Add CSS var helpers
│   ├── Avatar.tsx               # ← NEW shared component
│   ├── EmptyState.tsx           # ← NEW
│   ├── Skeleton.tsx             # ← NEW
│   └── haptics.ts               # ← Extend
├── components/
│   ├── chat/
│   │   ├── ChatMessage.tsx      # ← Bubble polish, grouping
│   │   ├── ChatMediaGrid.tsx    # ← NEW
│   │   ├── VoiceWaveform.tsx    # ← NEW
│   │   ├── ChatThemePicker.tsx  # ← Live preview
│   │   └── chatTheme.ts         # ← Move gradients to CSS
│   ├── ChatsScreen.tsx          # ← Row density, online indicator
│   ├── SettingsModalTabbed.tsx  # ← Tab shortcuts, tile polish
│   ├── settings/
│   │   ├── settingsPrimitives.tsx # ← Tile/Section refinement
│   │   └── tabs/*.tsx           # ← Per-tab improvements
│   └── DesignTokensModal.tsx    # ← Update to show new tokens
packages/widget/
├── chat.css                     # ← Token parity
└── src/                         # ← Use shared tokens
```

---

*Generated from codebase analysis — November 2026*
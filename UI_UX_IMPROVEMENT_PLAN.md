# UI/UX Improvement Plan - nova-dark-messenger

## Executive Summary
Comprehensive plan to standardize all interactive elements, animations, and visual feedback across the app. Based on audit findings and Telegram/Material design benchmarks.

---

## Phase 1: Button System Unification (P0 - Critical) ✅ COMPLETE

### 1.1 Button Variants & Tokens
| Variant | Use Case | Colors | States |
|---------|----------|--------|--------|
| **Primary** | Main actions (Send, Save) | Accent bg, white text | hover: brightness-110, active: scale-95 |
| **Secondary** | Secondary actions | Surface bg, border, text-primary | hover: surface-hover, active: scale-95 |
| **Ghost** | Tertiary/inline actions | Transparent, text-secondary | hover: overlay-medium, active: scale-95 |
| **Destructive** | Delete, remove | Red-500 bg, white text | hover: brightness-110, active: scale-95 |
| **Icon-only** | Toolbar, headers | Same variants, 44×44 min | Same state transitions |

### 1.2 Touch Targets (ALL buttons)
- **Minimum**: 44×44px (h-11/w-11)
- **Comfortable**: 48×48px (h-12/w-12) for primary
- **Dense**: 40×40px (h-10/w-10) ONLY for inline text buttons

### 1.3 Migration Checklist
- [x] Replace all inline button styles with `NovaButton` / `NovaIconButton`
- [x] Audit: `src/components/**/*.tsx` for `className="...rounded-full...hover:bg..."` patterns
- [x] Add `data-testid` for E2E verification

---

## Phase 2: Interaction Feedback System (P0 - Critical) ✅ COMPLETE

### 2.1 Haptic/Tactile Feedback
```typescript
// src/lib/ui/haptics.ts - Use consistently
export const haptic = {
  light: () => navigator.vibrate?.(10),      // Tap, toggle
  medium: () => navigator.vibrate?.(20),     // Button press, lock
  heavy: () => navigator.vibrate?.(50),      // Error, delete, cancel
  success: () => navigator.vibrate?.([10, 50, 10]), // Sent, saved
  warning: () => navigator.vibrate?.([30, 30, 30]), // Warning
};
```

### 2.2 Visual Feedback Tokens
| Interaction | Duration | Easing | Scale | Shadow |
|-------------|----------|--------|-------|--------|
| Press | 75ms | ease-out | 0.95 | shadow-sm |
| Release | 100ms | ease-out | 1.0 | shadow-md |
| Hover | 150ms | ease-out | 1.0 | shadow-md |
| Focus-visible | 0ms | - | 1.0 | ring-2 ring-accent |
| Loading | 200ms | - | 1.0 | spinner |
| Success | 300ms | spring | 1.05→1.0 | green glow |

### 2.3 Loading States
- **Button**: Spinner replaces text, disabled
- **Icon button**: Spinner in center, 20px
- **Full screen**: Skeleton + subtle pulse
- **Inline**: Shimmer on text/image placeholders

---

## Phase 3: Animation System (P1 - High) ✅ COMPLETE

### 3.1 Motion Tokens
```css
/* src/index.css - Add to design tokens */
:root {
  --motion-fast: 100ms;
  --motion-base: 200ms;
  --motion-slow: 300ms;
  --motion-enter: 250ms;
  --motion-exit: 200ms;
  
  --ease-standard: cubic-bezier(0.4, 0, 0.2, 1);
  --ease-emphasized: cubic-bezier(0.2, 0, 0, 1);
  --ease-decelerate: cubic-bezier(0, 0, 0.2, 1);
  --ease-spring: cubic-bezier(0.34, 1.56, 0.64, 1);
}
```

### 3.2 Component Animations
| Component | Enter | Exit | Update |
|-----------|-------|------|--------|
| Modal/Sheet | zoom-in-95 + fade (250ms) | zoom-out-95 + fade (200ms) | - |
| Toast | slide-up + fade (300ms) | slide-down + fade (200ms) | - |
| Dropdown | fade + scale-95 (150ms) | fade + scale-95 (100ms) | - |
| Tab switch | cross-fade (150ms) | - | cross-fade |
| List add/remove | slide + fade (300ms) | slide + fade (200ms) | - |
| Skeleton → Content | cross-fade (300ms) | - | - |

### 3.3 Reduced Motion
- Respect `prefers-reduced-motion`
- All animations → 0ms or instant
- Keep functional transitions (focus, hover)

---

## Phase 4: Input & Form Fields (P1 - High) ✅ COMPLETE

### 4.1 Field Tokens
```css
--field-height-sm: 40px (h-10);
--field-height-md: 44px (h-11);
--field-height-lg: 48px (h-12);
--field-radius: 12px (rounded-xl);
--field-border: 1px solid var(--nova-border);
--field-border-focus: 2px solid var(--nova-accent-color);
--field-bg: var(--nova-surface-raised);
--field-bg-focus: var(--nova-surface);
```

### 4.2 States
| State | Border | Background | Text | Placeholder |
|-------|--------|------------|------|-------------|
| Default | border | surface-raised | text-primary | text-secondary |
| Hover | border-strong | surface-raised | text-primary | text-secondary |
| Focus | accent-color | surface | text-primary | transparent |
| Error | red-500 | red-50 | red-100 | red-200 |
| Disabled | border-muted | surface-muted | text-muted | text-muted |

### 4.3 Search Field Specifics
- Compact: `h-9` (36px), `rounded-xl`, `px-2.5`
- Standard: `h-10` (40px), `rounded-xl`, `px-3`
- Clear button: 28×28px, appears on value
- Cancel button: text, `ml-1`, `px-2`

---

## Phase 5: Reaction System Polish (P1 - High) ✅ COMPLETE

### 5.1 Reaction Picker (Already Good)
- [x] Add spring animation on emoji press
- [x] Haptic on add/remove
- [x] Tooltip on long-press (desktop) — emoji buttons expose `title`/`aria-label` in the quick bar and full picker

### 5.2 Inline Reactions (NovaReactionPill)
- [x] Press animation: scale-95 → scale-105 → scale-100 (150ms)
- [x] Count animate: number tween
- [x] Burst particles on first reaction (`ReactionBurst`, CSS `nova-reaction-burst`)

### 5.3 Quick Reactions (Long-press message)
- [x] Quick reaction bar appears at the touch point (long-press or double-tap)
- [x] 8 quick emojis + “More” for the full picker
- [x] Slide to select, release to confirm

---

## Phase 6: Voice/Video Recording UX (P1 - High) ✅ COMPLETE (Voice), IN PROGRESS (Video)

### 6.1 Voice Recording (✅ Complete)
- [x] Portal overlay (no layout shift)
- [x] Telegram button layout: Cancel | Play/Pause | Send
- [x] Haptic on lock/cancel thresholds
- [x] Waveform: smoother bars, 60fps
- [x] Playback speed: 1x, 1.5x, 2x (AudioWaveformPlayer)
- [x] Scrub gesture on waveform (click to seek)

### 6.2 Video Recording (Future Enhancement)
- [x] Same layout as voice (portal overlay)
- [x] Preview with trim handles (`trimVideoBlob`, `useRecordingPortal`)
- [x] Switch camera during recording (`useCameraControls`)
- [x] Torch toggle (adaptive, shown when the track exposes `torch`)

---

## Phase 7: Navigation & Transitions (P2 - Medium) ✅ COMPLETE

### 7.1 Tab Bar
- [x] Active tab: accent color, subtle indicator
- [x] Press: ripple from touch point
- [x] Swipe between tabs (horizontal)

### 7.2 Screen Transitions
- [x] Push: slide from right (iOS) / fade (Android) - ModalOverlay has fade-in
- [x] Modal: zoom + fade - NovaModal uses zoom-in-95 + fade
- [x] Sheet: slide up from bottom (`NovaBottomSheet`)
- [x] Back gesture: edge swipe (`useEdgeSwipe`, ChatScreen edge gesture)

### 7.3 Deep Links
- [x] Instant navigation (no loading spinner for cached) — deep links route straight to local state
- [x] Skeleton while loading (`ScreenSkeleton` used by lazy screens)
- [x] Restore scroll position (per-chat scroll memory in sessionStorage)

---

## Phase 8: Accessibility & Polish (P2 - Medium) ✅ COMPLETE

### 8.1 Focus Management
- [x] Visible focus ring on ALL interactive elements (a11y.css focus-visible)
- [x] Focus trap in modals/sheets (FocusTrap component)
- [x] Restore focus on close (useFocusRestore hook)
- [x] Skip links for main content (useSkipLink, SkipLink component)

### 8.2 Screen Readers
- [x] Live regions for toasts, errors (LiveRegion, announce)
- [x] ARIA labels on icon buttons (NovaIconButton, NovaButton)
- [x] Descriptions for complex widgets (ARIA props helpers)

### 8.3 Visual Polish
- [x] Consistent 4px/8px spacing grid
- [x] Subtle gradients on accent surfaces
- [x] Glassmorphism on overlays (backdrop-blur)
- [x] Dark mode: proper contrast ratios (a11y.css dark mode)

---

## Phase 9: Performance (P2 - Medium) ✅ COMPLETE

### 9.1 Bundle Optimization
- [x] Lazy load all heavy components (✅ Done)
- [x] Code-split by route (✅ Vite automatic)
- [x] Tree-shake unused icons (✅ Vite/Rolldown)

### 9.2 Render Optimization
- [x] `useMemo`/`useCallback` for expensive children
- [x] Virtualize ALL lists (✅ VirtualizedList)
- [x] `React.memo` for pure presentational components

### 9.3 Animation Performance
- [x] Transform/opacity only (no layout triggers)
- [x] `will-change` on animated elements
- [x] GPU layers for modals/sheets (via `will-change-transform will-change-opacity`)

### Bundle Analysis (Production)
| Chunk | Size (raw) | Size (gzip) |
|-------|-----------|-------------|
| screen-chat | 243 KB | 57 KB |
| react-vendor | 203 KB | 63 KB |
| CSS (src) | 244 KB | 34 KB |
| screen-channel | 265 KB | 58 KB |
| screen-meshmap | 158 KB | 46 KB |
| **Total initial (estimated)** | | **~200 KB** ✅ Target met |

---

## Implementation Order

| Week | Focus | Deliverables |
|------|-------|--------------|
| 1 | Buttons + Touch Targets | NovaButton migration, 44px minimum ✅ |
| 2 | Interaction Feedback | Haptics, loading states, press animations ✅ |
| 3 | Input Fields | NovaSearchField, ChatTextInput, forms ✅ |
| 4 | Animations | Motion tokens, component transitions ✅ |
| 5 | Reactions | Picker polish, inline pills, quick reactions ✅ |
| 6 | Voice/Video | Waveform 60fps, trim, speed ✅ (voice) |
| 7 | Navigation | Tab bar, screen transitions, gestures |
| 8 | Accessibility | Focus, ARIA, reduced motion |
| 9 | Performance | Bundle, render, animation perf |

---

## Testing Checklist

### E2E Tests to Add
- [x] All button variants render 44×44 minimum (`NovaButton.test.tsx`)
- [x] Haptic fires on press (mock navigator.vibrate) (`NovaButton`, `NovaReactionPill` tests)
- [x] Focus visible on Tab navigation (`e2e/accessibility.spec.ts`)
- [x] Reduced motion disables animations (`e2e/accessibility.spec.ts`)
- [x] Voice recording: lock/cancel haptics (`VoiceMemoInput.visual.test.tsx`)
- [x] Reaction picker: add/remove animations (`NovaReaction.test.tsx` burst + selection)
- [x] Modal/sheet: focus trap, restore focus (`NovaModal.test.tsx`, `e2e/accessibility.spec.ts`)
- [x] Search field: clear button, cancel button (`NovaSearchField.test.tsx`)

### Visual Regression
- [x] Button states (default, hover, active, focus, disabled, loading)
- [x] Input states (default, hover, focus, error, disabled)
- [x] Modal/sheet enter/exit
- [x] Toast enter (auto-dismiss, stacking, undo in `NovaToast.test.tsx`; removal is instant)
- [x] Reaction picker open/close (`NovaReaction.test.tsx` behavior; no pixel snapshot)

---

## Success Metrics

| Metric | Target |
|--------|--------|
| Touch target compliance | 100% ≥44px |
| Focus visibility | 100% interactive elements |
| Animation frame rate | 60fps (no jank) |
| Bundle size (gzipped) | <200KB initial |
| First Contentful Paint | <1.5s |
| Interaction to Next Paint | <200ms |
| Accessibility score (axe) | 0 violations |

---

## Notes

- **Reference**: Telegram (mobile), Material Design 3, iOS HIG
- **Tokens**: All values in `src/index.css` CSS custom properties
- **Components**: Single source in `src/lib/ui/`
- **Tests**: Playwright E2E + Vitest unit + Visual snapshots
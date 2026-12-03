# Comprehensive UI Audit Report - nova-dark-messenger

## Executive Summary
The codebase has a well-designed design system (Typography, NovaButton, NovaIconButton, NovaAvatar) but suffers from:
1. **Inconsistent usage** - Hardcoded values instead of design tokens
2. **Component duplication** - Two Avatar components, inconsistent button patterns
3. **Mobile responsiveness issues** - Fixed pixel sizes don't scale with user font-size setting

---

## 1. Typography System Audit

### Design Tokens (src/index.css:1321-1437)
| Token | Size | Weight | Usage |
|-------|------|--------|-------|
| `nova-display-xl` | clamp(2.25rem, 5vw+1rem, 3.5rem) | 800 | Hero |
| `nova-display-lg` | clamp(1.75rem, 4vw+0.5rem, 2.5rem) | 700 | Page title |
| `nova-display-md` | clamp(1.5rem, 3vw+0.5rem, 2rem) | 700 | Section title |
| `nova-heading-1` | clamp(1.5rem, 2.5vw+0.75rem, 2rem) | 700 | H1 |
| `nova-heading-2` | clamp(1.25rem, 2vw+0.5rem, 1.5rem) | 600 | H2 |
| `nova-heading-3` | clamp(1.125rem, 1.5vw+0.5rem, 1.25rem) | 600 | H3 |
| `nova-heading-4` | clamp(1rem, 1vw+0.5rem, 1.125rem) | 600 | H4 |
| `nova-title-lg` | 1.125rem (18px) | 600 | Card title large |
| `nova-title-md` | 1rem (16px) | 600 | Card title |
| `nova-title-sm` | 0.875rem (14px) | 600 | Card title small |
| `nova-subtitle` | 1rem (16px) | 400 | Secondary text |
| `nova-body-lg` | 1.125rem (18px) | 400 | Body large |
| `nova-body-md` | 1rem (16px) | 400 | Body default |
| `nova-body-sm` | 0.875rem (14px) | 400 | Body small |
| `nova-caption` | 0.75rem (12px) | 400 | Timestamps, hints |
| `nova-label` | 0.75rem (12px) | 500 | Form labels |
| `nova-overline` | 0.6875rem (11px) | 600 | Category labels |

### Problem: Hardcoded `text-[0.6875rem]` (11px) used 100+ times
**Should use:** `Typography.Overline` or `Typography.Caption` depending on context
- Found in: ChatScreen, ChatComposer, ChannelScreen, BottomNav, AnonymousMessengerScreen, AIAssistant, etc.

### Problem: Hardcoded `text-[12px]` in NovaActionTile
**Should use:** `Typography.Caption` or `Typography.Body.size="sm"`

---

## 2. Icon Size Audit

### Design Token: NovaIconButton sizes
| Size | Container | Icon |
|------|-----------|------|
| 32 | w-9 h-9 (36px) | w-4 h-4 (16px) |
| 36 | w-10 h-10 (40px) | w-5 h-5 (20px) |
| 44 | w-11 h-11 (44px) | w-5 h-5 (20px) |

### Problem: Hardcoded icon sizes throughout codebase
| Size | Count | Locations |
|------|-------|-----------|
| 18px | 20+ | BottomNav, ChatHeader, ChannelScreen |
| 19px | 10+ | ChatHeader (Phone, Video, Search, Pin, Bell) |
| 20px | 5+ | NovaMenu, settingsPrimitives |
| 22px | 1 | BottomNav active tab |
| 24px | 1 | AnonymousMessengerScreen |

**Should use:** `NovaIconButton` with proper size prop, or standardized icon wrapper classes

---

## 3. Component Duplication

### Avatar Components (2 implementations)
| Component | Location | Features | Used In |
|-----------|----------|----------|---------|
| `Avatar` | src/lib/ui/Avatar.tsx | Groups, channels, status, loading, Ukraine trident | ChatScreen, ChatsScreen, ChannelScreen, ChatHeader, MessageBubble, ContactsScreen, PostCommentsSheet, ThreadSidebar, ChannelListPanel, ChannelSwitcherModal, RewardsScreen |
| `NovaAvatar` | src/lib/ui/NovaAvatar.tsx | Simple, status, initials | NovaReactionChips, NovaAvatar.test.tsx, ui.snapshot.test.tsx |

**Action:** Consolidate to single `Avatar` component (more feature-complete)

### Button Patterns
- `NovaButton` - unified ✓
- `NovaIconButton` - unified ✓
- Inline button patterns in ChatComposer, ChatScreen, ChannelScreen - should use primitives

---

## 4. Button/Interactive Element Sizing

### Current Inconsistencies
| Pattern | Size | Should Be |
|---------|------|-----------|
| `min-h-[44px]` | 44px | Standard touch target ✓ |
| `min-h-[40px]` | 40px | Too small for touch |
| `min-h-[32px]` | 32px | Too small for touch |
| `min-h-[36px]` | 36px | Too small for touch |
| `h-8` (32px) | 32px | Use `min-h-[44px]` |
| `h-9` (36px) | 36px | Use `min-h-[44px]` |
| `h-10` (40px) | 40px | Use `min-h-[44px]` |
| `h-11` (44px) | 44px | ✓ Standard |

### BottomNav Issues
- Tab height: `h-[58px]` (fixed)
- Icon: `w-[22px] h-[22px]` (should use NovaIconButton size system)
- Badge: `min-w-[1.125rem] h-[1.125rem]` (18px) - hardcoded

---

## 5. Mobile Responsiveness Issues

### Font Size Setting Not Respected
The user font-size setting (small:14px, medium:16px, large:18px) sets `document.documentElement.style.fontSize`. All `rem` units scale correctly, BUT:
- Hardcoded `text-[12px]`, `text-[0.6875rem]` don't scale
- Fixed pixel icon sizes don't scale
- Fixed pixel spacing doesn't scale

### Viewport Issues
- `min-h-[360px]` on contacts panel (AnonymousMessengerScreen:2372)
- `max-w-[840px]` repeated 10+ times in ChannelScreen
- `max-w-[240px]` AudioWaveformPlayer
- `max-w-[260px]` ChatHeader truncation

---

## 6. Priority Fixes

### P0 - Critical (Breaks mobile UX)
1. Replace all `text-[0.6875rem]` with `Typography.Caption` or `Typography.Overline`
2. Replace all hardcoded icon sizes with `NovaIconButton` or standardized sizes
3. Consolidate `Avatar` and `NovaAvatar` → single `Avatar`
4. Ensure all interactive elements meet 44px minimum touch target

### P1 - High (Inconsistent UX)
1. Replace inline button patterns with `NovaButton`/`NovaIconButton`
2. Standardize badge sizes using `NovaBadge`
3. Remove fixed pixel `max-w` constraints, use responsive containers

### P2 - Medium (Code quality)
1. Create unified spacing tokens
2. Add responsive icon size utilities
3. Document component usage guidelines

---

## 7. Files Needing Immediate Attention

### High Impact (used everywhere)
- `src/components/ChatScreen.tsx` - 50+ hardcoded text/icon sizes
- `src/components/ChatComposer.tsx` - 30+ hardcoded sizes
- `src/components/ChannelScreen.tsx` - 50+ hardcoded sizes
- `src/components/ChatHeader.tsx` - 15+ hardcoded icon sizes
- `src/components/BottomNav.tsx` - Hardcoded tab/icon/badge sizes
- `src/components/AnonymousMessengerScreen.tsx` - Hardcoded sizes

### Medium Impact
- `src/components/AIAssistant.tsx`
- `src/components/AudioWaveformPlayer.tsx`
- `src/components/ChannelListPanel.tsx`
- `src/lib/ui/NovaActionTile.tsx`
- `src/lib/ui/settingsPrimitives.tsx`

### Component Library (src/lib/ui/)
- `NovaAvatar.tsx` - Deprecate in favor of `Avatar.tsx`
- `NovaButton.tsx` - Add missing size variants
- `NovaIconButton.tsx` - Add 28px size for dense UIs
- `NovaBadge.tsx` - Ensure all badge sizes use design tokens

---

## 8. Metrics

| Metric | Current | Target |
|--------|---------|--------|
| Hardcoded `text-[0.6875rem]` | 100+ | 0 |
| Hardcoded icon sizes (18-24px) | 50+ | 0 |
| Duplicate components | 2 (Avatar) | 1 |
| Non-44px touch targets | 20+ | 0 |
| Fixed pixel max-width | 15+ | Responsive |

---

## 9. Next Steps

1. **Run full test suite** to establish baseline
2. **Fix Avatar consolidation** - migrate all to `Avatar.tsx`
3. **Create codemod/script** to replace `text-[0.6875rem]` → `Typography.Caption`
4. **Replace hardcoded icons** with `NovaIconButton` or size utilities
5. **Audit all screens** for 44px touch targets
6. **Update responsive tests** to verify fixes
7. **Document** component usage patterns
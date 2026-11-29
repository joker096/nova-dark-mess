# Nova Dark Messenger — UI Component Library

Complete reference for all reusable UI primitives in `src/lib/ui/`.

---

## Table of Contents

1. [Typography](#typography) — Text styling system
2. [Buttons](#buttons) — Interactive elements
3. [Inputs & Forms](#inputs--forms) — Form controls
4. [Modals & Overlays](#modals--overlays) — Dialogs, sheets, toasts
5. [Navigation](#navigation) — Tabs, nav bars, menus
6. [Feedback & Status](#feedback--status) — Badges, toasts, skeletons
7. [Lists & Data Display](#lists--data-display) — Lists, cards, tables
8. [Media & Avatars](#media--avatars) — Images, avatars, galleries
9. [Utilities](#utilities) — Helpers, hooks, focus management

---

## Typography

### `Typography` (namespace)

Unified text styling system with 11 polymorphic components respecting `--nova-font-size` user preference.

```tsx
import { Typography } from '@/lib/ui';

<Typography.Display size="xl">Page Title</Typography.Display>
<Typography.Heading level={2}>Section</Typography.Heading>
<Typography.Title size="md">Card Title</Typography.Title>
<Typography.Body size="md">Body text</Typography.Body>
<Typography.Caption>Timestamp</Typography.Caption>
<Typography.Label as="button">Click</Typography.Label>
<Typography.Overline>BADGE</Typography.Overline>
<Typography.Code>code()</Typography.Code>
<Typography.Link href="#">Link</Typography.Link>
<Typography.List type="numbered"><li>Item</li></Typography.List>
```

| Component | Default Element | Sizes / Variants | Use Case |
|-----------|-----------------|------------------|----------|
| `Display` | `<h1>` | `xl` `lg` `md` | Page titles, hero text |
| `Heading` | `<h2>` | `level: 1-4` | Section headings |
| `Title` | `<h3>` | `lg` `md` `sm` | Card/group titles |
| `Subtitle` | `<p>` | — | Secondary text |
| `Body` | `<p>` | `lg` `md` `sm` | Main body text |
| `Caption` | `<span>` | — | Timestamps, hints |
| `Label` | `<label>` | — | Form labels, buttons |
| `Overline` | `<span>` | — | Badges, uppercase |
| `Code` | `<code>` | `sm` `md` `lg` `block` | Inline/block code |
| `Link` | `<a>` | `default` `subtle` `accent` | Styled links |
| `List` | `<ul>` | `bullet` `numbered` | Styled lists |

**Polymorphic `as` prop**: All components accept `as` for semantic HTML:
```tsx
<Typography.Title as="span">Inline</Typography.Title>
<Typography.Label as="button" onClick={fn}>Click</Typography.Label>
```

[Full Typography docs →](COMPONENT_LIBRARY.md#typography-system)

---

## Buttons

### `NovaButton`

Primary action button with multiple variants and sizes.

```tsx
import { NovaButton } from '@/lib/ui';

<NovaButton variant="accent" size="md" onClick={handleClick}>
  Save
</NovaButton>
```

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `variant` | `'accent' \| 'ghost' \| 'subtle' \| 'danger' \| 'accent-ghost'` | `'accent'` | Visual style |
| `size` | `'sm' \| 'md' \| 'lg'` | `'md'` | Size |
| `disabled` | `boolean` | `false` | Disable interaction |
| `loading` | `boolean` | `false` | Show spinner |
| `fullWidth` | `boolean` | `false` | Full width |
| `icon` | `ReactNode` | — | Leading icon |
| `iconPosition` | `'left' \| 'right'` | `'left'` | Icon position |

### `NovaIconButton`

Icon-only button for toolbars, headers, compact spaces.

```tsx
import { NovaIconButton } from '@/lib/ui';

<NovaIconButton
  icon={<Settings />}
  label="Settings"
  size={36}
  variant="ghost"
  onClick={openSettings}
/>
```

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `icon` | `ReactNode` | **required** | Icon element |
| `label` | `string` | **required** | Accessible label (aria-label) |
| `size` | `number` | `36` | Size in pixels |
| `variant` | `'ghost' \| 'subtle' \| 'accent'` | `'ghost'` | Visual style |

### `NovaPillButton`

Pill-shaped button for tags, filters, inline actions.

```tsx
<NovaPillButton
  selected={isActive}
  onClick={toggle}
  icon={<Star />}
>
  Favorites
</NovaPillButton>
```

### `NovaSelectableButton`

Button with selected/pressed state for filter chips, mode toggles.

```tsx
<NovaSelectableButton
  selected={mode === 'grid'}
  onClick={() => setMode('grid')}
>
  <GridIcon />
</NovaSelectableButton>
```

### `NovaNavButton`

Navigation button for bottom nav, tab bars.

```tsx
<NovaNavButton
  icon={<HomeIcon />}
  label="Home"
  isActive={activeTab === 'home'}
  onClick={() => setActiveTab('home')}
/>
```

---

## Inputs & Forms

### `NovaInput`

Styled input field with label, error state, and icon support.

```tsx
import { NovaInput } from '@/lib/ui';

<NovaInput
  label="Email"
  placeholder="you@example.com"
  value={email}
  onChange={setEmail}
  error={emailError}
  type="email"
/>
```

| Prop | Type | Description |
|------|------|-------------|
| `label` | `string` | Label text |
| `placeholder` | `string` | Placeholder text |
| `value` | `string` | Controlled value |
| `onChange` | `(e) => void` | Change handler |
| `error` | `string` | Error message |
| `type` | `string` | Input type |
| `icon` | `ReactNode` | Leading icon |
| `iconPosition` | `'left' \| 'right'` | Icon position |

### `NovaSearchField`

Search input with clear button and loading state.

```tsx
<NovaSearchField
  value={query}
  onChange={setQuery}
  placeholder="Search..."
  loading={isSearching}
  onClear={clearQuery}
/>
```

### `NovaToggle`

Accessible toggle switch.

```tsx
import { NovaToggle } from '@/lib/ui';

<NovaToggle
  checked={enabled}
  onChange={setEnabled}
  label="Enable notifications"
  size="md"
/>
```

### `NovaSegmentedTabs`

Segmented control for mutually exclusive options.

```tsx
<NovaSegmentedTabs
  value={view}
  onChange={setView}
  options={[
    { value: 'list', label: 'List', icon: <ListIcon /> },
    { value: 'grid', label: 'Grid', icon: <GridIcon /> },
  ]}
/>
```

### `NovaColorChip`

Color picker chip for theme selection.

```tsx
<NovaColorChip
  color="#ff4e18"
  selected={selectedColor === '#ff4e18'}
  onClick={() => setSelectedColor('#ff4e18')}
/>
```

---

## Modals & Overlays

### `NovaModal`

Accessible modal dialog with focus trap, portal, and animations.

```tsx
import { NovaModal } from '@/lib/ui';

<NovaModal
  isOpen={isOpen}
  onClose={onClose}
  title="Confirm Delete"
  maxWidth="md"
  showCloseButton
>
  <p>Are you sure?</p>
  <div className="flex justify-end gap-2 mt-4">
    <NovaButton variant="ghost" onClick={onClose}>Cancel</NovaButton>
    <NovaButton variant="danger" onClick={confirmDelete}>Delete</NovaButton>
  </div>
</NovaModal>
```

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `isOpen` | `boolean` | **required** | Visibility |
| `onClose` | `() => void` | **required** | Close handler |
| `title` | `string` | — | Modal title |
| `maxWidth` | `'sm' \| 'md' \| 'lg' \| 'xl' \| 'full'` | `'md'` | Max width |
| `showCloseButton` | `boolean` | `true` | Show X button |
| `closeOnOverlayClick` | `boolean` | `true` | Click overlay to close |
| `closeOnEscape` | `boolean` | `true` | Escape key closes |

### `NovaBottomSheet`

Mobile-friendly bottom sheet with drag handle and backdrop.

```tsx
<NovaBottomSheet
  isOpen={isOpen}
  onClose={onClose}
  title="Options"
  snapPoints={[0.4, 0.9]}
>
  <Content />
</NovaBottomSheet>
```

### `NovaContextMenu`

Right-click / long-press context menu with keyboard navigation.

```tsx
<NovaContextMenu
  isOpen={menuOpen}
  onClose={closeMenu}
  anchorRef={triggerRef}
  items={[
    { label: 'Edit', icon: <EditIcon />, onClick: handleEdit },
    { label: 'Delete', icon: <TrashIcon />, onClick: handleDelete, danger: true },
    { type: 'separator' },
    { label: 'Copy', icon: <CopyIcon />, onClick: handleCopy },
  ]}
/>
```

### `NovaMenu`

Simple dropdown menu for button-triggered actions.

```tsx
<NovaMenu
  isOpen={menuOpen}
  onClose={closeMenu}
  trigger={<Button>Options</Button>}
  items={[
    { label: 'Profile', onClick: openProfile },
    { label: 'Settings', onClick: openSettings },
    { label: 'Logout', onClick: logout, danger: true },
  ]}
  align="end"
/>
```

### `NovaToast` / `useToast`

Non-blocking notifications with auto-dismiss and actions.

```tsx
import { useToast } from '@/lib/ui';

const { toast } = useToast();

toast.success('Saved!');
toast.error('Failed to save', { action: { label: 'Retry', onClick: retry } });
toast.info('New message');
toast.warning('Low storage', { duration: 10000 });
```

### `NovaTooltip`

Hover/focus tooltip for icon-only controls.

```tsx
<NovaTooltip label="Settings" position="top">
  <IconButton icon={<Settings />} />
</NovaTooltip>
```

---

## Navigation

### `NovaTabBar`

Horizontal tab bar with indicator animation.

```tsx
<NovaTabBar
  value={activeTab}
  onChange={setActiveTab}
  tabs={[
    { id: 'chats', label: 'Chats', icon: <MessageIcon /> },
    { id: 'contacts', label: 'Contacts', icon: <UsersIcon /> },
    { id: 'settings', label: 'Settings', icon: <SettingsIcon /> },
  ]}
  variant="underline"
/>
```

### `NovaNavBar`

Top navigation bar with back button, title, and actions.

```tsx
<NovaNavBar
  title="Channel Name"
  onBack={goBack}
  actions={[
    { icon: <SearchIcon />, onClick: openSearch },
    { icon: <MoreIcon />, onClick: openMenu },
  ]}
/>
```

### `NovaNavButton`

Navigation button for tab bars, toolbars.

```tsx
<NovaNavButton
  icon={<HomeIcon />}
  label="Home"
  isActive={activeTab === 'home'}
  onClick={() => setActiveTab('home')}
/>
```

---

## Feedback & Status

### `NovaBadge`

Count/badge indicator for unread counts, status.

```tsx
import { NovaBadge } from '@/lib/ui';

<NovaBadge value={unreadCount} max={99} variant="danger" />
<NovaBadge value={3} variant="muted" dot />
<NovaBadge value={0} variant="success" text="Done" />
```

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `value` | `number` | — | Count value |
| `max` | `number` | `99` | Max display value (shows `99+`) |
| `variant` | `'danger' \| 'muted' \| 'success' \| 'accent'` | `'danger'` | Visual style |
| `dot` | `boolean` | `false` | Show dot instead of number |
| `text` | `string` | — | Custom text override |

### `NovaToast` (re-exported)

See [Modals & Overlays](#modals--overlays).

### `NovaProgress`

Progress bar with indeterminate and determinate modes.

```tsx
<NovaProgress value={0.65} size="md" showLabel />
<NovaProgress indeterminate size="sm" />
```

### `NovaSkeleton`

Loading placeholder with shimmer animation.

```tsx
<NovaSkeleton variant="text" lines={3} />
<NovaSkeleton variant="circular" size={40} />
<NovaSkeleton variant="rectangular" width={200} height={100} />
```

### `EmptyState`

Consistent empty state with illustration, title, description, action.

```tsx
<EmptyState
  icon={<InboxIcon />}
  title="No messages"
  description="Start a conversation"
  action={{ label: 'New chat', onClick: newChat }}
/>
```

### `ErrorState`

Error display with retry action.

```tsx
<ErrorState
  title="Failed to load"
  message="Check your connection"
  onRetry={retry}
/>
```

### `NetworkStatusBanner`

Top banner for offline/online status.

```tsx
<NetworkStatusBanner isOnline={isOnline} />
```

---

## Lists & Data Display

### `NovaList`

Accessible list with selection, separators, and actions.

```tsx
import { NovaList } from '@/lib/ui';

<NovaList
  items={items}
  renderItem={(item) => (
    <NovaList.Item>
      <NovaList.Leading><Avatar src={item.avatar} /></NovaList.Leading>
      <NovaList.Content>
        <NovaList.Title>{item.name}</NovaList.Title>
        <NovaList.Subtitle>{item.status}</NovaList.Subtitle>
      </NovaList.Content>
      <NovaList.Trailing><ChevronIcon /></NovaList.Trailing>
    </NovaList.Item>
  )}
  onItemClick={handleClick}
  selectionMode="single"
  selectedId={selectedId}
  onSelectionChange={setSelectedId}
/>
```

### `NovaCard`

Card container with consistent styling.

```tsx
<NovaCard
  variant="raised"
  hoverable
  onClick={handleClick}
>
  <CardHeader title="Title" subtitle="Subtitle" action={<Icon />} />
  <CardContent>Content</CardContent>
  <CardFooter>Footer</CardFooter>
</NovaCard>
```

### `NovaTable`

Accessible data table with sorting, selection.

```tsx
<NovaTable
  columns={[
    { key: 'name', header: 'Name', render: (row) => row.name },
    { key: 'status', header: 'Status', render: (row) => <Badge>{row.status}</Badge> },
  ]}
  rows={data}
  sortable
  onRowClick={handleRowClick}
/>
```

### `ScrollableRow`

Horizontal scrollable row with snap points.

```tsx
<ScrollableRow
  items={items}
  renderItem={(item) => <ItemCard {...item} />}
  snapAlign="start"
/>
```

### `NovaAlphabetIndex`

Alphabetical index sidebar for long lists.

```tsx
<NovaAlphabetIndex
  sections={alphabetSections}
  onSectionClick={scrollToSection}
  activeSection={currentSection}
/>
```

---

## Media & Avatars

### `Avatar` / `NovaAvatar`

User/channel avatar with fallback initials, status indicator.

```tsx
import { Avatar } from '@/lib/ui';

<Avatar
  src={user.avatar}
  name={user.name}
  size="md"
  status="online"
  channelType="private"
/>
```

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `src` | `string` | — | Image URL |
| `name` | `string` | **required** | Fallback initials |
| `size` | `'sm' \| 'md' \| 'lg' \| 'xl'` | `'md'` | Size |
| `status` | `'online' \| 'offline' \| 'busy' \| 'away'` | — | Status dot |
| `channelType` | `'private' \| 'public' \| 'default'` | `'default'` | Border style |

### `LazyMedia`

Lazy-loaded image/video with blur placeholder.

```tsx
import { LazyMedia } from '@/lib/ui';

<LazyMedia
  src="https://example.com/image.jpg"
  alt="Description"
  className="w-full h-48 object-cover"
  eager={isInViewport}
/>
```

### `StickerMedia`

Animated sticker renderer with fallback.

```tsx
<StickerMedia
  sticker={sticker}
  className="h-20 w-20"
  emojiClassName="text-3xl"
/>
```

### `ImagePicker`

Image selection with crop, preview, drag-drop.

```tsx
<ImagePicker
  value={imageDataUrl}
  onChange={setImage}
  aspect="square"
  label="Avatar"
  maxSizeMB={5}
/>
```

### `VideoCallOverlay` / `GroupVideoCallOverlay`

Video call UI with controls, grid layout.

```tsx
<VideoCallOverlay
  localStream={localStream}
  remoteStream={remoteStream}
  onEndCall={endCall}
  onToggleMute={toggleMute}
  onToggleVideo={toggleVideo}
/>
```

### `AudioWaveformPlayer`

Voice message player with waveform visualization.

```tsx
<AudioWaveformPlayer
  voiceNote={voiceNote}
  isMe={true}
  compact={false}
  showSpeedButton
  onPlaybackEnd={handleEnd}
/>
```

---

## Utilities

### `useFocusTrap`

Focus trap for modals, drawers, dialogs.

```tsx
import { useFocusTrap } from '@/lib/ui';

const focusTrap = useFocusTrap<HTMLDivElement>(isOpen, onClose);

return <div ref={focusTrap}>...</div>;
```

### `useWheelScroll`

Horizontal wheel scroll for trackpads.

```tsx
import { useWheelScroll } from '@/lib/ui';

const ref = useWheelScroll();

return <div ref={ref} className="flex overflow-x-auto">...</div>;
```

### `formatCount`

Format large numbers with K/M suffixes.

```tsx
import { formatCount } from '@/lib/ui';

formatCount(1500);    // "1.5K"
formatCount(1500000); // "1.5M"
```

### `buildDeepLink`

Generate deep link URLs.

```tsx
import { buildDeepLink } from '@/lib/ui';

const url = await buildDeepLink(channelId, { postId: '123' });
```

### `useLanguage` / `LanguageContext`

Internationalization hook and provider.

```tsx
import { useLanguage } from '@/context/LanguageContext';

const { t, language, changeLanguage } = useLanguage();

t('settings.save'); // "Save" or "Сохранить"
```

### `NovaTooltip` (re-exported)

See [Modals & Overlays](#modals--overlays).

### `NovaColorChip` (re-exported)

See [Inputs & Forms](#inputs--forms).

---

## Theming & CSS Variables

All components use semantic CSS custom properties for consistent theming and dark mode support.

```css
:root {
  /* Brand */
  --nova-accent-color: #ff4e18;
  --nova-on-accent: #ffffff;
  
  /* Surfaces */
  --nova-canvas: #0c0d11;
  --nova-surface: #12131c;
  --nova-surface-raised: #181926;
  --nova-surface-high: #202232;
  
  /* Text */
  --nova-text-primary: #f3f4f6;
  --nova-text-secondary: #a5b4c8;
  --nova-text-tertiary: #7d8da8;
  --nova-text-muted: #7d8da8;
  --nova-text-disabled: #6b7a8c;
  --nova-text-on-accent: #171717;
  
  /* Borders */
  --nova-border: rgba(255,255,255,0.08);
  --nova-border-strong: #5c5c5c;
  --nova-border-subtle: rgba(255,255,255,0.06);
  --nova-border-focus: #339ffd;
  
  /* Status */
  --nova-success: #34c759;
  --nova-warning: #ff9500;
  --nova-danger: #f87171;
  --nova-online: #34c759;
  
  /* Overlays */
  --nova-overlay-weak: rgba(255,255,255,0.05);
  --nova-overlay-medium: rgba(255,255,255,0.1);
  --nova-overlay-strong: rgba(255,255,255,0.15);
}
```

---

## Accessibility Checklist

All components implement:

- [x] Semantic HTML elements
- [x] ARIA labels/roles where needed
- [x] Keyboard navigation (Tab, Enter, Escape, Arrows)
- [x] Focus visible styles (`focus-visible` ring)
- [x] Focus trap in modals/drawers
- [x] Reduced motion support (`prefers-reduced-motion`)
- [x] High contrast support (`prefers-contrast`)
- [x] Screen reader announcements (`role="status"`, `role="alert"`)
- [x] Color contrast ratios (WCAG AA on dark theme)
- [x] Touch targets ≥ 44px (min-height/min-width)

---

## Testing

Run component tests:

```bash
# All UI tests
npx vitest run src/lib/ui/

# Specific component
npx vitest run src/lib/ui/NovaButton.test.tsx

# Visual snapshot tests
npx vitest run src/lib/ui/__visual__/ui.snapshot.test.tsx

# Typography tests
npx vitest run src/lib/ui/Typography.test.tsx
```

---

## Contributing

When adding new components:

1. Follow existing patterns (forwardRef, polymorphic `as`, CSS variables)
2. Add comprehensive tests
3. Include visual snapshot test
4. Update this documentation
5. Export from `src/lib/ui/index.ts`

---

## Migration Guide

### From Hardcoded Styles

| Before | After |
|--------|-------|
| `text-[11px] font-semibold` | `<Typography.Label>` |
| `text-[13px]` | `<Typography.Body size="sm">` |
| `text-[15px] font-bold` | `<Typography.Title size="md">` |
| `text-[10px] uppercase` | `<Typography.Overline>` |
| `px-3 py-2 bg-blue-500` | `<NovaButton variant="accent">` |
| `fixed inset-0 z-50` | `<NovaModal>` |

### Icon Button Pattern

```tsx
// Before
<button className="w-10 h-10 rounded-full flex items-center justify-center">
  <Icon />
</button>

// After
<NovaIconButton icon={<Icon />} label="Action" size={40} variant="ghost" />
```
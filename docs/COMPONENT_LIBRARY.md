# Nova Dark Messenger — Component Library

## Typography System

The unified typography system provides consistent text styling across the entire app, respecting the user's font-size preference via CSS variables.

### Quick Reference

| Component | Default Element | Sizes / Variants | Use Case |
|-----------|-----------------|------------------|----------|
| `Display` | `<h1>` | `xl` \| `lg` \| `md` | Page titles, hero text |
| `Heading` | `<h2>` | `level: 1-4` | Section headings |
| `Title` | `<h3>` | `lg` \| `md` \| `sm` | Card/group titles |
| `Subtitle` | `<p>` | — | Secondary text under titles |
| `Body` | `<p>` | `lg` \| `md` \| `sm` | Main body text |
| `Caption` | `<span>` | — | Timestamps, hints, auxiliary |
| `Label` | `<label>` | — | Form labels, buttons, interactive |
| `Overline` | `<span>` | — | Badges, uppercase categories |
| `Code` | `<code>` | `sm` \| `md` \| `lg` \| `block` | Inline code, code blocks |
| `Link` | `<a>` | `default` \| `subtle` \| `accent` | Styled links |
| `List` | `<ul>` | `type: bullet \| numbered` | Styled lists |

### Installation

```tsx
import { Typography } from '@/lib/ui';

// Or individual components
import { Typography } from '@/lib/ui';
const { Display, Title, Body, Caption, Label } = Typography;
```

### Usage Examples

#### Page Title
```tsx
<Typography.Display size="xl">Mess&Anger</Typography.Display>
```

#### Section Heading
```tsx
<Typography.Heading level={2}>Settings</Typography.Heading>
```

#### Card Title
```tsx
<Typography.Title size="md">Channel Name</Typography.Title>
```

#### Body Text
```tsx
<Typography.Body size="md">
  This is the main body text. It respects the user's font-size preference.
</Typography.Body>
```

#### Timestamp / Hint
```tsx
<Typography.Caption>2 min ago</Typography.Caption>
```

#### Button Label
```tsx
<Typography.Label as="button" onClick={handleClick}>
  Save Changes
</Typography.Label>
```

#### Badge / Category
```tsx
<Typography.Overline>PREMIUM</Typography.Overline>
```

#### Inline Code
```tsx
<Typography.Code>const x = 1</Typography.Code>
```

#### Code Block
```tsx
<Typography.Code block>
{`function hello() {
  console.log('world');
}`}
</Typography.Code>
```

#### Styled Link
```tsx
<Typography.Link href="/settings" variant="accent">
  Open Settings
</Typography.Link>
```

#### Numbered List
```tsx
<Typography.List type="numbered">
  <li>First item</li>
  <li>Second item</li>
</Typography.List>
```

### Polymorphic `as` Prop

All components support the `as` prop for semantic HTML:

```tsx
// Render Title as span for inline use
<Typography.Title as="span" size="sm">Inline Title</Typography.Title>

// Render Label as button
<Typography.Label as="button" onClick={fn}>Click</Typography.Label>

// Render Body as div for layout
<Typography.Body as="div">Content</Typography.Body>
```

### Size Mapping

| Component | Sizes | CSS Classes |
|-----------|-------|-------------|
| Display | `xl` `lg` `md` | `nova-display-xl` `nova-display-lg` `nova-display-md` |
| Heading | `level: 1-4` | `nova-heading-1` ... `nova-heading-4` |
| Title | `lg` `md` `sm` | `nova-title-lg` `nova-title-md` `nova-title-sm` |
| Body | `lg` `md` `sm` | `nova-body-lg` `nova-body-md` `nova-body-sm` |
| Code | `sm` `md` `lg` | `nova-code-sm` `nova-code-md` `nova-code-lg` |
| Link | `sm` `md` `lg` | `nova-link-sm` `nova-link-md` `nova-link-lg` |
| List | `sm` `md` `lg` | `nova-list-sm` `nova-list-md` `nova-list-lg` |

### CSS Variables (User Font-Size)

All sizes reference CSS custom properties that respect `--nova-font-size`:

```css
:root {
  --nova-font-size: 1rem; /* User preference */
  --nova-display-xl: clamp(2.5rem, 5vw, 4rem);
  --nova-display-lg: clamp(2rem, 4vw, 3rem);
  --nova-display-md: clamp(1.75rem, 3.5vw, 2.5rem);
  --nova-heading-1: 2rem;
  --nova-heading-2: 1.5rem;
  --nova-heading-3: 1.25rem;
  --nova-heading-4: 1rem;
  --nova-title-lg: 1.125rem;
  --nova-title-md: 1rem;
  --nova-title-sm: 0.875rem;
  --nova-body-lg: 1.125rem;
  --nova-body-md: 1rem;
  --nova-body-sm: 0.875rem;
  --nova-caption: 0.75rem;
  --nova-label: 0.875rem;
  --nova-overline: 0.75rem;
  --nova-code-sm: 0.75rem;
  --nova-code-md: 0.875rem;
  --nova-code-lg: 1rem;
  --nova-link-sm: 0.75rem;
  --nova-link-md: 0.875rem;
  --nova-link-lg: 1rem;
  --nova-list-sm: 0.75rem;
  --nova-list-md: 0.875rem;
  --nova-list-lg: 1rem;
}
```

### Semantic Guidelines

| Use This | For This |
|----------|----------|
| `Display` | Page-level titles only (one per page) |
| `Heading` | Section headings with proper hierarchy (h1-h4) |
| `Title` | Card titles, list items, component headers |
| `Subtitle` | Supporting text under titles |
| `Body` | Paragraphs, main content |
| `Caption` | Timestamps, metadata, hints |
| `Label` | Form labels, button text, interactive elements |
| `Overline` | Badges, categories, uppercase labels |
| `Code` | Technical text, commands, inline code |
| `Link` | Navigation links with semantic meaning |
| `List` | Bulleted or numbered lists |

### Accessibility

- All heading components render proper heading levels (`h1`-`h4`)
- `Label` as button renders native `<button>` for keyboard support
- `Link` renders native `<a>` with proper href
- `Code` block renders `<pre>` for multiline code
- Focus styles inherited from global `focus-visible` ring
- Respects `prefers-reduced-motion` and `prefers-contrast`

### Migration from Hardcoded Sizes

| Before | After |
|--------|-------|
| `text-[10px]` | `<Typography.Caption>` or `<Typography.Overline>` |
| `text-[11px]` | `<Typography.Label>` |
| `text-[13px]` | `<Typography.Body size="sm">` |
| `text-[14px]` `text-[15px]` | `<Typography.Title size="md">` |
| `text-[16px]+` | `<Typography.Title size="lg">` or `<Typography.Heading>` |

### Testing

Run Typography tests:
```bash
npx vitest run src/lib/ui/Typography.test.tsx
```

44 tests covering all 11 components, polymorphic refs, and CSS variable usage.
import type { SVGProps } from 'react';

type NovaTabIconProps = SVGProps<SVGSVGElement>;

/** Velvet Monolith — Primary navigation glyphs.
 *  Shared 24px optical grid, rounded terminals, consistent 1.75 stroke weight.
 *  Designed for the 4-tab bottom bar: Chats, Channels, Movies, Profile.
 */
const base = {
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  strokeWidth: 1.75,
};

export function NovaChatGlyph(props: NovaTabIconProps) {
  return (
    <svg {...base} {...props}>
      <path d="M5.25 5.75h13.5A2.25 2.25 0 0 1 21 8v7.25a2.25 2.25 0 0 1-2.25 2.25H10l-4.6 2.9c-.5.32-1.15-.04-1.15-.63V17.1A2.24 2.24 0 0 1 3 15.25V8a2.25 2.25 0 0 1 2.25-2.25Z" />
      <path d="M8 11.5h.01M12 11.5h.01M16 11.5h.01" strokeWidth="2.5" />
    </svg>
  );
}

export function NovaChannelGlyph(props: NovaTabIconProps) {
  return (
    <svg {...base} {...props}>
      <path d="M4 10.25v3.5a1.5 1.5 0 0 0 1.5 1.5h2.15l8.1 4.1c.67.34 1.45-.14 1.45-.9V5.55c0-.76-.78-1.24-1.45-.9l-8.1 4.1H5.5A1.5 1.5 0 0 0 4 10.25Z" />
      <path d="m7.65 15.25 1.6 4.05a1.6 1.6 0 0 0 2.05.9l.65-.25" />
      <path d="M19 9a4.1 4.1 0 0 1 0 6M20.8 6.6a7.4 7.4 0 0 1 0 10.8" strokeWidth="1.5" />
    </svg>
  );
}

export function NovaMoviesGlyph(props: NovaTabIconProps) {
  return (
    <svg {...base} {...props}>
      <rect x="2.5" y="3.5" width="19" height="17" rx="1.5" />
      <path d="M7 10h10M7 14h6" strokeWidth="1.5" />
      <circle cx="17.5" cy="17.5" r="2.5" />
    </svg>
  );
}

export function NovaProfileGlyph(props: NovaTabIconProps) {
  return (
    <svg {...base} {...props}>
      <circle cx="12" cy="8" r="4" />
      <path d="M4 21v-2.5a6 6 0 0 1 12 0 6 6 0 0 1 12 0V21" />
    </svg>
  );
}

/** Legacy icons kept for backward compatibility. */
export function NovaFoldersGlyph(props: NovaTabIconProps) {
  return (
    <svg {...base} {...props}>
      <path d="M3.25 7.5A2.25 2.25 0 0 1 5.5 5.25h4.1l2 2h6.9a2.25 2.25 0 0 1 2.25 2.25v8A2.25 2.25 0 0 1 18.5 19.75h-13a2.25 2.25 0 0 1-2.25-2.25Z" />
      <path d="M3.5 9.25h17" strokeWidth="1.5" />
      <path d="m15.2 11.5.7 1.4 1.55.22-1.12 1.08.26 1.53-1.39-.73-1.39.73.27-1.53-1.12-1.08 1.55-.22Z" strokeWidth="1.25" />
    </svg>
  );
}

export function NovaSettingsGlyph(props: NovaTabIconProps) {
  return (
    <svg {...base} {...props}>
      <path d="M10.1 3.8h3.8l.55 2.05c.5.18.97.45 1.39.8l2.02-.62 1.9 3.3-1.47 1.55c.08.53.08 1.07 0 1.6l1.47 1.55-1.9 3.3-2.02-.62c-.42.35-.89.62-1.39.8l-.55 2.05h-3.8l-.55-2.05a5.7 5.7 0 0 1-1.39-.8l-2.02.62-1.9-3.3 1.47-1.55a5.4 5.4 0 0 1 0-1.6L4.24 9.33l1.9-3.3 2.02.62c.42-.35.89-.62 1.39-.8Z" />
      <circle cx="12" cy="11.7" r="2.65" />
      <path d="m12 9.95.55 1.2 1.3.16-.95.88.25 1.28L12 12.82l-1.15.65.25-1.28-.95-.88 1.3-.16Z" strokeWidth="1.15" />
    </svg>
  );
}
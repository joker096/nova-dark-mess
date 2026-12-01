/**
 * Local Bot Store (8.5) — a client-side catalog of bots available for
 * installation without a central server.
 *
 * Each entry is a static manifest bundled with the app. Users browse the
 * catalog and install bots with explicit per-permission consent via
 * `BotSession.installBot`. No network call is made; installation is purely
 * local.
 */

import type { BotManifest, BotCommand, BotPermission } from './types';

export interface BotStoreEntry {
  manifest: BotManifest;
  /** Human-readable category shown in the catalog. */
  category: string;
  /** Short one-line description shown in the catalog grid. */
  shortDesc: string;
  /** Whether this is a system bot pre-installed with the app. */
  system?: boolean;
}

/** The bundled local catalog. Extend this array to ship more bots. */
export const BOT_STORE_CATALOG: BotStoreEntry[] = [
  {
    manifest: {
      id: 'echo_bot',
      name: 'Echo Bot',
      username: 'echo_bot',
      description: 'Repeats back whatever you send it. Good for testing the bot platform.',
      version: '1.0.0',
      commands: [
        { command: 'start', description: 'Start the echo bot' },
        { command: 'help', description: 'Show help' },
      ],
      requestedPermissions: ['read_messages', 'send_messages'],
      entryPoint: '/examples/bots/echo/index.ts',
    },
    category: 'Utilities',
    shortDesc: 'Repeats your messages',
  },
  {
    manifest: {
      id: 'movie_catalog_bot',
      name: 'Movie Catalog',
      username: 'movie_catalog_bot',
      description: 'Browse a local movie catalog and get details by title.',
      version: '1.0.0',
      commands: [
        { command: 'start', description: 'Open the movie catalog' },
        { command: 'search', description: 'Search movies by title' },
      ],
      requestedPermissions: ['read_messages', 'send_messages', 'inline_keyboard'],
      entryPoint: '/examples/bots/movie-catalog/index.ts',
    },
    category: 'Entertainment',
    shortDesc: 'Browse local movie catalog',
  },
];

/** Look up an entry by bot id. */
export function findStoreEntry(botId: string): BotStoreEntry | undefined {
  return BOT_STORE_CATALOG.find((e) => e.manifest.id === botId);
}

/** Filter entries by category or search query. */
export function filterStoreEntries(
  entries: BotStoreEntry[],
  query: string,
  category: string | null,
): BotStoreEntry[] {
  const q = query.toLowerCase().trim();
  return entries.filter((e) => {
    if (category && e.category !== category) return false;
    if (!q) return true;
    const haystack = [
      e.manifest.name,
      e.manifest.username,
      e.manifest.description ?? '',
      e.shortDesc,
      e.category,
    ].join(' ').toLowerCase();
    return haystack.includes(q);
  });
}

/** Distinct categories in the catalog. */
export function storeCategories(entries: BotStoreEntry[]): string[] {
  const cats = new Set<string>();
  for (const e of entries) cats.add(e.category);
  return [...cats].sort();
}

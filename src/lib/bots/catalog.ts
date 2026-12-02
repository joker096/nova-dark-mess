/**
 * Local Bot Store catalog.
 *
 * The catalog ships with the app: no server, no network fetch, no remote
 * ranking. Every entry is a regular `BotManifest`, so installing from the
 * store uses the exact same consent + runtime path as `nova://bot/...` links
 * and local manifest files.
 *
 * New curated bots should be added here together with their manifest. Keep
 * this list small and reviewed — it is part of the trusted UI surface.
 */
import { echoBotManifest } from '../../../examples/bots/echo/manifest';
import { movieCatalogBotManifest } from '../../../examples/bots/movie-catalog/manifest';
import { novafatherManifest } from '../../../examples/bots/novafather/manifest';
import type { BotManifest } from './types';

export type BotCatalogCategory =
  | 'all'
  | 'system'
  | 'media'
  | 'fun'
  | 'tools'
  | 'productivity';

export interface BotCatalogCategoryInfo {
  id: BotCatalogCategory;
  /** Translation key under `bot.category.*`. */
  labelKey: string;
}

export interface BotCatalogEntry {
  manifest: BotManifest;
  categories: BotCatalogCategory[];
  /** Free-form search terms, lowercase. */
  tags: string[];
  publisher: string;
  /** Emoji shown in the catalog card; avoids shipping per-bot assets. */
  icon: string;
  /** First-party bots maintained in this repository. */
  official?: boolean;
  /** Highlighted at the top of the "All" view. */
  featured?: boolean;
}

export const BOT_CATALOG_CATEGORIES: readonly BotCatalogCategoryInfo[] = [
  { id: 'all', labelKey: 'bot.category.all' },
  { id: 'system', labelKey: 'bot.category.system' },
  { id: 'media', labelKey: 'bot.category.media' },
  { id: 'fun', labelKey: 'bot.category.fun' },
  { id: 'tools', labelKey: 'bot.category.tools' },
  { id: 'productivity', labelKey: 'bot.category.productivity' },
];

/**
 * Curated, offline catalog. Order is intentional: official/system bots first,
 * then media, then developer tools.
 */
export const BOT_CATALOG: readonly BotCatalogEntry[] = [
  {
    manifest: novafatherManifest,
    categories: ['system', 'tools'],
    tags: ['official', 'bots', 'developer', 'webhook', 'gateway', 'manage'],
    publisher: 'Nova',
    icon: '🤖',
    official: true,
    featured: true,
  },
  {
    manifest: echoBotManifest,
    categories: ['tools', 'fun'],
    tags: ['echo', 'reference', 'keyboard', 'demo', 'test'],
    publisher: 'Nova',
    icon: '🔁',
    official: true,
  },
  {
    manifest: movieCatalogBotManifest,
    categories: ['media', 'fun'],
    tags: ['movies', 'films', 'streaming', 'catalog', 'search', 'watchlist'],
    publisher: 'Nova',
    icon: '🎬',
    official: true,
    featured: true,
  },
];

export function getCatalogEntry(botId: string): BotCatalogEntry | undefined {
  return BOT_CATALOG.find((entry) => entry.manifest.id === botId);
}

/**
 * Case-insensitive search over name, username, description, tags and command
 * names. `all` keeps every category; any other category requires membership.
 */
export function filterBotCatalog<T extends BotCatalogEntry>(
  entries: readonly T[],
  query: string,
  category: BotCatalogCategory = 'all',
): T[] {
  const needle = query.trim().toLowerCase().replace(/^@/, '');
  return entries.filter((entry) => {
    if (category !== 'all' && !entry.categories.includes(category)) return false;
    if (!needle) return true;

    const manifest = entry.manifest;
    const haystack = [
      manifest.name,
      manifest.username,
      manifest.description ?? '',
      entry.publisher,
      ...entry.tags,
      ...manifest.commands.map((command) => command.command),
    ]
      .join(' ')
      .toLowerCase();
    return haystack.includes(needle);
  });
}

/** Stable order: featured entries first, then the catalog order. */
export function sortBotCatalog<T extends BotCatalogEntry>(entries: readonly T[]): T[] {
  return entries
    .map((entry, index) => ({ entry, index }))
    .sort((a, b) => {
      const featured = Number(Boolean(b.entry.featured)) - Number(Boolean(a.entry.featured));
      return featured !== 0 ? featured : a.index - b.index;
    })
    .map(({ entry }) => entry);
}

export function isBotInstalled<T extends BotCatalogEntry>(entry: T, installedBotIds: ReadonlySet<string>): boolean {
  return installedBotIds.has(entry.manifest.id);
}

/** Categories that actually contain at least one entry (plus `all`). */
export function availableCatalogCategories(
  entries: readonly BotCatalogEntry[] = BOT_CATALOG,
): BotCatalogCategoryInfo[] {
  return BOT_CATALOG_CATEGORIES.filter(
    (category) =>
      category.id === 'all' ||
      entries.some((entry) => entry.categories.includes(category.id)),
  );
}

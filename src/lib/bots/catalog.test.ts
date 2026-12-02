import { describe, expect, it } from 'vitest';
import {
  BOT_CATALOG,
  BOT_CATALOG_CATEGORIES,
  availableCatalogCategories,
  filterBotCatalog,
  getCatalogEntry,
  isBotInstalled,
  sortBotCatalog,
} from './catalog';
import { isValidBotManifest } from './types';

describe('local bot catalog', () => {
  it('contains only valid, uniquely identified manifests', () => {
    const ids = new Set<string>();
    for (const entry of BOT_CATALOG) {
      expect(isValidBotManifest(entry.manifest)).toBe(true);
      expect(ids.has(entry.manifest.id)).toBe(false);
      ids.add(entry.manifest.id);
      expect(entry.tags.length).toBeGreaterThan(0);
      expect(entry.icon.length).toBeGreaterThan(0);
    }
  });

  it('ships every manifest locally (no remote entry points in curated list)', () => {
    for (const entry of BOT_CATALOG) {
      if (entry.manifest.entryPoint) {
        expect(entry.manifest.entryPoint.startsWith('/')).toBe(true);
      } else {
        expect(entry.manifest.gatewayUrl).toBeTruthy();
      }
    }
  });

  it('looks entries up by bot id', () => {
    expect(getCatalogEntry('echo')?.manifest.name).toContain('Echo');
    expect(getCatalogEntry('missing')).toBeUndefined();
  });

  it('filters by category and search text', () => {
    expect(filterBotCatalog(BOT_CATALOG, '', 'media').map((e) => e.manifest.id)).toEqual([
      'movie_catalog',
    ]);
    expect(filterBotCatalog(BOT_CATALOG, 'nostream').length).toBe(0);
    expect(filterBotCatalog(BOT_CATALOG, 'MOVIES').map((e) => e.manifest.id)).toContain(
      'movie_catalog',
    );
    expect(filterBotCatalog(BOT_CATALOG, '@echo_bot').map((e) => e.manifest.id)).toEqual([
      'echo',
    ]);
    expect(filterBotCatalog(BOT_CATALOG, 'newbot').map((e) => e.manifest.id)).toEqual([
      'novafather',
    ]);
  });

  it('returns all entries for an empty query and no category', () => {
    expect(filterBotCatalog(BOT_CATALOG, '   ')).toHaveLength(BOT_CATALOG.length);
  });

  it('sorts featured entries first without dropping any entry', () => {
    const sorted = sortBotCatalog(BOT_CATALOG);
    expect(sorted).toHaveLength(BOT_CATALOG.length);
    expect(sorted[0].featured).toBe(true);
    const firstNonFeatured = sorted.findIndex((entry) => !entry.featured);
    if (firstNonFeatured !== -1) {
      expect(sorted.slice(firstNonFeatured).every((entry) => !entry.featured)).toBe(true);
    }
  });

  it('reports installed bots by id', () => {
    const entry = getCatalogEntry('echo');
    expect(entry).toBeTruthy();
    expect(isBotInstalled(entry!, new Set(['echo']))).toBe(true);
    expect(isBotInstalled(entry!, new Set(['novafather']))).toBe(false);
  });

  it('never exposes categories with no matching entries', () => {
    const categories = availableCatalogCategories();
    expect(categories[0].id).toBe('all');
    for (const category of categories) {
      expect(category.labelKey.startsWith('bot.category.')).toBe(true);
      expect(
        category.id === 'all' ||
          BOT_CATALOG.some((entry) => entry.categories.includes(category.id)),
      ).toBe(true);
    }
    expect(BOT_CATALOG_CATEGORIES.map((c) => c.id)).toContain('productivity');
  });
});

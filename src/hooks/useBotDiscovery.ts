/**
 * Hook for decentralized bot discovery.
 * Combines local catalog with DHT-discovered bots.
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { BotCatalogEntry, BotCatalogCategory } from '../lib/bots/catalog';
import type { DiscoveredBotManifest, BotDiscoveryFilters, BotDiscovery, createBotDiscovery } from '../lib/bots/discovery';
import { filterBotCatalog, sortBotCatalog, isBotInstalled, type BotCatalogCategory as CatalogCategory } from '../lib/bots/catalog';

interface UseBotDiscoveryOptions {
  localCatalog: readonly BotCatalogEntry[];
  enabled: boolean;
  getDiscovery: () => BotDiscovery | null;
}

export interface DiscoveredBotEntry extends BotCatalogEntry {
  source: 'local' | 'discovered';
  discoveredManifest?: DiscoveredBotManifest;
}

export function useBotDiscovery({
  localCatalog,
  enabled,
  getDiscovery,
}: UseBotDiscoveryOptions) {
  const [discoveredEntries, setDiscoveredEntries] = useState<DiscoveredBotEntry[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastRefresh, setLastRefresh] = useState<number | null>(null);
  const refreshTimeoutRef = useRef<number | null>(null);

  // Convert DiscoveredBotManifest to BotCatalogEntry format
  const convertDiscoveredManifest = useCallback((
    manifest: DiscoveredBotManifest
  ): DiscoveredBotEntry => {
    return {
      manifest: manifest.manifest,
      categories: ['tools'], // Default category for discovered bots
      tags: manifest.manifest.commands.map(c => c.command),
      publisher: `node:${manifest.publisherNodeId.slice(0, 8)}`,
      icon: '🤖', // Default icon for discovered bots
      source: 'discovered',
      discoveredManifest: manifest,
    };
  }, []);

  // Refresh discovered bots from DHT
  const refresh = useCallback(async () => {
    const discovery = getDiscovery();
    if (!discovery || !enabled) return;

    setIsLoading(true);
    setError(null);

    try {
      const filters: BotDiscoveryFilters = {
        query: undefined,
        category: 'all',
      };

      const manifests = await discovery.search(filters);
      const entries = manifests.map(convertDiscoveredManifest);
      setDiscoveredEntries(entries);
      setLastRefresh(Date.now());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to refresh bots');
    } finally {
      setIsLoading(false);
    }
  }, [enabled, getDiscovery, convertDiscoveredManifest]);

  // Auto-refresh periodically
  useEffect(() => {
    if (!enabled) return;

    refresh();
    
    refreshTimeoutRef.current = window.setInterval(() => {
      refresh();
    }, 60000); // 1 minute

    return () => {
      if (refreshTimeoutRef.current) {
        clearInterval(refreshTimeoutRef.current);
      }
    };
  }, [enabled, refresh]);

  // Combine local and discovered catalogs
  const combinedCatalog = useMemo(() => {
    const localEntries: DiscoveredBotEntry[] = localCatalog.map(entry => ({
      ...entry,
      source: 'local' as const,
    }));
    return [...localEntries, ...discoveredEntries];
  }, [localCatalog, discoveredEntries]);

  // Filter and sort combined catalog
  const filterAndSort = useCallback((
    query: string,
    category: CatalogCategory = 'all'
  ) => {
    return sortBotCatalog(filterBotCatalog(combinedCatalog, query, category));
  }, [combinedCatalog]);

  // Check if a bot is installed (works for both local and discovered)
  const checkInstalled = useCallback((
    entry: DiscoveredBotEntry,
    installedBotIds: ReadonlySet<string>
  ) => {
    return isBotInstalled(entry, installedBotIds);
  }, []);

  // Install a discovered bot
  const installDiscovered = useCallback(async (
    entry: DiscoveredBotEntry,
    getBotSession: () => { installBot: (manifest: unknown, granted: string[]) => Promise<unknown> } | undefined | null,
    grantedPermissions: string[]
  ) => {
    const session = getBotSession();
    if (!session) throw new Error('Bot session not available');
    
    await session.installBot(entry.manifest, grantedPermissions);
  }, []);

  return {
    catalog: combinedCatalog,
    discoveredEntries,
    isLoading,
    error,
    lastRefresh,
    refresh,
    filterAndSort,
    checkInstalled,
    installDiscovered,
  };
}

export default useBotDiscovery;
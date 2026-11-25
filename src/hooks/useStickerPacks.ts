import { useCallback, useEffect, useRef, useState } from 'react';
import type { StickerData } from '../types/messenger';
import { STICKER_PACKS, type StickerPack } from '../data/stickers';

const MANIFEST_URL = '/stickers/manifest.json';

export interface LazyStickerPack extends StickerPack {
  stickers: StickerData[]; // full sticker data when loaded
  loading?: boolean;
  loaded?: boolean;
  /** Why this pack could not be fetched; cleared when a retry starts. */
  loadError?: string;
}

/**
 * Packs bundled with the app. Used when the build does not ship a manifest
 * (the common case here), so the picker still has something to render.
 */
const BUILT_IN_PACKS: LazyStickerPack[] = STICKER_PACKS.map((pack) => ({
  ...pack,
  loaded: true,
  loading: false,
}));

function errorMessage(error: unknown, fallback: string): string {
  return error instanceof Error ? error.message : fallback;
}

export function useStickerPacks() {
  const [packs, setPacks] = useState<LazyStickerPack[]>([]);
  const [manifestLoading, setManifestLoading] = useState(true);
  const [manifestError, setManifestError] = useState<string | null>(null);

  // `getPack` runs after an await, so it must read the latest packs rather than
  // the array captured when it was created.
  const packsRef = useRef<LazyStickerPack[]>([]);
  const inFlight = useRef<Map<string, Promise<LazyStickerPack | undefined>>>(new Map());
  const mounted = useRef(true);

  const updatePacks = useCallback((mutate: (prev: LazyStickerPack[]) => LazyStickerPack[]) => {
    const next = mutate(packsRef.current);
    packsRef.current = next;
    if (mounted.current) setPacks(next);
  }, []);

  // Load manifest (pack list)
  useEffect(() => {
    mounted.current = true;
    const controller = new AbortController();

    const loadManifest = async () => {
      try {
        const res = await fetch(MANIFEST_URL, { signal: controller.signal });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = (await res.json()) as { packs?: unknown };
        if (!Array.isArray(data.packs)) throw new Error('Invalid sticker manifest');

        const manifestPacks = data.packs.map((entry): LazyStickerPack => {
          const meta = entry as Partial<StickerPack>;
          if (!meta || typeof meta.id !== 'string') throw new Error('Invalid sticker manifest');
          return {
            ...meta,
            id: meta.id,
            name: meta.name ?? meta.id,
            icon: meta.icon ?? '',
            description: meta.description ?? '',
            stickers: [],
            loading: false,
            loaded: false,
          };
        });

        updatePacks(() => manifestPacks);
      } catch (error) {
        if (controller.signal.aborted) return;
        setManifestError(errorMessage(error, 'Failed to load manifest'));
        updatePacks(() => BUILT_IN_PACKS);
      } finally {
        if (!controller.signal.aborted) setManifestLoading(false);
      }
    };

    void loadManifest();
    return () => {
      mounted.current = false;
      controller.abort();
    };
  }, [updatePacks]);

  // Load individual pack; concurrent callers share one request per pack
  const loadPack = useCallback(
    (packId: string): Promise<LazyStickerPack | undefined> => {
      if (!packsRef.current.some((p) => p.id === packId)) return Promise.resolve(undefined);
      if (packsRef.current.some((p) => p.id === packId && p.loaded)) {
        return Promise.resolve(packsRef.current.find((p) => p.id === packId));
      }

      const pending = inFlight.current.get(packId);
      if (pending) return pending;

      updatePacks((prev) =>
        prev.map((p) => (p.id === packId ? { ...p, loading: true, loadError: undefined } : p)),
      );

      const task = (async () => {
        try {
          const res = await fetch(`/stickers/manifests/${packId}.json`);
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          const packData = (await res.json()) as Partial<StickerPack>;
          if (!Array.isArray(packData.stickers)) throw new Error('Invalid sticker pack data');

          updatePacks((prev) =>
            prev.map((p) =>
              p.id === packId
                ? {
                    ...p,
                    ...packData,
                    id: p.id,
                    stickers: packData.stickers as StickerData[],
                    loading: false,
                    loaded: true,
                    loadError: undefined,
                  }
                : p,
            ),
          );
        } catch (error) {
          updatePacks((prev) =>
            prev.map((p) =>
              p.id === packId
                ? { ...p, loading: false, loadError: errorMessage(error, 'Failed to load sticker pack') }
                : p,
            ),
          );
        } finally {
          inFlight.current.delete(packId);
        }

        return packsRef.current.find((p) => p.id === packId);
      })();

      inFlight.current.set(packId, task);
      return task;
    },
    [updatePacks],
  );

  // Get pack by id (loads it when needed) and return the loaded data
  const getPack = useCallback(
    async (packId: string): Promise<LazyStickerPack | undefined> => {
      const pack = packsRef.current.find((p) => p.id === packId);
      if (!pack) return undefined;
      return pack.loaded ? pack : loadPack(packId);
    },
    [loadPack],
  );

  return {
    packs,
    manifestLoading,
    manifestError,
    loadPack,
    getPack,
    isPackLoaded: (id: string) => packs.some((p) => p.id === id && p.loaded),
    isPackLoading: (id: string) => packs.some((p) => p.id === id && p.loading),
  };
}

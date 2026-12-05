import React, { useState, useMemo, useCallback } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { usePremium } from '../../hooks/usePremium';
import { IconLock as Lock, IconDownload as Download, IconSearch as Search, IconX as X, IconChevronLeft as ChevronLeft, IconPackage as Package, IconInfoCircle as InfoCircle } from '@tabler/icons-react';
import { Typography } from '../../lib/ui';
import { STICKER_CATALOG, type StickerCatalogPack, downloadStickerPack, formatBytes, getCatalogCategories } from '../../lib/stickerCatalog';
import { addImportedStickerPack, type StickerPack } from '../../lib/stickers';

interface StickerCatalogProps {
  isOpen: boolean;
  onClose: () => void;
  onPackInstalled?: (pack: StickerPack) => void;
}

export const StickerCatalog: React.FC<StickerCatalogProps> = ({
  isOpen,
  onClose,
  onPackInstalled,
}) => {
  const { t } = useLanguage();
  const { premium } = usePremium();
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [installingPackId, setInstallingPackId] = useState<string | null>(null);
  const [installedPackIds, setInstalledPackIds] = useState<Set<string>>(new Set());
  const [error, setError] = useState<string | null>(null);
  const [showPackDetails, setShowPackDetails] = useState<StickerCatalogPack | null>(null);

  const categories = useMemo(() => ['all', ...getCatalogCategories()], []);

  const filteredPacks = useMemo(() => {
    return STICKER_CATALOG.filter(pack => {
      const matchesSearch = pack.name.toLowerCase().includes(search.toLowerCase()) ||
        pack.description.toLowerCase().includes(search.toLowerCase()) ||
        pack.tags?.some(tag => tag.toLowerCase().includes(search.toLowerCase()));
      const matchesCategory = selectedCategory === 'all' || pack.category === selectedCategory;
      return matchesSearch && matchesCategory;
    });
  }, [search, selectedCategory]);

  const handleInstallPack = useCallback(async (pack: StickerCatalogPack) => {
    if (pack.isPremium && !premium) {
      setError(t('stickers.premiumRequired', 'This pack requires a premium subscription'));
      return;
    }

    if (installedPackIds.has(pack.id)) {
      setError(t('stickers.alreadyInstalled', 'This pack is already installed'));
      return;
    }

    setInstallingPackId(pack.id);
    setError(null);

    try {
      const stickerPack = await downloadStickerPack(pack.id);
      if (stickerPack) {
        const newPacks = addImportedStickerPack(stickerPack);
        setInstalledPackIds(prev => new Set([...prev, pack.id]));
        onPackInstalled?.(stickerPack);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : t('stickers.downloadFailed', 'Failed to download pack'));
    } finally {
      setInstallingPackId(null);
    }
  }, [premium, installedPackIds, onPackInstalled]);

  if (!isOpen) return null;

  return (
    <div
      data-testid="sticker-catalog"
      className="p-2.5 bg-[var(--nova-surface-overlay)]/98 backdrop-blur-xl border border-[var(--nova-border-subtle)] rounded-xl shadow-lg animate-in slide-in-from-bottom-2 duration-150 select-none overflow-hidden max-w-full no-scrollbar max-h-[80vh]"
    >
      {/* Header */}
      <div className="flex items-center justify-between pb-2 mb-2 border-b border-white/10 gap-2">
        <div className="flex items-center gap-2">
          <Package className="w-5 h-5 text-[var(--nova-accent-color)]" />
          <Typography.Title size="lg" as="h2" className="tracking-tight">
            {t('stickers.catalog', 'Sticker Catalog')}
          </Typography.Title>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="p-1.5 rounded-xl text-white/40 hover:text-white hover:bg-white/10 transition cursor-pointer"
          title={t('common.close', 'Close')}
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {error && (
        <div className="flex items-start gap-2 rounded-xl border border-red-500/30 bg-red-500/10 px-2.5 py-1.5 nova-caption text-red-200 mb-3">
          <span className="flex-1">{error}</span>
          <button
            type="button"
            onClick={() => setError(null)}
            className="text-red-300/70 hover:text-red-100 cursor-pointer"
            title={t('common.close', 'Close')}
          >
            <X className="w-3 h-3" />
          </button>
        </div>
      )}

      {/* Search & Category Filters */}
      <div className="space-y-2 mb-3">
        <div className="flex items-center gap-2 bg-[#10111a] px-2.5 py-1.5 rounded-xl border border-white/5">
          <Search className="w-3.5 h-3.5 text-white/40 shrink-0" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t('stickers.searchCatalog', 'Search catalog...')}
            className="w-full bg-transparent text-xs text-white placeholder-white/30 focus:outline-none"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch('')}
              className="text-white/40 hover:text-white text-xs cursor-pointer"
              aria-label={t('a11y.clearSearch')}
            >
              <X className="w-3 h-3" />
            </button>
          )}
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
          {categories.map((category) => (
            <button
              key={category}
              type="button"
              onClick={() => setSelectedCategory(category)}
              className={`flex items-center gap-1 px-2.5 py-1 rounded-xl nova-caption font-medium shrink-0 border transition cursor-pointer ${
                selectedCategory === category
                  ? 'border-[var(--nova-accent-color)]/70 bg-[var(--nova-accent-color)]/20 text-white'
                  : 'border-white/5 bg-white/5 text-white/60 hover:text-white hover:bg-white/10'
              }`}
            >
              {category === 'all' ? (
                <>
                  <Package className="w-3 h-3" />
                  {t('stickers.all', 'All')}
                </>
              ) : (
                category.charAt(0).toUpperCase() + category.slice(1)
              )}
            </button>
          ))}
        </div>
      </div>

      {/* Catalog Grid */}
      <div className="grid gap-3 max-h-[55vh] overflow-y-auto no-scrollbar p-1 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
        {filteredPacks.length === 0 ? (
          <div className="col-span-full flex flex-col items-center justify-center gap-2 py-8 text-white/40">
            <Package className="w-6 h-6" />
            <span className="nova-caption text-center">{t('stickers.catalogEmpty', 'No packs found')}</span>
          </div>
        ) : (
          filteredPacks.map((pack) => {
            const isInstalled = installedPackIds.has(pack.id);
            const isInstalling = installingPackId === pack.id;
            const isLocked = pack.isPremium && !premium;

            return (
              <div
                key={pack.id}
                className={`relative p-3 rounded-2xl border transition cursor-pointer ${
                  isLocked
                    ? 'border-amber-400/20 bg-amber-400/5'
                    : 'border-white/5 bg-white/5 hover:border-[var(--nova-accent-color)]/30 hover:bg-white/10'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-3 flex-1 min-w-0">
                    <div className="w-12 h-12 rounded-xl bg-black/20 border border-white/10 flex items-center justify-center shrink-0 text-2xl">
                      {pack.icon}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 truncate">
                        <Typography.Body size="sm" className="font-medium truncate">
                          {pack.name}
                        </Typography.Body>
                        {pack.isPremium && (
                          <Lock className="w-3 h-3 text-amber-300 shrink-0" />
                        )}
                      </div>
                      <Typography.Caption className="text-white/50 truncate block">
                        {pack.description}
                      </Typography.Caption>
                      <div className="flex items-center gap-2 mt-1.5 nova-caption text-white/40">
                        <span>{pack.stickerCount} {t('stickers.stickers', 'stickers')}</span>
                        <span>·</span>
                        <span>{formatBytes(pack.sizeBytes || 0)}</span>
                        {pack.isPremium && (
                          <span className="text-amber-300">{t('stickers.premium', 'Premium')}</span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setShowPackDetails(pack)}
                      className="p-1.5 rounded-lg text-white/40 hover:text-white hover:bg-white/10 transition cursor-pointer"
                      title={t('common.details', 'Details')}
                      aria-label={t('common.details', 'Details')}
                    >
                      <InfoCircle className="w-4 h-4" />
                    </button>

                    <button
                      type="button"
                      onClick={() => handleInstallPack(pack)}
                      disabled={isInstalled || isInstalling || isLocked}
                      className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg nova-caption font-semibold transition cursor-pointer shrink-0 ${
                        isInstalled
                          ? 'bg-emerald-500/20 border border-emerald-500/30 text-emerald-400 cursor-default'
                          : isInstalling
                          ? 'bg-[var(--nova-accent-color)]/20 border border-[var(--nova-accent-color)]/30 text-[var(--nova-accent-color)] cursor-wait'
                          : isLocked
                          ? 'bg-white/5 border border-white/10 text-white/40 cursor-not-allowed'
                          : 'bg-[var(--nova-accent-color)] text-white hover:brightness-110'
                      }`}
                      title={isInstalled ? t('stickers.installed', 'Installed') : isLocked ? t('stickers.premiumRequired', 'Premium required') : t('stickers.download', 'Download')}
                    >
                      <Download className="w-3.5 h-3.5" />
                      {isInstalled ? (
                        t('stickers.installed', 'Installed')
                      ) : isInstalling ? (
                        t('stickers.downloading', 'Downloading...')
                      ) : (
                        t('stickers.download', 'Download')
                      )}
                    </button>
                  </div>
                </div>

                {/* Tags */}
                {pack.tags && pack.tags.length > 0 && (
                  <div className="flex flex-wrap gap-1 mt-2">
                    {pack.tags.slice(0, 4).map((tag) => (
                      <span
                        key={tag}
                        className="px-1.5 py-0.5 rounded nova-caption bg-white/5 text-white/50 border border-white/10"
                      >
                        {tag}
                      </span>
                    ))}
                    {pack.tags.length > 4 && (
                      <span className="px-1.5 py-0.5 rounded nova-caption bg-white/5 text-white/40 border border-white/10">
                        +{pack.tags.length - 4}
                      </span>
                    )}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* Pack Details Modal */}
      {showPackDetails && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in">
          <div className="relative w-full max-w-md bg-[#141520] border border-white/10 rounded-3xl shadow-2xl overflow-hidden animate-in zoom-in-95">
            <div className="flex items-center justify-between p-4 border-b border-white/10">
              <Typography.Title size="md" className="flex items-center gap-2">
                <Package className="w-5 h-5 text-[var(--nova-accent-color)]" />
                {showPackDetails.name}
              </Typography.Title>
              <button
                type="button"
                onClick={() => setShowPackDetails(null)}
                className="p-1.5 rounded-lg text-white/40 hover:text-white hover:bg-white/10 transition cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 space-y-4 max-h-[60vh] overflow-y-auto">
              <div className="flex items-center gap-3">
                <div className="w-16 h-16 rounded-xl bg-black/20 border border-white/10 flex items-center justify-center text-4xl">
                  {showPackDetails.icon}
                </div>
                <div>
                  <Typography.Body size="sm" className="font-medium">
                    {showPackDetails.stickerCount} {t('stickers.stickers', 'stickers')}
                  </Typography.Body>
                  <Typography.Caption className="text-white/50">
                    {formatBytes(showPackDetails.sizeBytes || 0)}
                  </Typography.Caption>
                  {showPackDetails.isPremium && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-400/20 border border-amber-400/30 text-amber-300 nova-caption font-medium mt-1">
                      <Lock className="w-2.5 h-2.5" />
                      {t('stickers.premium', 'Premium')}
                    </span>
                  )}
                </div>
              </div>

              <Typography.Caption className="text-white/70">{showPackDetails.description}</Typography.Caption>

              <div className="flex flex-wrap gap-1">
                {showPackDetails.tags?.map((tag) => (
                  <span
                    key={tag}
                    className="px-2 py-0.5 rounded-full bg-white/5 text-white/60 nova-caption border border-white/10"
                  >
                    {tag}
                  </span>
                ))}
              </div>

              <div className="pt-2 border-t border-white/10">
                <button
                  type="button"
                  onClick={() => handleInstallPack(showPackDetails)}
                  disabled={installedPackIds.has(showPackDetails.id) || installingPackId === showPackDetails.id || (showPackDetails.isPremium && !premium)}
                  className={`w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl text-sm font-semibold transition cursor-pointer ${
                    installedPackIds.has(showPackDetails.id)
                      ? 'bg-emerald-500/20 border border-emerald-500/30 text-emerald-400 cursor-default'
                      : installingPackId === showPackDetails.id
                      ? 'bg-[var(--nova-accent-color)]/20 border border-[var(--nova-accent-color)]/30 text-[var(--nova-accent-color)] cursor-wait'
                      : showPackDetails.isPremium && !premium
                      ? 'bg-white/5 border border-white/10 text-white/40 cursor-not-allowed'
                      : 'bg-[var(--nova-accent-color)] text-white hover:brightness-110'
                  }`}
                >
                  <Download className="w-4 h-4" />
                  {installedPackIds.has(showPackDetails.id) ? t('stickers.installed', 'Installed') : installingPackId === showPackDetails.id ? t('stickers.downloading', 'Downloading...') : t('stickers.download', 'Download')}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default StickerCatalog;
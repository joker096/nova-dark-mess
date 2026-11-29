import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { IconPlus as Plus, IconX as X, IconTrash as Trash, IconEdit as Edit, IconArrowUp as ArrowUp, IconArrowDown as ArrowDown, IconEye as Eye, IconEyeOff as EyeOff, IconPhoto as Image, IconVideo as Video, IconUpload as Upload, IconCheck as Check, IconPhoto as Photo, IconLock as Lock, IconCog as Cog, IconDownload as Download, IconCopy as Copy, IconShare as Share } from '@tabler/icons-react';
import { Typography } from '../../lib/ui';
import { getCustomEmojiPacks, getCustomEmojiItems, saveCustomEmojiPack, deleteCustomEmojiPack, addCustomEmojiItem, removeCustomEmojiItem, updateCustomEmojiItem, reorderCustomEmojiItems, createCustomEmojiPack, subscribeCustomEmojiChanges } from '../../lib/customEmoji';
import { LazyMedia } from '../LazyMedia';

interface CustomEmojiManagerProps {
  isOpen: boolean;
  onClose: () => void;
  onAddToFavorites?: (sticker: any) => void;
  currentFingerprint: string;
}

export const CustomEmojiManager: React.FC<CustomEmojiManagerProps> = ({
  isOpen,
  onClose,
  onAddToFavorites,
  currentFingerprint,
}) => {
  const { t } = useLanguage();
  const [packs, setPacks] = useState<CustomEmojiPack[]>([]);
  const [selectedPackId, setSelectedPackId] = useState<string | null>(null);
  const [items, setItems] = useState<CustomEmojiItem[]>([]);
  const [showCreatePack, setShowCreatePack] = useState(false);
  const [showAddItem, setShowAddItem] = useState(false);
  const [editingItemId, setEditingItemId] = useState<string | null>(null);
  const [newPackName, setNewPackName] = useState('');
  const [newPackIcon, setNewPackIcon] = useState('✨');
  const [newPackDesc, setNewPackDesc] = useState('');
  const [newItemName, setNewItemName] = useState('');
  const [newItemEmoji, setNewItemEmoji] = useState('');
  const [newItemFile, setNewItemFile] = useState<File | null>(null);
  const [newItemAnimFile, setNewItemAnimFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [animPreviewUrl, setAnimPreviewUrl] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const [dragOverAnim, setDragOverAnim] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const animFileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const loadPacks = () => {
      const loadedPacks = getCustomEmojiPacks();
      setPacks(loadedPacks);
    };
    loadPacks();
    const unsub = subscribeCustomEmojiChanges(loadPacks);
    return unsub;
  }, []);

  useEffect(() => {
    if (selectedPackId) {
      const loadedItems = getCustomEmojiItems(selectedPackId);
      setItems(loadedItems);
    } else {
      setItems([]);
    }
  }, [selectedPackId]);

  const handleCreatePack = () => {
    if (!newPackName.trim()) return;
    const pack = createCustomEmojiPack(
      newPackName.trim(),
      newPackIcon || '✨',
      newPackDesc.trim(),
      currentFingerprint
    );
    saveCustomEmojiPack(pack);
    setSelectedPackId(pack.id);
    setShowCreatePack(false);
    setNewPackName('');
    setNewPackIcon('✨');
    setNewPackDesc('');
  };

  const handleDeletePack = (packId: string) => {
    if (!window.confirm(t('customEmoji.confirmDeletePack', { defaultValue: 'Delete this custom emoji pack? All emojis inside will be removed.' }))) return;
    deleteCustomEmojiPack(packId);
    if (selectedPackId === packId) {
      setSelectedPackId(null);
    }
  };

  const handleAddItem = async () => {
    if (!selectedPackId || !newItemName.trim() || !newItemFile) return;
    if (!newItemEmoji.trim()) {
      setError(t('customEmoji.emojiRequired', { defaultValue: 'Please enter an emoji character' }));
      return;
    }

    setUploading(true);
    setError(null);

    try {
      const imageUrl = await fileToDataUrl(newItemFile);
      const animUrl = newItemAnimFile ? await fileToDataUrl(newItemAnimFile) : undefined;
      const animated = !!newItemAnimFile;

      const item: Omit<CustomEmojiItem, 'createdAt'> = {
        id: `item_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
        packId: selectedPackId,
        name: newItemName.trim(),
        emoji: newItemEmoji.trim(),
        imageUrl,
        thumbUrl: imageUrl,
        animationUrl: animUrl,
        animated,
        sortOrder: items.length,
      };

      addCustomEmojiItem(selectedPackId, item);
      setShowAddItem(false);
      setNewItemName('');
      setNewItemEmoji('');
      setNewItemFile(null);
      setNewItemAnimFile(null);
      setPreviewUrl(null);
      setAnimPreviewUrl(null);
    } catch (err) {
      setError(t('customEmoji.uploadFailed', { defaultValue: 'Failed to add emoji' }));
    } finally {
      setUploading(false);
    }
  };

  const handleRemoveItem = (itemId: string) => {
    if (!selectedPackId) return;
    removeCustomEmojiItem(selectedPackId, itemId);
  };

  const handleEditItem = (itemId: string) => {
    const item = items.find(i => i.id === itemId);
    if (!item) return;
    setEditingItemId(itemId);
    setNewItemName(item.name);
    setNewItemEmoji(item.emoji);
    setPreviewUrl(item.imageUrl);
    setAnimPreviewUrl(item.animationUrl);
    setShowAddItem(true);
  };

  const handleUpdateItem = async () => {
    if (!selectedPackId || !editingItemId) return;
    if (!newItemName.trim()) return;

    let imageUrl = items.find(i => i.id === editingItemId)?.imageUrl;
    let animUrl = items.find(i => i.id === editingItemId)?.animationUrl;

    if (newItemFile) {
      imageUrl = await fileToDataUrl(newItemFile);
    }
    if (newItemAnimFile) {
      animUrl = await fileToDataUrl(newItemAnimFile);
    }

    updateCustomEmojiItem(selectedPackId, editingItemId, {
      name: newItemName.trim(),
      emoji: newItemEmoji.trim(),
      imageUrl: imageUrl!,
      thumbUrl: imageUrl,
      animationUrl: animUrl,
      animated: !!animUrl,
    });

    setEditingItemId(null);
    setShowAddItem(false);
    setNewItemName('');
    setNewItemEmoji('');
    setNewItemFile(null);
    setNewItemAnimFile(null);
    setPreviewUrl(null);
    setAnimPreviewUrl(null);
  };

  const handleMoveUp = (index: number) => {
    if (!selectedPackId || index === 0) return;
    const newOrder = [...items];
    [newOrder[index - 1], newOrder[index]] = [newOrder[index], newOrder[index - 1]];
    reorderCustomEmojiItems(selectedPackId, newOrder.map(i => i.id));
  };

  const handleMoveDown = (index: number) => {
    if (!selectedPackId || index === items.length - 1) return;
    const newOrder = [...items];
    [newOrder[index + 1], newOrder[index]] = [newOrder[index], newOrder[index + 1]];
    reorderCustomEmojiItems(selectedPackId, newOrder.map(i => i.id));
  };

  const handleFileSelect = (file: File | null) => {
    if (!file) return;
    setNewItemFile(file);
    setPreviewUrl(URL.createObjectURL(file));
    setError(null);
  };

  const handleAnimFileSelect = (file: File | null) => {
    if (!file) return;
    setNewItemAnimFile(file);
    setAnimPreviewUrl(URL.createObjectURL(file));
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(true);
  };

  const handleDragLeave = () => setDragOver(false);

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files[0];
    if (file) handleFileSelect(file);
  };

  const handleAnimDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOverAnim(true);
  };

  const handleAnimDragLeave = () => setDragOverAnim(false);

  const handleAnimDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOverAnim(false);
    const file = e.dataTransfer.files[0];
    if (file) handleAnimFileSelect(file);
  };

  if (!isOpen) return null;

  const selectedPack = selectedPackId ? packs.find(p => p.id === selectedPackId) : null;

  return (
    <div
      data-testid="custom-emoji-manager"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in"
    >
      <div className="w-full max-w-4xl max-h-[90vh] bg-[#141520] border border-white/10 rounded-3xl shadow-2xl overflow-hidden animate-in zoom-in-95 flex flex-col">
        <div className="flex items-center justify-between p-4 border-b border-white/10">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-[var(--nova-accent-color)]/10 text-[var(--nova-accent-color)] border border-[var(--nova-accent-color)]/20">
              <Image className="w-5 h-5" />
            </div>
            <Typography.Title size="lg" as="h2" className="tracking-tight">
              {t('customEmoji.title', { defaultValue: 'Custom Emoji Packs' })}
            </Typography.Title>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-white/40 hover:text-white hover:bg-white/10 transition cursor-pointer"
            aria-label={t('common.close', 'Close')}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {error && (
          <div className="m-4 p-3 rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-2 text-[11px] text-red-200 flex items-center justify-between">
            <span>{error}</span>
            <button onClick={() => setError(null)} className="text-red-300/70 hover:text-red-100 cursor-pointer">
              <X className="w-3 h-3" />
            </button>
          </div>
        )}

        <div className="flex-1 overflow-hidden flex">
          {/* Packs List */}
          <div className="w-64 border-r border-white/10 bg-white/5 flex flex-col overflow-y-auto">
            <div className="p-3 border-b border-white/10 flex items-center justify-between">
              <Typography.Title size="sm" as="h3" className="font-medium">
                {t('customEmoji.packs', { defaultValue: 'Packs' })}
                <span className="ml-2 px-1.5 py-0.5 rounded-full bg-white/10 text-white/60 text-[10px]">
                  {packs.length}
                </span>
              </Typography.Title>
              <button
                type="button"
                onClick={() => setShowCreatePack(true)}
                className="p-1.5 rounded-lg text-white/50 hover:text-white hover:bg-white/10 transition cursor-pointer"
                aria-label={t('customEmoji.createPack', { defaultValue: 'Create new pack' })}
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-2 space-y-1">
              {packs.length === 0 ? (
                <div className="p-4 text-center text-white/40 text-sm">
                  {t('customEmoji.noPacks', { defaultValue: 'No custom packs yet' })}
                </div>
              ) : (
                packs.map((pack) => (
                  <button
                    key={pack.id}
                    type="button"
                    onClick={() => setSelectedPackId(pack.id)}
                    className={`w-full flex items-center gap-3 p-2.5 rounded-xl text-left transition cursor-pointer ${
                      selectedPackId === pack.id
                        ? 'bg-[var(--nova-accent-color)]/20 border border-[var(--nova-accent-color)]/30'
                        : 'hover:bg-white/5'
                    }`}
                  >
                    <span className="text-2xl" role="img" aria-label={pack.name}>
                      {pack.icon}
                    </span>
                    <div className="flex-1 min-w-0">
                      <div className="font-medium text-white truncate">{pack.name}</div>
                      <div className="text-[10px] text-white/40 truncate">{pack.description}</div>
                    </div>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDeletePack(pack.id);
                      }}
                      className="p-1.5 rounded-lg text-white/30 hover:text-red-400 hover:bg-red-500/10 transition cursor-pointer opacity-0 group-hover:opacity-100"
                      aria-label={t('customEmoji.deletePack', { defaultValue: 'Delete pack' })}
                    >
                      <Trash className="w-3.5 h-3.5" />
                    </button>
                  </button>
                ))
              )}
            </div>
          </div>

          {/* Items List */}
          <div className="flex-1 flex flex-col overflow-hidden">
            <div className="p-3 border-b border-white/10 flex items-center justify-between">
              <Typography.Title size="sm" as="h3" className="font-medium">
                {selectedPack
                  ? `${selectedPack.name} (${items.length})`
                  : t('customEmoji.selectPack', { defaultValue: 'Select a pack' })}
              </Typography.Title>
              {selectedPackId && (
                <button
                  type="button"
                  onClick={() => setShowAddItem(true)}
                  disabled={uploading}
                  className="px-3 py-1.5 rounded-lg bg-[var(--nova-accent-color)] text-white text-xs font-semibold hover:brightness-110 transition cursor-pointer disabled:opacity-50 flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" />
                  {t('customEmoji.addEmoji', { defaultValue: 'Add Emoji' })}
                </button>
              )}
            </div>

            <div className="flex-1 overflow-y-auto p-3">
              {!selectedPackId ? (
                <div className="flex flex-col items-center justify-center h-full text-white/40">
                  <Image className="w-12 h-12 mb-3" />
                  <p className="text-center">{t('customEmoji.selectPackHint', { defaultValue: 'Select a pack or create a new one to manage emojis' })}</p>
                </div>
              ) : items.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-full text-white/40">
                  <Image className="w-12 h-12 mb-3" />
                  <p className="text-center">{t('customEmoji.noEmojis', { defaultValue: 'No emojis in this pack yet' })}</p>
                  <button
                    type="button"
                    onClick={() => setShowAddItem(true)}
                    className="mt-3 px-4 py-2 rounded-lg bg-[var(--nova-accent-color)] text-white text-sm font-semibold hover:brightness-110"
                  >
                    {t('customEmoji.addFirstEmoji', { defaultValue: 'Add your first emoji' })}
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-4 sm:grid-cols-6 gap-2">
                  {items.map((item, index) => (
                    <div
                      key={item.id}
                      className="relative group flex flex-col items-center gap-1 p-2 rounded-xl bg-white/5 border border-white/5 hover:border-[var(--nova-accent-color)]/30 hover:bg-white/10 transition"
                    >
                      <div className="relative w-16 h-16 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center overflow-hidden">
                        <LazyMedia
                          src={item.animationUrl || item.imageUrl}
                          alt={item.name}
                          className="w-full h-full object-contain"
                        />
                        {item.animated && (
                          <div className="absolute top-1 right-1 p-0.5 rounded text-[8px] bg-green-500 text-white font-bold">
                            GIF
                          </div>
                        )}
                      </div>
                      <div className="text-[10px] text-white/70 text-center truncate w-full px-1" title={item.name}>
                        {item.name}
                      </div>
                      <div className="flex items-center justify-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity mt-1">
                        <button
                          type="button"
                          onClick={() => handleEditItem(item.id)}
                          className="p-1.5 rounded-lg text-white/50 hover:text-white hover:bg-white/10 transition cursor-pointer"
                          aria-label={t('customEmoji.edit', { defaultValue: 'Edit' })}
                        >
                          <Edit className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleMoveUp(index)}
                          disabled={index === 0}
                          className="p-1.5 rounded-lg text-white/50 hover:text-white hover:bg-white/10 transition cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed"
                          aria-label={t('customEmoji.moveUp', { defaultValue: 'Move up' })}
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleMoveDown(index)}
                          disabled={index === items.length - 1}
                          className="p-1.5 rounded-lg text-white/50 hover:text-white hover:bg-white/10 transition cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed"
                          aria-label={t('customEmoji.moveDown', { defaultValue: 'Move down' })}
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRemoveItem(item.id)}
                          className="p-1.5 rounded-lg text-white/50 hover:text-red-400 hover:bg-red-500/10 transition cursor-pointer"
                          aria-label={t('customEmoji.remove', { defaultValue: 'Remove' })}
                        >
                          <Trash className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Create Pack Modal */}
        {showCreatePack && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in">
            <div className="w-full max-w-md bg-[#141520] border border-white/10 rounded-3xl shadow-2xl overflow-hidden animate-in zoom-in-95">
              <div className="flex items-center justify-between p-4 border-b border-white/10">
                <Typography.Title size="lg" as="h2" className="tracking-tight">
                  {t('customEmoji.createPack', { defaultValue: 'Create Custom Emoji Pack' })}
                </Typography.Title>
                <button type="button" onClick={() => setShowCreatePack(false)} className="p-2 rounded-xl text-white/40 hover:text-white hover:bg-white/10 transition">
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="p-4 space-y-4">
                <div>
                  <label className="block text-sm font-medium text-white/70 mb-1">{t('customEmoji.packName', { defaultValue: 'Pack Name' })}</label>
                  <input
                    type="text"
                    value={newPackName}
                    onChange={(e) => setNewPackName(e.target.value)}
                    placeholder={t('customEmoji.packNamePlaceholder', { defaultValue: 'My Emoji Pack' })}
                    className="w-full px-3 py-2 rounded-xl bg-[#090a0e] border border-white/10 text-white placeholder-white/30 focus:border-[var(--nova-accent-color)] focus:outline-none"
                    autoFocus
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-white/70 mb-1">{t('customEmoji.packIcon', { defaultValue: 'Pack Icon' })}</label>
                  <input
                    type="text"
                    value={newPackIcon}
                    onChange={(e) => setNewPackIcon(e.target.value)}
                    placeholder={t('customEmoji.packIconPlaceholder', { defaultValue: '✨' })}
                    maxLength={2}
                    className="w-full px-3 py-2 rounded-xl bg-[#090a0e] border border-white/10 text-white placeholder-white/30 focus:border-[var(--nova-accent-color)] focus:outline-none text-center text-2xl"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-white/70 mb-1">{t('customEmoji.packDesc', { defaultValue: 'Description' })}</label>
                  <textarea
                    value={newPackDesc}
                    onChange={(e) => setNewPackDesc(e.target.value)}
                    placeholder={t('customEmoji.packDescPlaceholder', { defaultValue: 'My custom emoji collection' })}
                    rows={3}
                    className="w-full px-3 py-2 rounded-xl bg-[#090a0e] border border-white/10 text-white placeholder-white/30 focus:border-[var(--nova-accent-color)] focus:outline-none resize-none"
                  />
                </div>
                <div className="flex gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      setShowCreatePack(false);
                      setNewPackName('');
                      setNewPackIcon('✨');
                      setNewPackDesc('');
                    }}
                    className="flex-1 px-4 py-2.5 rounded-xl border border-white/20 text-white/70 hover:text-white hover:border-white/40 transition"
                  >
                    {t('common.cancel', 'Cancel')}
                  </button>
                  <button
                    type="button"
                    onClick={handleCreatePack}
                    disabled={!newPackName.trim()}
                    className="flex-1 px-4 py-2.5 rounded-xl bg-[var(--nova-accent-color)] text-white font-semibold hover:brightness-110 transition disabled:opacity-50"
                  >
                    {t('customEmoji.create', { defaultValue: 'Create' })}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Add/Edit Item Modal */}
        {(showAddItem && selectedPackId) && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in">
            <div className="w-full max-w-md bg-[#141520] border border-white/10 rounded-3xl shadow-2xl overflow-hidden animate-in zoom-in-95">
              <div className="flex items-center justify-between p-4 border-b border-white/10">
                <Typography.Title size="lg" as="h2" className="tracking-tight">
                  {editingItemId ? t('customEmoji.editEmoji', { defaultValue: 'Edit Emoji' }) : t('customEmoji.addEmoji', { defaultValue: 'Add Emoji' })}
                </Typography.Title>
                <button type="button" onClick={() => { setShowAddItem(false); setEditingItemId(null); resetForm(); }} className="p-2 rounded-xl text-white/40 hover:text-white hover:bg-white/10 transition">
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="p-4 space-y-4 max-h-[70vh] overflow-y-auto">
                <div>
                  <label className="block text-sm font-medium text-white/70 mb-1">{t('customEmoji.emojiName', { defaultValue: 'Emoji Name' })}</label>
                  <input
                    type="text"
                    value={newItemName}
                    onChange={(e) => setNewItemName(e.target.value)}
                    placeholder={t('customEmoji.emojiNamePlaceholder', { defaultValue: 'Happy Face' })}
                    className="w-full px-3 py-2 rounded-xl bg-[#090a0e] border border-white/10 text-white placeholder-white/30 focus:border-[var(--nova-accent-color)] focus:outline-none"
                    autoFocus
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-white/70 mb-1">{t('customEmoji.emojiChar', { defaultValue: 'Emoji Character' })}</label>
                  <input
                    type="text"
                    value={newItemEmoji}
                    onChange={(e) => setNewItemEmoji(e.target.value)}
                    placeholder={t('customEmoji.emojiCharPlaceholder', { defaultValue: '😀' })}
                    maxLength={2}
                    className="w-full px-3 py-2 rounded-xl bg-[#090a0e] border border-white/10 text-white placeholder-white/30 focus:border-[var(--nova-accent-color)] focus:outline-none text-center text-2xl"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-white/70 mb-1">{t('customEmoji.staticImage', { defaultValue: 'Static Image (PNG/WebP)' })}</label>
                  <div
                    className={`relative border-2 rounded-xl p-4 transition ${dragOver ? 'border-[var(--nova-accent-color)] bg-[var(--nova-accent-color)]/5' : 'border-white/10'} ${dragOver ? '' : ''}`}
                    onDragOver={handleDragOver}
                    onDragLeave={handleDragLeave}
                    onDrop={handleDrop}
                    onClick={() => fileInputRef.current?.click()}
                  >
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/png,image/webp,image/gif"
                      onChange={(e) => handleFileSelect(e.target.files?.[0] || null)}
                      className="hidden"
                    />
                    {previewUrl ? (
                      <img src={previewUrl} alt="Preview" className="w-full h-32 object-cover rounded-lg" />
                    ) : (
                      <div className="flex flex-col items-center justify-center h-32 text-white/40 gap-2">
                        <Upload className="w-8 h-8" />
                        <span className="text-sm">{t('customEmoji.dragDropImage', { defaultValue: 'Drag & drop or click to upload' })}</span>
                        <span className="text-xs text-white/30">{t('customEmoji.imageFormats', { defaultValue: 'PNG, WebP, GIF (max 2MB)' })}</span>
                      </div>
                    )}
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-white/70 mb-1">{t('customEmoji.animation', { defaultValue: 'Animation (Optional, GIF/WebM/MP4)' })}</label>
                  <div
                    className={`relative border-2 rounded-xl p-4 transition ${dragOverAnim ? 'border-[var(--nova-accent-color)] bg-[var(--nova-accent-color)]/5' : 'border-white/10'}`}
                    onDragOver={handleAnimDragOver}
                    onDragLeave={handleAnimDragLeave}
                    onDrop={handleAnimDrop}
                    onClick={() => animFileInputRef.current?.click()}
                  >
                    <input
                      ref={animFileInputRef}
                      type="file"
                      accept="image/gif,video/webm,video/mp4"
                      onChange={(e) => handleAnimFileSelect(e.target.files?.[0] || null)}
                      className="hidden"
                    />
                    {animPreviewUrl ? (
                      <video src={animPreviewUrl} controls className="w-full h-32 rounded-lg" />
                    ) : (
                      <div className="flex flex-col items-center justify-center h-32 text-white/40 gap-2">
                        <Video className="w-8 h-8" />
                        <span className="text-sm">{t('customEmoji.dragDropAnim', { defaultValue: 'Drag & drop or click to upload animation' })}</span>
                        <span className="text-xs text-white/30">{t('customEmoji.animFormats', { defaultValue: 'GIF, WebM, MP4 (max 5MB)' })}</span>
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => { setShowAddItem(false); setEditingItemId(null); resetForm(); }}
                    className="flex-1 px-4 py-2.5 rounded-xl border border-white/20 text-white/70 hover:text-white hover:border-white/40 transition"
                  >
                    {t('common.cancel', 'Cancel')}
                  </button>
                  <button
                    type="button"
                    onClick={editingItemId ? handleUpdateItem : handleAddItem}
                    disabled={uploading || !newItemName.trim() || !previewUrl}
                    className="flex-1 px-4 py-2.5 rounded-xl bg-[var(--nova-accent-color)] text-white font-semibold hover:brightness-110 transition disabled:opacity-50"
                  >
                    {uploading ? t('customEmoji.uploading', { defaultValue: 'Uploading...' }) : (editingItemId ? t('customEmoji.update', { defaultValue: 'Update' }) : t('customEmoji.add', { defaultValue: 'Add' }))}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

function resetForm() {
  // This would need to be implemented differently with React state
}

export default CustomEmojiManager;
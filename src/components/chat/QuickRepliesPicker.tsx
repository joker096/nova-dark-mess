import React, { useState, useCallback, useEffect, useMemo } from 'react';
import { IconX as X, IconSearch as Search, IconPlus as Plus, IconCategory as Category, IconEdit as Edit, IconTrash as Trash, IconCopy as Copy, IconClipboardText, IconSend, IconLayoutGrid } from '@tabler/icons-react';
import { createPortal } from 'react-dom';
import { useLanguage } from '../../context/LanguageContext';
import { 
  getQuickReplies, 
  getQuickRepliesByCategory, 
  addQuickReply, 
  updateQuickReply, 
  removeQuickReply,
  incrementQuickReplyUse,
  type QuickReply 
} from '../../lib/ui';
import { QUICK_REPLIES_CATEGORIES } from '../../lib/quickReplies';
import { hapticLight } from '../../lib/ui/haptics';
import { Typography } from '../../lib/ui';

interface QuickRepliesPickerProps {
  isOpen: boolean;
  onClose: () => void;
  onSelect: (text: string) => void;
  onAddToMessage?: (text: string) => void;
  insertInsteadOfSend?: boolean;
}

const CATEGORIES = ['All', 'General', 'Work', 'Personal', 'Support', 'Custom'];

export const QuickRepliesPicker: React.FC<QuickRepliesPickerProps> = ({
  isOpen,
  onClose,
  onSelect,
  onAddToMessage,
  insertInsteadOfSend = false,
}) => {
  const { t } = useLanguage();
  const [replies, setReplies] = useState<QuickReply[]>(() => getQuickReplies());
  const [activeCategory, setActiveCategory] = useState<string>('All');
  const [search, setSearch] = useState('');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingReply, setEditingReply] = useState<QuickReply | null>(null);
  const [newReplyName, setNewReplyName] = useState('');
  const [newReplyText, setNewReplyText] = useState('');
  const [newReplyCategory, setNewReplyCategory] = useState('General');
  const [error, setError] = useState<string | null>(null);

  // Listen for updates from other components
  useEffect(() => {
    const handleUpdate = () => setReplies(getQuickReplies());
    window.addEventListener('quick-replies-updated', handleUpdate);
    return () => window.removeEventListener('quick-replies-updated', handleUpdate);
  }, []);

  const filteredReplies = useMemo(() => {
    let filtered = replies;
    if (activeCategory !== 'All') {
      filtered = filtered.filter(r => r.category === activeCategory);
    }
    if (search.trim()) {
      const q = search.toLowerCase().trim();
      filtered = filtered.filter(r =>
        r.name.toLowerCase().includes(q) ||
        r.text.toLowerCase().includes(q)
      );
    }
    return filtered;
  }, [replies, activeCategory, search]);

  const handleSelect = useCallback((reply: QuickReply) => {
    incrementQuickReplyUse(reply.id);
    setReplies(getQuickReplies());
    hapticLight();
    
    if (insertInsteadOfSend) {
      onAddToMessage?.(reply.text);
    } else {
      onSelect(reply.text);
    }
    
    if (!insertInsteadOfSend) {
      onClose();
    }
  }, [onSelect, onAddToMessage, insertInsteadOfSend, onClose]);

  const handleCreate = () => {
    if (!newReplyName.trim() || !newReplyText.trim()) {
      setError(t('quickReplies.fillAllFields', { defaultValue: 'Please fill all fields' }));
      return;
    }
    addQuickReply({
      name: newReplyName.trim(),
      text: newReplyText.trim(),
      category: newReplyCategory,
    });
    setShowCreateModal(false);
    setNewReplyName('');
    setNewReplyText('');
    setNewReplyCategory('General');
    window.dispatchEvent(new CustomEvent('quick-replies-updated'));
  };

  const handleUpdate = (reply: QuickReply) => {
    updateQuickReply(reply.id, { name: newReplyName.trim(), text: newReplyText.trim(), category: newReplyCategory });
    setEditingReply(null);
    setNewReplyName('');
    setNewReplyText('');
    setNewReplyCategory('General');
    window.dispatchEvent(new CustomEvent('quick-replies-updated'));
  };

  const handleDelete = (id: string) => {
    if (window.confirm(t('quickReplies.confirmDelete', { defaultValue: 'Delete this quick reply?' }))) {
      removeQuickReply(id);
      setReplies(getQuickReplies());
      window.dispatchEvent(new CustomEvent('quick-replies-updated'));
    }
  };

  const handleEdit = (reply: QuickReply) => {
    setEditingReply(reply);
    setNewReplyName(reply.name);
    setNewReplyText(reply.text);
    setNewReplyCategory(reply.category || 'General');
    setShowCreateModal(true);
  };

  return createPortal(
    <>
      <div
        className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-3 animate-in fade-in"
        onClick={onClose}
      >
        <div
          className="w-full max-w-md max-h-[85vh] bg-[var(--nova-surface)] border border-[var(--nova-border-subtle)] rounded-xl shadow-lg overflow-hidden animate-in zoom-in-95 flex flex-col"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="flex items-center justify-between p-4 border-b border-white/10">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-xl bg-[var(--nova-accent-color)]/10 text-[var(--nova-accent-color)] border border-[var(--nova-accent-color)]/20">
                <IconClipboardText className="w-5 h-5" />
              </div>
              <Typography.Title size="lg" as="h2" className="tracking-tight">
                {t('quickReplies.title', { defaultValue: 'Quick Replies' })}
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

          {/* Search & Category Filter */}
          <div className="p-3 border-b border-white/10 space-y-3">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/30" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={t('quickReplies.search', { defaultValue: 'Search quick replies...' })}
                className="w-full pl-10 pr-3 py-2 rounded-xl bg-[#090a0e] border border-white/10 text-white placeholder-white/30 focus:border-[var(--nova-accent-color)] focus:outline-none"
              />
            </div>
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setActiveCategory(cat)}
                  className={`shrink-0 px-3 py-1.5 rounded-xl text-xs font-semibold transition cursor-pointer ${activeCategory === cat
                    ? 'bg-[var(--nova-accent-color)] text-white shadow-md shadow-[var(--nova-accent-color)]/30'
                    : 'bg-white/5 text-white/60 hover:text-white hover:bg-white/10'
                  }`}
                >
                  {cat === 'All' ? <IconLayoutGrid className="w-3.5 h-3.5 mr-1" /> : <Category className="w-3.5 h-3.5 mr-1" />}
                  {t(`quickReplies.category.${cat.toLowerCase()}`, { defaultValue: cat })}
                </button>
              ))}
            </div>
          </div>

          {/* Replies List */}
          <div className="flex-1 overflow-y-auto p-3">
            {filteredReplies.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full text-white/40 text-sm">
                <IconClipboardText className="w-12 h-12 mb-3 text-white/20" />
                <p>{search || activeCategory !== 'All' 
                  ? t('quickReplies.noResults', { defaultValue: 'No quick replies found' })
                  : t('quickReplies.empty', { defaultValue: 'No quick replies yet. Create your first one!' })}</p>
                {!search && activeCategory === 'All' && (
                  <button
                    type="button"
                    onClick={() => setShowCreateModal(true)}
                    className="mt-3 px-4 py-2 rounded-lg bg-[var(--nova-accent-color)] text-white text-sm font-semibold hover:brightness-110"
                  >
                    <Plus className="w-4 h-4 mr-1" />
                    {t('quickReplies.createFirst', { defaultValue: 'Create your first quick reply' })}
                  </button>
                )}
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-2">
                {filteredReplies.map((reply) => (
                  <div
                    key={reply.id}
                    className="relative group bg-[#10111a] border border-white/10 rounded-xl p-3 hover:border-[var(--nova-accent-color)]/30 hover:bg-white/5 transition"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="font-medium text-white truncate">{reply.name}</span>
                          {reply.category && (
                            <span className="px-2 py-0.5 rounded-full bg-white/10 nova-caption text-white/60">
                              {reply.category}
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-white/70 line-clamp-2 break-words">{reply.text}</p>
                        <div className="flex items-center gap-2 mt-2 nova-caption text-white/40">
                          <span>{reply.useCount} {t('quickReplies.uses', { defaultValue: 'uses' })}</span>
                          <span>•</span>
                          <span>{new Date(reply.updatedAt).toLocaleDateString()}</span>
                        </div>
                      </div>
                      <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button
                          type="button"
                          onClick={() => handleEdit(reply)}
                          className="p-1.5 rounded-lg text-white/40 hover:text-white hover:bg-white/10 transition cursor-pointer"
                          aria-label={t('common.edit', 'Edit')}
                        >
                          <Edit className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            incrementQuickReplyUse(reply.id);
                            setReplies(getQuickReplies());
                            hapticLight();
                            if (insertInsteadOfSend) {
                              onAddToMessage?.(reply.text);
                            } else {
                              onSelect(reply.text);
                            }
                            if (!insertInsteadOfSend) onClose();
                          }}
                          className="p-1.5 rounded-lg text-white/40 hover:text-[var(--nova-accent-color)] hover:bg-[var(--nova-accent-color)]/10 transition cursor-pointer"
                          aria-label={insertInsteadOfSend ? t('quickReplies.insert', { defaultValue: 'Insert' }) : t('quickReplies.send', { defaultValue: 'Send' })}
                        >
                          {insertInsteadOfSend ? <Copy className="w-4 h-4" /> : <IconSend className="w-4 h-4" />}
                        </button>
                        <button
                          type="button"
                          onClick={(e) => { e.stopPropagation(); handleDelete(reply.id); }}
                          className="p-1.5 rounded-lg text-white/40 hover:text-red-400 hover:bg-red-500/10 transition cursor-pointer"
                          aria-label={t('common.delete', 'Delete')}
                        >
                          <Trash className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Create/Edit Modal */}
          {(showCreateModal || editingReply) && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in">
              <div className="w-full max-w-md bg-[var(--nova-surface)] border border-[var(--nova-border-subtle)] rounded-xl shadow-lg overflow-hidden animate-in zoom-in-95">
                <div className="flex items-center justify-between p-4 border-b border-white/10">
                  <Typography.Title size="lg" as="h2" className="tracking-tight">
                    {editingReply ? t('quickReplies.edit', { defaultValue: 'Edit Quick Reply' }) : t('quickReplies.create', { defaultValue: 'Create Quick Reply' })}
                  </Typography.Title>
                  <button type="button" onClick={() => { setShowCreateModal(false); setEditingReply(null); resetForm(); }} className="p-2 rounded-xl text-white/40 hover:text-white hover:bg-white/10 transition">
                    <X className="w-5 h-5" />
                  </button>
                </div>
                <div className="p-4 space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-white/70 mb-1">{t('quickReplies.name', { defaultValue: 'Name' })}</label>
                    <input
                      type="text"
                      value={newReplyName}
                      onChange={(e) => setNewReplyName(e.target.value)}
                      placeholder={t('quickReplies.namePlaceholder', { defaultValue: 'e.g., "Meeting confirmation"' })}
                      className="w-full px-3 py-2 rounded-xl bg-[#090a0e] border border-white/10 text-white placeholder-white/30 focus:border-[var(--nova-accent-color)] focus:outline-none"
                      maxLength={50}
                      autoFocus
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-white/70 mb-1">{t('quickReplies.text', { defaultValue: 'Template Text' })}</label>
                    <textarea
                      value={newReplyText}
                      onChange={(e) => setNewReplyText(e.target.value)}
                      placeholder={t('quickReplies.textPlaceholder', { defaultValue: 'Your quick reply text...' })}
                      rows={4}
                      className="w-full px-3 py-2 rounded-xl bg-[#090a0e] border border-white/10 text-white placeholder-white/30 focus:border-[var(--nova-accent-color)] focus:outline-none resize-none"
                      maxLength={500}
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-white/70 mb-1">{t('quickReplies.category', { defaultValue: 'Category' })}</label>
                    <select
                      value={newReplyCategory}
                      onChange={(e) => setNewReplyCategory(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-[#090a0e] border border-white/10 text-white placeholder-white/30 focus:border-[var(--nova-accent-color)] focus:outline-none appearance-none"
                    >
                      {QUICK_REPLIES_CATEGORIES.filter(c => c !== 'All').map((cat) => (
                        <option key={cat} value={cat}>{t(`quickReplies.category.${cat.toLowerCase()}`, { defaultValue: cat })}</option>
                      ))}
                    </select>
                  </div>
                  {error && (
                    <p className="nova-caption text-red-400" role="alert">{error}</p>
                  )}
                  <div className="flex gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => { setShowCreateModal(false); setEditingReply(null); resetForm(); }}
                      className="flex-1 px-4 py-2.5 rounded-xl border border-white/20 text-white/70 hover:text-white hover:border-white/40 transition"
                    >
                      {t('common.cancel', 'Cancel')}
                    </button>
                    <button
                      type="button"
                      onClick={editingReply ? () => handleUpdate(editingReply) : handleCreate}
                      disabled={!newReplyName.trim() || !newReplyText.trim()}
                      className="flex-1 px-4 py-2.5 rounded-xl bg-[var(--nova-accent-color)] text-white font-semibold hover:brightness-110 transition disabled:opacity-50"
                    >
                      {editingReply ? t('quickReplies.update', { defaultValue: 'Update' }) : t('quickReplies.create', { defaultValue: 'Create' })}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </>,
    document.body,
  );
};

function resetForm() {
  // This would need to be implemented differently with React state
}

export default QuickRepliesPicker;
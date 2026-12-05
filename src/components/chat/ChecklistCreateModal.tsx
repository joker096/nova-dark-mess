import React, { useState, useCallback } from 'react';
import { IconCheck as Check, IconX as X, IconPlus as Plus, IconTrash as Trash, IconGripVertical as Grip, IconChevronUp, IconChevronDown, IconEdit, IconTrash as TrashIcon } from '@tabler/icons-react';
import { createPortal } from 'react-dom';
import { hapticLight } from '../../lib/ui/haptics';
import { Typography } from '../../lib/ui';
import { ChecklistData, ChecklistItem } from '../../types/messenger';
import type { TFunction } from 'i18next';

interface ChecklistCreateModalProps {
  onClose: () => void;
  onCreate: (checklist: ChecklistData) => void;
  t: TFunction;
}

const generateId = () => `${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;

export const ChecklistCreateModal: React.FC<ChecklistCreateModalProps> = ({
  onClose,
  onCreate,
  t,
}) => {
  const [title, setTitle] = useState('');
  const [items, setItems] = useState<ChecklistItem[]>([{ id: generateId(), text: '', checked: false }]);
  const [error, setError] = useState<string | null>(null);

  const addItem = useCallback(() => {
    setItems((prev) => [...prev, { id: generateId(), text: '', checked: false }]);
  }, []);

  const removeItem = useCallback((id: string) => {
    setItems((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const updateItem = useCallback((id: string, text: string) => {
    setItems((prev) => prev.map((item) => (item.id === id ? { ...item, text } : item)));
  }, []);

  const moveItem = useCallback((fromIndex: number, toIndex: number) => {
    setItems((prev) => {
      const newItems = [...prev];
      const [removed] = newItems.splice(fromIndex, 1);
      newItems.splice(toIndex, 0, removed);
      return newItems;
    });
  }, []);

  const handleSubmit = () => {
    const validItems = items.filter((item) => item.text.trim());
    if (!title.trim()) {
      setError('Please enter a checklist title');
      return;
    }
    if (validItems.length === 0) {
      setError('Please add at least one item');
      return;
    }

    const checklist: ChecklistData = {
      id: `checklist_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`,
      title: title.trim(),
      items: validItems.map((item, index) => ({
        ...item,
        text: item.text.trim(),
        sortOrder: index,
      })),
    };

    onCreate(checklist);
    onClose();
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') onClose();
    if (e.key === 'Enter' && !e.shiftKey) handleSubmit();
  };

  return createPortal(
    <>
      <div
        className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[var(--nova-surface-overlay)] backdrop-blur-sm animate-in fade-in"
        onClick={onClose}
        onKeyDown={handleKeyDown}
      >
        <div
          className="w-full max-w-md max-h-[85vh] bg-[var(--nova-surface)] border border-[var(--nova-border-subtle)] rounded-xl shadow-lg overflow-hidden animate-in zoom-in-95 flex flex-col"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-center justify-between p-4 border-b border-[var(--nova-border-subtle)]">
            <Typography.Title size="lg" as="h2" className="tracking-tight">
              {t('checklist.createTitle', { defaultValue: 'Create Checklist' })}
            </Typography.Title>
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl text-white/40 hover:text-white hover:bg-white/10 transition cursor-pointer"
              aria-label={t('common.close', { defaultValue: 'Close' })}
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="p-4 space-y-4 max-h-[70vh] overflow-y-auto">
            <div>
              <label className="block text-sm font-medium text-white/70 mb-1">
                {t('checklist.titleLabel', { defaultValue: 'Title' })}
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={t('checklist.titlePlaceholder', { defaultValue: 'My Checklist' })}
                className="w-full px-3 py-2 rounded-xl bg-[#090a0e] border border-white/10 text-white placeholder-white/30 focus:border-[var(--nova-accent-color)] focus:outline-none"
                autoFocus
                maxLength={100}
              />
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Typography.Title size="sm" as="h3" className="font-medium">
                  {t('checklist.items', { defaultValue: 'Items' })}
                </Typography.Title>
                <button
                  type="button"
                  onClick={() => {
                    setItems((prev) => [...prev, { id: `${Date.now()}_${Math.random().toString(36).slice(2, 9)}`, text: '', checked: false }]);
                  }}
                  className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[var(--nova-accent-color)] text-white text-xs font-semibold hover:brightness-110 transition cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span className="text-xs">{t('checklist.addItem', { defaultValue: 'Add item' })}</span>
                </button>
              </div>

              <ul className="space-y-2 max-h-60 overflow-y-auto" role="list">
                {items.map((item, index) => (
                  <li
                    key={item.id}
                    className="flex items-center gap-2 bg-[#10111a] border border-white/10 rounded-xl p-2"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        const newItems = items.map((i) =>
                          i.id === item.id ? { ...i, checked: !i.checked } : i
                        );
                        setItems(newItems);
                      }}
                      className={`w-5 h-5 rounded-sm border border-[var(--nova-border-subtle)] flex items-center justify-center shrink-0 transition-all ${
                        item.checked
                          ? 'bg-[var(--nova-accent-color)] border-[var(--nova-accent-color)] text-[var(--nova-on-accent)]'
                          : 'bg-transparent text-[var(--nova-text-muted)] hover:border-[var(--nova-text-primary)]'
                      }`}
                    >
                      {item.checked ? <Check className="w-3 h-3 stroke-[2.5]" /> : null}
                    </button>
                    <input
                      type="text"
                      value={item.text}
                      onChange={(e) => updateItem(item.id, e.target.value)}
                      placeholder={t('checklist.itemPlaceholder', { defaultValue: 'Add item...' })}
                      className="flex-1 bg-transparent border-none text-white text-xs placeholder-white/30 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setItems((prev) => prev.filter((i) => i.id !== item.id))}
                      className="p-1.5 rounded-lg text-white/40 hover:text-red-400 hover:bg-red-500/10 transition cursor-pointer"
                      aria-label={t('common.delete', { defaultValue: 'Delete' })}
                    >
                      <Trash className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (index > 0) moveItem(index, index - 1);
                      }}
                      disabled={index === 0}
                      className="p-1.5 rounded-lg text-white/40 hover:text-white hover:bg-white/10 transition cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed"
                      aria-label={t('checklist.moveUp', { defaultValue: 'Move up' })}
                    >
                      <IconChevronUp className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (index < items.length - 1) moveItem(index, index + 1);
                      }}
                      disabled={index === items.length - 1}
                      className="p-1.5 rounded-lg text-white/40 hover:text-white hover:bg-white/10 transition cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed"
                      aria-label={t('checklist.moveDown', { defaultValue: 'Move down' })}
                    >
                      <IconChevronDown className="w-4 h-4" />
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="flex gap-2 p-4 border-t border-white/10 bg-[#0f1014]/50">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-4 py-2.5 rounded-xl border border-white/20 text-white/70 hover:text-white hover:border-white/40 transition"
            >
              {t('common.cancel', { defaultValue: 'Cancel' })}
            </button>
            <button
              type="button"
              onClick={handleSubmit}
              className="flex-1 px-4 py-2.5 rounded-xl bg-[var(--nova-accent-color)] text-white font-semibold hover:brightness-110 transition cursor-pointer"
            >
              {t('checklist.create', { defaultValue: 'Create Checklist' })}
            </button>
          </div>
        </div>
      </div>
    </>,
    document.body,
  );
};

export default ChecklistCreateModal;
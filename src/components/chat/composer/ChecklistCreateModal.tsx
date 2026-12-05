import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { IconPlus as Plus, IconX as X, IconCheck as Check } from '@tabler/icons-react';
import { Typography } from '../../../lib/ui";
import type { TFunction } from 'i18next';
import type { ChecklistData } from '../../../types/messenger';

interface ChecklistCreateModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreate: (checklist: ChecklistData) => void;
  t: TFunction<'translation', undefined>;
}

export const ChecklistCreateModal: React.FC<ChecklistCreateModalProps> = ({
  isOpen,
  onClose,
  onCreate,
  t,
}) => {
  if (!isOpen) return null;

  const [items, setItems] = useState<string[]>(['']);

  const addItem = () => {
    setItems((prev) => [...prev, '']);
  };

  const removeItem = (index: number) => {
    setItems((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const validItems = items.filter((item) => item.trim());
    if (validItems.length === 0) return;

    const checklist: ChecklistData = {
      id: `checklist-${Date.now()}`,
      items: validItems.map((text) => ({
        id: `item-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        text,
        completed: false,
      })),
    };

    onCreate(checklist);
    onClose();
  };

  return createPortal(
    <div className="fixed inset-0 z-50 bg-[var(--nova-surface-overlay)] backdrop-blur-sm flex items-center justify-center p-4" onClick={onClose}>
      <form onSubmit={handleSubmit} className="bg-[var(--nova-surface)] border border-[var(--nova-border-subtle)] rounded-xl p-5 max-w-sm w-full shadow-lg animate-in zoom-in-95 fade-in duration-200" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between mb-4">
          <Typography.Title size="md" as="h3">{t('chat.sendOptions.createChecklist', { defaultValue: 'Create Checklist' })}</Typography.Title>
          <button type="button" onClick={onClose} className="p-1.5 rounded-lg text-[var(--nova-text-muted)] hover:text-[var(--nova-text-primary)] hover:bg-[var(--nova-overlay-medium)] transition" aria-label={t('common.close')}>
            <X className="w-4 h-4" />
          </button>
        </div>
        <p className="text-xs text-[var(--nova-text-muted)] mb-4">{t('chat.sendOptions.checklistDesc', { defaultValue: 'Create a checklist to send in the chat' })}</p>
        <div className="space-y-2 mb-4">
          {items.map((item, index) => (
            <div key={index} className="flex items-center gap-2">
              <input
                type="text"
                value={item}
                onChange={(e) => setItems((prev) => prev.map((item, i) => i === index ? e.target.value : item))}
                placeholder={t('chat.checklist.itemPlaceholder', { defaultValue: 'Add item...' })}
                className="flex-1 min-h-[44px] px-3 rounded-xl bg-[var(--nova-surface)] border border-[var(--nova-border-subtle)] text-sm text-[var(--nova-text-primary)] placeholder-[var(--nova-text-tertiary)] focus:outline-none focus:border-[var(--nova-accent-color)]/60"
              />
              <button type="button" onClick={() => removeItem(index)} className="p-2 rounded-lg text-red-400 hover:bg-red-500/10 transition" aria-label={t('common.remove')}>
                <X className="w-4 h-4" />
              </button>
            </div>
          ))}
          {items.length < 20 && (
            <button type="button" onClick={addItem} className="w-full py-2 rounded-xl border border-dashed border-[var(--nova-border-color)] text-[var(--nova-text-secondary)] hover:text-[var(--nova-text-primary)] hover:border-[var(--nova-accent-color)] transition flex items-center justify-center gap-2">
              <Plus className="w-4 h-4" />
              <span className="text-sm font-medium">{t('common.addItem', { defaultValue: 'Add item' })}</span>
            </button>
          )}
        </div>
        <div className="flex gap-2 pt-2">
          <button type="button" onClick={onClose} className="flex-1 py-2 rounded-xl bg-[var(--nova-overlay-weak)] text-[var(--nova-text-secondary)] font-semibold text-sm hover:bg-[var(--nova-overlay-medium)] transition cursor-pointer">
            {t('common.cancel')}
          </button>
          <button type="submit" className="flex-1 py-2 rounded-xl bg-[var(--nova-accent-color)] text-[var(--nova-on-accent)] font-semibold text-sm hover:opacity-90 transition cursor-pointer">
            {t('chat.sendOptions.createChecklist', { defaultValue: 'Create Checklist' })}
          </button>
        </div>
      </form>
    </div>,
    document.body,
  );
};

export default ChecklistCreateModal;
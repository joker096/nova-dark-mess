import React, { useCallback } from 'react';
import { IconCheck as Check, IconSquare as Square } from '@tabler/icons-react';
import type { ChecklistData, ChecklistItem } from '../../types/messenger';
import { useLanguage } from '../../context/LanguageContext';

interface ChatChecklistProps {
  checklist: ChecklistData;
  /** When true, tapping items toggles their checked state (editable). When false, read-only. */
  editable?: boolean;
  onToggle?: (itemId: string, checked: boolean) => void;
  className?: string;
}

/**
 * A message checklist: title + items with checkboxes. Items can be toggled
 * (editable) or just shown (read-only). Used both inside message bubbles and
 * standalone for composing a new checklist.
 */
export const ChatChecklist: React.FC<ChatChecklistProps> = ({
  checklist,
  editable = false,
  onToggle,
  className,
}) => {
  const { t } = useLanguage();

  const toggleItem = useCallback(
    (item: ChecklistItem) => {
      if (!editable || !onToggle) return;
      onToggle(item.id, !item.checked);
    },
    [editable, onToggle],
  );

  const completedCount = checklist.items.filter((item) => item.checked).length;
  const totalCount = checklist.items.length;

  return (
    <div className={`bg-[var(--nova-surface-raised)] border border-[var(--nova-border-subtle)] rounded-2xl p-3 shadow-sm ${className ?? ''}`}>
      {checklist.title && (
        <div className="mb-2.5">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-[var(--nova-text-muted)] block mb-1">
            {t('checklist.title', 'Checklist')}
          </span>
          <span className="text-xs font-medium text-[var(--nova-text-primary)] break-words">
            {checklist.title}
          </span>
        </div>
      )}

      <ul className="space-y-1.5">
        {checklist.items.map((item) => (
          <li
            key={item.id}
            className="flex items-center gap-2.5"
          >
            <button
              type="button"
              role="checkbox"
              aria-checked={item.checked}
              onClick={() => toggleItem(item)}
              aria-label={t('checklist.toggleItem', 'Toggle item')}
              disabled={!editable}
              className={`w-4 h-4 rounded-md border border-[var(--nova-border-subtle)] flex items-center justify-center shrink-0 transition ${
                item.checked
                  ? 'bg-[var(--nova-accent-color,#ff4e18)] border-[var(--nova-accent-color,#ff4e18)] text-[var(--nova-on-accent)]'
                  : 'bg-transparent text-[var(--nova-text-muted)] hover:border-[var(--nova-text-primary)]'
              }`}
            >
              {item.checked ? <Check className="w-2.5 h-2.5" /> : <Square className="w-2.5 h-2.5" />}
            </button>
            <span
              className={`text-xs break-words leading-snug min-w-0 transition ${
                item.checked
                  ? 'line-through text-[var(--nova-text-muted)]'
                  : 'text-[var(--nova-text-primary)]'
              }`}
            >
              {item.text}
            </span>
          </li>
        ))}
      </ul>

      {totalCount > 0 && (
        <div className="mt-2.5 flex items-center justify-between">
          <span className="text-[10px] text-[var(--nova-text-muted)]">
            {completedCount} / {totalCount}
          </span>
          {completedCount === totalCount && completedCount > 0 && (
            <span className="text-[10px] font-semibold text-emerald-400">
              {t('checklist.completed', 'Completed')}
            </span>
          )}
        </div>
      )}
    </div>
  );
};

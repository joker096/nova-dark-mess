import React, { useCallback } from 'react';
import { IconCheck as Check, IconSquare as Square } from '@tabler/icons-react';
import type { ChecklistData, ChecklistItem } from '../../types/messenger';
import { useLanguage } from '../../context/LanguageContext';
import { Typography } from '../../lib/ui';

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
    <div className={`bg-[var(--nova-surface-raised)] border border-[var(--nova-border-subtle)] rounded-xl p-2.5 shadow-sm ${className ?? ''}`}>
      {checklist.title && (
        <div className="mb-2">
          <Typography.Overline className="block mb-1 text-[var(--nova-text-muted)]/80 text-[10px]">
            {t('checklist.title', 'Checklist')}
          </Typography.Overline>
          <Typography.Title size="sm" className="break-words text-[var(--nova-text-primary)] text-[12.5px]">
            {checklist.title}
          </Typography.Title>
        </div>
      )}

      <ul className="space-y-1.5">
        {checklist.items.map((item) => (
          <li
            key={item.id}
            className="flex items-center gap-2"
          >
            <button
              type="button"
              role="checkbox"
              aria-checked={item.checked}
              onClick={() => toggleItem(item)}
              aria-label={t('checklist.toggleItem', 'Toggle item')}
              disabled={!editable}
              className={`w-3.5 h-3.5 rounded-sm border border-[var(--nova-border-subtle)] flex items-center justify-center shrink-0 transition-all ${
                item.checked
                  ? 'bg-[var(--nova-accent-color,#ff4e18)] border-[var(--nova-accent-color,#ff4e18)] text-[var(--nova-on-accent)] shadow-sm shadow-[var(--nova-accent-color,#ff4e18)]/30'
                  : 'bg-transparent text-[var(--nova-text-muted)] hover:border-[var(--nova-text-primary)]'
              }`}
            >
              {item.checked ? <Check className="w-2 h-2 stroke-[2.5]" /> : <Square className="w-2 h-2 stroke-[1.5]" />}
            </button>
            <span
              className={`text-[11px] break-words leading-snug min-w-0 transition-all ${
                item.checked
                  ? 'line-through text-[var(--nova-text-muted)]/70'
                  : 'text-[var(--nova-text-primary)]'
              }`}
            >
              {item.text}
            </span>
          </li>
        ))}
      </ul>

      {totalCount > 0 && (
        <div className="mt-2 flex items-center justify-between">
          <Typography.Caption className="text-[var(--nova-text-muted)] text-[10px]">
            {completedCount} / {totalCount}
          </Typography.Caption>
          {completedCount === totalCount && completedCount > 0 && (
            <Typography.Label className="text-emerald-400 text-[10px] font-semibold">
              {t('checklist.completed', 'Completed')}
            </Typography.Label>
          )}
        </div>
      )}
    </div>
  );
};

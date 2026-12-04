/**
 * Screen listing the user's shared documents (8.3). Opens a document in the
 * editor or creates a new one. Documents live in `documentsStore`, encrypted
 * per device (E2EE).
 */

import React, { useState } from 'react';
import { IconFileText as Document, IconPlus as Plus, IconTrash as Trash } from '@tabler/icons-react';
import { useLanguage } from '../../context/LanguageContext';
import { useDocuments, documentsApi } from '../../lib/collab/documentsStore';
import { ICON_SIZE } from '../../lib/ui/designTokens';

interface DocumentListProps {
  onBack: () => void;
  onOpenDocument: (docId: string) => void;
}

export const DocumentList: React.FC<DocumentListProps> = ({
  onBack,
  onOpenDocument,
}) => {
  const { t } = useLanguage();
  const documents = useDocuments((s) =>
    Object.values(s.documents).sort((a, b) => b.updatedAt - a.updatedAt),
  );

  const [newTitle, setNewTitle] = useState('');

  const handleCreate = async () => {
    const title = newTitle.trim() || t('documents.untitled');
    const id = await documentsApi.create({ title, content: '' });
    setNewTitle('');
    onOpenDocument(id);
  };

  const handleDelete = (docId: string) => {
    if (!window.confirm(t('documents.deleteConfirm'))) return;
    documentsApi.delete(docId);
  };

  if (documents.length === 0) {
    return (
      <div className="flex flex-col h-full bg-[var(--nova-canvas)] text-[var(--nova-text-primary)]">
        <div className="flex items-center gap-2 px-5 py-4 border-b border-[var(--nova-border-subtle)] shrink-0">
          <button
            type="button"
            onClick={onBack}
            className="flex h-11 w-11 items-center justify-center rounded-full text-[var(--nova-text-secondary)] hover:bg-[var(--nova-overlay-medium)] transition active:scale-95 cursor-pointer"
            aria-label={t('common.back')}
          >
            <Document className="w-5 h-5" />
          </button>
          <span className="ml-2 text-base font-semibold text-[var(--nova-text-primary)]">
            {t('documents.title')}
          </span>
        </div>
        <div className="flex-1 overflow-y-auto p-4">
          <div className="flex flex-col items-center justify-center h-full text-center pt-20">
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-[var(--nova-surface-raised)] text-[var(--nova-text-muted)] mb-3">
              <Document className="${ICON_SIZE.base} opacity-50" />
            </div>
            <h3 className="text-sm font-semibold text-[var(--nova-text-secondary)]">
              {t('documents.emptyTitle')}
            </h3>
            <p className="mt-1 text-xs text-[var(--nova-text-tertiary)] max-w-xs">
              {t('documents.emptyDesc')}
            </p>
          </div>
        </div>
        <div className="border-t border-[var(--nova-border-subtle)] bg-[var(--nova-surface-raised)] p-4">
          <div className="flex gap-2">
            <input
              type="text"
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder={t('documents.newTitlePlaceholder')}
              className="flex-1 rounded-xl border border-[var(--nova-border-subtle)] bg-[var(--nova-surface)] text-[var(--nova-text-primary)] px-3 py-2 focus:ring-2 focus:ring-[var(--nova-accent-color)] outline-none"
            />
            <button
              type="button"
              onClick={handleCreate}
              disabled={!newTitle.trim()}
              className="rounded-xl bg-[var(--nova-accent-color)] text-[var(--nova-on-accent)] px-4 py-2 text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed transition"
            >
              <Plus className="w-4 h-4 mr-1" />
              {t('documents.create')}
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full bg-[var(--nova-canvas)] text-[var(--nova-text-primary)]">
      <div className="flex items-center gap-2 px-5 py-4 border-b border-[var(--nova-border-subtle)] shrink-0">
        <button
          type="button"
          onClick={onBack}
          className="flex h-11 w-11 items-center justify-center rounded-full text-[var(--nova-text-secondary)] hover:bg-[var(--nova-overlay-medium)] transition active:scale-95 cursor-pointer"
          aria-label={t('common.back')}
        >
          <Document className="w-5 h-5" />
        </button>
        <span className="ml-2 text-base font-semibold text-[var(--nova-text-primary)]">
          {t('documents.title')}
        </span>
      </div>
      <div className="flex-1 overflow-y-auto p-4 space-y-2">
        {documents.map((doc) => (
          <div
            key={doc.id}
            className="flex items-center gap-3 rounded-xl border border-[var(--nova-border-subtle)] bg-[var(--nova-surface-raised)] p-3 shadow-sm cursor-pointer hover:bg-[var(--nova-surface)] transition"
            onClick={() => onOpenDocument(doc.id)}
          >
            <Document className="w-5 h-5 text-[var(--nova-text-muted)]" />
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-[var(--nova-text-primary)] truncate">
                {doc.title}
              </p>
              <p className="nova-caption text-[var(--nova-text-tertiary)] truncate">
                {new Date(doc.updatedAt).toLocaleString([], {
                  day: '2-digit',
                  month: 'short',
                  year: '2-digit',
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </p>
            </div>
            <button
              type="button"
              onClick={(event) => {
                event.stopPropagation();
                handleDelete(doc.id);
              }}
              className="p-1 rounded-lg text-[var(--nova-text-muted)] hover:text-red-400 hover:bg-red-500/10 transition"
              title={t('common.delete')}
              aria-label={t('common.delete')}
            >
              <Trash className="w-3.5 h-3.5" />
            </button>
          </div>
        ))}
      </div>
      <div className="border-t border-[var(--nova-border-subtle)] bg-[var(--nova-surface-raised)] p-4">
        <div className="flex gap-2">
          <input
            type="text"
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            placeholder={t('documents.newTitlePlaceholder')}
            className="flex-1 rounded-xl border border-[var(--nova-border-subtle)] bg-[var(--nova-surface)] text-[var(--nova-text-primary)] px-3 py-2 focus:ring-2 focus:ring-[var(--nova-accent-color)] outline-none"
          />
          <button
            type="button"
            onClick={handleCreate}
            disabled={!newTitle.trim()}
            className="rounded-xl bg-[var(--nova-accent-color)] text-[var(--nova-on-accent)] px-4 py-2 text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed transition"
          >
            <Plus className="w-4 h-4 mr-1" />
            {t('documents.create')}
          </button>
        </div>
      </div>
    </div>
  );
};

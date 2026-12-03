/**
 * Screen for collaborative notes / documents (8.3).
 * Combines the document list and editor into a single navigable screen.
 * Documents are E2EE-encrypted per device via `documentsStore`.
 */

import React, { useState, useCallback } from 'react';
import { IconChevronLeft as ChevronLeft, IconFileText as Document } from '@tabler/icons-react';
import { useLanguage } from '../../context/LanguageContext';
import { DocumentList } from './DocumentList';
import { DocumentEditor } from './DocumentEditor';
import { NovaIconButton, Typography } from '../../lib/ui';

interface DocumentsScreenProps {
  onBack: () => void;
}

export const DocumentsScreen: React.FC<DocumentsScreenProps> = ({
  onBack,
}) => {
  const { t } = useLanguage();
  const [openDocId, setOpenDocId] = useState<string | null>(null);

  const handleOpenDocument = useCallback((docId: string) => {
    setOpenDocId(docId);
  }, []);

  const handleBackToList = useCallback(() => {
    setOpenDocId(null);
  }, []);

  if (openDocId) {
    return (
      <div className="flex flex-col h-full bg-[var(--nova-canvas)] text-[var(--nova-text-primary)]">
        <div className="flex items-center gap-2 px-5 py-4 border-b border-[var(--nova-border-subtle)] shrink-0">
          <button
            type="button"
            onClick={handleBackToList}
            className="flex h-11 w-11 items-center justify-center rounded-full text-[var(--nova-text-secondary)] hover:bg-[var(--nova-overlay-medium)] transition active:scale-95 cursor-pointer"
            aria-label={t('common.back')}
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <Document className="w-4 h-4 text-[var(--nova-text-muted)] shrink-0" />
          <span className="ml-2 text-base font-semibold text-[var(--nova-text-primary)]">
            {t('documents.document')}
          </span>
        </div>
        <DocumentEditor onBack={handleBackToList} docId={openDocId} />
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
          <ChevronLeft className="w-5 h-5" />
        </button>
        <Document className="w-4 h-4 text-[var(--nova-text-muted)] shrink-0" />
        <span className="ml-2 text-base font-semibold text-[var(--nova-text-primary)]">
          {t('documents.title')}
        </span>
      </div>
      <DocumentList
        onBack={onBack}
        onOpenDocument={handleOpenDocument}
      />
    </div>
  );
};

export default DocumentsScreen;

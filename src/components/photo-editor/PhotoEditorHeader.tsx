import React from 'react';
import { IconArrowLeft as Undo, IconArrowRight as Redo, IconX as X } from '@tabler/icons-react';
import { useLanguage } from '../../context/LanguageContext';
import { usePhotoEditor } from './PhotoEditorContext';

export function PhotoEditorHeader() {
  const { t } = useLanguage();
  const {
    sourceImageRef,
    historyIndex,
    history,
    undo,
    redo,
    close,
  } = usePhotoEditor();

  return (
    <div className="flex items-center justify-between px-4 py-3 border-b border-[var(--nova-border-color)] bg-[var(--nova-surface-raised)]">
      <h2 className="text-[var(--nova-text-primary)] font-semibold">{t('photoEditor.title')}</h2>
      <div className="flex items-center gap-2">
        <span className="text-xs text-[var(--nova-text-muted)]">
          {sourceImageRef.current ? `${sourceImageRef.current.naturalWidth}×${sourceImageRef.current.naturalHeight}` : ''}
        </span>
        <button onClick={undo} disabled={historyIndex <= 0} className="p-2 rounded-lg hover:bg-[var(--nova-overlay-medium)] disabled:opacity-40" aria-label={t('photoEditor.undo')}>
          <Undo className="w-4 h-4" />
        </button>
        <button onClick={redo} disabled={historyIndex >= history.length - 1} className="p-2 rounded-lg hover:bg-[var(--nova-overlay-medium)] disabled:opacity-40" aria-label={t('photoEditor.redo')}>
          <Redo className="w-4 h-4" />
        </button>
        <button onClick={close} className="p-2 rounded-lg hover:bg-[var(--nova-overlay-medium)]" aria-label={t('common.close')}>
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
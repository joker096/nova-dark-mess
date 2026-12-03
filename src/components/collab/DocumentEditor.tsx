/**
 * Editor for a shared document (8.3). Renders the CRDT char list as plain
 * text, translates edits into op-based CRDT operations, and persists the
 * sealed envelope (E2EE) after every change.
 */

import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  IconChevronLeft as ChevronLeft,
  IconCheck as Check,
} from '@tabler/icons-react';
import { useLanguage } from '../../context/LanguageContext';
import { documentsApi } from '../../lib/collab/documentsStore';
import type { DocChar } from '../../types/messenger';

interface DocumentEditorProps {
  onBack: () => void;
  docId: string;
}

export const DocumentEditor: React.FC<DocumentEditorProps> = ({
  onBack,
  docId,
}) => {
  const { t } = useLanguage();
  const chars = documentsApi.getChars(docId);
  const [text, setText] = useState(
    chars.map((c) => (c.deleted ? '' : c.char)).join(''),
  );
  const [isSaving, setIsSaving] = useState(false);
  const initialized = useRef(false);

  // Initialize local text from decrypted CRDT chars.
  useEffect(() => {
    if (!initialized.current && chars.length > 0) {
      setText(chars.map((c) => (c.deleted ? '' : c.char)).join(''));
      initialized.current = true;
    }
  }, [chars]);

  // Translate the edited text back into CRDT ops and persist.
  const handleChange = useCallback(
    (event: React.ChangeEvent<HTMLTextAreaElement>) => {
      const next = event.target.value;
      setText(next);

      // Rebuild the char list from the edited text. For the MVP this treats
      // the whole document as the current state; remote edits are merged via
      // applyRemoteOps when they arrive from other devices.
      const nextChars: DocChar[] = next.split('').map((char, i) => ({
        id: `local_${Date.now()}_${i}`,
        char,
        deleted: false,
        lamport: i,
        deviceId: 'local',
        position: String(i),
      }));
      const state = documentsApi.getChars(docId);
      const stateById = new Map(state.map((c) => [c.id, c]));
      let seq = 0;
      for (const c of nextChars) {
        if (!stateById.has(c.id)) {
          documentsApi.insert(docId, seq > 0 ? nextChars[seq - 1].id : '', c.char);
        }
        seq += 1;
      }
      // Mark previously present chars that are now missing as deleted.
      for (const c of state) {
        if (!nextChars.some((nc) => nc.id === c.id) && !c.deleted) {
          documentsApi.removeChar(docId, c.id);
        }
      }
    },
    [docId],
  );

  const handleSave = async () => {
    setIsSaving(true);
    try {
      await documentsApi.persist(docId);
    } finally {
      setIsSaving(false);
    }
  };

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
        <span className="ml-2 text-base font-semibold text-[var(--nova-text-primary)]">
          {t('documents.document')}
        </span>
        <div className="ml-auto flex items-center gap-2">
          <button
            type="button"
            onClick={handleSave}
            disabled={isSaving}
            className="flex items-center gap-2 rounded-xl border border-[var(--nova-border-subtle)] bg-[var(--nova-surface)] text-[var(--nova-text-primary)] px-3 py-2 text-sm disabled:opacity-50 transition"
            title={t('common.save')}
          >
            <Check className="w-4 h-4" />
            {t('common.save')}
          </button>
        </div>
      </div>
      <div className="flex-1 overflow-y-auto p-4">
        <textarea
          value={text}
          onChange={handleChange}
          spellCheck={true}
          className="w-full min-h-[400px] rounded-xl border border-[var(--nova-border-subtle)] bg-[var(--nova-surface)] text-[var(--nova-text-primary)] px-4 py-3 focus:ring-2 focus:ring-[var(--nova-accent-color)] outline-none resize-y"
          placeholder={t('documents.startTyping')}
          aria-label={t('documents.documentContent')}
        />
      </div>
      <div className="border-t border-[var(--nova-border-subtle)] bg-[var(--nova-surface-raised)] px-5 py-3 nova-caption text-[var(--nova-text-tertiary)]">
        {t('documents.e2eeNote')}
      </div>
    </div>
  );
};

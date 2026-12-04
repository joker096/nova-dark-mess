import React from 'react';
import { PhotoEditorProvider, usePhotoEditor } from './PhotoEditorContext';
import { PhotoEditorHeader } from './PhotoEditorHeader';
import { PhotoEditorCanvas } from './PhotoEditorCanvas';
import { PhotoEditorToolbar } from './PhotoEditorToolbar';
import { PhotoEditorStickerLayer } from './PhotoEditorStickerLayer';
import type { PhotoEditorProps } from './types';

export function PhotoEditor({ onSave, onCancel, disabled = false }: PhotoEditorProps) {
  const { isOpen, sourceImage } = usePhotoEditor();

  if (!isOpen) return null;

  return (
    <PhotoEditorProvider onSave={onSave} onCancel={onCancel}>
      <PhotoEditorHeader />
      <div className="flex-1 flex overflow-hidden relative">
        <PhotoEditorCanvas />
        <PhotoEditorToolbar />
      </div>
    </PhotoEditorProvider>
  );
}

PhotoEditor.displayName = 'PhotoEditor';
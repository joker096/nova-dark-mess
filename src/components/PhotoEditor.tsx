import React, { forwardRef, useImperativeHandle, useRef, useContext, createContext } from 'react';
import { PhotoEditor as ModularPhotoEditor, PhotoEditorProvider, usePhotoEditor } from './photo-editor';
import type { PhotoEditorHandle, PhotoEditorProps } from './photo-editor/types';

export type { PhotoEditorHandle };

const PhotoEditorHandleContext = createContext<{ register: (handle: PhotoEditorHandle) => void } | null>(null);

function PhotoEditorInner({ onSave, onCancel, disabled = false }: PhotoEditorProps) {
  const { isOpen, open, close, getEditedImage } = usePhotoEditor();
  const handleContext = useContext(PhotoEditorHandleContext);

  React.useEffect(() => {
    handleContext?.register({ open, close, getEditedImage });
  }, [open, close, getEditedImage, handleContext]);

  if (!isOpen) return null;

  return <ModularPhotoEditor onSave={onSave} onCancel={onCancel} disabled={disabled} />;
}

export const PhotoEditor = forwardRef<PhotoEditorHandle, PhotoEditorProps>(
  ({ onSave, onCancel, disabled = false }, ref) => {
    const handleRef = useRef<PhotoEditorHandle | null>(null);

    useImperativeHandle(ref, () => handleRef.current!, []);

    const registerHandle = React.useCallback((handle: PhotoEditorHandle) => {
      handleRef.current = handle;
    }, []);

    return (
      <PhotoEditorHandleContext.Provider value={{ register: registerHandle }}>
        <PhotoEditorProvider onSave={onSave} onCancel={onCancel}>
          <PhotoEditorInner onSave={onSave} onCancel={onCancel} disabled={disabled} />
        </PhotoEditorProvider>
      </PhotoEditorHandleContext.Provider>
    );
  }
);

PhotoEditor.displayName = 'PhotoEditor';

export default PhotoEditor;
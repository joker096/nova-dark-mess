import React, { useRef, useImperativeHandle, forwardRef } from 'react';
import { StickerLayer, type StickerLayerHandle } from '../StickerLayer';
import { usePhotoEditor } from './PhotoEditorContext';

interface PhotoEditorStickerLayerProps {
  backgroundImage?: string;
  aspectRatio: number;
}

export const PhotoEditorStickerLayer = forwardRef<StickerLayerHandle, PhotoEditorStickerLayerProps>(
  ({ backgroundImage, aspectRatio }, ref) => {
    const { stickerLayers, setStickerLayers } = usePhotoEditor();

    useImperativeHandle(ref, () => ({
      // StickerLayerHandle methods would go here if needed
    }), []);

    return (
      <StickerLayer
        backgroundImage={backgroundImage}
        stickers={stickerLayers}
        onStickersChange={setStickerLayers}
        readOnly={false}
        maxStickers={10}
        aspectRatio={aspectRatio}
      />
    );
  }
);

PhotoEditorStickerLayer.displayName = 'PhotoEditorStickerLayer';
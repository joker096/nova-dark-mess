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
    const stickerLayerRef = useRef<StickerLayerHandle>(null);

    useImperativeHandle(ref, () => ({
      addSticker: (sticker) => stickerLayerRef.current?.addSticker(sticker),
      removeSticker: (id) => stickerLayerRef.current?.removeSticker(id),
      clearStickers: () => stickerLayerRef.current?.clearStickers(),
      getStickerLayers: () => stickerLayerRef.current?.getStickerLayers() ?? [],
      setStickerLayers: (layers) => stickerLayerRef.current?.setStickerLayers(layers),
    }), []);

    return (
      <StickerLayer
        ref={stickerLayerRef}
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
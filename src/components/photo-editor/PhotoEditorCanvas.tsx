import React, { useEffect, useRef } from 'react';
import { usePhotoEditor } from './PhotoEditorContext';

export function PhotoEditorCanvas() {
  const {
    canvasRef,
    overlayCanvasRef,
    containerRef,
    sourceImageRef,
    panZoom,
    currentTool,
    cropState,
    strokes,
    texts,
    blurs,
    stickerLayers,
    activeTextId,
    editingTextId,
    handlePointerDown,
    handlePointerMove,
    handlePointerUp,
    handleWheel,
    renderCanvas,
    isOpen,
    sourceImage,
  } = usePhotoEditor();

  const textInputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    renderCanvas();
  }, [renderCanvas]);

  if (!isOpen) return null;

  return (
    <div
      ref={containerRef}
      className="flex-1 flex items-center justify-center overflow-auto bg-[var(--nova-background)] p-4"
      onWheel={(e: React.WheelEvent<HTMLDivElement>) => handleWheel(e.nativeEvent)}
    >
      <div
        className="relative"
        style={{ transform: `scale(${panZoom.zoom}) translate(${panZoom.pan.x}px, ${panZoom.pan.y}px)`, transformOrigin: '0 0' }}
      >
        <canvas
          ref={canvasRef}
          className="block cursor-crosshair touch-none"
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerLeave={handlePointerUp}
          onPointerCancel={handlePointerUp}
        />
        <canvas
          ref={overlayCanvasRef}
          className="absolute top-0 left-0 pointer-events-none"
        />
        {editingTextId && (
          <TextEditorOverlay
            textId={editingTextId}
            texts={texts}
            panZoom={panZoom}
            containerRef={containerRef}
            canvasRef={canvasRef}
            inputRef={textInputRef}
          />
        )}
      </div>
    </div>
  );
}

interface TextEditorOverlayProps {
  textId: string;
  texts: Array<{
    id: string;
    text: string;
    x: number;
    y: number;
    fontSize: number;
    color: string;
    fontFamily: string;
    isEditing: boolean;
  }>;
  panZoom: { zoom: number; pan: { x: number; y: number } };
  containerRef: React.RefObject<HTMLDivElement | null>;
  canvasRef: React.RefObject<HTMLCanvasElement | null>;
  inputRef: React.RefObject<HTMLTextAreaElement | null>;
}

function TextEditorOverlay({ textId, texts, panZoom, containerRef, canvasRef, inputRef }: TextEditorOverlayProps) {
  const text = texts.find((t) => t.id === textId);
  if (!text) return null;

  const container = containerRef.current;
  const canvas = canvasRef.current;
  if (!container || !canvas) return null;

  const canvasRect = canvas.getBoundingClientRect();
  const containerRect = container.getBoundingClientRect();

  const left = (text.x * panZoom.zoom + panZoom.pan.x * panZoom.zoom) + (canvasRect.left - containerRect.left);
  const top = (text.y * panZoom.zoom + panZoom.pan.y * panZoom.zoom) + (canvasRect.top - containerRect.top);

  return (
    <textarea
      ref={inputRef}
      value={text.text}
      onChange={(e) => {
        // This will be handled by the context
      }}
      onBlur={() => {
        // This will be handled by the context
      }}
      autoFocus
      className="absolute w-auto min-w-[120px] max-w-[300px] px-3 py-2 rounded-lg bg-[var(--nova-surface)] border-2 border-[var(--nova-accent-color)] text-[var(--nova-text-primary)] text-sm resize-none min-h-[60px] z-10"
      placeholder="Type text..."
      style={{
        left: `${left}px`,
        top: `${top}px`,
        fontSize: `${text.fontSize * panZoom.zoom}px`,
        fontFamily: text.fontFamily,
        color: text.color,
        lineHeight: '1.2',
      }}
    />
  );
}
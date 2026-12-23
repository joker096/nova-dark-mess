import React, { useState, useRef, useEffect, useCallback } from 'react';
import { useReducedMotion } from 'motion/react';
import { X, ChevronLeft, ChevronRight, Download, MessageSquare } from 'lucide-react';
import { LazyMedia } from './LazyMedia';
import { downloadMedia } from '../lib/media/downloadMedia';
import { useMediaZoom } from '../lib/media/useMediaZoom';
import { triggerHaptic } from '../lib/ui/appearance';
import type { SharedMediaItem } from '../types/messenger';

interface MediaGalleryProps {
  items: SharedMediaItem[];
  initialIndex: number;
  onClose: () => void;
  onJumpToMessage?: (messageId: string) => void;
  showToast: (message: string) => void;
}

export function MediaGallery({
  items,
  initialIndex,
  onClose,
  onJumpToMessage,
  showToast,
}: MediaGalleryProps) {
  const reduceMotion = useReducedMotion();
  const [index, setIndex] = useState(initialIndex);
  const [isDragging, setIsDragging] = useState(false);
  const [dragStartY, setDragStartY] = useState(0);
  const [dragOffset, setDragOffset] = useState(0);
  const [showControls, setShowControls] = useState(true);
  const containerRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);

  const {
    zoom,
    dragging: isZooming,
    imgRef,
    containerRef: zoomContainerRef,
    setZoomScale,
    handleZoomWheel,
    handleZoomDoubleClick,
    handleZoomPointerDown,
    handleZoomPointerMove,
    handleZoomPointerUp,
  } = useMediaZoom({ enabled: items[index]?.type === 'image', resetKey: items[index]?.id });

  const handleKeyDown = useCallback((e: KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
      triggerHaptic('light');
      return;
    }
    if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;

    const target = e.target;
    if (target instanceof HTMLElement && (
      target.isContentEditable ||
      target.matches('input, textarea, select, video, audio')
    )) return;

    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      goPrevious();
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      goNext();
    }
  }, [onClose]);

  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleKeyDown]);

  const handleDragStart = useCallback((e: React.TouchEvent | React.MouseEvent) => {
    if (isZooming) return;
    const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY;
    setDragStartY(clientY);
    setIsDragging(true);
    setShowControls(false);
  }, [isZooming]);

  const handleDragMove = useCallback((e: React.TouchEvent | React.MouseEvent) => {
    if (!isDragging || isZooming) return;
    const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY;
    const delta = clientY - dragStartY;
    if (delta > 0) {
      setDragOffset(delta);
    }
  }, [isDragging, dragStartY, isZooming]);

  const handleDragEnd = useCallback((e: React.TouchEvent | React.MouseEvent) => {
    if (!isDragging) return;
    const clientY = 'touches' in e ? e.changedTouches[0].clientY : e.clientY;
    const delta = clientY - dragStartY;
    if (delta > 100) {
      onClose();
      triggerHaptic('medium');
    } else {
      setDragOffset(0);
      setShowControls(true);
    }
    setIsDragging(false);
  }, [isDragging, dragStartY, onClose]);

  const goPrevious = useCallback(() => {
    setIndex(prev => (prev === 0 ? items.length - 1 : prev - 1));
    triggerHaptic('selection');
  }, [items.length]);

  const goNext = useCallback(() => {
    setIndex(prev => (prev === items.length - 1 ? 0 : prev + 1));
    triggerHaptic('selection');
  }, [items.length]);

  const handleDownload = useCallback(async () => {
    const item = items[index];
    try {
      const result = await downloadMedia(item.url);
      showToast(result === 'downloaded' ? 'Download started' : 'Opening media link');
    } catch {
      showToast('Unable to download this media');
    }
  }, [items, index, showToast]);

  const handleJumpToChat = useCallback(() => {
    const item = items[index];
    if (item.messageId && onJumpToMessage) {
      onClose();
      onJumpToMessage(item.messageId);
    }
  }, [items, index, onClose, onJumpToMessage]);

  const item = items[index];
  const isVideo = item.type === 'video';

  const dragStyle = {
    transform: `translateY(${dragOffset}px)`,
    opacity: reduceMotion ? 1 : Math.max(0, 1 - dragOffset / 400),
    transition: isDragging || reduceMotion ? 'none' : 'transform 0.3s cubic-bezier(0.2, 0, 0, 1), opacity 0.3s ease',
  };

  return (
    <div
      onClick={() => !isZooming && setShowControls(prev => !prev)}
      className={`fixed inset-0 z-50 bg-black/95 ${reduceMotion ? 'backdrop-blur-sm' : 'backdrop-blur-xl'} flex flex-col ${reduceMotion ? '' : 'animate-in fade-in duration-200'} select-none touch-none`}
      onTouchStart={handleDragStart}
      onTouchMove={handleDragMove}
      onTouchEnd={handleDragEnd}
      onMouseDown={handleDragStart}
      onMouseMove={handleDragMove}
      onMouseUp={handleDragEnd}
      onMouseLeave={handleDragEnd}
      data-testid="media-gallery"
    >
      <div
        ref={contentRef}
        data-testid="media-gallery-content"
        style={dragStyle}
        className="flex-1 relative flex items-center justify-center p-4 overflow-hidden"
      >
        <button
          type="button"
          onClick={goPrevious}
          disabled={items.length <= 1}
          className={`absolute left-2 z-20 w-11 h-11 rounded-full bg-black/60 hover:bg-[var(--nova-accent-color)] text-[var(--fixed-white-100)] flex items-center justify-center backdrop-blur-md border border-[var(--fixed-white-10)] cursor-pointer shadow-xl disabled:opacity-30 disabled:cursor-not-allowed disabled:hover:bg-black/60 ${reduceMotion ? '' : 'transition active:scale-95'}`}
          title="Previous (Left Arrow)"
          aria-label="Previous media"
        >
          <ChevronLeft className="w-6 h-6" />
        </button>

        <div
          ref={zoomContainerRef}
          onWheel={handleZoomWheel}
          onDoubleClick={handleZoomDoubleClick}
          onPointerDown={handleZoomPointerDown}
          onPointerMove={handleZoomPointerMove}
          onPointerUp={handleZoomPointerUp}
          onPointerCancel={handleZoomPointerUp}
          onPointerLeave={handleZoomPointerUp}
          className="max-w-4xl max-h-[75vh] w-full h-full flex items-center justify-center"
          style={{ touchAction: zoom.scale > 1 ? 'none' : 'pan-y' }}
        >
          {isVideo ? (
            <video
              src={item.url}
              poster={item.thumbnail}
              controls
              autoPlay
              playsInline
              className="w-full max-h-[70vh] object-contain rounded-2xl shadow-2xl bg-[var(--nova-canvas)] border border-[var(--nova-border-color)]"
            />
          ) : (
            <LazyMedia
              src={item.url}
              alt={item.caption || 'Media'}
              imgRef={imgRef}
              eager
              draggable={false}
              className={`max-h-[75vh] max-w-full object-contain rounded-2xl shadow-2xl ${reduceMotion ? '' : 'animate-in zoom-in-95 duration-200'}`}
              style={{
                transform: `translate(${zoom.x}px, ${zoom.y}px) scale(${zoom.scale})`,
                transformOrigin: 'center center',
                transition: isZooming || reduceMotion ? 'none' : 'transform 0.2s ease',
                cursor: zoom.scale > 1 ? 'grab' : 'zoom-in',
              }}
            />
          )}
        </div>

        <button
          type="button"
          onClick={goNext}
          disabled={items.length <= 1}
          className={`absolute right-2 z-20 w-11 h-11 rounded-full bg-black/60 hover:bg-[var(--nova-accent-color)] text-[var(--fixed-white-100)] flex items-center justify-center backdrop-blur-md border border-[var(--fixed-white-10)] cursor-pointer shadow-xl disabled:opacity-30 disabled:cursor-not-allowed disabled:hover:bg-black/60 ${reduceMotion ? '' : 'transition active:scale-95'}`}
          title="Next (Right Arrow)"
          aria-label="Next media"
        >
          <ChevronRight className="w-6 h-6" />
        </button>

        {/* Counter indicator */}
        {items.length > 1 && (
          <div className="absolute bottom-16 left-1/2 -translate-x-1/2 flex items-center gap-1.5">
            {items.map((_, i) => (
              <div
                key={i}
                className={`w-1.5 h-1.5 rounded-full ${reduceMotion ? '' : 'transition-all duration-200'} ${
                  i === index
                    ? 'bg-[var(--fixed-white-100)] w-5'
                    : 'bg-[var(--fixed-white-30)]'
                }`}
              />
            ))}
          </div>
        )}
      </div>

      {showControls && !isDragging && (
        <>
          {/* Top Bar */}
          <div data-testid="media-gallery-header" className={`p-4 flex items-center justify-between border-b border-[var(--nova-border-color)] bg-[var(--nova-canvas)]/60 ${reduceMotion ? 'backdrop-blur-sm' : 'backdrop-blur-md'} ${reduceMotion ? '' : 'animate-in slide-in-from-top-2 duration-200'}`}>
            <div className="flex items-center gap-2.5">
              <div className="text-xs text-[var(--text-primary)]/70 font-mono">
                {index + 1} / {items.length}
              </div>
              <span className="text-[var(--text-primary)]/30" aria-hidden="true">·</span>
              <span className="text-xs font-semibold text-[var(--text-primary)]">
                {isVideo ? 'Video' : 'Photo'}
              </span>
              <span className="text-[10px] text-[var(--text-primary)]/50">({item.date})</span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleDownload}
                className="w-9 h-9 rounded-full bg-[var(--bg-surface)]/90 hover:bg-[var(--bg-hover)] text-[var(--text-primary)] flex items-center justify-center transition cursor-pointer backdrop-blur-sm border border-[var(--border)]"
                title="Download"
                aria-label="Download media"
              >
                <Download className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={onClose}
                className="w-9 h-9 rounded-full bg-[var(--bg-surface)]/90 hover:bg-[var(--bg-hover)] text-[var(--text-primary)] flex items-center justify-center transition cursor-pointer backdrop-blur-sm border border-[var(--border)]"
                title="Close gallery"
                aria-label="Close gallery"
              >
                <X className="w-4.5 h-4.5" />
              </button>
            </div>
          </div>

          {/* Bottom Info Bar */}
          <div data-testid="media-gallery-footer" className={`p-4 border-t border-[var(--nova-border-color)] bg-[var(--nova-canvas)]/80 ${reduceMotion ? 'backdrop-blur-sm' : 'backdrop-blur-xl'} ${reduceMotion ? '' : 'animate-in slide-in-from-bottom-2 duration-200'}`}>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                {item.type === 'image' && (
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => setZoomScale(zoom.scale - 0.25)}
                      disabled={zoom.scale <= 1}
                      className="w-8 h-8 rounded-full bg-[var(--bg-surface)]/90 hover:bg-[var(--bg-hover)] text-[var(--text-primary)] flex items-center justify-center transition cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed border border-[var(--border)]"
                      title="Zoom out"
                      aria-label="Zoom out"
                    >
                      <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="5" y1="12" x2="19" y2="12"/></svg>
                    </button>
                    <button
                      type="button"
                      onClick={() => setZoomScale(zoom.scale + 0.25)}
                      disabled={zoom.scale >= 4}
                      className="w-8 h-8 rounded-full bg-[var(--bg-surface)]/90 hover:bg-[var(--bg-hover)] text-[var(--text-primary)] flex items-center justify-center transition cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed border border-[var(--border)]"
                      title="Zoom in"
                      aria-label="Zoom in"
                    >
                      <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
                    </button>
                    <button
                      type="button"
                      onClick={() => setZoomScale(1)}
                      className="w-8 h-8 rounded-full bg-[var(--bg-surface)]/90 hover:bg-[var(--bg-hover)] text-[var(--text-primary)] flex items-center justify-center transition cursor-pointer border border-[var(--border)]"
                      title="Reset zoom"
                      aria-label="Reset zoom"
                    >
                      <Maximize2 className="w-3 h-3" />
                    </button>
                    <span className="text-[10px] text-[var(--text-primary)]/50 min-w-[40px] text-right">{Math.round(zoom.scale * 100)}%</span>
                  </div>
                )}
              </div>
              <div className="min-w-0 text-left">
                <p className="text-sm font-semibold text-[var(--text-primary)] truncate max-w-[300px]">
                  {item.caption || 'Media file'}
                </p>
                {item.chatMessageSnippet && (
                  <p className="text-xs text-[var(--text-primary)]/60 italic mt-0.5 truncate max-w-[300px]">
                    "{item.chatMessageSnippet}"
                  </p>
                )}
              </div>
              {item.messageId && onJumpToMessage && (
                <button
                  type="button"
                  onClick={handleJumpToChat}
                  className={`px-4 py-2 rounded-xl bg-[var(--nova-accent-color)] hover:bg-[var(--nova-accent-color)] text-[var(--text-on-accent)] text-xs font-semibold flex items-center gap-2 shadow-lg shadow-[var(--nova-accent-color)]/30 cursor-pointer shrink-0 self-start sm:self-auto ${reduceMotion ? '' : 'transition active:scale-95'}`}
                >
                  <MessageSquare className="w-3.5 h-3.5" />
                  <span>View in Chat</span>
                </button>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}

function Maximize2(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg {...props} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M8 3H5a2 2 0 0 0-2 2v3M21 8V5a2 2 0 0 0-2-2h-3M3 16v3a2 2 0 0 0 2 2h3M16 21h3a2 2 0 0 0 2-2v-3" />
    </svg>
  );
}
import React from 'react';
import {
  IconCrop as Crop,
  IconPencil as Pencil,
  IconTypography as TextIcon,
  IconBlur as Blur,
  IconRotate as Rotate,
  IconFlipHorizontal as FlipH,
  IconFlipVertical as FlipV,
  IconCheck as Check,
  IconX as X,
  IconArrowLeft as Undo,
  IconArrowRight as Redo,
  IconDownload as Download,
  IconColorSwatch as ColorSwatch,
  IconSettings as Slider,
  IconEraser as Eraser,
  IconTrash as Trash,
  IconZoomIn as ZoomIn,
  IconZoomOut as ZoomOut,
  IconArrowsDiagonal as Expand,
  IconArrowsDiagonal2 as Compress,
  IconSticker as StickerIcon,
} from '@tabler/icons-react';
import { useLanguage } from '../../context/LanguageContext';
import { usePhotoEditor } from './PhotoEditorContext';
import type { Tool, DrawMode } from './types';

const TOOLS: { id: Tool; icon: React.ReactNode; label: string }[] = [
  { id: 'select', icon: <Expand className="w-5 h-5" />, label: 'photoEditor.tools.select' },
  { id: 'crop', icon: <Crop className="w-5 h-5" />, label: 'photoEditor.tools.crop' },
  { id: 'draw', icon: <Pencil className="w-5 h-5" />, label: 'photoEditor.tools.draw' },
  { id: 'text', icon: <TextIcon className="w-5 h-5" />, label: 'photoEditor.tools.text' },
  { id: 'blur', icon: <Blur className="w-5 h-5" />, label: 'photoEditor.tools.blur' },
  { id: 'stickers', icon: <StickerIcon className="w-5 h-5" />, label: 'photoEditor.tools.stickers' },
];

const COLORS = [
  '#ff4e18', '#ff8a00', '#ffd600', '#00e676', '#00b8d4',
  '#2979ff', '#651fff', '#d500f9', '#ff006e', '#ffffff',
  '#000000', '#ffeb3b', '#00ff88', '#ff6b6b', '#a855f7',
];

export function PhotoEditorToolbar() {
  const { t } = useLanguage();
  const {
    currentTool,
    setCurrentTool,
    drawMode,
    setDrawMode,
    drawColor,
    setDrawColor,
    drawWidth,
    setDrawWidth,
    fontSize,
    setFontSize,
    fontFamily,
    setFontFamily,
    blurRadius,
    setBlurRadius,
    blurIntensity,
    setBlurIntensity,
    cropState,
    setCropState,
    blurs,
    clearBlurs,
    stickerLayers,
    clearStickers,
    panZoom,
    setPanZoom,
    undo,
    redo,
    historyIndex,
    history,
    handleSave,
    close,
    isDirty,
    sourceImage,
  } = usePhotoEditor();

  return (
    <div className="w-56 border-l border-[var(--nova-border-color)] bg-[var(--nova-surface-raised)] p-3 overflow-y-auto flex flex-col gap-4">
      <div className="flex gap-1.5" role="radiogroup" aria-label={t('photoEditor.tools')}>
        {TOOLS.map((tool) => (
          <button
            key={tool.id}
            onClick={() => setCurrentTool(tool.id)}
            className={`flex-1 p-2 rounded-lg transition ${currentTool === tool.id ? 'bg-[var(--nova-accent-color)] text-white' : 'text-[var(--nova-text-secondary)] hover:bg-[var(--nova-overlay-medium)]'}`}
            role="radio"
            aria-checked={currentTool === tool.id}
            aria-label={t(tool.label)}
          >
            {tool.icon}
          </button>
        ))}
      </div>

      {currentTool === 'draw' && (
        <DrawToolPanel
          drawMode={drawMode}
          setDrawMode={setDrawMode}
          drawColor={drawColor}
          setDrawColor={setDrawColor}
          drawWidth={drawWidth}
          setDrawWidth={setDrawWidth}
          t={t}
        />
      )}

      {currentTool === 'text' && (
        <TextToolPanel
          fontSize={fontSize}
          setFontSize={setFontSize}
          fontFamily={fontFamily}
          setFontFamily={setFontFamily}
          drawColor={drawColor}
          setDrawColor={setDrawColor}
          t={t}
        />
      )}

      {currentTool === 'blur' && (
        <BlurToolPanel
          blurRadius={blurRadius}
          setBlurRadius={setBlurRadius}
          blurIntensity={blurIntensity}
          setBlurIntensity={setBlurIntensity}
          blurs={blurs}
          clearBlurs={clearBlurs}
          t={t}
        />
      )}

      {currentTool === 'stickers' && (
        <StickerToolPanel
          stickerLayers={stickerLayers}
          clearStickers={clearStickers}
          t={t}
        />
      )}

      {currentTool === 'crop' && (
        <CropToolPanel
          cropState={cropState}
          setCropState={setCropState}
          panZoom={panZoom}
          setPanZoom={setPanZoom}
          t={t}
        />
      )}

      <div className="pt-2 border-t border-[var(--nova-border-color)] flex gap-2">
        <button onClick={close} className="flex-1 px-4 py-2.5 rounded-lg bg-[var(--nova-overlay-medium)] hover:bg-[var(--nova-overlay-strong)] text-[var(--nova-text-primary)] font-medium">
          {t('common.cancel')}
        </button>
        <button onClick={handleSave} disabled={!isDirty} className="flex-1 px-4 py-2.5 rounded-lg bg-[var(--nova-accent-color)] hover:brightness-110 text-white font-medium disabled:opacity-50 disabled:cursor-not-allowed">
          {t('common.save')}
        </button>
      </div>
    </div>
  );
}

function DrawToolPanel({
  drawMode,
  setDrawMode,
  drawColor,
  setDrawColor,
  drawWidth,
  setDrawWidth,
  t,
}: {
  drawMode: DrawMode;
  setDrawMode: (mode: DrawMode) => void;
  drawColor: string;
  setDrawColor: (color: string) => void;
  drawWidth: number;
  setDrawWidth: (width: number) => void;
  t: (key: string) => string;
}) {
  return (
    <div className="space-y-3">
      <div className="flex gap-1" role="radiogroup" aria-label={t('photoEditor.drawMode')}>
        {(['pen', 'eraser'] as DrawMode[]).map((mode) => (
          <button
            key={mode}
            onClick={() => setDrawMode(mode)}
            className={`flex-1 p-2 rounded-lg text-xs font-medium transition ${drawMode === mode ? 'bg-[var(--nova-accent-color)] text-white' : 'text-[var(--nova-text-secondary)] hover:bg-[var(--nova-overlay-medium)]'}`}
            role="radio"
            aria-checked={drawMode === mode}
          >
            {mode === 'pen' ? t('photoEditor.pen') : t('photoEditor.eraser')}
          </button>
        ))}
      </div>
      <div>
        <label className="block nova-caption text-[var(--nova-text-muted)] mb-1">{t('photoEditor.color')}</label>
        <div className="flex flex-wrap gap-1.5">
          {COLORS.map((color) => (
            <button
              key={color}
              onClick={() => setDrawColor(color)}
              className={`w-7 h-7 rounded-full border-2 transition ${drawColor === color ? 'border-white scale-110' : 'border-transparent hover:scale-110'}`}
              style={{ backgroundColor: color }}
              aria-label={color}
              aria-pressed={drawColor === color}
            />
          ))}
        </div>
      </div>
      <div>
        <label className="block nova-caption text-[var(--nova-text-muted)] mb-1">{t('photoEditor.brushSize')} {drawWidth}px</label>
        <input
          type="range"
          min="1"
          max="50"
          value={drawWidth}
          onChange={(e) => setDrawWidth(Number(e.target.value))}
          className="w-full h-2 accent-[var(--nova-accent-color)]"
        />
      </div>
    </div>
  );
}

function TextToolPanel({
  fontSize,
  setFontSize,
  fontFamily,
  setFontFamily,
  drawColor,
  setDrawColor,
  t,
}: {
  fontSize: number;
  setFontSize: (size: number) => void;
  fontFamily: string;
  setFontFamily: (family: string) => void;
  drawColor: string;
  setDrawColor: (color: string) => void;
  t: (key: string) => string;
}) {
  return (
    <div className="space-y-3">
      <div>
        <label className="block nova-caption text-[var(--nova-text-muted)] mb-1">{t('photoEditor.fontSize')} {fontSize}px</label>
        <input
          type="range"
          min="10"
          max="120"
          value={fontSize}
          onChange={(e) => setFontSize(Number(e.target.value))}
          className="w-full h-2 accent-[var(--nova-accent-color)]"
        />
      </div>
      <div>
        <label className="block nova-caption text-[var(--nova-text-muted)] mb-1">{t('photoEditor.fontFamily')}</label>
        <select
          value={fontFamily}
          onChange={(e) => setFontFamily(e.target.value)}
          className="w-full px-2 py-1.5 rounded-lg bg-[var(--nova-surface)] border border-[var(--nova-border-color)] text-[var(--nova-text-primary)] text-xs"
        >
          {[
            'system-ui, sans-serif',
            'Georgia, serif',
            'Courier New, monospace',
            'Impact, sans-serif',
            '"Comic Sans MS", cursive',
          ].map((f, i) => (
            <option key={i} value={f} style={{ fontFamily: f }}>
              Font {i + 1}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label className="block nova-caption text-[var(--nova-text-muted)] mb-1">{t('photoEditor.textColor')}</label>
        <div className="flex flex-wrap gap-1.5">
          {COLORS.map((color) => (
            <button
              key={color}
              onClick={() => setDrawColor(color)}
              className={`w-7 h-7 rounded-full border-2 transition ${drawColor === color ? 'border-white scale-110' : 'border-transparent hover:scale-110'}`}
              style={{ backgroundColor: color }}
              aria-label={color}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

function BlurToolPanel({
  blurRadius,
  setBlurRadius,
  blurIntensity,
  setBlurIntensity,
  blurs,
  clearBlurs,
  t,
}: {
  blurRadius: number;
  setBlurRadius: (radius: number) => void;
  blurIntensity: number;
  setBlurIntensity: (intensity: number) => void;
  blurs: Array<{ id: string; x: number; y: number; radius: number; intensity: number }>;
  clearBlurs: () => void;
  t: (key: string) => string;
}) {
  return (
    <div className="space-y-3">
      <div>
        <label className="block nova-caption text-[var(--nova-text-muted)] mb-1">{t('photoEditor.blurRadius')} {blurRadius}px</label>
        <input
          type="range"
          min="5"
          max="100"
          value={blurRadius}
          onChange={(e) => setBlurRadius(Number(e.target.value))}
          className="w-full h-2 accent-[var(--nova-accent-color)]"
        />
      </div>
      <div>
        <label className="block nova-caption text-[var(--nova-text-muted)] mb-1">{t('photoEditor.blurIntensity')} {blurIntensity}px</label>
        <input
          type="range"
          min="1"
          max="50"
          value={blurIntensity}
          onChange={(e) => setBlurIntensity(Number(e.target.value))}
          className="w-full h-2 accent-[var(--nova-accent-color)]"
        />
      </div>
      <button
        onClick={clearBlurs}
        className="w-full px-3 py-2 rounded-lg bg-red-950/50 border border-red-500/30 text-red-400 hover:bg-red-950/70 text-sm"
      >
        {t('photoEditor.clearBlurs')}
      </button>
    </div>
  );
}

function StickerToolPanel({
  stickerLayers,
  clearStickers,
  t,
}: {
  stickerLayers: Array<{ id: string }>;
  clearStickers: () => void;
  t: (key: string) => string;
}) {
  return (
    <div className="space-y-3">
      <p className="text-xs text-[var(--nova-text-muted)] text-center py-4">
        {t('photoEditor.stickersHint')}
      </p>
      <button
        onClick={clearStickers}
        className="w-full px-3 py-2 rounded-lg bg-red-950/50 border border-red-500/30 text-red-400 hover:bg-red-950/70 text-sm"
      >
        {t('photoEditor.clearStickers')}
      </button>
    </div>
  );
}

function CropToolPanel({
  cropState,
  setCropState,
  panZoom,
  setPanZoom,
  t,
}: {
  cropState: { x: number; y: number; width: number; height: number; rotation: number; flipH: boolean; flipV: boolean };
  setCropState: (state: any) => void;
  panZoom: { zoom: number; pan: { x: number; y: number } };
  setPanZoom: (state: any) => void;
  t: (key: string) => string;
}) {
  return (
    <div className="space-y-3">
      <div className="flex gap-1">
        <button onClick={() => setCropState((s: any) => ({ ...s, rotation: (s.rotation + 90) % 360 }))} className="flex-1 p-2 rounded-lg bg-[var(--nova-overlay-medium)] hover:bg-[var(--nova-overlay-strong)] text-[var(--nova-text-primary)] text-xs" aria-label={t('photoEditor.rotate')}>
          <Rotate className="w-4 h-4 mx-auto" />
        </button>
        <button onClick={() => setCropState((s: any) => ({ ...s, flipH: !s.flipH }))} className="flex-1 p-2 rounded-lg bg-[var(--nova-overlay-medium)] hover:bg-[var(--nova-overlay-strong)] text-[var(--nova-text-primary)] text-xs" aria-label={t('photoEditor.flipH')}>
          <FlipH className="w-4 h-4 mx-auto" />
        </button>
        <button onClick={() => setCropState((s: any) => ({ ...s, flipV: !s.flipV }))} className="flex-1 p-2 rounded-lg bg-[var(--nova-overlay-medium)] hover:bg-[var(--nova-overlay-strong)] text-[var(--nova-text-primary)] text-xs" aria-label={t('photoEditor.flipV')}>
          <FlipV className="w-4 h-4 mx-auto" />
        </button>
        <button onClick={() => { setCropState({ x: 0, y: 0, width: 0, height: 0, rotation: 0, flipH: false, flipV: false }); }} className="flex-1 p-2 rounded-lg bg-[var(--nova-overlay-medium)] hover:bg-[var(--nova-overlay-strong)] text-[var(--nova-text-primary)] text-xs" aria-label={t('photoEditor.reset')}>
          <Trash className="w-4 h-4 mx-auto" />
        </button>
      </div>
      <div className="flex gap-1">
        <button onClick={() => setPanZoom((z: any) => ({ ...z, zoom: Math.min(5, z.zoom * 1.2) }))} className="flex-1 p-2 rounded-lg bg-[var(--nova-overlay-medium)] hover:bg-[var(--nova-overlay-strong)]" aria-label={t('photoEditor.zoomIn')}>
          <ZoomIn className="w-4 h-4 mx-auto" />
        </button>
        <button onClick={() => setPanZoom((z: any) => ({ ...z, zoom: Math.max(0.1, z.zoom / 1.2) }))} className="flex-1 p-2 rounded-lg bg-[var(--nova-overlay-medium)] hover:bg-[var(--nova-overlay-strong)]" aria-label={t('photoEditor.zoomOut')}>
          <ZoomOut className="w-4 h-4 mx-auto" />
        </button>
        <button onClick={() => { setPanZoom({ zoom: 1, pan: { x: 0, y: 0 } }); }} className="flex-1 p-2 rounded-lg bg-[var(--nova-overlay-medium)] hover:bg-[var(--nova-overlay-strong)]" aria-label={t('photoEditor.resetView')}>
          <Compress className="w-4 h-4 mx-auto" />
        </button>
      </div>
    </div>
  );
}
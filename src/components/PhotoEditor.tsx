import React, {
  useState,
  useRef,
  useEffect,
  useCallback,
  useMemo,
  forwardRef,
  useImperativeHandle,
} from 'react';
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
import { useLanguage } from '../context/LanguageContext';
import { StickerLayer, StickerLayerItem, StickerLayerHandle } from './StickerLayer';

export interface PhotoEditorHandle {
  open: (imageUrl: string) => void;
  close: () => void;
  getEditedImage: () => Promise<Blob | null>;
}

export interface PhotoEditorProps {
  onSave: (blob: Blob, mimeType: string) => void;
  onCancel: () => void;
  disabled?: boolean;
}

type Tool = 'select' | 'crop' | 'draw' | 'text' | 'blur' | 'stickers';
type DrawMode = 'pen' | 'eraser';

interface DrawingStroke {
  id: string;
  points: { x: number; y: number }[];
  color: string;
  width: number;
  mode: DrawMode;
}

interface TextOverlay {
  id: string;
  text: string;
  x: number;
  y: number;
  fontSize: number;
  color: string;
  fontFamily: string;
  isEditing: boolean;
}

interface BlurRegion {
  id: string;
  x: number;
  y: number;
  radius: number;
  intensity: number;
}

interface CropState {
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
  flipH: boolean;
  flipV: boolean;
}

interface HistoryState {
  canvasSnapshot: string;
  cropState: CropState;
  strokes: DrawingStroke[];
  texts: TextOverlay[];
  blurs: BlurRegion[];
  stickerLayers: StickerLayerItem[];
}

const COLORS = [
  '#ff4e18', '#ff8a00', '#ffd600', '#00e676', '#00b8d4',
  '#2979ff', '#651fff', '#d500f9', '#ff006e', '#ffffff',
  '#000000', '#ffeb3b', '#00ff88', '#ff6b6b', '#a855f7',
];

const FONT_FAMILIES = [
  'system-ui, sans-serif',
  'Georgia, serif',
  'Courier New, monospace',
  'Impact, sans-serif',
  '"Comic Sans MS", cursive',
];

export const PhotoEditor = forwardRef<PhotoEditorHandle, PhotoEditorProps>(
  ({ onSave, onCancel, disabled = false }, ref) => {
    const { t } = useLanguage();
    const [isOpen, setIsOpen] = useState(false);
    const [sourceImage, setSourceImage] = useState<HTMLImageElement | null>(null);
    const [currentTool, setCurrentTool] = useState<Tool>('select');
    const [drawColor, setDrawColor] = useState('#ff4e18');
    const [drawWidth, setDrawWidth] = useState(4);
    const [drawMode, setDrawMode] = useState<DrawMode>('pen');
    const [fontSize, setFontSize] = useState(24);
    const [fontFamily, setFontFamily] = useState(FONT_FAMILIES[0]);
    const [blurRadius, setBlurRadius] = useState(20);
    const [blurIntensity, setBlurIntensity] = useState(15);
    const [zoom, setZoom] = useState(1);
    const [pan, setPan] = useState({ x: 0, y: 0 });
    const [isDrawing, setIsDrawing] = useState(false);
    const [isPanning, setIsPanning] = useState(false);
    const [isCropping, setIsCropping] = useState(false);
    const [isMovingText, setIsMovingText] = useState(false);
    const [activeTextId, setActiveTextId] = useState<string | null>(null);
    const [editingTextId, setEditingTextId] = useState<string | null>(null);
const [stickerLayers, setStickerLayers] = useState<StickerLayerItem[]>([]);
const stickerLayerRef = useRef<StickerLayerHandle | null>(null);

    const canvasRef = useRef<HTMLCanvasElement>(null);
    const overlayCanvasRef = useRef<HTMLCanvasElement>(null);
    const previewCanvasRef = useRef<HTMLCanvasElement>(null);
    const containerRef = useRef<HTMLDivElement>(null);
    const sourceImageRef = useRef<HTMLImageElement | null>(null);

    const [cropState, setCropState] = useState<CropState>({
      x: 0, y: 0, width: 0, height: 0, rotation: 0, flipH: false, flipV: false,
    });
    const [strokes, setStrokes] = useState<DrawingStroke[]>([]);
    const [texts, setTexts] = useState<TextOverlay[]>([]);
    const [blurs, setBlurs] = useState<BlurRegion[]>([]);
    const [history, setHistory] = useState<HistoryState[]>([]);
    const [historyIndex, setHistoryIndex] = useState(-1);
    const [isDirty, setIsDirty] = useState(false);

    const saveToHistory = useCallback(() => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const newState: HistoryState = {
        canvasSnapshot: canvas.toDataURL(),
        cropState: { ...cropState },
        strokes: [...strokes],
        texts: [...texts],
        blurs: [...blurs],
        stickerLayers: [...stickerLayers],
      };
      setHistory((prev) => {
        const next = prev.slice(0, historyIndex + 1);
        next.push(newState);
        if (next.length > 30) next.shift();
        return next;
      });
      setHistoryIndex((prev) => Math.min(prev + 1, 29));
      setIsDirty(true);
    }, [cropState, strokes, texts, blurs, historyIndex]);

    const undo = useCallback(() => {
      if (historyIndex > 0) {
        const prevState = history[historyIndex - 1];
        const canvas = canvasRef.current;
        if (canvas && prevState) {
          const ctx = canvas.getContext('2d');
          if (ctx) {
            const img = new Image();
            img.onload = () => {
              ctx.clearRect(0, 0, canvas.width, canvas.height);
              ctx.drawImage(img, 0, 0);
            };
            img.src = prevState.canvasSnapshot;
          }
        }
        setCropState(prevState.cropState);
        setStrokes(prevState.strokes);
        setTexts(prevState.texts);
        setBlurs(prevState.blurs);
        setStickerLayers(prevState.stickerLayers || []);
        setHistoryIndex((prev) => prev - 1);
      }
    }, [history, historyIndex]);

    const redo = useCallback(() => {
      if (historyIndex < history.length - 1) {
        const nextState = history[historyIndex + 1];
        const canvas = canvasRef.current;
        if (canvas && nextState) {
          const ctx = canvas.getContext('2d');
          if (ctx) {
            const img = new Image();
            img.onload = () => {
              ctx.clearRect(0, 0, canvas.width, canvas.height);
              ctx.drawImage(img, 0, 0);
            };
            img.src = nextState.canvasSnapshot;
          }
        }
        setCropState(nextState.cropState);
        setStrokes(nextState.strokes);
        setTexts(nextState.texts);
        setBlurs(nextState.blurs);
        setStickerLayers(nextState.stickerLayers || []);
        setHistoryIndex((prev) => prev + 1);
      }
    }, [history, historyIndex]);

    const open = useCallback((imageUrl: string) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        sourceImageRef.current = img;
        setSourceImage(img);
        const canvas = canvasRef.current;
        if (canvas) {
          const maxDim = 2048;
          let { width, height } = img;
          if (width > maxDim || height > maxDim) {
            const scale = maxDim / Math.max(width, height);
            width *= scale;
            height *= scale;
          }
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          if (ctx) {
            ctx.drawImage(img, 0, 0, width, height);
          }
          setCropState({
            x: 0, y: 0, width, height, rotation: 0, flipH: false, flipV: false,
          });
          setStrokes([]);
          setTexts([]);
          setBlurs([]);
          setStickerLayers([]);
          setHistory([]);
          setHistoryIndex(-1);
          setIsDirty(false);
          saveToHistory();
          setZoom(1);
          setPan({ x: 0, y: 0 });
          setIsOpen(true);
        }
      };
      img.src = imageUrl;
    }, [saveToHistory]);

    const close = useCallback(() => {
      setIsOpen(false);
      setSourceImage(null);
      sourceImageRef.current = null;
      onCancel();
    }, [onCancel]);

    const getEditedImage = useCallback(async (): Promise<Blob | null> => {
      const previewCanvas = previewCanvasRef.current;
      const canvas = canvasRef.current;
      if (!previewCanvas || !canvas) return null;

      const ctx = previewCanvas.getContext('2d');
      if (!ctx) return null;

      const { width, height } = canvas;
      previewCanvas.width = width;
      previewCanvas.height = height;

      ctx.save();
      ctx.translate(width / 2, height / 2);
      ctx.rotate((cropState.rotation * Math.PI) / 180);
      if (cropState.flipH) ctx.scale(-1, 1);
      if (cropState.flipV) ctx.scale(1, -1);
      ctx.translate(-width / 2, -height / 2);

      ctx.drawImage(canvas, 0, 0);

      for (const blur of blurs) {
        ctx.filter = `blur(${blur.intensity}px)`;
        ctx.beginPath();
        ctx.arc(blur.x, blur.y, blur.radius, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(0,0,0,0.5)';
        ctx.fill();
        ctx.filter = 'none';
      }

      for (const stroke of strokes) {
        if (stroke.points.length < 2) continue;
        ctx.strokeStyle = stroke.mode === 'eraser' ? 'rgba(0,0,0,0)' : stroke.color;
        ctx.lineWidth = stroke.width;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.globalCompositeOperation = stroke.mode === 'eraser' ? 'destination-out' : 'source-over';
        ctx.beginPath();
        ctx.moveTo(stroke.points[0].x, stroke.points[0].y);
        for (let i = 1; i < stroke.points.length; i++) {
          ctx.lineTo(stroke.points[i].x, stroke.points[i].y);
        }
        ctx.stroke();
        ctx.globalCompositeOperation = 'source-over';
      }

      for (const text of texts) {
        ctx.font = `${text.fontSize}px ${text.fontFamily}`;
        ctx.fillStyle = text.color;
        ctx.textBaseline = 'top';
        ctx.fillText(text.text, text.x, text.y);
      }

      ctx.restore();

      if (cropState.width > 0 && cropState.height > 0) {
        const croppedCanvas = document.createElement('canvas');
        croppedCanvas.width = cropState.width;
        croppedCanvas.height = cropState.height;
        const cropCtx = croppedCanvas.getContext('2d');
        if (cropCtx) {
          cropCtx.drawImage(
            previewCanvas,
            cropState.x, cropState.y, cropState.width, cropState.height,
            0, 0, cropState.width, cropState.height
          );
          return new Promise((resolve) => {
            croppedCanvas.toBlob((blob) => resolve(blob), 'image/png', 0.95);
          });
        }
      }

      return new Promise((resolve) => {
        previewCanvas.toBlob((blob) => resolve(blob), 'image/png', 0.95);
      });
    }, [cropState, strokes, texts, blurs, stickerLayers]);

    const handleSave = useCallback(async () => {
      const blob = await getEditedImage();
      if (blob) {
        onSave(blob, 'image/png');
        close();
      }
    }, [getEditedImage, onSave, close]);

    useImperativeHandle(ref, () => ({ open, close, getEditedImage }), [open, close, getEditedImage]);

    const renderCanvas = useCallback(() => {
      const canvas = canvasRef.current;
      const overlayCanvas = overlayCanvasRef.current;
      if (!canvas || !overlayCanvas || !sourceImageRef.current) return;

      const ctx = canvas.getContext('2d');
      const overlayCtx = overlayCanvas.getContext('2d');
      if (!ctx || !overlayCtx) return;

      const { width, height } = canvas;
      overlayCanvas.width = width;
      overlayCanvas.height = height;

      ctx.clearRect(0, 0, width, height);
      overlayCtx.clearRect(0, 0, width, height);

      ctx.save();
      ctx.translate(width / 2, height / 2);
      ctx.rotate((cropState.rotation * Math.PI) / 180);
      if (cropState.flipH) ctx.scale(-1, 1);
      if (cropState.flipV) ctx.scale(1, -1);
      ctx.translate(-width / 2, -height / 2);
      ctx.drawImage(sourceImageRef.current, 0, 0, width, height);

      for (const blur of blurs) {
        ctx.filter = `blur(${blur.intensity}px)`;
        ctx.beginPath();
        ctx.arc(blur.x, blur.y, blur.radius, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(0,0,0,0.5)';
        ctx.fill();
        ctx.filter = 'none';
      }

      for (const stroke of strokes) {
        if (stroke.points.length < 2) continue;
        ctx.strokeStyle = stroke.mode === 'eraser' ? 'rgba(0,0,0,0)' : stroke.color;
        ctx.lineWidth = stroke.width;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.globalCompositeOperation = stroke.mode === 'eraser' ? 'destination-out' : 'source-over';
        ctx.beginPath();
        ctx.moveTo(stroke.points[0].x, stroke.points[0].y);
        for (let i = 1; i < stroke.points.length; i++) {
          ctx.lineTo(stroke.points[i].x, stroke.points[i].y);
        }
        ctx.stroke();
        ctx.globalCompositeOperation = 'source-over';
      }

      for (const text of texts) {
        ctx.font = `${text.fontSize}px ${text.fontFamily}`;
        ctx.fillStyle = text.color;
        ctx.textBaseline = 'top';
        ctx.fillText(text.text, text.x, text.y);
      }

      for (const layer of stickerLayers) {
        if (layer.sticker.imageUrl) {
          const img = new Image();
          img.src = layer.sticker.imageUrl;
          if (img.complete) {
            const size = 128 * layer.scale;
            ctx.save();
            ctx.translate(layer.x, layer.y);
            ctx.rotate((layer.rotation * Math.PI) / 180);
            if (layer.flipH) ctx.scale(-1, 1);
            if (layer.flipV) ctx.scale(1, -1);
            ctx.drawImage(img, -size / 2, -size / 2, size, size);
            ctx.restore();
          }
        }
      }

      ctx.restore();

      if (currentTool === 'crop') {
        const cs = cropState;
        if (cs.width > 0 && cs.height > 0) {
          overlayCtx.strokeStyle = '#ff4e18';
          overlayCtx.lineWidth = 2;
          overlayCtx.setLineDash([8, 4]);
          overlayCtx.strokeRect(cs.x, cs.y, cs.width, cs.height);
          overlayCtx.setLineDash([]);
          const handleSize = 12;
          const handles = [
            { x: cs.x, y: cs.y },
            { x: cs.x + cs.width, y: cs.y },
            { x: cs.x, y: cs.y + cs.height },
            { x: cs.x + cs.width, y: cs.y + cs.height },
          ];
          overlayCtx.fillStyle = '#ff4e18';
          for (const h of handles) {
            overlayCtx.fillRect(h.x - handleSize / 2, h.y - handleSize / 2, handleSize, handleSize);
          }
        }
      }

      if (currentTool === 'blur') {
        for (const blur of blurs) {
          overlayCtx.strokeStyle = '#00b8d4';
          overlayCtx.lineWidth = 2;
          overlayCtx.setLineDash([6, 3]);
          overlayCtx.beginPath();
          overlayCtx.arc(blur.x, blur.y, blur.radius, 0, Math.PI * 2);
          overlayCtx.stroke();
          overlayCtx.setLineDash([]);
        }
      }

      if (activeTextId) {
        const text = texts.find((t) => t.id === activeTextId);
        if (text) {
          overlayCtx.strokeStyle = '#ff4e18';
          overlayCtx.lineWidth = 1;
          overlayCtx.setLineDash([4, 2]);
          const metrics = overlayCtx.measureText(text.text);
          const padding = 4;
          overlayCtx.strokeRect(
            text.x - padding,
            text.y - padding,
            metrics.width + padding * 2,
            text.fontSize + padding * 2
          );
          overlayCtx.setLineDash([]);
        }
      }
    }, [cropState, strokes, texts, blurs, currentTool, activeTextId]);

    useEffect(() => {
      renderCanvas();
    }, [renderCanvas]);

    const getCanvasPoint = useCallback((e: React.MouseEvent | React.TouchEvent) => {
      const canvas = canvasRef.current;
      const container = containerRef.current;
      if (!canvas || !container) return { x: 0, y: 0 };
      const rect = canvas.getBoundingClientRect();
      const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
      const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY;
      return {
        x: (clientX - rect.left) / zoom - pan.x,
        y: (clientY - rect.top) / zoom - pan.y,
      };
    }, [zoom, pan]);

    const handlePointerDown = useCallback((e: React.PointerEvent<HTMLCanvasElement>) => {
      const point = getCanvasPoint(e);
      if (currentTool === 'draw' || currentTool === 'blur') {
        if (currentTool === 'draw') {
          const newStroke: DrawingStroke = {
            id: crypto.randomUUID(),
            points: [point],
            color: drawColor,
            width: drawWidth,
            mode: drawMode,
          };
          setStrokes((prev) => [...prev, newStroke]);
          setIsDrawing(true);
        } else {
          const newBlur: BlurRegion = {
            id: crypto.randomUUID(),
            x: point.x,
            y: point.y,
            radius: blurRadius,
            intensity: blurIntensity,
          };
          setBlurs((prev) => [...prev, newBlur]);
          saveToHistory();
        }
      } else if (currentTool === 'crop') {
        const cs = cropState;
        if (cs.width > 0 && cs.height > 0) {
          const handleSize = 12;
          const handles = [
            { x: cs.x, y: cs.y, corner: 'tl' },
            { x: cs.x + cs.width, y: cs.y, corner: 'tr' },
            { x: cs.x, y: cs.y + cs.height, corner: 'bl' },
            { x: cs.x + cs.width, y: cs.y + cs.height, corner: 'br' },
          ];
          for (const h of handles) {
            if (Math.abs(point.x - h.x) < handleSize && Math.abs(point.y - h.y) < handleSize) {
              setIsCropping(true);
              (e.target as HTMLCanvasElement).setPointerCapture(e.pointerId);
              return;
            }
          }
          if (
            point.x >= cs.x && point.x <= cs.x + cs.width &&
            point.y >= cs.y && point.y <= cs.y + cs.height
          ) {
            setIsCropping(true);
            (e.target as HTMLCanvasElement).setPointerCapture(e.pointerId);
          }
        } else {
          setCropState({ ...cs, x: point.x, y: point.y, width: 1, height: 1 });
          setIsCropping(true);
          (e.target as HTMLCanvasElement).setPointerCapture(e.pointerId);
        }
      } else if (currentTool === 'text') {
        const newText: TextOverlay = {
          id: crypto.randomUUID(),
          text: '',
          x: point.x,
          y: point.y,
          fontSize,
          color: drawColor,
          fontFamily,
          isEditing: true,
        };
        setTexts((prev) => [...prev, newText]);
        setEditingTextId(newText.id);
        setActiveTextId(newText.id);
      } else if (currentTool === 'select') {
        let hitText: TextOverlay | null = null;
        for (const text of texts) {
          const canvas = canvasRef.current;
          if (!canvas) continue;
          const ctx = canvas.getContext('2d');
          if (!ctx) continue;
          ctx.font = `${text.fontSize}px ${text.fontFamily}`;
          const metrics = ctx.measureText(text.text);
          if (
            point.x >= text.x && point.x <= text.x + metrics.width &&
            point.y >= text.y && point.y <= text.y + text.fontSize
          ) {
            hitText = text;
            break;
          }
        }
        if (hitText) {
          setActiveTextId(hitText.id);
          setIsMovingText(true);
        } else {
          setIsPanning(true);
        }
      }
    }, [currentTool, drawColor, drawWidth, drawMode, blurRadius, blurIntensity, cropState, fontSize, fontFamily, texts, getCanvasPoint, saveToHistory]);

    const handlePointerMove = useCallback((e: React.PointerEvent<HTMLCanvasElement>) => {
      const point = getCanvasPoint(e);
      if (isDrawing && currentTool === 'draw') {
        setStrokes((prev) => {
          const last = prev[prev.length - 1];
          if (!last) return prev;
          return [...prev.slice(0, -1), { ...last, points: [...last.points, point] }];
        });
      } else if (isCropping && currentTool === 'crop') {
        setCropState((prev) => ({
          ...prev,
          width: Math.max(10, point.x - prev.x),
          height: Math.max(10, point.y - prev.y),
        }));
      } else if (isMovingText && activeTextId) {
        setTexts((prev) =>
          prev.map((t) =>
            t.id === activeTextId ? { ...t, x: point.x, y: point.y } : t
          )
        );
      } else if (isPanning) {
        setPan((prev) => ({
          x: prev.x + (point.x - (e.movementX || 0) / zoom),
          y: prev.y + (point.y - (e.movementY || 0) / zoom),
        }));
      }
    }, [isDrawing, isCropping, isMovingText, isPanning, currentTool, activeTextId, zoom, getCanvasPoint]);

    const handlePointerUp = useCallback(() => {
      if (isDrawing) {
        setIsDrawing(false);
        saveToHistory();
      }
      if (isCropping) {
        setIsCropping(false);
        saveToHistory();
      }
      if (isMovingText) {
        setIsMovingText(false);
        saveToHistory();
      }
      if (isPanning) {
        setIsPanning(false);
      }
    }, [isDrawing, isCropping, isMovingText, isPanning, saveToHistory]);

    const handleWheel = useCallback((e: WheelEvent) => {
      e.preventDefault();
      if (e.ctrlKey || e.metaKey) {
        setZoom((prev) => Math.max(0.1, Math.min(5, prev - e.deltaY * 0.001)));
      } else {
        setPan((prev) => ({
          x: prev.x - e.deltaX / zoom,
          y: prev.y - e.deltaY / zoom,
        }));
      }
    }, [zoom]);

    const handleKeyDown = useCallback((e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'z') {
        e.preventDefault();
        if (e.shiftKey) redo(); else undo();
      } else if ((e.ctrlKey || e.metaKey) && e.key === 'y') {
        e.preventDefault();
        redo();
      } else if (e.key === 'Escape') {
        setEditingTextId(null);
        setActiveTextId(null);
      } else if (e.key === 'Delete' && activeTextId) {
        setTexts((prev) => prev.filter((t) => t.id !== activeTextId));
        setActiveTextId(null);
        saveToHistory();
      }
    }, [undo, redo, activeTextId, saveToHistory]);

    useEffect(() => {
      window.addEventListener('keydown', handleKeyDown);
      return () => window.removeEventListener('keydown', handleKeyDown);
    }, [handleKeyDown]);

    if (!isOpen) return null;

    return (
      <div
        className="fixed inset-0 z-[100] flex items-center justify-center bg-black/95 backdrop-blur-sm"
        role="dialog"
        aria-modal="true"
        aria-label={t('photoEditor.title')}
      >
        <div className="w-full h-full max-w-[95vw] max-h-[95vh] flex flex-col bg-[var(--nova-surface)] rounded-xl overflow-hidden border border-[var(--nova-border-color)] shadow-2xl">
          <div className="flex items-center justify-between px-4 py-3 border-b border-[var(--nova-border-color)] bg-[var(--nova-surface-raised)]">
            <h2 className="text-[var(--nova-text-primary)] font-semibold">{t('photoEditor.title')}</h2>
            <div className="flex items-center gap-2">
              <span className="text-[12px] text-[var(--nova-text-muted)]">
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

          <div className="flex-1 flex overflow-hidden relative">
            <div
              ref={containerRef}
              className="flex-1 flex items-center justify-center overflow-auto bg-[var(--nova-background)] p-4"
              onWheel={(e: React.WheelEvent<HTMLDivElement>) => handleWheel(e.nativeEvent)}
            >
              <div
                className="relative"
                style={{ transform: `scale(${zoom}) translate(${pan.x}px, ${pan.y}px)`, transformOrigin: '0 0' }}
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
              </div>
            </div>

            <div className="w-56 border-l border-[var(--nova-border-color)] bg-[var(--nova-surface-raised)] p-3 overflow-y-auto flex flex-col gap-4">
              <div className="flex gap-1.5" role="radiogroup" aria-label={t('photoEditor.tools')}>
                {(['select', 'crop', 'draw', 'text', 'blur', 'stickers'] as Tool[]).map((tool) => (
                  <button
                    key={tool}
                    onClick={() => {
                      setCurrentTool(tool);
                      setEditingTextId(null);
                    }}
                    className={`flex-1 p-2 rounded-lg transition ${currentTool === tool ? 'bg-[var(--nova-accent-color)] text-white' : 'text-[var(--nova-text-secondary)] hover:bg-[var(--nova-overlay-medium)]'}`}
                    role="radio"
                    aria-checked={currentTool === tool}
                    aria-label={t(`photoEditor.tools.${tool}`)}
                  >
                    {tool === 'select' && <Expand className="w-5 h-5" />}
                    {tool === 'crop' && <Crop className="w-5 h-5" />}
                    {tool === 'draw' && <Pencil className="w-5 h-5" />}
                    {tool === 'text' && <TextIcon className="w-5 h-5" />}
                    {tool === 'blur' && <Blur className="w-5 h-5" />}
                    {tool === 'stickers' && <StickerIcon className="w-5 h-5" />}
                  </button>
                ))}
              </div>

              {currentTool === 'draw' && (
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
                    <label className="block text-[11px] text-[var(--nova-text-muted)] mb-1">{t('photoEditor.color')}</label>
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
                    <label className="block text-[11px] text-[var(--nova-text-muted)] mb-1">{t('photoEditor.brushSize')} {drawWidth}px</label>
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
              )}

              {currentTool === 'text' && (
                <div className="space-y-3">
                  <div>
                    <label className="block text-[11px] text-[var(--nova-text-muted)] mb-1">{t('photoEditor.fontSize')} {fontSize}px</label>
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
                    <label className="block text-[11px] text-[var(--nova-text-muted)] mb-1">{t('photoEditor.fontFamily')}</label>
                    <select
                      value={fontFamily}
                      onChange={(e) => setFontFamily(e.target.value)}
                      className="w-full px-2 py-1.5 rounded-lg bg-[var(--nova-surface)] border border-[var(--nova-border-color)] text-[var(--nova-text-primary)] text-xs"
                    >
                      {FONT_FAMILIES.map((f, i) => (
                        <option key={i} value={f} style={{ fontFamily: f }}>
                          Font {i + 1}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] text-[var(--nova-text-muted)] mb-1">{t('photoEditor.textColor')}</label>
                    <div className="flex flex-wrap gap-1.5">
                      {COLORS.map((color) => (
                        <button
                          key={color}
                          onClick={() => {
                            if (activeTextId) {
                              setTexts((prev) =>
                                prev.map((t) => (t.id === activeTextId ? { ...t, color } : t))
                              );
                              saveToHistory();
                            } else {
                              setDrawColor(color);
                            }
                          }}
                          className={`w-7 h-7 rounded-full border-2 transition ${drawColor === color ? 'border-white scale-110' : 'border-transparent hover:scale-110'}`}
                          style={{ backgroundColor: color }}
                          aria-label={color}
                        />
                      ))}
                    </div>
                  </div>
                  {editingTextId && (
                    <textarea
                      value={texts.find((t) => t.id === editingTextId)?.text || ''}
                      onChange={(e) => {
                        setTexts((prev) =>
                          prev.map((t) => (t.id === editingTextId ? { ...t, text: e.target.value } : t))
                        );
                      }}
                      onBlur={() => {
                        setTexts((prev) =>
                          prev.map((t) =>
                            t.id === editingTextId ? { ...t, isEditing: false } : t
                          )
                        );
                        setEditingTextId(null);
                        saveToHistory();
                      }}
                      autoFocus
                      className="w-full px-3 py-2 rounded-lg bg-[var(--nova-surface)] border border-[var(--nova-accent-color)] text-[var(--nova-text-primary)] text-sm resize-none min-h-[60px]"
                      placeholder={t('photoEditor.typeText')}
                    />
                  )}
                </div>
              )}

              {currentTool === 'blur' && (
                <div className="space-y-3">
                  <div>
                    <label className="block text-[11px] text-[var(--nova-text-muted)] mb-1">{t('photoEditor.blurRadius')} {blurRadius}px</label>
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
                    <label className="block text-[11px] text-[var(--nova-text-muted)] mb-1">{t('photoEditor.blurIntensity')} {blurIntensity}px</label>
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
                    onClick={() => { setBlurs([]); saveToHistory(); }}
                    className="w-full px-3 py-2 rounded-lg bg-red-950/50 border border-red-500/30 text-red-400 hover:bg-red-950/70 text-sm"
                  >
                    {t('photoEditor.clearBlurs')}
                  </button>
                </div>
              )}

              {currentTool === 'stickers' && (
                <div className="space-y-3">
                  <p className="text-[12px] text-[var(--nova-text-muted)] text-center py-4">
                    {t('photoEditor.stickersHint')}
                  </p>
                  <StickerLayer
                    ref={stickerLayerRef}
                    backgroundImage={sourceImageRef.current?.src}
                    stickers={stickerLayers}
                    onStickersChange={setStickerLayers}
                    readOnly={false}
                    maxStickers={10}
                    aspectRatio={sourceImageRef.current ? sourceImageRef.current.width / sourceImageRef.current.height : 1}
                  />
                  <button
                    onClick={() => { setStickerLayers([]); saveToHistory(); }}
                    className="w-full px-3 py-2 rounded-lg bg-red-950/50 border border-red-500/30 text-red-400 hover:bg-red-950/70 text-sm"
                  >
                    {t('photoEditor.clearStickers')}
                  </button>
                </div>
              )}

              {currentTool === 'crop' && (
                <div className="space-y-3">
                  <div className="flex gap-1">
                    <button onClick={() => setCropState((s) => ({ ...s, rotation: (s.rotation + 90) % 360 }))} className="flex-1 p-2 rounded-lg bg-[var(--nova-overlay-medium)] hover:bg-[var(--nova-overlay-strong)] text-[var(--nova-text-primary)] text-xs" aria-label={t('photoEditor.rotate')}>
                      <Rotate className="w-4 h-4 mx-auto" />
                    </button>
                    <button onClick={() => setCropState((s) => ({ ...s, flipH: !s.flipH }))} className="flex-1 p-2 rounded-lg bg-[var(--nova-overlay-medium)] hover:bg-[var(--nova-overlay-strong)] text-[var(--nova-text-primary)] text-xs" aria-label={t('photoEditor.flipH')}>
                      <FlipH className="w-4 h-4 mx-auto" />
                    </button>
                    <button onClick={() => setCropState((s) => ({ ...s, flipV: !s.flipV }))} className="flex-1 p-2 rounded-lg bg-[var(--nova-overlay-medium)] hover:bg-[var(--nova-overlay-strong)] text-[var(--nova-text-primary)] text-xs" aria-label={t('photoEditor.flipV')}>
                      <FlipV className="w-4 h-4 mx-auto" />
                    </button>
                    <button onClick={() => { setCropState({ x: 0, y: 0, width: 0, height: 0, rotation: 0, flipH: false, flipV: false }); saveToHistory(); }} className="flex-1 p-2 rounded-lg bg-[var(--nova-overlay-medium)] hover:bg-[var(--nova-overlay-strong)] text-[var(--nova-text-primary)] text-xs" aria-label={t('photoEditor.reset')}>
                      <Trash className="w-4 h-4 mx-auto" />
                    </button>
                  </div>
                  <div className="flex gap-1">
                    <button onClick={() => setZoom((z) => Math.min(5, z * 1.2))} className="flex-1 p-2 rounded-lg bg-[var(--nova-overlay-medium)] hover:bg-[var(--nova-overlay-strong)]" aria-label={t('photoEditor.zoomIn')}>
                      <ZoomIn className="w-4 h-4 mx-auto" />
                    </button>
                    <button onClick={() => setZoom((z) => Math.max(0.1, z / 1.2))} className="flex-1 p-2 rounded-lg bg-[var(--nova-overlay-medium)] hover:bg-[var(--nova-overlay-strong)]" aria-label={t('photoEditor.zoomOut')}>
                      <ZoomOut className="w-4 h-4 mx-auto" />
                    </button>
                    <button onClick={() => { setZoom(1); setPan({ x: 0, y: 0 }); }} className="flex-1 p-2 rounded-lg bg-[var(--nova-overlay-medium)] hover:bg-[var(--nova-overlay-strong)]" aria-label={t('photoEditor.resetView')}>
                      <Compress className="w-4 h-4 mx-auto" />
                    </button>
                  </div>
                </div>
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
          </div>
        </div>
      </div>
    );
  }
);

PhotoEditor.displayName = 'PhotoEditor';

export default PhotoEditor;
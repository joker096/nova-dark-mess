import React, {
  createContext,
  useContext,
  useReducer,
  useCallback,
  useRef,
  useEffect,
  ReactNode,
} from 'react';
import type {
  PhotoEditorState,
  PhotoEditorHandle,
  HistoryState,
  Tool,
  DrawMode,
  DrawingStroke,
  TextOverlay,
  BlurRegion,
  CropState,
  PanZoomState,
  StickerLayerItem,
} from './types';
import { COLORS, FONT_FAMILIES } from './types';

interface PhotoEditorContextValue extends PhotoEditorState {
  open: (imageUrl: string) => void;
  close: () => void;
  setCurrentTool: (tool: Tool) => void;
  setDrawColor: (color: string) => void;
  setDrawWidth: (width: number) => void;
  setDrawMode: (mode: DrawMode) => void;
  setFontSize: (size: number) => void;
  setFontFamily: (family: string) => void;
  setBlurRadius: (radius: number) => void;
  setBlurIntensity: (intensity: number) => void;
  setCropState: (state: CropState | ((prev: CropState) => CropState)) => void;
  addStroke: (stroke: DrawingStroke) => void;
  updateStroke: (id: string, points: { x: number; y: number }[]) => void;
  addText: (text: TextOverlay) => void;
  updateText: (id: string, updates: Partial<TextOverlay>) => void;
  deleteText: (id: string) => void;
  setActiveTextId: (id: string | null) => void;
  setEditingTextId: (id: string | null) => void;
  addBlur: (blur: BlurRegion) => void;
  updateBlur: (id: string, updates: Partial<BlurRegion>) => void;
  clearBlurs: () => void;
  setStickerLayers: (layers: StickerLayerItem[]) => void;
  clearStickers: () => void;
  setPanZoom: (panZoom: PanZoomState | ((prev: PanZoomState) => PanZoomState)) => void;
  setIsDrawing: (value: boolean) => void;
  setIsPanning: (value: boolean) => void;
  setIsCropping: (value: boolean) => void;
  setIsMovingText: (value: boolean) => void;
  saveToHistory: () => void;
  undo: () => void;
  redo: () => void;
  getEditedImage: () => Promise<Blob | null>;
  handleSave: () => void;
  getCanvasPoint: (e: React.MouseEvent | React.TouchEvent) => { x: number; y: number };
  handlePointerDown: (e: React.PointerEvent<HTMLCanvasElement>) => void;
  handlePointerMove: (e: React.PointerEvent<HTMLCanvasElement>) => void;
  handlePointerUp: () => void;
  handleWheel: (e: WheelEvent) => void;
  handleKeyDown: (e: KeyboardEvent) => void;
  renderCanvas: () => void;
  canvasRef: React.RefObject<HTMLCanvasElement | null>;
  overlayCanvasRef: React.RefObject<HTMLCanvasElement | null>;
  previewCanvasRef: React.RefObject<HTMLCanvasElement | null>;
  containerRef: React.RefObject<HTMLDivElement | null>;
  sourceImageRef: React.RefObject<HTMLImageElement | null>;
}

const initialState: PhotoEditorState = {
  isOpen: false,
  sourceImage: null,
  currentTool: 'select',
  drawColor: COLORS[0],
  drawWidth: 4,
  drawMode: 'pen',
  fontSize: 24,
  fontFamily: FONT_FAMILIES[0],
  blurRadius: 20,
  blurIntensity: 15,
  cropState: { x: 0, y: 0, width: 0, height: 0, rotation: 0, flipH: false, flipV: false },
  strokes: [],
  texts: [],
  blurs: [],
  stickerLayers: [],
  history: [],
  historyIndex: -1,
  isDirty: false,
  panZoom: { zoom: 1, pan: { x: 0, y: 0 } },
  activeTextId: null,
  editingTextId: null,
  isDrawing: false,
  isPanning: false,
  isCropping: false,
  isMovingText: false,
};

type Action =
  | { type: 'OPEN'; payload: { image: HTMLImageElement; width: number; height: number } }
  | { type: 'CLOSE' }
  | { type: 'SET_TOOL'; payload: Tool }
  | { type: 'SET_DRAW_COLOR'; payload: string }
  | { type: 'SET_DRAW_WIDTH'; payload: number }
  | { type: 'SET_DRAW_MODE'; payload: DrawMode }
  | { type: 'SET_FONT_SIZE'; payload: number }
  | { type: 'SET_FONT_FAMILY'; payload: string }
  | { type: 'SET_BLUR_RADIUS'; payload: number }
  | { type: 'SET_BLUR_INTENSITY'; payload: number }
  | { type: 'SET_CROP_STATE'; payload: CropState | ((prev: CropState) => CropState) }
  | { type: 'ADD_STROKE'; payload: DrawingStroke }
  | { type: 'UPDATE_STROKE'; payload: { id: string; points: { x: number; y: number }[] } }
  | { type: 'ADD_TEXT'; payload: TextOverlay }
  | { type: 'UPDATE_TEXT'; payload: { id: string; updates: Partial<TextOverlay> } }
  | { type: 'DELETE_TEXT'; payload: string }
  | { type: 'SET_ACTIVE_TEXT_ID'; payload: string | null }
  | { type: 'SET_EDITING_TEXT_ID'; payload: string | null }
  | { type: 'ADD_BLUR'; payload: BlurRegion }
  | { type: 'UPDATE_BLUR'; payload: { id: string; updates: Partial<BlurRegion> } }
  | { type: 'CLEAR_BLURS' }
  | { type: 'SET_STICKER_LAYERS'; payload: StickerLayerItem[] }
  | { type: 'CLEAR_STICKERS' }
  | { type: 'SET_PAN_ZOOM'; payload: PanZoomState | ((prev: PanZoomState) => PanZoomState) }
  | { type: 'SET_IS_DRAWING'; payload: boolean }
  | { type: 'SET_IS_PANNING'; payload: boolean }
  | { type: 'SET_IS_CROPPING'; payload: boolean }
  | { type: 'SET_IS_MOVING_TEXT'; payload: boolean }
  | { type: 'SAVE_TO_HISTORY'; payload: string }
  | { type: 'UNDO' }
  | { type: 'REDO' };

function reducer(state: PhotoEditorState, action: Action): PhotoEditorState {
  switch (action.type) {
    case 'OPEN': {
      const { image, width, height } = action.payload;
      return {
        ...state,
        isOpen: true,
        sourceImage: image,
        cropState: { x: 0, y: 0, width, height, rotation: 0, flipH: false, flipV: false },
        strokes: [],
        texts: [],
        blurs: [],
        stickerLayers: [],
        history: [],
        historyIndex: -1,
        isDirty: false,
        panZoom: { zoom: 1, pan: { x: 0, y: 0 } },
        activeTextId: null,
        editingTextId: null,
      };
    }
    case 'CLOSE':
      return { ...initialState };
    case 'SET_TOOL':
      return { ...state, currentTool: action.payload, editingTextId: null };
    case 'SET_DRAW_COLOR':
      return { ...state, drawColor: action.payload };
    case 'SET_DRAW_WIDTH':
      return { ...state, drawWidth: action.payload };
    case 'SET_DRAW_MODE':
      return { ...state, drawMode: action.payload };
    case 'SET_FONT_SIZE':
      return { ...state, fontSize: action.payload };
    case 'SET_FONT_FAMILY':
      return { ...state, fontFamily: action.payload };
    case 'SET_BLUR_RADIUS':
      return { ...state, blurRadius: action.payload };
    case 'SET_BLUR_INTENSITY':
      return { ...state, blurIntensity: action.payload };
    case 'SET_CROP_STATE':
      return {
        ...state,
        cropState: typeof action.payload === 'function' ? action.payload(state.cropState) : action.payload,
      };
    case 'ADD_STROKE':
      return { ...state, strokes: [...state.strokes, action.payload] };
    case 'UPDATE_STROKE':
      return {
        ...state,
        strokes: state.strokes.map((s) =>
          s.id === action.payload.id ? { ...s, points: action.payload.points } : s
        ),
      };
    case 'ADD_TEXT':
      return { ...state, texts: [...state.texts, action.payload] };
    case 'UPDATE_TEXT':
      return {
        ...state,
        texts: state.texts.map((t) =>
          t.id === action.payload.id ? { ...t, ...action.payload.updates } : t
        ),
      };
    case 'DELETE_TEXT':
      return {
        ...state,
        texts: state.texts.filter((t) => t.id !== action.payload),
        activeTextId: state.activeTextId === action.payload ? null : state.activeTextId,
      };
    case 'SET_ACTIVE_TEXT_ID':
      return { ...state, activeTextId: action.payload };
    case 'SET_EDITING_TEXT_ID':
      return { ...state, editingTextId: action.payload };
    case 'ADD_BLUR':
      return { ...state, blurs: [...state.blurs, action.payload] };
    case 'UPDATE_BLUR':
      return {
        ...state,
        blurs: state.blurs.map((b) =>
          b.id === action.payload.id ? { ...b, ...action.payload.updates } : b
        ),
      };
    case 'CLEAR_BLURS':
      return { ...state, blurs: [] };
    case 'SET_STICKER_LAYERS':
      return { ...state, stickerLayers: action.payload };
    case 'CLEAR_STICKERS':
      return { ...state, stickerLayers: [] };
    case 'SET_PAN_ZOOM':
      return {
        ...state,
        panZoom: typeof action.payload === 'function' ? action.payload(state.panZoom) : action.payload,
      };
    case 'SET_IS_DRAWING':
      return { ...state, isDrawing: action.payload };
    case 'SET_IS_PANNING':
      return { ...state, isPanning: action.payload };
    case 'SET_IS_CROPPING':
      return { ...state, isCropping: action.payload };
    case 'SET_IS_MOVING_TEXT':
      return { ...state, isMovingText: action.payload };
    case 'SAVE_TO_HISTORY': {
      const newState: HistoryState = {
        canvasSnapshot: action.payload,
        cropState: { ...state.cropState },
        strokes: [...state.strokes],
        texts: [...state.texts],
        blurs: [...state.blurs],
        stickerLayers: [...state.stickerLayers],
      };
      const next = state.history.slice(0, state.historyIndex + 1);
      next.push(newState);
      if (next.length > 30) next.shift();
      return {
        ...state,
        history: next,
        historyIndex: Math.min(state.historyIndex + 1, 29),
        isDirty: true,
      };
    }
    case 'UNDO':
      if (state.historyIndex <= 0) return state;
      return {
        ...state,
        historyIndex: state.historyIndex - 1,
      };
    case 'REDO':
      if (state.historyIndex >= state.history.length - 1) return state;
      return {
        ...state,
        historyIndex: state.historyIndex + 1,
      };
    default:
      return state;
  }
}

const PhotoEditorContext = createContext<PhotoEditorContextValue | null>(null);

interface PhotoEditorProviderProps {
  children: ReactNode;
  onSave: (blob: Blob, mimeType: string) => void;
  onCancel: () => void;
}

export function PhotoEditorProvider({ children, onSave, onCancel }: PhotoEditorProviderProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const overlayCanvasRef = useRef<HTMLCanvasElement>(null);
  const previewCanvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const sourceImageRef = useRef<HTMLImageElement | null>(null);

  const [state, dispatch] = useReducer(reducer, initialState);

  const saveToHistory = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    dispatch({ type: 'SAVE_TO_HISTORY', payload: canvas.toDataURL() });
  }, [canvasRef]);
  const undo = useCallback(() => dispatch({ type: 'UNDO' }), []);
  const redo = useCallback(() => dispatch({ type: 'REDO' }), []);

  const open = useCallback((imageUrl: string) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      sourceImageRef.current = img;
      const maxDim = 2048;
      let { width, height } = img;
      if (width > maxDim || height > maxDim) {
        const scale = maxDim / Math.max(width, height);
        width *= scale;
        height *= scale;
      }
      const canvas = canvasRef.current;
      if (canvas) {
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0, width, height);
        }
        dispatch({ type: 'OPEN', payload: { image: img, width, height } });
        saveToHistory();
      }
    };
    img.src = imageUrl;
  }, [saveToHistory]);

  const close = useCallback(() => {
    dispatch({ type: 'CLOSE' });
    sourceImageRef.current = null;
    onCancel();
  }, [onCancel]);

  const getEditedImage = useCallback(async (): Promise<Blob | null> => {
    const canvas = canvasRef.current;
    const previewCanvas = previewCanvasRef.current;
    if (!canvas || !previewCanvas) return null;

    const ctx = previewCanvas.getContext('2d');
    if (!ctx) return null;

    const { width, height } = canvas;
    previewCanvas.width = width;
    previewCanvas.height = height;

    const { cropState, strokes, texts, blurs, stickerLayers } = state;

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
  }, [state]);

  const handleSave = useCallback(async () => {
    const blob = await getEditedImage();
    if (blob) {
      onSave(blob, 'image/png');
      close();
    }
  }, [getEditedImage, onSave, close]);

  const getCanvasPoint = useCallback((e: React.MouseEvent | React.TouchEvent) => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
    const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY;
    return {
      x: (clientX - rect.left) / state.panZoom.zoom - state.panZoom.pan.x,
      y: (clientY - rect.top) / state.panZoom.zoom - state.panZoom.pan.y,
    };
  }, [state.panZoom.zoom, state.panZoom.pan]);

  const handlePointerDown = useCallback((e: React.PointerEvent<HTMLCanvasElement>) => {
    const point = getCanvasPoint(e);
    const { currentTool, drawColor, drawWidth, drawMode, blurRadius, blurIntensity, cropState, fontSize, fontFamily, texts } = state;

    if (currentTool === 'draw' || currentTool === 'blur') {
      if (currentTool === 'draw') {
        const newStroke: DrawingStroke = {
          id: crypto.randomUUID(),
          points: [point],
          color: drawColor,
          width: drawWidth,
          mode: drawMode,
        };
        dispatch({ type: 'ADD_STROKE', payload: newStroke });
        dispatch({ type: 'SET_IS_DRAWING', payload: true });
      } else {
        const newBlur: BlurRegion = {
          id: crypto.randomUUID(),
          x: point.x,
          y: point.y,
          radius: blurRadius,
          intensity: blurIntensity,
        };
        dispatch({ type: 'ADD_BLUR', payload: newBlur });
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
            dispatch({ type: 'SET_IS_CROPPING', payload: true });
            (e.target as HTMLCanvasElement).setPointerCapture(e.pointerId);
            return;
          }
        }
        if (
          point.x >= cs.x && point.x <= cs.x + cs.width &&
          point.y >= cs.y && point.y <= cs.y + cs.height
        ) {
          dispatch({ type: 'SET_IS_CROPPING', payload: true });
          (e.target as HTMLCanvasElement).setPointerCapture(e.pointerId);
        }
      } else {
        dispatch({ type: 'SET_CROP_STATE', payload: { ...cs, x: point.x, y: point.y, width: 1, height: 1 } });
        dispatch({ type: 'SET_IS_CROPPING', payload: true });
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
      dispatch({ type: 'ADD_TEXT', payload: newText });
      dispatch({ type: 'SET_EDITING_TEXT_ID', payload: newText.id });
      dispatch({ type: 'SET_ACTIVE_TEXT_ID', payload: newText.id });
    } else if (currentTool === 'select') {
      let hitText: TextOverlay | null = null;
      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          for (const text of texts) {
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
        }
      }
      if (hitText) {
        dispatch({ type: 'SET_ACTIVE_TEXT_ID', payload: hitText.id });
        dispatch({ type: 'SET_IS_MOVING_TEXT', payload: true });
      } else {
        dispatch({ type: 'SET_IS_PANNING', payload: true });
      }
    }
  }, [state, getCanvasPoint, saveToHistory]);

  const handlePointerMove = useCallback((e: React.PointerEvent<HTMLCanvasElement>) => {
    const point = getCanvasPoint(e);
    const { isDrawing, isCropping, isMovingText, isPanning, currentTool, activeTextId, panZoom } = state;

    if (isDrawing && currentTool === 'draw') {
      dispatch({
        type: 'UPDATE_STROKE',
        payload: { id: state.strokes[state.strokes.length - 1]?.id || '', points: [...(state.strokes[state.strokes.length - 1]?.points || []), point] },
      });
    } else if (isCropping && currentTool === 'crop') {
      dispatch({
        type: 'SET_CROP_STATE',
        payload: (prev) => ({
          ...prev,
          width: Math.max(10, point.x - prev.x),
          height: Math.max(10, point.y - prev.y),
        }),
      });
    } else if (isMovingText && activeTextId) {
      dispatch({
        type: 'UPDATE_TEXT',
        payload: { id: activeTextId, updates: { x: point.x, y: point.y } },
      });
    } else if (isPanning) {
      dispatch({
        type: 'SET_PAN_ZOOM',
        payload: (prev) => ({
          ...prev,
          pan: {
            x: prev.pan.x - (e.movementX || 0) / panZoom.zoom,
            y: prev.pan.y - (e.movementY || 0) / panZoom.zoom,
          },
        }),
      });
    }
  }, [state, getCanvasPoint]);

  const handlePointerUp = useCallback(() => {
    const { isDrawing, isCropping, isMovingText, isPanning } = state;
    if (isDrawing) {
      dispatch({ type: 'SET_IS_DRAWING', payload: false });
      saveToHistory();
    }
    if (isCropping) {
      dispatch({ type: 'SET_IS_CROPPING', payload: false });
      saveToHistory();
    }
    if (isMovingText) {
      dispatch({ type: 'SET_IS_MOVING_TEXT', payload: false });
      saveToHistory();
    }
    if (isPanning) {
      dispatch({ type: 'SET_IS_PANNING', payload: false });
    }
  }, [state, saveToHistory]);

  const handleWheel = useCallback((e: WheelEvent) => {
    e.preventDefault();
    const { panZoom } = state;
    if (e.ctrlKey || e.metaKey) {
      dispatch({
        type: 'SET_PAN_ZOOM',
        payload: (prev) => ({
          ...prev,
          zoom: Math.max(0.1, Math.min(5, prev.zoom - e.deltaY * 0.001)),
        }),
      });
    } else {
      dispatch({
        type: 'SET_PAN_ZOOM',
        payload: (prev) => ({
          ...prev,
          pan: {
            x: prev.pan.x - e.deltaX / panZoom.zoom,
            y: prev.pan.y - e.deltaY / panZoom.zoom,
          },
        }),
      });
    }
  }, [state.panZoom]);

  const handleKeyDown = useCallback((e: KeyboardEvent) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'z') {
      e.preventDefault();
      if (e.shiftKey) redo(); else undo();
    } else if ((e.ctrlKey || e.metaKey) && e.key === 'y') {
      e.preventDefault();
      redo();
    } else if (e.key === 'Escape') {
      dispatch({ type: 'SET_EDITING_TEXT_ID', payload: null });
      dispatch({ type: 'SET_ACTIVE_TEXT_ID', payload: null });
    } else if (e.key === 'Delete' && state.activeTextId) {
      dispatch({ type: 'DELETE_TEXT', payload: state.activeTextId });
      saveToHistory();
    }
  }, [state.activeTextId, undo, redo, saveToHistory]);

  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleKeyDown]);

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

    const { cropState, strokes, texts, blurs, stickerLayers, currentTool, activeTextId } = state;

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
  }, [state]);

  useEffect(() => {
    renderCanvas();
  }, [renderCanvas]);

  const value: PhotoEditorContextValue = {
    ...state,
    canvasRef,
    overlayCanvasRef,
    previewCanvasRef,
    containerRef,
    sourceImageRef,
    open,
    close,
    setCurrentTool: (tool) => dispatch({ type: 'SET_TOOL', payload: tool }),
    setDrawColor: (color) => dispatch({ type: 'SET_DRAW_COLOR', payload: color }),
    setDrawWidth: (width) => dispatch({ type: 'SET_DRAW_WIDTH', payload: width }),
    setDrawMode: (mode) => dispatch({ type: 'SET_DRAW_MODE', payload: mode }),
    setFontSize: (size) => dispatch({ type: 'SET_FONT_SIZE', payload: size }),
    setFontFamily: (family) => dispatch({ type: 'SET_FONT_FAMILY', payload: family }),
    setBlurRadius: (radius) => dispatch({ type: 'SET_BLUR_RADIUS', payload: radius }),
    setBlurIntensity: (intensity) => dispatch({ type: 'SET_BLUR_INTENSITY', payload: intensity }),
    setCropState: (state) => dispatch({ type: 'SET_CROP_STATE', payload: state }),
    addStroke: (stroke) => dispatch({ type: 'ADD_STROKE', payload: stroke }),
    updateStroke: (id, points) => dispatch({ type: 'UPDATE_STROKE', payload: { id, points } }),
    addText: (text) => dispatch({ type: 'ADD_TEXT', payload: text }),
    updateText: (id, updates) => dispatch({ type: 'UPDATE_TEXT', payload: { id, updates } }),
    deleteText: (id) => dispatch({ type: 'DELETE_TEXT', payload: id }),
    setActiveTextId: (id) => dispatch({ type: 'SET_ACTIVE_TEXT_ID', payload: id }),
    setEditingTextId: (id) => dispatch({ type: 'SET_EDITING_TEXT_ID', payload: id }),
    addBlur: (blur) => dispatch({ type: 'ADD_BLUR', payload: blur }),
    updateBlur: (id, updates) => dispatch({ type: 'UPDATE_BLUR', payload: { id, updates } }),
    clearBlurs: () => dispatch({ type: 'CLEAR_BLURS' }),
    setStickerLayers: (layers) => dispatch({ type: 'SET_STICKER_LAYERS', payload: layers }),
    clearStickers: () => dispatch({ type: 'CLEAR_STICKERS' }),
    setPanZoom: (panZoom) => dispatch({ type: 'SET_PAN_ZOOM', payload: panZoom }),
    setIsDrawing: (value) => dispatch({ type: 'SET_IS_DRAWING', payload: value }),
    setIsPanning: (value) => dispatch({ type: 'SET_IS_PANNING', payload: value }),
    setIsCropping: (value) => dispatch({ type: 'SET_IS_CROPPING', payload: value }),
    setIsMovingText: (value) => dispatch({ type: 'SET_IS_MOVING_TEXT', payload: value }),
    saveToHistory,
    undo,
    redo,
    getEditedImage,
    handleSave,
    getCanvasPoint,
    handlePointerDown,
    handlePointerMove,
    handlePointerUp,
    handleWheel,
    handleKeyDown,
    renderCanvas,
  };

  return (
    <PhotoEditorContext.Provider value={value}>
      {children}
    </PhotoEditorContext.Provider>
  );
}

export function usePhotoEditor() {
  const context = useContext(PhotoEditorContext);
  if (!context) {
    throw new Error('usePhotoEditor must be used within a PhotoEditorProvider');
  }
  return context;
}
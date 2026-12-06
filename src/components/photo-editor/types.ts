import type { StickerLayerItem } from '../StickerLayer';
export type { StickerLayerItem };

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

export type Tool = 'select' | 'crop' | 'draw' | 'text' | 'blur' | 'stickers';
export type DrawMode = 'pen' | 'eraser';

export interface DrawingStroke {
  id: string;
  points: { x: number; y: number }[];
  color: string;
  width: number;
  mode: DrawMode;
}

export interface TextOverlay {
  id: string;
  text: string;
  x: number;
  y: number;
  fontSize: number;
  color: string;
  fontFamily: string;
  isEditing: boolean;
}

export interface BlurRegion {
  id: string;
  x: number;
  y: number;
  radius: number;
  intensity: number;
}

export interface CropState {
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
  flipH: boolean;
  flipV: boolean;
}

export interface HistoryState {
  canvasSnapshot: string;
  cropState: CropState;
  strokes: DrawingStroke[];
  texts: TextOverlay[];
  blurs: BlurRegion[];
  stickerLayers: StickerLayerItem[];
}

export interface PanZoomState {
  zoom: number;
  pan: { x: number; y: number };
}

export interface PhotoEditorState {
  isOpen: boolean;
  sourceImage: HTMLImageElement | null;
  currentTool: Tool;
  drawColor: string;
  drawWidth: number;
  drawMode: DrawMode;
  fontSize: number;
  fontFamily: string;
  blurRadius: number;
  blurIntensity: number;
  cropState: CropState;
  strokes: DrawingStroke[];
  texts: TextOverlay[];
  blurs: BlurRegion[];
  stickerLayers: StickerLayerItem[];
  history: HistoryState[];
  historyIndex: number;
  isDirty: boolean;
  panZoom: PanZoomState;
  activeTextId: string | null;
  editingTextId: string | null;
  isDrawing: boolean;
  isPanning: boolean;
  isCropping: boolean;
  isMovingText: boolean;
}

export const COLORS = [
  '#ff4e18', '#ff8a00', '#ffd600', '#00e676', '#00b8d4',
  '#2979ff', '#651fff', '#d500f9', '#ff006e', '#ffffff',
  '#000000', '#ffeb3b', '#00ff88', '#ff6b6b', '#a855f7',
];

export const FONT_FAMILIES = [
  'system-ui, sans-serif',
  'Georgia, serif',
  'Courier New, monospace',
  'Impact, sans-serif',
  '"Comic Sans MS", cursive',
];

export const TOOL_ICONS: Record<Tool, React.ComponentType<{ className?: string }>> = {
  select: () => null,
  crop: () => null,
  draw: () => null,
  text: () => null,
  blur: () => null,
  stickers: () => null,
};

export const TOOL_LABELS: Record<Tool, string> = {
  select: 'photoEditor.tools.select',
  crop: 'photoEditor.tools.crop',
  draw: 'photoEditor.tools.draw',
  text: 'photoEditor.tools.text',
  blur: 'photoEditor.tools.blur',
  stickers: 'photoEditor.tools.stickers',
};
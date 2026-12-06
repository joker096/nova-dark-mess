import type {
  PhotoEditorState,
  Tool,
  DrawMode,
  DrawingStroke,
  TextOverlay,
  BlurRegion,
  CropState,
  PanZoomState,
  StickerLayerItem,
  HistoryState,
} from '../types';
import { COLORS, FONT_FAMILIES } from '../types';

const initialState: PhotoEditorState = {
  isOpen: false,
  sourceImage: null,
  currentTool: 'select',
  drawColor: '#ff4e18',
  drawWidth: 4,
  drawMode: 'pen',
  fontSize: 24,
  fontFamily: 'system-ui',
  blurRadius: 20,
  blurIntensity: 15,
  cropState: { x: 0, y: 0, width: 0, height: 0, rotation: 0, flipH: false, flipV: false },
  strokes: [] as DrawingStroke[],
  texts: [] as TextOverlay[],
  blurs: [] as BlurRegion[],
  stickerLayers: [] as StickerLayerItem[],
  history: [] as HistoryState[],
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

export type PhotoEditorAction =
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
  | { type: 'ADD_TEXT'; payload: any }
  | { type: 'UPDATE_TEXT'; payload: { id: string; updates: Partial<any> } }
  | { type: 'DELETE_TEXT'; payload: string }
  | { type: 'SET_ACTIVE_TEXT_ID'; payload: string | null }
  | { type: 'SET_EDITING_TEXT_ID'; payload: string | null }
  | { type: 'ADD_BLUR'; payload: any }
  | { type: 'UPDATE_BLUR'; payload: { id: string; updates: Partial<any> } }
  | { type: 'CLEAR_BLURS' }
  | { type: 'SET_STICKER_LAYERS'; payload: any[] }
  | { type: 'CLEAR_STICKERS' }
  | { type: 'SET_PAN_ZOOM'; payload: PanZoomState | ((prev: PanZoomState) => PanZoomState) }
  | { type: 'SET_IS_DRAWING'; payload: boolean }
  | { type: 'SET_IS_PANNING'; payload: boolean }
  | { type: 'SET_IS_CROPPING'; payload: boolean }
  | { type: 'SET_IS_MOVING_TEXT'; payload: boolean }
  | { type: 'SAVE_TO_HISTORY'; payload: string }
  | { type: 'UNDO' }
  | { type: 'REDO' };

export function photoEditorReducer(state: PhotoEditorState, action: PhotoEditorAction): PhotoEditorState {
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
      const newState = {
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

export { initialState };
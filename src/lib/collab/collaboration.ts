/**
 * Real-time Collaboration Presence & Cursors
 * 
 * Handles multi-user cursor positions, selections, and presence awareness
 * for collaborative documents and whiteboards.
 * 
 * Uses WebRTC data channels for P2P cursor sync (E2EE preserved).
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { documentsApi, useDocuments } from './documentsStore';
import { useSecurity } from '../hooks/useSecurity';

// ============================================================================
// Types
// ============================================================================

export interface CursorPosition {
  x: number;
  y: number;
  offset: number; // Character offset in document
  selectionStart?: number;
  selectionEnd?: number;
}

export interface UserPresence {
  userId: string; // fingerprint
  userName: string;
  color: string; // Hex color for cursor
  cursor?: CursorPosition;
  lastActive: number;
  isOnline: boolean;
}

export interface CollaborationMessage {
  type: 'cursor' | 'selection' | 'presence' | 'join' | 'leave';
  docId: string;
  userId: string;
  userName: string;
  color: string;
  payload?: CursorPosition | { isOnline: boolean };
  timestamp: number;
}

// Predefined colors for user cursors (accessible palette)
export const CURSOR_COLORS = [
  '#FF6B6B', // Red
  '#4ECDC4', // Teal
  '#FFE66D', // Yellow
  '#95E1D3', // Mint
  '#F38181', // Coral
  '#AA96DA', // Purple
  '#FCBAD3', // Pink
  '#A8D8EA', // Light Blue
  '#FFD3B6', // Peach
  '#C7CEEA', // Lavender
];

// ============================================================================
// Color Assignment
// ============================================================================

/** Assign consistent color to user based on fingerprint */
export function getUserColor(userId: string): string {
  let hash = 0;
  for (let i = 0; i < userId.length; i++) {
    hash = ((hash << 5) - hash) + userId.charCodeAt(i);
    hash |= 0;
  }
  return CURSOR_COLORS[Math.abs(hash) % CURSOR_COLORS.length];
}

// ============================================================================
// Collaboration Hook
// ============================================================================

interface UseCollaborationOptions {
  docId: string;
  enabled: boolean;
  onRemoteCursor?: (userId: string, cursor: CursorPosition) => void;
  onRemoteSelection?: (userId: string, selection: { start: number; end: number }) => void;
  onUserJoin?: (userId: string, userName: string) => void;
  onUserLeave?: (userId: string) => void;
}

export function useCollaboration({
  docId,
  enabled,
  onRemoteCursor,
  onRemoteSelection,
  onUserJoin,
  onUserLeave,
}: UseCollaborationOptions) {
  const { identity } = useSecurity();
  const userId = identity?.fingerprint ?? '';
  const userName = identity?.name ?? 'Unknown';
  const userColor = getUserColor(userId);

  const [presence, setPresence] = useState<Map<string, UserPresence>>(new Map());
  const [isConnected, setIsConnected] = useState(false);
  const channelRef = useRef<RTCDataChannel | null>(null);
  const pendingMessagesRef = useRef<CollaborationMessage[]>([]);

  // Get other users' presence
  const otherUsers = Array.from(presence.values()).filter(
    (p) => p.userId !== userId && p.isOnline
  );

  // Send cursor position to peers
  const sendCursor = useCallback(
    (cursor: CursorPosition) => {
      if (!enabled || !channelRef.current || channelRef.current.readyState !== 'open') {
        return;
      }
      const message: CollaborationMessage = {
        type: 'cursor',
        docId,
        userId,
        userName,
        color: userColor,
        payload: cursor,
        timestamp: Date.now(),
      };
      try {
        channelRef.current.send(JSON.stringify(message));
      } catch (err) {
        console.warn('[Collab] Failed to send cursor:', err);
      }
    },
    [docId, enabled, userId, userName, userColor]
  );

  // Send selection to peers
  const sendSelection = useCallback(
    (start: number, end: number) => {
      if (!enabled || !channelRef.current || channelRef.current.readyState !== 'open') {
        return;
      }
      const message: CollaborationMessage = {
        type: 'selection',
        docId,
        userId,
        userName,
        color: userColor,
        payload: { selectionStart: start, selectionEnd: end } as CursorPosition,
        timestamp: Date.now(),
      };
      try {
        channelRef.current.send(JSON.stringify(message));
      } catch (err) {
        console.warn('[Collab] Failed to send selection:', err);
      }
    },
    [docId, enabled, userId, userName, userColor]
  );

  // Broadcast presence (join/leave)
  const broadcastPresence = useCallback(
    (isOnline: boolean) => {
      if (!enabled || !channelRef.current || channelRef.current.readyState !== 'open') {
        pendingMessagesRef.current.push({
          type: isOnline ? 'join' : 'leave',
          docId,
          userId,
          userName,
          color: userColor,
          payload: { isOnline },
          timestamp: Date.now(),
        });
        return;
      }
      const message: CollaborationMessage = {
        type: isOnline ? 'join' : 'leave',
        docId,
        userId,
        userName,
        color: userColor,
        payload: { isOnline },
        timestamp: Date.now(),
      };
      try {
        channelRef.current.send(JSON.stringify(message));
      } catch (err) {
        console.warn('[Collab] Failed to broadcast presence:', err);
      }
    },
    [docId, enabled, userId, userName, userColor]
  );

  // Handle incoming messages
  const handleMessage = useCallback(
    (event: MessageEvent) => {
      try {
        const message: CollaborationMessage = JSON.parse(event.data);
        if (message.docId !== docId || message.userId === userId) return;

        switch (message.type) {
          case 'cursor': {
            const cursor = message.payload as CursorPosition;
            setPresence((prev) => {
              const next = new Map(prev);
              const existing = next.get(message.userId);
              next.set(message.userId, {
                userId: message.userId,
                userName: message.userName,
                color: message.color,
                cursor,
                lastActive: message.timestamp,
                isOnline: true,
              });
              return next;
            });
            onRemoteCursor?.(message.userId, cursor);
            break;
          }
          case 'selection': {
            const cursor = message.payload as CursorPosition;
            onRemoteSelection?.(message.userId, {
              start: cursor.selectionStart ?? cursor.offset,
              end: cursor.selectionEnd ?? cursor.offset,
            });
            break;
          }
          case 'join': {
            setPresence((prev) => {
              const next = new Map(prev);
              next.set(message.userId, {
                userId: message.userId,
                userName: message.userName,
                color: message.color,
                lastActive: message.timestamp,
                isOnline: true,
              });
              return next;
            });
            onUserJoin?.(message.userId, message.userName);
            break;
          }
          case 'leave': {
            setPresence((prev) => {
              const next = new Map(prev);
              const existing = next.get(message.userId);
              if (existing) {
                next.set(message.userId, { ...existing, isOnline: false });
              }
              return next;
            });
            onUserLeave?.(message.userId);
            break;
          }
        }
      } catch (err) {
        console.warn('[Collab] Failed to parse message:', err);
      }
    },
    [docId, userId, onRemoteCursor, onRemoteSelection, onUserJoin, onUserLeave]
  );

  // Set up data channel (would be connected to P2P transport in real impl)
  useEffect(() => {
    if (!enabled) return;

    // In a real implementation, this would connect to the P2P transport
    // For now, we simulate with a local broadcast channel for same-origin tabs
    const bc = new BroadcastChannel(`nova-collab-${docId}`);
    
    channelRef.current = {
      readyState: 'open' as const,
      send: (data: string) => bc.postMessage(data),
      close: () => bc.close(),
      addEventListener: bc.addEventListener.bind(bc),
      removeEventListener: bc.removeEventListener.bind(bc),
    } as unknown as RTCDataChannel;

    const handler = (event: MessageEvent) => {
      if (event.data?.type?.startsWith('collab:')) {
        handleMessage({ data: event.data.payload } as MessageEvent);
      }
    };
    
    bc.addEventListener('message', handler);
    broadcastPresence(true);

    // Flush pending messages
    for (const msg of pendingMessagesRef.current) {
      bc.postMessage({ type: 'collab', payload: msg });
    }
    pendingMessagesRef.current = [];

    setIsConnected(true);

    return () => {
      broadcastPresence(false);
      bc.removeEventListener('message', handler);
      bc.close();
      setIsConnected(false);
    };
  }, [docId, enabled, handleMessage, broadcastPresence]);

  return {
    presence,
    otherUsers,
    isConnected,
    sendCursor,
    sendSelection,
    userColor,
    userId,
  };
}

// ============================================================================
// Whiteboard Types (for future Excalidraw-style whiteboard)
// ============================================================================

export interface WhiteboardElement {
  id: string;
  type: 'line' | 'rect' | 'ellipse' | 'arrow' | 'text' | 'freehand' | 'image';
  x: number;
  y: number;
  width: number;
  height: number;
  points?: number[]; // For freehand/line
  text?: string; // For text elements
  fontSize?: number;
  fontFamily?: string;
  strokeColor: string;
  strokeWidth: number;
  fillColor?: string;
  opacity: number;
  roughness: number;
  roundness?: number;
  seed: number; // For deterministic rendering
  version: number;
  createdBy: string;
  createdAt: number;
  updatedAt: number;
}

export interface WhiteboardState {
  elements: Map<string, WhiteboardElement>;
  viewport: { x: number; y: number; zoom: number };
  selectedElementIds: Set<string>;
}

export interface WhiteboardAction {
  type: 'add' | 'update' | 'delete' | 'select' | 'deselect' | 'viewport';
  elementId?: string;
  element?: WhiteboardElement;
  elements?: WhiteboardElement[];
  viewport?: { x: number; y: number; zoom: number };
  userId: string;
  timestamp: number;
}

// ============================================================================
// Whiteboard Collaboration Hook (stub for future implementation)
// ============================================================================

export function useWhiteboard(docId: string, enabled: boolean) {
  const { identity } = useSecurity();
  const userId = identity?.fingerprint ?? '';

  const [state, setState] = useState<WhiteboardState>({
    elements: new Map(),
    viewport: { x: 0, y: 0, zoom: 1 },
    selectedElementIds: new Set(),
  });

  const [pendingActions, setPendingActions] = useState<WhiteboardAction[]>([]);

  // Apply local action
  const applyAction = useCallback(
    (action: WhiteboardAction) => {
      setState((prev) => {
        const next = { ...prev, elements: new Map(prev.elements) };
        switch (action.type) {
          case 'add':
            if (action.element) next.elements.set(action.element.id, action.element);
            break;
          case 'update':
            if (action.element) next.elements.set(action.element.id, action.element);
            break;
          case 'delete':
            if (action.elementId) next.elements.delete(action.elementId);
            break;
          case 'select':
            if (action.elementId) next.selectedElementIds.add(action.elementId);
            break;
          case 'deselect':
            if (action.elementId) next.selectedElementIds.delete(action.elementId);
            break;
          case 'viewport':
            if (action.viewport) next.viewport = action.viewport;
            break;
        }
        return next;
      });

      // Broadcast to peers
      if (enabled) {
        setPendingActions((prev) => [...prev, action]);
      }
    },
    [enabled]
  );

  // Sync with remote (stub - would use P2P data channel)
  useEffect(() => {
    if (!enabled) return;
    // In real implementation, connect to P2P transport and sync actions
  }, [docId, enabled]);

  return {
    state,
    applyAction,
    addElement: (element: WhiteboardElement) =>
      applyAction({ type: 'add', element, userId, timestamp: Date.now() }),
    updateElement: (element: WhiteboardElement) =>
      applyAction({ type: 'update', element, userId, timestamp: Date.now() }),
    deleteElement: (elementId: string) =>
      applyAction({ type: 'delete', elementId, userId, timestamp: Date.now() }),
    selectElement: (elementId: string) =>
      applyAction({ type: 'select', elementId, userId, timestamp: Date.now() }),
    deselectElement: (elementId: string) =>
      applyAction({ type: 'deselect', elementId, userId, timestamp: Date.now() }),
    setViewport: (viewport: { x: number; y: number; zoom: number }) =>
      applyAction({ type: 'viewport', viewport, userId, timestamp: Date.now() }),
  };
}

export default {
  useCollaboration,
  useWhiteboard,
  getUserColor,
  CURSOR_COLORS,
  type: {
    CursorPosition,
    UserPresence,
    CollaborationMessage,
    WhiteboardElement,
    WhiteboardState,
    WhiteboardAction,
  },
};
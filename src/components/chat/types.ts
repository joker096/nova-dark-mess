import type { ChatMessage, VoiceNoteData } from '../../types/messenger';

export type ChatRenderItem =
  | { type: 'message'; msg: ChatMessage; groupStart: boolean }
  | { type: 'date'; label: string }
  | { type: 'unread'; label: string };

export interface ScheduledMessageItem {
  id: string;
  text?: string;
  voiceNote?: VoiceNoteData;
  targetTimestamp: number;
  formattedTime: string;
}

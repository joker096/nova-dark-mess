import type { ChatMessage } from '../../types/messenger';

/**
 * Returns the messages matching the in-chat query.
 *
 * Text and pinned notes are searched case-insensitively. Voice and image
 * messages also support the existing category keywords used by the UI.
 */
export function matchChatMessages(messages: ChatMessage[], query: string): ChatMessage[] {
  const normalizedQuery = query.trim().toLowerCase();
  if (!normalizedQuery) return [];

  return messages.filter((msg) => {
    const searchableText = [
      msg.text,
      msg.pinnedNote,
      msg.file?.name,
      msg.document?.name,
      msg.poll?.question,
      ...(msg.poll?.options ?? []).map((option) => option.text),
      msg.sticker?.name,
      msg.sticker?.packName,
      ...(msg.sticker?.tags ?? []),
      msg.location?.title,
      msg.location?.address,
      msg.forwardedFrom,
    ];
    if (searchableText.some((value) => value?.toLowerCase().includes(normalizedQuery))) return true;
    if (
      msg.voiceNote &&
      (normalizedQuery.includes('voice') ||
        normalizedQuery.includes('audio') ||
        normalizedQuery.includes('голосовое') ||
        msg.voiceNote.duration.includes(normalizedQuery))
    ) {
      return true;
    }
    if (
      msg.images &&
      (normalizedQuery.includes('photo') ||
        normalizedQuery.includes('image') ||
        normalizedQuery.includes('фото') ||
        normalizedQuery.includes('pic'))
    ) {
      return true;
    }
    return false;
  });
}

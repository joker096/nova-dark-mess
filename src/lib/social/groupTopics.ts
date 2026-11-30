/**
 * Group Topics / Forum support.
 * 
 * Forum groups can have multiple topics, each with its own message history.
 * Topics are like sub-channels within a group.
 */

import { ChatMessage } from '../../types/messenger';

export interface GroupTopic {
  id: string;
  chatId: string;
  title: string;
  icon?: string; // emoji or icon name
  color?: string; // hex color
  createdAt: number;
  createdBy: string; // fingerprint
  pinned: boolean;
  closed: boolean;
  messageCount: number;
  lastMessageAt?: number;
  lastMessagePreview?: string;
}

const TOPICS_KEY_PREFIX = 'nova_group_topics_';
const MAX_TOPICS_PER_GROUP = 100;

function storageKey(chatId: string): string {
  return `${TOPICS_KEY_PREFIX}${chatId}`;
}

function generateTopicId(): string {
  return `topic_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
}

export function loadGroupTopics(chatId: string): GroupTopic[] {
  try {
    const raw = localStorage.getItem(storageKey(chatId));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((t) => t && typeof t.id === 'string' && typeof t.title === 'string')
      .map((t) => ({
        ...t,
        createdAt: typeof t.createdAt === 'number' ? t.createdAt : Date.now(),
        pinned: Boolean(t.pinned),
        closed: Boolean(t.closed),
        messageCount: typeof t.messageCount === 'number' ? t.messageCount : 0,
      })) as GroupTopic[];
  } catch {
    return [];
  }
}

export function saveGroupTopics(chatId: string, topics: GroupTopic[]): void {
  try {
    const sorted = [...topics].sort((a, b) => {
      // Pinned first, then by last message time desc
      if (a.pinned !== b.pinned) return b.pinned ? 1 : -1;
      return (b.lastMessageAt || 0) - (a.lastMessageAt || 0);
    });
    localStorage.setItem(storageKey(chatId), JSON.stringify(sorted.slice(0, MAX_TOPICS_PER_GROUP)));
  } catch {
    /* storage unavailable */
  }
}

export function createGroupTopic(
  chatId: string,
  title: string,
  creatorFingerprint: string,
  options?: { icon?: string; color?: string }
): GroupTopic {
  const topics = loadGroupTopics(chatId);
  const topic: GroupTopic = {
    id: generateTopicId(),
    chatId,
    title: title.trim(),
    icon: options?.icon,
    color: options?.color,
    createdAt: Date.now(),
    createdBy: creatorFingerprint,
    pinned: false,
    closed: false,
    messageCount: 0,
  };
  topics.push(topic);
  saveGroupTopics(chatId, topics);
  return topic;
}

export function updateGroupTopic(chatId: string, topicId: string, updates: Partial<GroupTopic>): GroupTopic | null {
  const topics = loadGroupTopics(chatId);
  const index = topics.findIndex((t) => t.id === topicId);
  if (index === -1) return null;
  topics[index] = { ...topics[index], ...updates };
  saveGroupTopics(chatId, topics);
  return topics[index];
}

export function deleteGroupTopic(chatId: string, topicId: string): boolean {
  const topics = loadGroupTopics(chatId);
  const filtered = topics.filter((t) => t.id !== topicId);
  if (filtered.length === topics.length) return false;
  saveGroupTopics(chatId, filtered);
  return true;
}

export function getGroupTopic(chatId: string, topicId: string): GroupTopic | undefined {
  const topics = loadGroupTopics(chatId);
  return topics.find((t) => t.id === topicId);
}

export function getGroupTopicsForDisplay(chatId: string): GroupTopic[] {
  const topics = loadGroupTopics(chatId);
  return topics
    .filter((t) => !t.closed)
    .sort((a, b) => {
      if (a.pinned !== b.pinned) return b.pinned ? 1 : -1;
      return (b.lastMessageAt || 0) - (a.lastMessageAt || 0);
    });
}

export function getAllGroupTopics(chatId: string): GroupTopic[] {
  const topics = loadGroupTopics(chatId);
  return topics.sort((a, b) => {
    if (a.pinned !== b.pinned) return b.pinned ? 1 : -1;
    if (a.closed !== b.closed) return a.closed ? 1 : -1;
    return (b.lastMessageAt || 0) - (a.lastMessageAt || 0);
  });
}

export function incrementTopicMessageCount(chatId: string, topicId: string, preview?: string): void {
  const topics = loadGroupTopics(chatId);
  const topic = topics.find((t) => t.id === topicId);
  if (!topic) return;
  topic.messageCount += 1;
  topic.lastMessageAt = Date.now();
  if (preview) topic.lastMessagePreview = preview;
  saveGroupTopics(chatId, topics);
}

export function isForumGroup(chatId: string): boolean {
  // A group is a forum if it has the forum flag or has topics
  try {
    const topics = loadGroupTopics(chatId);
    return topics.length > 0;
  } catch {
    return false;
  }
}

export function setGroupForumEnabled(chatId: string, enabled: boolean): void {
  try {
    const key = `nova_group_forum_${chatId}`;
    if (enabled) {
      localStorage.setItem(key, '1');
    } else {
      localStorage.removeItem(key);
    }
  } catch {
    /* storage unavailable */
  }
}

export function getGroupForumEnabled(chatId: string): boolean {
  try {
    return localStorage.getItem(`nova_group_forum_${chatId}`) === '1';
  } catch {
    return false;
  }
}

// Default topic icons and colors
export const TOPIC_ICONS = [
  '💬', '📢', '📝', '🎉', '🔧', '💡', '❓', '📚', '🎨', '🎮',
  '📷', '🎵', '🎬', '💻', '🌐', '🔒', '🚀', '⚡', '🌟', '📌',
];

export const TOPIC_COLORS = [
  '#FF6B6B', '#4ECDC4', '#45B7D1', '#FFBE0B', '#FB5607',
  '#8338EC', '#3A86FF', '#06D6A0', '#118AB2', '#EF476F',
  '#FF9F1C', '#2EC4B6', '#E71D36', '#FF9B85', '#4361EE',
];

export function getRandomTopicIcon(): string {
  return TOPIC_ICONS[Math.floor(Math.random() * TOPIC_ICONS.length)];
}

export function getRandomTopicColor(): string {
  return TOPIC_COLORS[Math.floor(Math.random() * TOPIC_COLORS.length)];
}
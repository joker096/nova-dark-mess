/**
 * Shared messenger types - used by both client and server
 * 
 * These types are platform-agnostic and can be imported by both
 * the client (React/TypeScript) and server (Node.js) codebases.
 */

export interface Story {
  id: string;
  name: string;
  avatar: string;
  coverImage: string;
  unreadCount: number;
  caption?: string;
  createdAt?: number;
  expiresAt?: number;
  scheduledFor?: number;
  viewed?: boolean;
  isMine?: boolean;
  chatId?: string;
  reactions?: {
    emoji: string;
    count: number;
    userReacted?: boolean;
  }[];
}

export interface StoryDraft {
  coverImage: string;
  caption?: string;
  scheduledFor?: number;
}

export type ChannelVisibility = 'public' | 'private';

export interface ChannelInfo {
  id: string;
  name: string;
  description?: string;
  avatar?: string;
  coverImage?: string;
  subscribers: number;
  createdAt: number;
  isOwned?: boolean;
  isPopular?: boolean;
  isFollowing?: boolean;
  unreadCount?: number;
  muted?: boolean;
  lastPostPreview?: string;
  lastPostAt?: number;
  soundEnabled?: boolean;
  hideSubscriberCount?: boolean;
  visibility?: ChannelVisibility;
  inviteCode?: string;
  ownerFingerprint?: string;
  admins?: { id: string; isOwner?: boolean }[];
  discussionGroupId?: string;
  access?: 'free' | 'paid';
  pricePlans?: ChannelPricePlan[];
  preview?: string;
  keyEpoch?: number;
  /** Boost level of the channel (0 = no boost). */
  boostLevel?: number;
  /** Number of boosts applied to this channel. */
  boostCount?: number;
  /** Perks unlocked by boosts. */
  boostPerks?: ChannelBoostPerk[];
  /** Users who have boosted this channel. */
  boosters?: ChannelBooster[];
}

export interface ChannelBoostPerk {
  /** Perk identifier. */
  id: string;
  /** Perk name. */
  name: string;
  /** Perk description. */
  description: string;
  /** Icon name (from @tabler/icons-react). */
  icon: string;
  /** Minimum boost level required to unlock this perk. */
  requiredLevel: number;
  /** Whether this perk is currently active for the channel. */
  active: boolean;
}

export interface ChannelBooster {
  /** Booster's fingerprint. */
  fingerprint: string;
  /** Booster's display name. */
  name: string;
  /** Booster's avatar. */
  avatar?: string;
  /** When the boost was applied. */
  boostedAt: number;
  /** Number of boosts this user has applied. */
  boostCount: number;
}

export interface ChannelPricePlan {
  id: string;
  days: number;
  price: number;
  currency: string;
}

export interface ChannelDraft {
  name: string;
  description?: string;
  avatar?: string;
  coverImage?: string;
  isPopular?: boolean;
  visibility?: ChannelVisibility;
}

export interface ChannelPostDraft {
  title: string;
  text: string;
  image?: string;
  scheduledFor?: number;
  poll?: PollData;
  sticker?: StickerData;
}

export interface ChatFolder {
  id: string;
  name: string;
  icon?: string;
  chatIds: string[];
  filterType?: 'all' | 'custom' | 'direct' | 'groups' | 'channels';
  isDefault?: boolean;
}

export interface ChatItem {
  id: string;
  name: string;
  avatar: string;
  groupAvatars?: string[];
  snippet: string;
  time: string;
  unreadCount?: number;
  isPinned?: boolean;
  isChannel?: boolean;
  isBot?: boolean;
  type: 'direct' | 'group' | 'channel';
  category?: string;
  members?: string[];
}

export interface TranscriptionSegment {
  start: number;
  end: number;
  text: string;
}

export interface VoiceNoteData {
  duration: string;
  durationSeconds: number;
  waveform: number[];
  audioUrl?: string;
  transcription?: string;
  transcriptionSegments?: TranscriptionSegment[];
  transcriptionLanguage?: string;
}

export interface VideoNoteData {
  duration: string;
  durationSeconds: number;
  url?: string;
  isRound?: boolean;
}

export interface VideoMessageData {
  duration: string;
  durationSeconds: number;
  url: string;
  thumbnail?: string;
  width?: number;
  height?: number;
  reactions?: {
    emoji: string;
    count: number;
    fromMe?: boolean;
  }[];
}

export interface ChecklistItem {
  id: string;
  text: string;
  checked: boolean;
}

export interface ChecklistData {
  title?: string;
  items: ChecklistItem[];
}

export interface DocumentAttachment {
  name: string;
  size: string;
  type: 'pdf' | 'doc' | 'sheet' | 'zip' | 'other';
  url?: string;
}

export interface PollOption {
  id: string;
  text: string;
  votes: number;
  votedByMe?: boolean;
}

export interface PollData {
  id: string;
  question: string;
  options: PollOption[];
  totalVotes: number;
  isAnonymous?: boolean;
  allowsMultiple?: boolean;
  isQuiz?: boolean;
  correctOptionId?: string;
  explanation?: string;
  closed?: boolean;
}

export type StickerAccess = 'free' | 'premium';

export interface StickerData {
  id: string;
  packId: string;
  packName: string;
  name: string;
  emoji: string;
  imageUrl?: string;
  thumbUrl?: string;
  svgBadge?: string;
  category?: string;
  access?: StickerAccess;
  tags?: string[];
  sortOrder?: number;
  animated?: boolean;
  animationUrl?: string;
}

export interface LocationData {
  latitude: number;
  longitude: number;
  title: string;
  address?: string;
  isLive?: boolean;
  liveUntil?: number;
  duration?: string;
}

export type GiftPlanId = 'premium' | 'premium_30' | 'premium_90' | 'premium_365';

export interface GiftData {
  code?: string;
  plan: GiftPlanId;
  days: number;
  occasion?: 'birthday' | 'holiday' | 'anniversary' | 'congrats' | 'just-because';
  note?: string;
  status: 'unclaimed' | 'claimed';
  claimedAt?: number;
}

export interface ChatMessage {
  id: string;
  messageId?: string;
  senderId: 'me' | 'other';
  senderName?: string;
  avatar?: string;
  file?: { name: string; size?: number; mimeType?: string };
  text?: string;
  images?: string[];
  document?: DocumentAttachment;
  voiceNote?: VoiceNoteData;
  videoNote?: VideoNoteData;
  videoMessage?: VideoMessageData;
  checklist?: ChecklistData;
  poll?: PollData;
  sticker?: StickerData;
  gift?: GiftData;
  location?: LocationData;
  time: string;
  effect?: 'confetti' | 'hearts' | 'explode' | 'love';
  createdAt?: number;
  deliveryStatus?: 'queued' | 'sent' | 'delivered' | 'read' | 'error';
  isRead?: boolean;
  isPinned?: boolean;
  pinnedNote?: string;
  editedAt?: number;
  expiresAt?: number;
  deleted?: boolean;
  deletedForEveryone?: boolean;
  system?: boolean;
  viewOnce?: boolean;
  viewed?: boolean;
  wiped?: boolean;
  reactions?: {
    emoji: string;
    count: number;
    fromMe?: boolean;
  }[];
  replyTo?: {
    id: string;
    text?: string;
    senderName: string;
  };
  forwardedFrom?: string;
  botKeyboard?: { text: string; callbackData: string }[][];
  botId?: string;
}

export interface ChannelComment {
  id: string;
  postId: string;
  text: string;
  authorName: string;
  createdAt: number;
}

export interface ChannelPost {
  id: string;
  time: string;
  dateKey: number;
  title: string;
  text: string;
  image?: string;
  images?: string[];
  imageBadge?: string;
  video?: string;
  videoThumbnail?: string;
  videoDuration?: string;
  commentsCount: number;
  views?: number;
  reactions: {
    emoji: string;
    count: number;
    userReacted?: boolean;
  }[];
  channelId?: string;
  createdAt?: number;
  scheduledFor?: number;
  authorName?: string;
  poll?: PollData;
  sticker?: StickerData;
  comments?: ChannelComment[];
  isPinned?: boolean;
  editedAt?: number;
  forwardedFrom?: string;
  enc?: { iv: string; ct: string };
  e?: number;
  sig?: string;
  signingPub?: string;
}

export interface SharedMediaItem {
  id: string;
  type: 'image' | 'video';
  url: string;
  thumbnail?: string;
  duration?: string;
  date: string;
  monthGroup: string;
  caption?: string;
  chatMessageSnippet?: string;
  messageId?: string;
  senderId?: 'me' | 'other';
}

export interface ContactProfile {
  name: string;
  avatar: string;
  status: string;
  phone: string;
  nickname: string;
  bio?: string;
  mediaCount: number;
  filesCount: number;
  linksCount: number;
  voiceCount: number;
  mediaItems: string[];
  sharedMedia?: SharedMediaItem[];
}

export interface MessageSearchResult {
  chatId: string;
  chatName: string;
  chatAvatar: string;
  isChannel?: boolean;
  messageId: string;
  text: string;
  time: string;
  senderName: string;
}
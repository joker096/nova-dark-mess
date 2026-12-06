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
  /** Whether the signed-in user follows this channel. */
  isFollowing?: boolean;
  /** Unread post count for the list badge (0 hides it). */
  unreadCount?: number;
  /** Mutes the unread badge (gray instead of accent). */
  muted?: boolean;
  /** One-line preview of the latest post. */
  lastPostPreview?: string;
  /** Timestamp of the latest post, used for the preview time. */
  lastPostAt?: number;
  soundEnabled?: boolean;
  hideSubscriberCount?: boolean;
  visibility?: ChannelVisibility;
  inviteCode?: string;
  /** Fingerprint of the channel owner (set when the owner acts on the channel). */
  ownerFingerprint?: string;
  /** Administrators listed in the "Manage admins" panel, owner included. */
  admins?: { id: string; isOwner?: boolean }[];
  /** Linked discussion group ID (for comments/community). */
  discussionGroupId?: string;
  /** Access model; `paid` channels require an entitlement for the payload. */
  access?: 'free' | 'paid';
  /** Price plans published by the channel author. */
  pricePlans?: ChannelPricePlan[];
  /** Free preview shown before a subscription is granted. */
  preview?: string;
  /** Current key epoch of an owned channel (rotation advances it). */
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
  /** Price in `currency`; 0 means a free plan. */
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
  /** Transcription text (if available) */
  transcription?: string;
  /** Per-word timestamps for karaoke highlight */
  transcriptionSegments?: TranscriptionSegment[];
  /** Language of transcription */
  transcriptionLanguage?: string;
}

export interface VideoNoteData {
  duration: string;
  durationSeconds: number;
  url?: string;
  thumbnail?: string;
  /** Round video plays muted by default; tap to unmute. */
  isRound?: boolean;
}

export interface VideoMessageData {
  duration: string;
  durationSeconds: number;
  url: string;
  thumbnail?: string;
  width?: number;
  height?: number;
  /** Reactions on the video message (like Telegram Stories) */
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
  id?: string;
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
  /** Animated/video source (GIF, WebP, MP4 or WebM). original imageUrl stays the static fallback. */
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

export type RepeatFrequency = 'none' | 'daily' | 'weekly' | 'monthly' | 'yearly';

export interface ScheduledMessageItem {
  id: string;
  text?: string;
  voiceNote?: VoiceNoteData;
  targetTimestamp: number;
  formattedTime: string;
  repeat?: RepeatFrequency;
}

export interface GiftData {
  /** One-time NOVA-GIFT code. Cleared once the gift is claimed. */
  code?: string;
  plan: GiftPlanId;
  days: number;
  occasion?: 'birthday' | 'holiday' | 'anniversary' | 'congrats' | 'just-because';
  note?: string;
  status: 'unclaimed' | 'claimed';
  claimedAt?: number;
}

export interface CollectibleGiftData {
  /** Collectible gift code (NOVA-COLLECTIBLE-...). Cleared once claimed by recipient. */
  code?: string;
  seriesId: string;
  seriesName: string;
  serialNumber: number;
  rarity: 'common' | 'rare' | 'epic' | 'legendary';
  occasion: 'birthday' | 'holiday' | 'anniversary' | 'congrats' | 'just-because';
  plan: GiftPlanId;
  status: 'unclaimed' | 'claimed';
  claimedAt?: number;
  /** Sender's note/occasion message */
  note?: string;
}

export interface ChatMessage {
  id: string;
  /** Server/peer message id, when it differs from the local `id`. */
  messageId?: string;
  senderId: 'me' | 'other';
  /** Display name of the sender, for threads and forwarded headers. */
  senderName?: string;
  /** Sender avatar URL, resolved by the caller when it is available. */
  avatar?: string;
  /** Attachment summary used by previews (name/size) instead of `document`. */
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
  collectibleGift?: CollectibleGiftData;
  location?: LocationData;
  time: string;
  /** Optional message effect rendered when the bubble appears. */
  effect?: 'confetti' | 'hearts' | 'explode' | 'love';
  /** Optional ISO/epoch timestamp used for smart-reply recency and date grouping. */
  createdAt?: number;
  /** Delivery lifecycle: queued → sent → delivered → read, or error with retry. */
  deliveryStatus?: 'queued' | 'sent' | 'delivered' | 'read' | 'error';
  isRead?: boolean;
  isPinned?: boolean;
  pinnedNote?: string;
  editedAt?: number;
  expiresAt?: number;
  deleted?: boolean;
  deletedForEveryone?: boolean;
  /** System event row (member added/removed, role change). */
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
  /** Bot inline keyboard attached to this message (docs/bots-roadmap.md §B2). */
  botKeyboard?: { text: string; callbackData: string }[][];
  /** Bot identifier that sent this message. */
  botId?: string;
  /** Invoice attached to a bot message (payment request). */
  invoice?: {
    title: string;
    description: string;
    currency: string;
    totalAmount: number;
    payload: string;
    providerToken?: string;
    startParameter?: string;
  };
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
  /** View counter; absent until the post has been measured. */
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
  forwardsCount?: number;
  /**
   * Sealed payload of an encrypted channel post (see
   * `src/lib/channels/channelCrypto.ts`). When present, the text, media and
   * poll fields above are empty until the post is opened in memory.
   */
  enc?: { iv: string; ct: string };
  /** Key epoch the post was sealed with. */
  e?: number;
  /** Ed25519 signature of the channel over the sealed record. */
  sig?: string;
  /** Channel signing public key the signature was made with. */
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

/* ========================================================================
 * 8.3 Collaborative notes / documents (CRDT-based, E2EE)
 * ======================================================================== */

/** A single character in the CRDT document with a unique position. */
export interface DocChar {
  /** Unique id: `<deviceId>.<seq>`, determines ordering together with position. */
  id: string;
  char: string;
  deleted: boolean;
  lamport: number;
  deviceId: string;
  /** Dot-separated position (e.g. "0", "0.5", "0.5.1") for total ordering. */
  position: string;
}

/** A single CRDT operation (insert or delete) on a document. */
export interface DocumentOp {
  id: string;
  type: 'insert' | 'delete';
  /** Id of the character to insert after (insert), or the character id to delete. */
  targetId: string;
  char?: string;
  lamport: number;
  deviceId: string;
  seq: number;
  /** Position of the inserted character (insert) or of the deleted char (delete). */
  position: string;
}

/** A shared document (note), E2EE-encrypted per device. */
export interface SharedDocument {
  id: string;
  title: string;
  /** Encrypted JSON of the DocChar list (see lib/collab/documentCrypto). */
  enc: { iv: string; ct: string };
  /** Key epoch the payload was encrypted with (for rotation). */
  keyEpoch: number;
  /** Lamport clock of the document (highest seen). */
  lamport: number;
  /** Devices participating in the document (currently the user's own devices). */
  devices: string[];
  createdAt: number;
  updatedAt: number;
}

/** Draft for creating a new document. */
export interface SharedDocumentDraft {
  title: string;
  content?: string;
}


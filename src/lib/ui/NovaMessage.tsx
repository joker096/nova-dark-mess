import {
  forwardRef,
  memo,
  type HTMLAttributes,
  type ReactNode,
  useMemo,
} from 'react';
import {
  IconChevronRight as ChevronRight,
  IconDownload as Download,
  IconPlayerPlay as PlayCircle,
  IconFileText as FileText,
  IconPhoto as Photo,
  IconLink as Link,
  IconX as X,
  IconMessageReply as Reply,
  IconShare2 as Share2,
  IconPhoto as ImageIcon,
  IconPlayerPlay as Play,
} from '@tabler/icons-react';
import { Avatar } from './Avatar';
import { NovaBadge } from './NovaBadge';
import { NovaReactionChips } from './NovaReactionChips';
import { LazyMedia } from '../../components/LazyMedia';
import { formatCount } from './formatCount';

export interface MessageReaction {
  emoji: string;
  count: number;
  fromMe?: boolean;
}

export interface MessageReply {
  authorName: string;
  text: string;
  isOwn?: boolean;
}

export interface MessageForward {
  authorName: string;
  text: string;
}

export interface MessageLinkPreview {
  url: string;
  title: string;
  description?: string;
  image?: string;
  siteName?: string;
}

export interface MessageFile {
  name: string;
  size: number;
  url: string;
  mimeType?: string;
}

export interface MessageImage {
  url: string;
  width?: number;
  height?: number;
  caption?: string;
}

export interface MessageVideo {
  url: string;
  thumbnail?: string;
  width?: number;
  height?: number;
  duration?: number;
  caption?: string;
}

export interface NovaMessageProps extends HTMLAttributes<HTMLDivElement> {
  senderId: string;
  senderName: string;
  senderAvatar?: string;
  time: string;
  text?: string;
  reactions?: MessageReaction[];
  replyCount?: number;
  replyPreview?: MessageReply;
  forward?: MessageForward;
  linkPreview?: MessageLinkPreview;
  file?: MessageFile;
  image?: MessageImage;
  video?: MessageVideo;
  isOwn?: boolean;
  showAvatar?: boolean;
  showName?: boolean;
  grouped?: boolean;
  groupPosition?: 'first' | 'middle' | 'last' | 'solo';
  chatTheme?: 'default' | 'sapphire' | 'amethyst' | 'emerald';
  onReply?: () => void;
  onForward?: () => void;
  onEdit?: () => void;
  onDelete?: () => void;
  onCopy?: () => void;
  onReactionClick?: (emoji: string) => void;
  onAvatarClick?: () => void;
  onTextClick?: () => void;
  onMediaClick?: (media: MessageImage | MessageVideo) => void;
}

const SENDER_COLORS = [
  'var(--nova-name-1)',
  'var(--nova-name-2)',
  'var(--nova-name-3)',
  'var(--nova-name-4)',
  'var(--nova-name-5)',
  'var(--nova-name-6)',
  'var(--nova-name-7)',
  'var(--nova-name-8)',
];

function getSenderColor(senderId: string): string {
  let hash = 0;
  for (let i = 0; i < senderId.length; i++) {
    hash = senderId.charCodeAt(i) + ((hash << 5) - hash);
  }
  return SENDER_COLORS[Math.abs(hash) % SENDER_COLORS.length];
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

const CHAT_THEME_GRADIENTS: Record<string, { from: string; to: string; text: string }> = {
  default: {
    from: 'var(--nova-chat-theme-default-from)',
    to: 'var(--nova-chat-theme-default-to)',
    text: 'var(--nova-chat-theme-default-text)',
  },
  sapphire: {
    from: 'var(--nova-chat-theme-sapphire-from)',
    to: 'var(--nova-chat-theme-sapphire-to)',
    text: 'var(--nova-chat-theme-sapphire-text)',
  },
  amethyst: {
    from: 'var(--nova-chat-theme-amethyst-from)',
    to: 'var(--nova-chat-theme-amethyst-to)',
    text: 'var(--nova-chat-theme-amethyst-text)',
  },
  emerald: {
    from: 'var(--nova-chat-theme-emerald-from)',
    to: 'var(--nova-chat-theme-emerald-to)',
    text: 'var(--nova-chat-theme-emerald-text)',
  },
};

function getChatThemeGradient(theme: 'default' | 'sapphire' | 'amethyst' | 'emerald') {
  return CHAT_THEME_GRADIENTS[theme] || CHAT_THEME_GRADIENTS.default;
}

export const NovaMessage = forwardRef<HTMLDivElement, NovaMessageProps>(
  (
    {
      senderId,
      senderName,
      senderAvatar,
      time,
      text,
      reactions,
      replyCount,
      replyPreview,
      forward,
      linkPreview,
      file,
      image,
      video,
      isOwn = false,
      showAvatar = true,
      showName = true,
      grouped = false,
      groupPosition = 'solo',
      chatTheme = 'default',
      onReply,
      onForward,
      onEdit,
      onDelete,
      onCopy,
      onReactionClick,
      onAvatarClick,
      onTextClick,
      onMediaClick,
      className,
      style,
      children,
      ...props
    },
    ref,
  ) => {
    const senderColor = useMemo(() => getSenderColor(senderId), [senderId]);
    const themeGradient = getChatThemeGradient(chatTheme);

    // Determine bubble classes based on grouping and ownership
    const bubbleClasses = useMemo(() => {
      const base = 'relative max-w-[75%] px-4 py-2.5 rounded-[var(--nova-bubble-radius)] select-text';
      if (grouped) {
        switch (groupPosition) {
          case 'first':
            return `${base} nova-bubble-first`;
          case 'middle':
            return `${base} nova-bubble-group`;
          case 'last':
            return `${base} nova-bubble-last`;
          case 'solo':
          default:
            return `${base} nova-bubble-solo`;
        }
      }
      return `${base} nova-bubble-solo`;
    }, [grouped, groupPosition]);

    // Bubble background and text colors
    const bubbleStyle = useMemo(() => {
      if (isOwn) {
        return {
          backgroundImage: `linear-gradient(135deg, ${themeGradient.from}, ${themeGradient.to})`,
          color: themeGradient.text,
          border: '1px solid transparent',
        } as React.CSSProperties;
      }
      return {
        backgroundColor: 'var(--nova-bubble-in-bg)',
        color: 'var(--nova-bubble-in-text)',
        border: '1px solid var(--nova-border-subtle)',
      } as React.CSSProperties;
    }, [isOwn, themeGradient]);

    // Inner shadow/highlight for depth
    const innerStyle = useMemo(() => {
      if (isOwn) {
        return {
          boxShadow: 'inset 0 1px 0 var(--nova-bubble-out-highlight), inset 0 -1px 0 var(--nova-bubble-out-inner)',
        } as React.CSSProperties;
      }
      return {
        boxShadow: 'inset 0 1px 0 var(--nova-bubble-in-highlight), inset 0 -1px 0 var(--nova-bubble-in-inner)',
      } as React.CSSProperties;
    }, [isOwn]);

    const messageContent = useMemo(() => {
      const content: ReactNode[] = [];

      if (replyPreview) {
        content.push(
          <div
            key="reply"
            className="mb-2 pl-2 border-l-2 border-[var(--nova-brand-primary)] bg-[var(--nova-surface-raised)] rounded-r-[var(--nova-bubble-radius)]"
            style={{ backgroundColor: 'var(--nova-surface-raised)' }}
          >
            <div className="flex items-center gap-1.5 text-xs text-[var(--nova-text-secondary)] mb-1">
              <Reply className="w-3 h-3" aria-hidden="true" />
              <span>{replyPreview.isOwn ? 'You' : replyPreview.authorName}</span>
            </div>
            <p className={`text-[14px] truncate ${replyPreview.isOwn ? 'text-[var(--nova-brand-primary)]' : 'text-[var(--nova-text-primary)]'}`}>
              {replyPreview.text}
            </p>
          </div>,
        );
      }

      if (forward) {
        content.push(
          <div
            key="forward"
            className="mb-2 pl-2 border-l-2 border-[var(--nova-brand-accent)] bg-[var(--nova-surface-raised)] rounded-r-[var(--nova-bubble-radius)]"
            style={{ backgroundColor: 'var(--nova-surface-raised)' }}
          >
            <div className="flex items-center gap-1.5 text-xs font-medium mb-1" style={{ color: 'var(--nova-brand-accent)' }}>
              <Share2 className="w-3 h-3" aria-hidden="true" />
              <span>Forwarded from {forward.authorName}</span>
            </div>
            <p className="text-[14px] text-[var(--nova-text-primary)]">{forward.text}</p>
          </div>,
        );
      }

      if (linkPreview) {
        content.push(
          <div
            key="link"
            className={`mb-2 bg-[var(--nova-surface-raised)] border border-[var(--nova-border-divider)] rounded-[var(--nova-bubble-radius)] overflow-hidden ${onTextClick ? 'cursor-pointer' : 'cursor-default'}`}
            onClick={() => onTextClick?.()}
            style={{ backgroundColor: 'var(--nova-surface-raised)' }}
          >
            <div className="flex">
              <div className="w-3 bg-[var(--nova-brand-primary)]" />
              <div className="flex-1 p-3 min-w-0">
                <p className="text-xs font-medium text-[var(--nova-brand-primary)] truncate">{linkPreview.siteName ?? new URL(linkPreview.url).hostname}</p>
                <p className="text-[15px] font-semibold text-[var(--nova-text-primary)] truncate mt-0.5">{linkPreview.title}</p>
                {linkPreview.description && (
                  <p className="text-[13px] text-[var(--nova-text-secondary)] truncate mt-1 line-clamp-2">{linkPreview.description}</p>
                )}
              </div>
              {linkPreview.image && (
                <div className="w-[80px] h-[80px] shrink-0 relative">
                  <LazyMedia src={linkPreview.image} alt="" className="w-full h-full object-cover" />
                </div>
              )}
            </div>
          </div>,
        );
      }

      if (image) {
        content.push(
          <div
            key="image"
            className={`mb-2 rounded-[var(--nova-bubble-radius)] overflow-hidden ${onMediaClick ? 'cursor-pointer' : 'cursor-default'}`}
            onClick={() => onMediaClick?.(image)}
          >
            <LazyMedia
              src={image.url}
              alt={image.caption ?? 'Image'}
              className="w-full max-w-[280px] rounded-[var(--nova-bubble-radius)] object-cover"
            />
            {image.caption && (
              <p className="text-[14px] text-[var(--nova-text-primary)] mt-1">{image.caption}</p>
            )}
          </div>,
        );
      }

      if (video) {
        content.push(
          <div
            key="video"
            className={`mb-2 rounded-[var(--nova-bubble-radius)] overflow-hidden relative ${onMediaClick ? 'cursor-pointer' : 'cursor-default'}`}
            onClick={() => onMediaClick?.(video)}
          >
            <LazyMedia
              src={video.thumbnail ?? video.url}
              alt={video.caption ?? 'Video'}
              className="w-full max-w-[280px] rounded-[var(--nova-bubble-radius)] object-cover"
            />
            <button
              type="button"
              className="absolute inset-0 flex items-center justify-center"
              aria-label="Play video"
            >
              <div className="w-16 h-16 rounded-full bg-[var(--nova-text-primary)]/10 backdrop-blur-sm flex items-center justify-center text-[var(--nova-text-primary)] transition-transform hover:scale-110">
                <Play className="w-6 h-6 ml-1" aria-hidden="true" />
              </div>
            </button>
            {video.caption && (
              <p className="text-[14px] text-[var(--nova-text-primary)] mt-1">{video.caption}</p>
            )}
          </div>,
        );
      }

      if (file) {
        const isImage = file.mimeType?.startsWith('image/');
        const isVideo = file.mimeType?.startsWith('video/');
        const isAudio = file.mimeType?.startsWith('audio/');
        const isPDF = file.mimeType === 'application/pdf';

        content.push(
          <div
            key="file"
            className={`mb-2 nova-doc-card flex items-center gap-3 p-3 rounded-[var(--nova-bubble-radius)] max-w-[280px] ${onTextClick ? 'cursor-pointer' : 'cursor-default'}`}
            onClick={() => onTextClick?.()}
          >
            <button
              type="button"
              className="w-10 h-10 rounded-xl bg-[var(--nova-brand-primary)]/15 flex items-center justify-center text-[var(--nova-brand-primary)] shrink-0 nova-doc-icon"
              aria-label={isImage ? 'View image' : isVideo ? 'Play video' : isAudio ? 'Play audio' : isPDF ? 'Open PDF' : 'Download file'}
            >
              {isImage ? (
                <ImageIcon className="w-5 h-5" />
              ) : isVideo ? (
                <Play className="w-5 h-5 ml-1" />
              ) : isAudio ? (
                <PlayCircle className="w-5 h-5 ml-1" />
              ) : isPDF ? (
                <FileText className="w-5 h-5" />
              ) : (
                <FileText className="w-5 h-5" />
              )}
            </button>
            <div className="flex-1 min-w-0">
              <p className="text-[14px] font-medium text-[var(--nova-brand-primary)] truncate">{file.name}</p>
              <p className="text-[13px] text-[var(--nova-text-secondary)]">{formatFileSize(file.size)}</p>
            </div>
            <button
              type="button"
              className="w-9 h-9 rounded-full bg-[var(--nova-brand-primary)] text-[var(--nova-text-on-accent)] flex items-center justify-center shrink-0 nova-pressable"
              aria-label="Download"
            >
              <Download className="w-4 h-4" />
            </button>
          </div>,
        );
      }

      if (text) {
        content.push(
          <p
            key="text"
            className={`text-[16px] leading-[24px] break-words ${onTextClick ? 'cursor-pointer' : 'cursor-default'}`}
            onClick={() => onTextClick?.()}
          >
            {text}
          </p>,
        );
      }

      return content;
    }, [
      replyPreview,
      forward,
      linkPreview,
      image,
      video,
      file,
      text,
      onTextClick,
      onMediaClick,
    ]);

    // Unified meta row
    const showMeta = (reactions && reactions.length > 0) || (replyCount && replyCount > 0);

    return (
      <div
        ref={ref}
        className={`flex gap-2 ${grouped ? 'pl-12' : ''} ${className ?? ''}`}
        style={style}
        {...props}
      >
        {showAvatar && !grouped && (
          <Avatar
            src={senderAvatar}
            name={senderName}
            size="m"
            onClick={onAvatarClick}
            className={onAvatarClick ? 'cursor-pointer' : 'cursor-default'}
          />
        )}
        {showAvatar && grouped && <div className="w-10 shrink-0" />}

        <div className="flex-1 min-w-0">
          {!grouped && showName && (
            <div className="flex items-baseline gap-2 mb-1">
              <span className={`text-[13px] font-medium leading-[20px] ${senderColor}`}>
                {isOwn ? 'You' : senderName}
              </span>
              <span className="text-[12px] text-[var(--nova-text-muted)] whitespace-nowrap">{time}</span>
            </div>
          )}

          <div className={grouped ? 'pl-2' : ''}>
            <div
              className={bubbleClasses}
              style={{
                ...bubbleStyle,
                ...innerStyle,
              }}
            >
              {messageContent}

              {showMeta && (
                <div className="flex items-center gap-2 mt-2 pt-1.5 border-t" style={{ borderColor: isOwn ? 'rgba(255,255,255,0.1)' : 'var(--nova-border-subtle)' }}>
                  {reactions && reactions.length > 0 && (
                    <NovaReactionChips
                      reactions={reactions}
                      onReactionClick={onReactionClick}
                    />
                  )}
                  {replyCount && replyCount > 0 && (
                    <button
                      type="button"
                      onClick={onReply}
                      className="flex items-center gap-1 text-[12px] text-[var(--nova-text-muted)] hover:text-[var(--nova-text-secondary)] transition-colors nova-pressable"
                      aria-label={`${replyCount} replies`}
                    >
                      <Reply className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{formatCount(replyCount)} replies</span>
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  },
);

NovaMessage.displayName = 'NovaMessage';

export default memo(NovaMessage, (prev, next) => {
  // Only re-render if props that affect visual output change
  return (
    prev.senderId === next.senderId &&
    prev.senderName === next.senderName &&
    prev.senderAvatar === next.senderAvatar &&
    prev.time === next.time &&
    prev.text === next.text &&
    prev.isOwn === next.isOwn &&
    prev.showAvatar === next.showAvatar &&
    prev.showName === next.showName &&
    prev.grouped === next.grouped &&
    prev.groupPosition === next.groupPosition &&
    prev.chatTheme === next.chatTheme &&
    prev.reactions === next.reactions &&
    prev.replyCount === next.replyCount &&
    prev.replyPreview === next.replyPreview &&
    prev.forward === next.forward &&
    prev.linkPreview === next.linkPreview &&
    prev.file === next.file &&
    prev.image === next.image &&
    prev.video === next.video &&
    prev.onReply === next.onReply &&
    prev.onForward === next.onForward &&
    prev.onEdit === next.onEdit &&
    prev.onDelete === next.onDelete &&
    prev.onCopy === next.onCopy &&
    prev.onReactionClick === next.onReactionClick &&
    prev.onAvatarClick === next.onAvatarClick &&
    prev.onTextClick === next.onTextClick &&
    prev.onMediaClick === next.onMediaClick &&
    prev.className === next.className &&
    prev.style === next.style
  );
});


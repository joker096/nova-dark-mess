import React, { useEffect, useRef, useState, useCallback } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { IconSend as Send, IconX as X, IconSearch as Search, IconMoodSmile as Smile, IconHeart as Heart, IconCampfire as Fire, IconThumbUp as ThumbsUp, IconThumbDown as ThumbsDown, IconSparkles as PartyPopper, IconPoo as Poop, IconPray as Pray, IconHeartHandshake as Clap } from '@tabler/icons-react';
import { LazyMedia } from '../LazyMedia';
import { StickerData } from '../../types/messenger';
import { haptics } from '../../lib/ui/haptics';

interface ReactionPickerProps {
  messageId: string;
  message: { reactions?: { emoji: string; count: number; fromMe?: boolean }[]; senderId: 'me' | 'other' };
  onAddReaction: (messageId: string, emoji: string) => void;
  onRemoveReaction: (messageId: string, emoji: string) => void;
  onClose: () => void;
  anchorRef: React.RefObject<HTMLDivElement | null>;
}

const QUICK_REACTIONS = ['👍', '❤️', '🔥', '😂', '😮', '😢', '🙏', '🎉', '💩'];

const EXTENDED_EMOJIS = [
  '👍', '👎', '❤️', '🔥', '😂', '😍', '😮', '😢', '😡', '🤯',
  '🙏', '👏', '🎉', '✨', '💩', '🤔', '🤷', '🤞', '🤟', '🤘',
  '👌', '👋', '🤝', '💪', '🧠', '👀', '💯', '🚀', '⭐', '🌟',
  '💎', '🎁', '🎂', '🍰', '🍕', '🍔', '🌮', '🍣', '🍺', '☕',
  '🌈', '☀️', '🌙', '⚡', '💡', '🎯', '🎪', '🎨', '🎭', '🎮',
];

export const ReactionPicker: React.FC<ReactionPickerProps> = ({
  messageId,
  message,
  onAddReaction,
  onRemoveReaction,
  onClose,
  anchorRef,
}) => {
  const { t } = useLanguage();
  const [search, setSearch] = useState('');
  const [activeTab, setActiveTab] = useState<'quick' | 'all'>('quick');
  const pickerRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const existingReactions = message.reactions || [];

  const isReactedByMe = useCallback((emoji: string) => {
    return existingReactions.some(r => r.emoji === emoji && r.fromMe);
  }, [existingReactions]);

  const getReactionCount = useCallback((emoji: string) => {
    const reaction = existingReactions.find(r => r.emoji === emoji);
    return reaction?.count || 0;
  }, [existingReactions]);

  const handleReactionClick = (emoji: string) => {
    if (isReactedByMe(emoji)) {
      onRemoveReaction(messageId, emoji);
      haptics.light();
    } else {
      onAddReaction(messageId, emoji);
      haptics.success();
    }
    onClose();
  };

  const filteredEmojis = useCallback(() => {
    if (!search.trim()) return activeTab === 'quick' ? QUICK_REACTIONS : EXTENDED_EMOJIS;
    const pool = activeTab === 'quick' ? QUICK_REACTIONS : EXTENDED_EMOJIS;
    return pool.filter(emoji => {
      const name = getEmojiName(emoji);
      return name.toLowerCase().includes(search.toLowerCase()) || emoji.includes(search);
    });
  }, [search, activeTab])();

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (pickerRef.current && !pickerRef.current.contains(event.target as Node)) {
        if (anchorRef.current && !anchorRef.current.contains(event.target as Node)) {
          onClose();
        }
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [onClose, anchorRef]);

  useEffect(() => {
    searchInputRef.current?.focus();
  }, []);

  return (
    <div
      ref={pickerRef}
      className="fixed z-50 bg-[var(--nova-surface-overlay)]/98 backdrop-blur-xl border border-[var(--nova-border-subtle)] rounded-xl shadow-lg animate-in zoom-in-95 max-w-sm w-full overflow-hidden no-scrollbar"
      role="dialog"
      aria-label={t('chat.reactions', 'Reactions')}
    >
      {/* Header */}
      <div className="flex items-center justify-between p-3 border-b border-white/10">
        <div className="flex items-center gap-2">
          <Smile className="w-5 h-5 text-[var(--nova-accent-color)]" />
          <span className="text-sm font-semibold text-white">{t('chat.reactions', 'Reactions')}</span>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="p-1.5 rounded-lg text-white/50 hover:text-white hover:bg-white/10 transition"
          aria-label={t('common.close', 'Close')}
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Search */}
      <div className="p-3 border-b border-white/10">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/40" />
          <input
            ref={searchInputRef}
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t('chat.searchEmojis', 'Search emojis...')}
            className="w-full pl-10 pr-3 py-2 bg-[#090a0e] border border-white/10 rounded-xl text-white placeholder-white/30 focus:border-[var(--nova-accent-color)] focus:outline-none text-sm"
            autoComplete="off"
          />
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-white/10">
        <button
          type="button"
          onClick={() => { setActiveTab('quick'); setSearch(''); }}
          className={`flex-1 py-2 text-sm font-medium transition ${activeTab === 'quick' ? 'text-[var(--nova-accent-color)] border-b-2 border-[var(--nova-accent-color)]' : 'text-white/50 hover:text-white'}`}
        >
          {t('chat.quickReactions', 'Quick')}
        </button>
        <button
          type="button"
          onClick={() => { setActiveTab('all'); setSearch(''); }}
          className={`flex-1 py-2 text-sm font-medium transition ${activeTab === 'all' ? 'text-[var(--nova-accent-color)] border-b-2 border-[var(--nova-accent-color)]' : 'text-white/50 hover:text-white'}`}
        >
          {t('chat.allEmojis', 'All')}
        </button>
      </div>

      {/* Emoji Grid */}
      <div className="max-h-64 overflow-y-auto no-scrollbar p-3">
        {filteredEmojis.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-8 text-white/40">
            <Search className="w-6 h-6 mb-2" />
            <span className="text-sm">{t('chat.noEmojisFound', 'No emojis found')}</span>
          </div>
        ) : (
          <div className="grid grid-cols-7 gap-1">
            {filteredEmojis.map((emoji) => {
              const reacted = isReactedByMe(emoji);
              const count = getReactionCount(emoji);
              return (
                <button
                  key={emoji}
                  type="button"
                  onClick={() => handleReactionClick(emoji)}
                  onMouseDown={() => haptics.selection()}
                  className={`relative flex flex-col items-center gap-1 p-2 rounded-xl transition-[transform,background-color,border-color] duration-[var(--motion-fast)] ease-[var(--ease-spring)] active:scale-95 hover:scale-105 ${
                    reacted
                      ? 'bg-[var(--nova-accent-color)]/20 border border-[var(--nova-accent-color)]/30'
                      : 'bg-white/5 hover:bg-white/10'
                  }`}
                  aria-label={`${emoji} ${reacted ? t('chat.removeReaction', 'Remove reaction') : t('chat.addReaction', 'Add reaction')}`}
                  aria-pressed={reacted}
                >
                  <span className="text-2xl leading-none">{emoji}</span>
                  {count > 0 && (
                    <span className={`nova-caption font-medium ${reacted ? 'text-[var(--nova-accent-color)]' : 'text-white/50'}`}>
                      {count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Existing Reactions on Message */}
      {existingReactions.length > 0 && (
        <div className="p-3 border-t border-white/10">
          <div className="flex items-center gap-2 mb-2">
            <span className="text-xs font-medium text-white/60">{t('chat.currentReactions', 'Current reactions')}</span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {existingReactions.map((reaction, idx) => (
              <span
                key={idx}
                className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium border ${
                  reaction.fromMe
                    ? 'bg-[var(--nova-accent-color)]/20 border-[var(--nova-accent-color)]/30 text-[var(--nova-accent-color)]'
                    : 'bg-white/5 border-white/10 text-white/70'
                }`}
              >
                <span>{reaction.emoji}</span>
                <span>{reaction.count}</span>
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

function getEmojiName(emoji: string): string {
  const names: Record<string, string> = {
    '👍': 'thumbs up', '👎': 'thumbs down', '❤️': 'heart', '🔥': 'fire',
    '😂': 'laughing', '😍': 'heart eyes', '😮': 'surprised', '😢': 'crying',
    '😡': 'angry', '🤯': 'mind blown', '🙏': 'pray', '👏': 'clap',
    '🎉': 'party', '✨': 'sparkles', '💩': 'poop', '🤔': 'thinking',
    '🤷': 'shrug', '🤞': 'fingers crossed', '🤟': 'love you', '🤘': 'rock on',
    '👌': 'ok', '👋': 'wave', '🤝': 'handshake', '💪': 'flex', '🧠': 'brain',
    '👀': 'eyes', '💯': '100', '🚀': 'rocket', '⭐': 'star', '🌟': 'glowing star',
    '💎': 'gem', '🎁': 'gift', '🎂': 'cake', '🍰': 'shortcake', '🍕': 'pizza',
    '🍔': 'burger', '🌮': 'taco', '🍣': 'sushi', '🍺': 'beer', '☕': 'coffee',
    '🌈': 'rainbow', '☀️': 'sun', '🌙': 'moon', '⚡': 'lightning', '💡': 'idea',
    '🎯': 'target', '🎪': 'circus', '🎨': 'art', '🎭': 'theater', '🎮': 'game',
  };
  return names[emoji] || emoji;
}

export default ReactionPicker;
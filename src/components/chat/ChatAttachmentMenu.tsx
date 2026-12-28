import React, { useMemo } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import type { RefObject } from 'react';
import type { TFunction } from 'i18next';
import { BarChart2, FileText, MapPin, Mic, Smile, X, Image } from 'lucide-react';
import { LazyMedia } from '../LazyMedia';

export type ChatAttachmentKind = 'photo' | 'location' | 'document' | 'poll' | 'stickers' | 'voice';

interface RecentMediaItem {
  id: string;
  url: string;
  thumbnail?: string;
  type: 'image' | 'video';
  date: number;
}

interface ChatAttachmentMenuProps {
  isOpen: boolean;
  menuRef: RefObject<HTMLDivElement>;
  onAttach: (kind: ChatAttachmentKind) => void;
  onClose: () => void;
  t: TFunction<'translation', undefined>;
  recentMedia?: RecentMediaItem[];
  onOpenGallery?: () => void;
}

const actionClassName = 'flex min-h-[76px] min-w-[56px] flex-col items-center justify-center gap-1 px-2 py-2 rounded-[10px] bg-[var(--bg-surface)]/90 hover:bg-[var(--accent-soft)] text-[var(--text-secondary)] hover:text-[var(--nova-accent-color)] transition-colors duration-150 motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--nova-accent-color,#881337)] cursor-pointer text-[11px] font-medium shrink-0 border border-[var(--border)] active:scale-[0.98]';
const mediaThumbClassName = 'relative h-14 w-14 min-h-14 min-w-14 rounded-[8px] overflow-hidden bg-[var(--bg-surface-2)] border border-[var(--border)] shrink-0 active:scale-[0.98] transition-transform duration-150 motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--nova-accent-color,#881337)]';

export function ChatAttachmentMenu({
  isOpen,
  menuRef,
  onAttach,
  onClose,
  t,
  recentMedia = [],
  onOpenGallery,
}: ChatAttachmentMenuProps) {
  const prefersReducedMotion = useReducedMotion();
  const transition = prefersReducedMotion
    ? { duration: 0 }
    : { type: 'spring' as const, stiffness: 420, damping: 36, mass: 0.6 };
  const recentImages = useMemo(() =>
    recentMedia
      .filter(m => m.type === 'image')
      .slice(0, 6)
  , [recentMedia]);

  return (
    <AnimatePresence initial={false}>
      {isOpen && (
        <motion.div
          ref={menuRef}
          id="chat-attachment-menu"
          role="group"
          aria-label={t('chat.attachMenu.options', 'Attach')}
          initial={prefersReducedMotion ? false : { opacity: 0, y: 12, scale: 0.985 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={prefersReducedMotion ? undefined : { opacity: 0, y: 8, scale: 0.985 }}
          transition={transition}
          data-motion={prefersReducedMotion ? 'reduced' : 'spring'}
          data-state="open"
          style={{ transformOrigin: 'bottom left' }}
          className="flex flex-col gap-2 p-2.5 bg-[var(--bg-app)]/98 backdrop-blur-[2px] border border-[var(--nova-accent-color)]/20 rounded-[14px] shadow-[0_10px_28px_rgba(0,0,0,0.24)]"
          data-testid="chat-attachment-menu"
        >
      {/* Recent Media Section */}
      {recentImages.length > 0 && (
        <div className="flex items-center justify-between px-1">
          <span className="text-[11px] font-semibold text-[var(--text-tertiary)] uppercase tracking-wider">
            {t('chat.attachMenu.recent', 'Recent')}
          </span>
          {onOpenGallery && (
            <button
              type="button"
              onClick={onOpenGallery}
              className="min-h-11 min-w-11 inline-flex items-center justify-center px-2 rounded-lg text-[11px] font-semibold text-[var(--nova-accent-color)] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--nova-accent-color,#881337)]"
            >
              {t('chat.attachMenu.all', 'All')} →
            </button>
          )}
        </div>
      )}

      {/* Recent Media Grid */}
      {recentImages.length > 0 && (
        <div className="flex gap-2 overflow-x-auto overscroll-x-contain no-scrollbar pb-1 px-1" role="list" aria-label={t('chat.attachMenu.recentMedia', 'Recent media')}>
          {recentImages.map((media) => (
            <div key={media.id} role="listitem" className="shrink-0">
              <button
                type="button"
                data-testid={`attachment-recent-media-${media.id}`}
                onClick={() => {
                  onAttach('photo');
                }}
                className={mediaThumbClassName}
                aria-label={`${t('chat.attachMenu.recent')} ${media.date}`}
              >
                <LazyMedia
                  src={media.thumbnail || media.url}
                  alt=""
                  className="w-full h-full object-cover"
                />
                {media.type === 'video' && (
                  <div className="absolute inset-0 flex items-center justify-center bg-black/40">
                    <svg className="w-6 h-6 text-[var(--fixed-white-100)]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <polygon points="23 7 16 12 23 17 23 7" />
                      <rect x="1" y="5" width="15" height="14" rx="2" />
                    </svg>
                  </div>
                )}
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Divider */}
      <div className="flex items-center gap-2 my-1">
        <div className="flex-1 h-px bg-[var(--border)]" />
        <span className="text-[10px] font-medium text-[var(--text-tertiary)] uppercase tracking-wider">
          {t('chat.attachMenu.options', 'Attach')}
        </span>
        <div className="flex-1 h-px bg-[var(--border)]" />
      </div>

      {/* Action Buttons Grid - 2 rows of 3 */}
      <div className="grid grid-cols-3 gap-2">
        <button
          type="button"
          onClick={() => onAttach('photo')}
          className={actionClassName}
        >
          <div className="w-10 h-10 rounded-[8px] bg-[var(--nova-accent-color)]/15 flex items-center justify-center mb-1">
            <Image className="w-5 h-5 text-[var(--nova-accent-color)]" />
          </div>
          <span>{t('chat.attachMenu.photo', 'Photo')}</span>
        </button>

        <button
          type="button"
          onClick={() => onAttach('location')}
          className={actionClassName}
        >
          <div className="w-10 h-10 rounded-[8px] bg-emerald-500/15 flex items-center justify-center mb-1">
            <MapPin className="w-5 h-5 text-emerald-400" />
          </div>
          <span>{t('chat.attachMenu.location', 'Location')}</span>
        </button>

        <button
          type="button"
          onClick={() => onAttach('document')}
          className={actionClassName}
        >
          <div className="w-10 h-10 rounded-[8px] bg-[var(--nova-overlay-medium)] flex items-center justify-center mb-1">
            <FileText className="w-5 h-5 text-[var(--nova-text-secondary)]" />
          </div>
          <span>{t('chat.attachMenu.document', 'Document')}</span>
        </button>

        <button
          type="button"
          onClick={() => onAttach('poll')}
          className={actionClassName}
        >
          <div className="w-10 h-10 rounded-[8px] bg-[var(--nova-accent-color)]/12 flex items-center justify-center mb-1">
            <BarChart2 className="w-5 h-5 text-[var(--nova-accent-color)]" />
          </div>
          <span>{t('chat.attachMenu.poll', 'Poll')}</span>
        </button>

        <button
          type="button"
          onClick={() => onAttach('stickers')}
          className={actionClassName}
        >
          <div className="w-10 h-10 rounded-[8px] bg-[var(--nova-accent-color)]/15 flex items-center justify-center mb-1">
            <Smile className="w-5 h-5 text-[var(--nova-accent-color)]" />
          </div>
          <span>{t('chat.attachMenu.stickers', 'Stickers')}</span>
        </button>

        <button
          type="button"
          onClick={() => onAttach('voice')}
          className={actionClassName}
        >
          <div className="w-10 h-10 rounded-[8px] bg-amber-500/15 flex items-center justify-center mb-1">
            <Mic className="w-5 h-5 text-amber-400" />
          </div>
          <span>{t('chat.attachMenu.voice', 'Voice Memo')}</span>
        </button>
      </div>

      {/* Close Button */}
      <button
        type="button"
        onClick={onClose}
        className="min-h-11 min-w-11 self-end inline-flex items-center justify-center p-2 rounded-[8px] text-[var(--text-tertiary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition-colors duration-150 motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--nova-accent-color,#881337)] mt-1 shrink-0"
        title={t('common.close', 'Close')}
        aria-label={t('common.close', 'Close')}
      >
        <X className="w-5 h-5" />
      </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

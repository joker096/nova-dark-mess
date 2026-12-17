import React from 'react';
import type { RefObject } from 'react';
import type { TFunction } from 'i18next';
import { BarChart2, Camera, FileText, MapPin, Mic, Smile, X } from 'lucide-react';

export type ChatAttachmentKind = 'photo' | 'location' | 'document' | 'poll' | 'stickers' | 'voice';

interface ChatAttachmentMenuProps {
  isOpen: boolean;
  menuRef: RefObject<HTMLDivElement>;
  onAttach: (kind: ChatAttachmentKind) => void;
  onClose: () => void;
  t: TFunction<'translation', undefined>;
}

const actionClassName = 'flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[var(--nova-overlay-weak)] hover:bg-[var(--nova-accent-color,#ff4e18)] text-[var(--nova-text-secondary)] hover:text-[var(--nova-text-primary)] transition cursor-pointer text-xs font-semibold shrink-0 active:scale-95 border border-[var(--nova-border-subtle)]';

export const ChatAttachmentMenu: React.FC<ChatAttachmentMenuProps> = ({
  isOpen,
  menuRef,
  onAttach,
  onClose,
  t,
}) => {
  if (!isOpen) return null;

  return (
    <div ref={menuRef} className="flex items-center gap-2 p-2 bg-[var(--nova-surface)]/95 backdrop-blur-xl border border-[var(--nova-accent-color,#ff4e18)]/30 rounded-2xl shadow-2xl animate-in slide-in-from-bottom-2 duration-150 overflow-x-auto scrollbar-x" data-testid="chat-attachment-menu">
      <button type="button" onClick={() => onAttach('photo')} className={actionClassName}>
        <Camera className="w-3.5 h-3.5 text-[var(--nova-accent-color,#ff4e18)]" />
        <span>{t('common.photo')}</span>
      </button>
      <button type="button" onClick={() => onAttach('location')} className={actionClassName}>
        <MapPin className="w-3.5 h-3.5 text-emerald-400" />
        <span>{t('common.location')}</span>
      </button>
      <button type="button" onClick={() => onAttach('document')} className={actionClassName}>
        <FileText className="w-3.5 h-3.5 text-blue-400" />
        <span>{t('common.document')}</span>
      </button>
      <button type="button" onClick={() => onAttach('poll')} className={actionClassName}>
        <BarChart2 className="w-3.5 h-3.5 text-amber-400" />
        <span>{t('common.poll', 'Poll')}</span>
      </button>
      <button type="button" onClick={() => onAttach('stickers')} className={actionClassName}>
        <Smile className="w-3.5 h-3.5 text-purple-400" />
        <span>{t('stickers.title', 'Stickers')}</span>
      </button>
      <button type="button" onClick={() => onAttach('voice')} className={actionClassName}>
        <Mic className="w-3.5 h-3.5 text-[var(--nova-accent-color,#ff4e18)]" />
        <span>{t('common.voice')}</span>
      </button>
      <button type="button" onClick={onClose} className="p-1.5 rounded-xl text-[var(--nova-text-muted)] hover:text-[var(--nova-text-primary)] hover:bg-[var(--nova-overlay-medium)] transition ml-auto shrink-0" title={t('common.close', 'Close')} aria-label={t('common.close', 'Close')}>
        <X className="w-3.5 h-3.5" />
      </button>
    </div>
  );
};

import React from 'react';
import { Camera, MapPin, FileText, BarChart2, MoodSmile, Video, Mic, X, Paperclip, MessageSquare, Sparkles, Heart, Fire, Magic, ListCheck } from '@tabler/icons-react';
import { TOUCH_TARGET } from '../../../lib/ui/designTokens';
import type { TFunction } from 'i18next';

interface AttachmentMenuProps {
  isOpen: boolean;
  onClose: () => void;
  onAttachItem: (type: 'photo' | 'location' | 'document' | 'poll' | 'stickers' | 'video' | 'voice') => void;
  isFileModalOpen: boolean;
  stagedAttachment: { images?: string[]; document?: { name: string; size: string } } | null;
  t: TFunction<'translation', undefined>;
}

export const AttachmentMenu: React.FC<AttachmentMenuProps> = ({
  isOpen,
  onClose,
  onAttachItem,
  isFileModalOpen,
  stagedAttachment,
  t,
}) => {
  if (!isOpen) return null;

  const items = [
    { type: 'photo' as const, icon: <Camera className="w-3.5 h-3.5 text-[var(--nova-accent-color,#ff4e18)]" />, label: t('common.photo') },
    { type: 'location' as const, icon: <MapPin className="w-3.5 h-3.5 text-emerald-400" />, label: t('common.location') },
    { type: 'document' as const, icon: <FileText className="w-3.5 h-3.5 text-blue-400" />, label: t('common.document') },
    { type: 'poll' as const, icon: <BarChart2 className="w-3.5 h-3.5 text-amber-400" />, label: t('common.poll') },
    { type: 'stickers' as const, icon: <MoodSmile className="w-3.5 h-3.5 text-purple-400" />, label: t('stickers.title', 'Stickers') },
    { type: 'video' as const, icon: <Video className="w-3.5 h-3.5 text-blue-400" />, label: t('chat.sendOptions.videoNote', { defaultValue: 'Video Note' }) },
    { type: 'voice' as const, icon: <Mic className="w-3.5 h-3.5 text-[var(--nova-accent-color,#ff4e18)]" />, label: t('chat.sendOptions.voiceNote', { defaultValue: 'Voice Note' }) },
  ];

  return (
    <div
      className="flex items-center gap-2 p-2 bg-[var(--nova-surface)]/95 backdrop-blur-xl border border-[var(--nova-accent-color,#ff4e18)]/30 rounded-2xl shadow-2xl animate-in slide-in-from-bottom-2 duration-150 overflow-x-auto scrollbar-x"
      style={{ zIndex: 50 }}
    >
      {items.map((item) => (
        <button
          key={item.type}
          type="button"
          onClick={() => {
            onAttachItem(item.type);
          }}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[var(--nova-overlay-weak)] hover:bg-[var(--nova-accent-color,#ff4e18)] text-[var(--nova-text-secondary)] hover:text-[var(--nova-text-primary)] transition cursor-pointer text-xs font-semibold shrink-0 active:scale-95 border border-[var(--nova-border-subtle)]"
        >
          {item.icon}
          <span>{item.label}</span>
        </button>
      ))}
      <button
        type="button"
        onClick={onClose}
        className="p-1.5 rounded-xl text-[var(--nova-text-muted)] hover:text-[var(--nova-text-primary)] hover:bg-[var(--nova-overlay-medium)] transition ml-auto shrink-0"
        aria-label={t('common.close')}
        title={t('common.close')}
      >
        <X className="w-3.5 h-3.5" />
      </button>
    </div>
  );
};

export const AttachmentMenu: React.FC<AttachmentMenuProps> = ({
  isOpen,
  onClose,
  onAttachItem,
  isFileModalOpen,
  stagedAttachment,
  t,
}) => {
  if (!isOpen) return null;

  const items = [
    { type: 'photo' as const, icon: <Camera className="w-3.5 h-3.5 text-[var(--nova-accent-color,#ff4e18)]" />, label: t('common.photo') },
    { type: 'location' as const, icon: <MapPin className="w-3.5 h-3.5 text-emerald-400" />, label: t('common.location') },
    { type: 'document' as const, icon: <FileText className="w-3.5 h-3.5 text-blue-400" />, label: t('common.document') },
    { type: 'poll' as const, icon: <BarChart2 className="w-3.5 h-3.5 text-amber-400" />, label: t('common.poll') },
    { type: 'stickers' as const, icon: <MoodSmile className="w-3.5 h-3.5 text-purple-400" />, label: t('stickers.title', 'Stickers') },
    { type: 'video' as const, icon: <Video className="w-3.5 h-3.5 text-blue-400" />, label: t('chat.sendOptions.videoNote', { defaultValue: 'Video Note' }) },
    { type: 'voice' as const, icon: <Mic className="w-3.5 h-3.5 text-[var(--nova-accent-color,#ff4e18)]" />, label: t('chat.sendOptions.voiceNote', { defaultValue: 'Voice Note' }) },
  ];

  return (
    <div
      className="flex items-center gap-2 p-2 bg-[var(--nova-surface)]/95 backdrop-blur-xl border border-[var(--nova-accent-color,#ff4e18)]/30 rounded-2xl shadow-2xl animate-in slide-in-from-bottom-2 duration-150 overflow-x-auto scrollbar-x"
      style={{ zIndex: 50 }}
    >
      {items.map((item) => (
        <button
          key={item.type}
          type="button"
          onClick={() => {
            onAttachItem(item.type);
          }}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[var(--nova-overlay-weak)] hover:bg-[var(--nova-accent-color,#ff4e18)] text-[var(--nova-text-secondary)] hover:text-[var(--nova-text-primary)] transition cursor-pointer text-xs font-semibold shrink-0 active:scale-95 border border-[var(--nova-border-subtle)]"
        >
          {item.icon}
          <span>{item.label}</span>
        </button>
      ))}
      <button
        type="button"
        onClick={onClose}
        className="p-1.5 rounded-xl text-[var(--nova-text-muted)] hover:text-[var(--nova-text-primary)] hover:bg-[var(--nova-overlay-medium)] transition ml-auto shrink-0"
        aria-label={t('common.close')}
        title={t('common.close')}
      >
        <X className="w-3.5 h-3.5" />
      </button>
    </div>
  );
};
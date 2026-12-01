import React, { useEffect, useRef, useState } from 'react';
import {
  createPortal } from 'react-dom';
import { IconCopy as Copy, IconFlag as Flag, IconHeart as Heart, IconPencil as Pencil, IconPin as Pin, IconShieldExclamation as ShieldExclamation, IconArrowForward as Forward, IconArrowBackUp as Reply, IconTrash as TrashX } from '@tabler/icons-react';
import { NovaIconButton, NovaTooltip } from '../../lib/ui';
import { useLanguage } from '../../context/LanguageContext';

interface MessageHoverActionsProps {
  msg: {
    id: string;
    text?: string;
    isPinned?: boolean;
    replyTo?: { id: string };
    /** Whether this message is currently in the user's Saved list. */
    isSaved?: boolean;
  };
  isMine: boolean;
  onReply: () => void;
  onForward: () => void;
  onPin: () => void;
  onCopy: () => void;
  onEdit: () => void;
  onDelete: () => void;
  onReaction: () => void;
  onBlock: () => void;
  onSave: () => void;
  onReport: (msgId: string) => void;
  hasThread: boolean;
  onOpenThread?: () => void;
  triggerRef: React.RefObject<HTMLElement | null>;
  isOpen: boolean;
  onClose: () => void;
}

export const MessageHoverActions: React.FC<MessageHoverActionsProps> = ({
  msg,
  isMine,
  onReply,
  onForward,
  onPin,
  onCopy,
  onEdit,
  onDelete,
  onReaction,
  onBlock,
  onSave,
  onReport,
  hasThread,
  onOpenThread,
  triggerRef,
  isOpen,
  onClose,
}) => {
  const { t } = useLanguage();
  const menuRef = useRef<HTMLDivElement>(null);
  const [position, setPosition] = useState<{ top: number; left: number } | null>(null);

  useEffect(() => {
    if (!isOpen || !triggerRef.current) return;

    const updatePosition = () => {
      const triggerRect = triggerRef.current!.getBoundingClientRect();
      const menuRect = menuRef.current?.getBoundingClientRect();
      const menuWidth = menuRect?.width ?? 280;
      const viewportWidth = window.innerWidth;
      const _viewportHeight = window.innerHeight;

      const offset = 14;
      const triggerTop = triggerRect.top;
      const triggerLeft = isMine ? triggerRect.left : triggerRect.right;
      const triggerRight = isMine ? triggerRect.left + triggerRect.width : triggerRect.right;

      const left = isMine
        ? Math.max(8, triggerLeft - menuWidth - offset)
        : Math.min(viewportWidth - menuWidth - 8, triggerRight + offset);

      const menuHeight = menuRect?.height || 0;
      const openUpwards = triggerTop - menuHeight - 6 < 8;
      const top = openUpwards ? triggerRect.bottom + 6 : triggerRect.top - menuHeight - 6;

      setPosition({ top: Math.max(8, top), left });
    };

    updatePosition();
    const frame = requestAnimationFrame(updatePosition);
    window.addEventListener('resize', updatePosition);
    window.addEventListener('scroll', updatePosition, true);

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('resize', updatePosition);
      window.removeEventListener('scroll', updatePosition, true);
    };
  }, [isOpen, triggerRef, isMine]);

  useEffect(() => {
    if (!isOpen) return;

    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Node;
      if (menuRef.current?.contains(target)) return;
      if (triggerRef.current?.contains(target)) return;
      onClose();
    };

    document.addEventListener('pointerdown', onPointerDown, true);
    return () => document.removeEventListener('pointerdown', onPointerDown, true);
  }, [isOpen, onClose]);

  if (!isOpen || !position) return null;

  const items = [
    ...(msg.text
      ? [
          {
            key: 'copy',
            label: t('chat.messageActions.copy'),
            icon: <Copy className="w-4 h-4" />,
            shortcut: 'mod+c',
            onSelect: onCopy,
          },
        ]
      : []),
    ...(isMine && msg.text
      ? [
          {
            key: 'edit',
            label: t('chat.messageActions.edit'),
            icon: <Pencil className="w-4 h-4" />,
            onSelect: onEdit,
          },
        ]
      : []),
    ...(hasThread
      ? [
          {
            key: 'thread',
            label: t('chat.messageActions.thread'),
            icon: <Reply className="w-4 h-4" />,
            onSelect: () => {
              onClose();
              onOpenThread?.();
            },
          },
        ]
      : []),
    ...([
      {
        key: msg.isSaved ? 'unsave' : 'save',
        label: msg.isSaved ? t('chat.messageActions.unsave') : t('chat.messageActions.save'),
        icon: <Flag className="w-4 h-4" />,
        separatorBefore: true,
        active: msg.isSaved,
        onSelect: () => {
          onClose();
          onSave();
        },
      },
    ]),
    ...(isMine
      ? [
          {
            key: 'delete',
            label: t('chat.messageActions.delete'),
            icon: <TrashX className="w-4 h-4" />,
            danger: true,
            separatorBefore: true,
            onSelect: onDelete,
          },
        ]
      : [
          {
            key: 'block',
            label: t('chat.messageActions.block'),
            icon: <Flag className="w-4 h-4" />,
            danger: true,
            separatorBefore: true,
            onSelect: onBlock,
          },
          {
            key: 'report',
            label: t('chat.messageActions.report'),
            icon: <ShieldExclamation className="w-4 h-4" />,
            danger: true,
            onSelect: () => {
              onClose();
              onReport(msg.id);
            },
          },
        ]),
  ];

  return createPortal(
    <div
      ref={menuRef}
      role="menu"
      aria-label={t('chat.messageActions.title')}
      className="fixed z-[80] max-h-[calc(100dvh-1rem)] overflow-y-auto bg-[var(--nova-surface)]/96 border border-[var(--nova-border-color)]/80 backdrop-blur-[12px] rounded-2xl px-2 py-1.5 shadow-2xl shadow-black/85 select-none animate-in fade-in-10 zoom-in-95 duration-200"
      style={{ top: position.top, left: position.left }}
    >
      <div className="flex items-center gap-0.5">
        <NovaTooltip label={t('a11y.addReaction')}>
          <NovaIconButton
            label={t('a11y.addReaction')}
            icon={<Heart className="fill-rose-400/60 w-4.5 h-4.5" />}
            size={32}
            className="text-rose-400 hover:bg-rose-500/20"
            onClick={(e) => {
              e.stopPropagation();
              onReaction();
            }}
          />
        </NovaTooltip>
        <NovaTooltip label={t('a11y.replyToMessage')}>
          <NovaIconButton
            label={t('a11y.replyToMessage')}
            icon={<Reply className="w-4.5 h-4.5" />}
            size={32}
            className="text-[var(--nova-accent-color,#ff4e18)] hover:bg-[var(--nova-accent-color,#ff4e18)]/15"
            onClick={(e) => {
              e.stopPropagation();
              onReply();
            }}
          />
        </NovaTooltip>
        <NovaTooltip label={t('a11y.forwardMessage')}>
          <NovaIconButton
            label={t('a11y.forwardMessage')}
            icon={<Forward className="w-4.5 h-4.5" />}
            size={32}
            className="text-[var(--nova-accent-color,#ff4e18)] hover:bg-[var(--nova-accent-color,#ff4e18)]/15"
            onClick={(e) => {
              e.stopPropagation();
              onForward();
            }}
          />
        </NovaTooltip>
        <NovaTooltip label={msg.isPinned ? t('chat.messageActions.unpin') : t('chat.messageActions.pin')}>
          <NovaIconButton
            label={msg.isPinned ? t('chat.messageActions.unpin') : t('chat.messageActions.pin')}
            icon={<Pin className="w-4.5 h-4.5" />}
            size={32}
            active={msg.isPinned}
            className={`text-[var(--nova-accent-color,#ff4e18)] ${msg.isPinned ? 'bg-[var(--nova-accent-color,#ff4e18)]/15' : ''}`}
            onClick={(e) => {
              e.stopPropagation();
              onPin();
            }}
          />
        </NovaTooltip>
        <NovaTooltip label={msg.isSaved ? t('chat.messageActions.unsave') : t('chat.messageActions.save')}>
          <NovaIconButton
            label={msg.isSaved ? t('chat.messageActions.unsave') : t('chat.messageActions.save')}
            icon={<Flag className={`w-4.5 h-4.5 ${msg.isSaved ? 'text-[var(--nova-accent-color)]' : ''}`} />}
            size={32}
            active={msg.isSaved}
            className={msg.isSaved ? 'text-[var(--nova-accent-color)] hover:bg-[var(--nova-accent-color)]/15' : ''}
            onClick={(e) => {
              e.stopPropagation();
              onSave();
            }}
          />
        </NovaTooltip>
      </div>
      <div className="mt-1.5 flex flex-col">
        {items.map((item) => (
          <React.Fragment key={item.key}>
            {item.separatorBefore && (
              <div className="h-[1px] bg-[var(--nova-border-subtle)] mx-1 my-1" role="separator" />
            )}
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                onClose();
                item.onSelect();
              }}
              className={`w-full flex items-center gap-2 px-2.5 py-1.5 rounded-xl text-left text-[12.5px] font-medium transition-all cursor-pointer ${
                item.danger
                  ? 'text-red-400 hover:bg-red-500/10 hover:text-red-400'
                  : 'text-[var(--nova-text-primary)] hover:bg-[var(--nova-overlay-medium)]'
              }`}
            >
              <span className="w-4 h-4 flex items-center justify-center shrink-0">{item.icon}</span>
              <span className="flex-1 truncate">{item.label}</span>
            </button>
          </React.Fragment>
        ))}
      </div>
    </div>,
    document.body,
  );
};



















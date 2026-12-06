import React from 'react';
import { IconPin as Pin, IconArchive as Archive, IconVolumeOff as VolumeX, IconLock as Lock, IconLockOpen as Unlock, IconTrash as Trash } from '@tabler/icons-react';
import { NovaContextMenu } from '../../../lib/ui/NovaContextMenu';
import type { TFunction } from 'i18next';

interface ChatContextMenuProps {
  isOpen: boolean;
  onClose: () => void;
  position: { x: number; y: number } | null;
  chat: {
    id: string;
    name: string;
    isChannel?: boolean;
    type?: string;
  } | null;
  isPinned: boolean;
  isArchived: boolean;
  isHidden: boolean;
  isMuted: boolean;
  onPinToggle: (chatId: string) => void;
  onArchiveToggle: (chatId: string) => void;
  onMuteToggle: (chatId: string) => void;
  onHideToggle: (chatId: string) => void;
  onDelete: (chatId: string) => void;
  t: TFunction<'translation', undefined>;
}

export const ChatContextMenu: React.FC<ChatContextMenuProps> = ({
  isOpen,
  onClose,
  position,
  chat,
  isPinned,
  isArchived,
  isHidden,
  isMuted,
  onPinToggle,
  onArchiveToggle,
  onMuteToggle,
  onHideToggle,
  onDelete,
  t,
}) => {
  if (!isOpen || !chat || !position) return null;

  const items = [
    {
      key: "pin",
      label: isPinned ? t("common.unpin") : t("common.pin"),
      icon: <Pin className="w-5 h-5" />,
      onClick: () => {
        onPinToggle(chat.id);
        onClose();
      },
    },
    {
      key: "archive",
      label: isArchived ? t("actions.unarchive") : t("actions.archive"),
      icon: <Archive className="w-5 h-5" />,
      onClick: () => {
        onArchiveToggle(chat.id);
        onClose();
      },
    },
    {
      key: "mute",
      label: t("common.mute"),
      icon: <VolumeX className="w-5 h-5" />,
      onClick: () => {
        onMuteToggle(chat.id);
        onClose();
      },
    },
    {
      key: "hide",
      label: isHidden
        ? t("chats.unhideChat", { defaultValue: "Unhide chat" })
        : t("chats.hideChat", { defaultValue: "Hide chat" }),
      icon: isHidden ? <Unlock className="w-5 h-5" /> : <Lock className="w-5 h-5" />,
      onClick: () => {
        onHideToggle(chat.id);
        onClose();
      },
    },
    {
      key: "delete",
      label: t("common.delete"),
      icon: <Trash className="w-5 h-5" />,
      onClick: () => {
        onDelete(chat.id);
        onClose();
      },
      destructive: true,
    },
  ];

  return (
    <NovaContextMenu
      isOpen={true}
      onClose={onClose}
      items={items}
      position={position}
    />
  );
};
import React from 'react';
import { Typography } from '../../../lib/ui';
import type { TFunction } from 'i18next';

const REACTION_EMOJIS = ['❤️', '🔥', '😂', '😮', '👏', '🎉'];

interface ReactionsPanelProps {
  isOpen: boolean;
  onClose: () => void;
  onReactionClick: (emoji: string) => void;
  t: (key: string) => string;
}

export const ReactionsPanel: React.FC<ReactionsPanelProps> = ({
  isOpen,
  onClose,
  onReactionClick,
  t,
}) => {
  if (!isOpen) return null;

  return (
    <div className="bg-[var(--nova-canvas)]/90 border border-[var(--nova-border-color)] backdrop-blur-xl rounded-2xl px-4 py-3 flex items-center gap-2 shadow-2xl shadow-black/80 animate-in slide-in-from-bottom-4 duration-200">
      {['❤️', '🔥', '😂', '😮', '👏', '🎉'].map((emoji) => (
        <button
          key={emoji}
          onClick={(e) => {
            e.stopPropagation();
            onReactionClick(emoji);
          }}
          className="w-11 h-11 rounded-full bg-[var(--nova-overlay-medium)] hover:bg-[var(--nova-overlay-strong)] text-2xl flex items-center justify-center transition active:scale-110"
          title={emoji}
        >
          {emoji}
        </button>
      ))}
    </div>
  );
};

export default ReactionsPanel;
import { useState, useRef, useCallback } from 'react';
import { haptics } from '../../../lib/ui/haptics';

const REACTION_EMOJIS = ['❤️', '🔥', '😂', '😮', '👏', '🎉'];

interface UseReactionsProps {
  isVoiceCall: boolean;
}

export function useReactions({ isVoiceCall }: UseReactionsProps) {
  const [reactions, setReactions] = useState<{ emoji: string; x: number; y: number; id: number }[]>([]);
  const [showReactionsPanel, setShowReactionsPanel] = useState(false);
  const reactionIdRef = useRef(0);

  const addReaction = useCallback((emoji: string, x: number, y: number) => {
    const id = ++reactionIdRef.current;
    setReactions((prev) => [...prev, { emoji, x, y, id }]);
    haptics.medium();

    // Auto-remove after animation
    setTimeout(() => {
      setReactions((prev) => prev.filter((r) => r.id !== id));
    }, 2000);
  }, []);

  const handleDoubleClick = useCallback((e: React.MouseEvent | React.TouchEvent) => {
    if (isVoiceCall) return;
    const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
    const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY;
    addReaction('❤️', clientX, clientY);
  }, [addReaction, isVoiceCall]);

  const handleReactionClick = useCallback((emoji: string) => {
    // For panel click, show at center
    addReaction(emoji, window.innerWidth / 2, window.innerHeight / 2);
  }, [addReaction]);

  const toggleReactionsPanel = useCallback(() => {
    setShowReactionsPanel((prev) => !prev);
  }, []);

  return {
    reactions,
    showReactionsPanel,
    setShowReactionsPanel,
    REACTION_EMOJIS,
    addReaction,
    handleDoubleClick,
    handleReactionClick,
    toggleReactionsPanel,
  };
}
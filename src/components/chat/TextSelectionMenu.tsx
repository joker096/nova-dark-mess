import { Copy, Languages } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { useLanguage } from '../../context/LanguageContext';

interface TextSelectionMenuProps {
  position: { x: number; y: number };
  onClose: () => void;
  onCopy: () => void;
  onTranslate: () => void;
}

/** Small, accessible action menu for a selected fragment inside a message. */
export function TextSelectionMenu({
  position,
  onClose,
  onCopy,
  onTranslate,
}: TextSelectionMenuProps) {
  const { t } = useLanguage();
  const prefersReducedMotion = useReducedMotion();
  const transition = prefersReducedMotion ? { duration: 0 } : { duration: 0.14, ease: 'easeOut' as const };

  return (
    <motion.div
      key="text-selection-overlay"
      initial={prefersReducedMotion ? false : { opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={prefersReducedMotion ? undefined : { opacity: 0 }}
      transition={transition}
      data-testid="text-selection-overlay"
      data-reduced-motion={prefersReducedMotion ? "true" : "false"}
      className="fixed inset-0 z-[80]"
      onClick={onClose}
    >
      <motion.div
        role="group"
        aria-label={t('chat.chatActions')}
        data-testid="text-selection-menu"
        initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.97, y: 3 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={prefersReducedMotion ? undefined : { opacity: 0, scale: 0.985, y: 2 }}
        transition={transition}
        onClick={(event) => event.stopPropagation()}
        className="fixed z-[85] bg-[var(--nova-surface-raised)] border border-[var(--nova-border-subtle)] rounded-xl p-2 shadow-[var(--shadow-2)] backdrop-blur-sm"
        style={{
          top: position.y - 60,
          left: position.x,
          transform: 'translateX(-50%)',
        }}
      >
        <button
          type="button"
          onClick={onCopy}
          className="w-full flex items-center gap-2 px-3 py-2 text-sm text-[var(--nova-text-primary)] hover:bg-[var(--nova-overlay-medium)] rounded-lg cursor-pointer"
          title={t('common.copy')}
        >
          <Copy className="w-4 h-4" />
          <span>{t('common.copy')}</span>
        </button>
        <button
          type="button"
          onClick={onTranslate}
          className="w-full flex items-center gap-2 px-3 py-2 text-sm text-[var(--nova-text-primary)] hover:bg-[var(--nova-overlay-medium)] rounded-lg cursor-pointer"
          title={t('chat.translate')}
        >
          <Languages className="w-4 h-4" />
          <span>{t('chat.translate')}</span>
        </button>
      </motion.div>
    </motion.div>
  );
}

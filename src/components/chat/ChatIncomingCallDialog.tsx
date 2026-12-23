import React from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Phone, Video } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { useFocusTrap } from '../../lib/ui/useFocusTrap';

interface IncomingCallInfo {
  callId: string;
  mode: 'voice' | 'video';
  from: string;
}

interface ChatIncomingCallDialogProps {
  incomingCall: IncomingCallInfo | null;
  profileName: string;
  onAccept: () => void;
  onDecline: () => void;
}

export const ChatIncomingCallDialog: React.FC<ChatIncomingCallDialogProps> = ({
  incomingCall,
  profileName,
  onAccept,
  onDecline,
}) => {
  const { t } = useLanguage();
  const isOpen = Boolean(incomingCall);
  const dialogRef = useFocusTrap<HTMLDivElement>(isOpen, onDecline);
  const prefersReducedMotion = useReducedMotion();
  const transition = prefersReducedMotion
    ? { duration: 0 }
    : { duration: 0.16, ease: 'easeOut' as const };

  return (
    <AnimatePresence initial={false}>
      {incomingCall && (
        <motion.div
          key={`incoming-call-overlay-${incomingCall.callId}`}
          initial={prefersReducedMotion ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={prefersReducedMotion ? undefined : { opacity: 0 }}
          transition={transition}
          data-reduced-motion={prefersReducedMotion ? 'true' : 'false'}
          data-testid="chat-incoming-call-overlay"
          className="fixed inset-0 z-[80] flex items-center justify-center bg-black/70 backdrop-blur-sm p-6"
        >
          <motion.div
            ref={dialogRef}
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="chat-incoming-call-title"
            data-testid="chat-incoming-call-dialog"
            tabIndex={-1}
            initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.985 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={prefersReducedMotion ? undefined : { opacity: 0, scale: 0.99 }}
            transition={transition}
            className="w-full max-w-sm rounded-3xl border border-[var(--nova-border-subtle)] bg-[var(--nova-surface)] p-6 text-center shadow-2xl"
          >
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-[var(--nova-accent-color,#881337)]/15 text-[var(--nova-accent-color,#881337)]">
              {incomingCall.mode === 'video' ? <Video className="h-7 w-7" /> : <Phone className="h-7 w-7" />}
            </div>
            <p className="text-xs uppercase tracking-widest text-[var(--nova-text-muted)]">
              {t('videoCall.incomingCall')}
            </p>
            <h3 id="chat-incoming-call-title" className="mt-1 text-lg font-semibold text-[var(--nova-text-primary)]">{profileName}</h3>
            <p className="mt-1 text-xs text-[var(--nova-text-muted)]">
              {t(incomingCall.mode === 'video' ? 'chat.videoCall' : 'chat.voiceCall')}
            </p>
            <div className="mt-6 flex gap-3">
              <button
                type="button"
                onClick={onDecline}
                className="min-h-11 flex-1 rounded-xl border border-[var(--nova-border-subtle)] bg-[var(--nova-overlay-weak)] py-2.5 text-sm font-medium text-[var(--nova-text-secondary)] transition motion-reduce:transition-none hover:bg-[var(--nova-overlay-medium)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--nova-accent-color,#881337)]"
              >
                {t('videoCall.decline')}
              </button>
              <button
                type="button"
                onClick={onAccept}
                className="min-h-11 flex-1 rounded-xl bg-emerald-500 py-2.5 text-sm font-semibold text-[var(--nova-on-accent)] transition motion-reduce:transition-none hover:bg-emerald-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
              >
                {t('videoCall.accept')}
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

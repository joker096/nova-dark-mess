import React from 'react';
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
  const dialogRef = useFocusTrap<HTMLDivElement>(Boolean(incomingCall), onDecline);

  if (!incomingCall) return null;

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/70 backdrop-blur-sm p-6">
      <div
        ref={dialogRef}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="chat-incoming-call-title"
        tabIndex={-1}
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
            className="flex-1 rounded-xl border border-[var(--nova-border-subtle)] bg-[var(--nova-overlay-weak)] py-2.5 text-sm font-medium text-[var(--nova-text-secondary)] transition hover:bg-[var(--nova-overlay-medium)]"
          >
            {t('videoCall.decline')}
          </button>
          <button
            type="button"
            onClick={onAccept}
            className="flex-1 rounded-xl bg-emerald-500 py-2.5 text-sm font-semibold text-[var(--nova-on-accent)] transition hover:bg-emerald-400"
          >
            {t('videoCall.accept')}
          </button>
        </div>
      </div>
    </div>
  );
};

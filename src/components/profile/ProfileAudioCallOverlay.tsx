import React from 'react';
import { Phone } from 'lucide-react';
import { LazyMedia } from '../LazyMedia';
import { useFocusTrap } from '../../lib/ui/useFocusTrap';

interface ProfileAudioCallOverlayProps {
  isOpen: boolean;
  contactName: string;
  avatar: string;
  closeLabel: string;
  onEndCall: () => void;
}

/** Presentation-only audio call overlay used from a contact profile. */
export const ProfileAudioCallOverlay: React.FC<ProfileAudioCallOverlayProps> = ({
  isOpen,
  contactName,
  avatar,
  closeLabel,
  onEndCall,
}) => {
  const dialogRef = useFocusTrap<HTMLDivElement>(isOpen);

  if (!isOpen) return null;

  return (
    <div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-labelledby="profile-audio-call-title"
      tabIndex={-1}
      className="fixed inset-0 z-50 bg-[var(--nova-canvas)]/95 backdrop-blur-xl flex flex-col items-center justify-between py-16 px-6 animate-in fade-in"
    >
      <div className="flex flex-col items-center space-y-3 mt-8">
        <div className="w-28 h-28 rounded-full overflow-hidden border-2 border-[var(--nova-accent-color)] shadow-2xl p-1 animate-pulse">
          <LazyMedia src={avatar} alt="" className="w-full h-full rounded-full object-cover" eager />
        </div>
        <h2 id="profile-audio-call-title" className="text-2xl font-bold text-[var(--nova-text-primary)] tracking-tight">{contactName}</h2>
        <p className="text-sm text-[var(--nova-accent-color)] font-medium">Calling...</p>
      </div>

      <div className="flex items-center gap-6 mb-8">
        <button
          type="button"
          onClick={onEndCall}
          className="w-16 h-16 rounded-full bg-red-600 hover:bg-red-700 text-[var(--nova-text-primary)] flex items-center justify-center shadow-xl shadow-red-900/40 active:scale-95 transition cursor-pointer"
          title={closeLabel}
          aria-label={closeLabel}
        >
          <Phone className="w-6 h-6 rotate-[135deg]" />
        </button>
      </div>
    </div>
  );
};

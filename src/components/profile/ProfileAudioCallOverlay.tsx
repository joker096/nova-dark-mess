import React, { useState } from 'react';
import { useReducedMotion } from 'motion/react';
import { Mic, MicOff, Phone, Volume2, VolumeX } from 'lucide-react';
import { LazyMedia } from '../LazyMedia';
import { useFocusTrap } from '../../lib/ui/useFocusTrap';
import i18n from '../../i18n';

interface ProfileAudioCallOverlayProps {
  isOpen: boolean;
  contactName: string;
  avatar: string;
  closeLabel: string;
  onEndCall: () => void;
}

/**
 * Full-screen audio call overlay from the Messenger UI Kit: blurred contact
 * photo behind a centred avatar, name, status and three round controls
 * (speaker, end call, microphone).
 */
export const ProfileAudioCallOverlay: React.FC<ProfileAudioCallOverlayProps> = ({
  isOpen,
  contactName,
  avatar,
  closeLabel,
  onEndCall,
}) => {
  const t = i18n.t.bind(i18n);
  const reduceMotion = useReducedMotion();
  const dialogRef = useFocusTrap<HTMLDivElement>(isOpen);
  const [speakerOn, setSpeakerOn] = useState(true);
  const [micOn, setMicOn] = useState(true);

  if (!isOpen) return null;

  return (
    <div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-labelledby="profile-audio-call-title"
      tabIndex={-1}
      className={`nova-call-overlay fixed inset-0 z-50 flex flex-col items-center justify-between overflow-hidden px-6 py-14 ${reduceMotion ? '' : 'animate-in fade-in'}`}
    >
      {/* Blurred contact photo as the backdrop, as in the kit. */}
      {avatar && (
        <img
          src={avatar}
          alt=""
          aria-hidden="true"
          className="nova-call-backdrop pointer-events-none absolute inset-0 h-full w-full scale-110 object-cover blur-2xl"
        />
      )}
      <div className="nova-call-scrim pointer-events-none absolute inset-0" />

      <div className="relative z-10 mt-6 flex flex-col items-center gap-3">
        <div className="h-36 w-36 overflow-hidden rounded-full border-2 border-[#f4a135] shadow-2xl">
          {avatar ? (
            <LazyMedia src={avatar} alt="" className="h-full w-full rounded-full object-cover" eager />
          ) : (
            <div className="flex h-full w-full items-center justify-center rounded-full bg-[var(--nova-surface-high)] text-3xl font-bold text-[var(--text-primary)]">
              {contactName.slice(0, 1).toUpperCase()}
            </div>
          )}
        </div>
        <h2 id="profile-audio-call-title" className="nova-call-name text-2xl font-bold tracking-tight">
          {contactName}
        </h2>
        <p className="nova-call-status text-sm font-medium">
          {t('calls.calling', { defaultValue: 'Calling...' })}
        </p>
      </div>

      <div className="relative z-10 mb-6 flex items-center justify-center gap-7">
        <button
          type="button"
          onClick={() => setSpeakerOn((prev) => !prev)}
          aria-pressed={speakerOn}
          aria-label={t('calls.speaker', { defaultValue: 'Speaker' })}
          title={t('calls.speaker', { defaultValue: 'Speaker' })}
          className={`nova-call-control flex h-14 w-14 items-center justify-center rounded-full cursor-pointer ${reduceMotion ? '' : 'transition active:scale-95'} ${
            speakerOn ? 'is-on' : ''
          }`}
        >
          {speakerOn ? <Volume2 className="h-6 w-6" /> : <VolumeX className="h-6 w-6" />}
        </button>

        <button
          type="button"
          onClick={onEndCall}
          className={`nova-call-end flex h-16 w-16 items-center justify-center rounded-full text-white shadow-xl cursor-pointer ${reduceMotion ? '' : 'transition active:scale-95'}`}
          title={closeLabel}
          aria-label={closeLabel}
        >
          <Phone className="h-6 w-6 rotate-[135deg]" />
        </button>

        <button
          type="button"
          onClick={() => setMicOn((prev) => !prev)}
          aria-pressed={micOn}
          aria-label={t(micOn ? 'calls.mute' : 'calls.unmute', {
            defaultValue: micOn ? 'Mute microphone' : 'Unmute microphone',
          })}
          title={t(micOn ? 'calls.mute' : 'calls.unmute', {
            defaultValue: micOn ? 'Mute microphone' : 'Unmute microphone',
          })}
          className={`nova-call-control flex h-14 w-14 items-center justify-center rounded-full cursor-pointer ${reduceMotion ? '' : 'transition active:scale-95'} ${
            micOn ? 'is-on' : ''
          }`}
        >
          {micOn ? <Mic className="h-6 w-6" /> : <MicOff className="h-6 w-6" />}
        </button>
      </div>
    </div>
  );
};

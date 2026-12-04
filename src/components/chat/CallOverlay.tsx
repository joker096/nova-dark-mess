import React from 'react';
import { IconPhone as Phone, IconVideo as Video, IconVideoOff as VideoOff, IconMicrophone as Mic, IconMicrophoneOff as MicOff } from '@tabler/icons-react';
import { useLanguage } from '../../context/LanguageContext';
import { Typography } from '../../lib/ui';
import { COMPOSER_BUTTON } from '../../lib/ui/composerSizes';
import { TOUCH_TARGET } from '../../lib/ui/designTokens';

interface CallOverlayProps {
  isOpen: boolean;
  onClose: () => void;
  isVideo: boolean;
  isMuted: boolean;
  isCameraOn: boolean;
  onToggleMute: () => void;
  onToggleCamera: () => void;
  onEndCall: () => void;
  contactName: string;
  duration: string;
  remoteStream?: MediaStream;
  localStream?: MediaStream;
}

export const CallOverlay: React.FC<CallOverlayProps> = ({
  isOpen,
  onClose: _onClose,
  isVideo,
  isMuted,
  isCameraOn,
  onToggleMute,
  onToggleCamera,
  onEndCall,
  contactName,
  duration,
  remoteStream,
  localStream,
}) => {
  const { t } = useLanguage();

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black flex flex-col">
      {/* Remote video */}
      <div className="flex-1 relative bg-black">
        {remoteStream ? (
          <video
            ref={(el) => { if (el) el.srcObject = remoteStream; }}
            autoPlay
            playsInline
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center bg-black text-center">
            <div className="text-center">
              <Typography.Title size="lg" as="h2" className="text-[var(--nova-text-primary)]">{contactName}</Typography.Title>
              <p className="text-[var(--nova-text-muted)] mt-2">{t('chat.connecting')}</p>
            </div>
          </div>
        )}
      </div>

      {/* Local video preview */}
      {localStream && (
        <div className="absolute top-4 right-4 w-32 h-32 md:w-48 md:h-48 rounded-2xl overflow-hidden border border-[var(--nova-border-color)] shadow-2xl shadow-black/80">
          <video
            ref={(el) => { if (el) el.srcObject = localStream; }}
            autoPlay
            playsInline
            muted
            className="w-full h-full object-cover"
          />
        </div>
      )}

      {/* Call duration */}
      <div className="absolute top-4 left-1/2 -translate-x-1/2 z-20 text-[var(--nova-text-primary)] text-lg font-mono drop-shadow-md">
        {duration}
      </div>

      {/* Controls */}
      <div className="flex items-center justify-center gap-3 p-4 pb-6 bg-gradient-to-t from-black/90 to-transparent">
        <button
          onClick={onToggleMute}
          className={`${TOUCH_TARGET.base} rounded-full flex items-center justify-center transition-all cursor-pointer active:scale-90 ${
            isMuted
              ? 'bg-red-500/20 border border-red-500/50 text-red-400 hover:bg-red-500/35'
              : 'bg-[var(--nova-overlay-medium)] hover:bg-[var(--nova-overlay-strong)] text-[var(--nova-text-primary)]'
          }`}
          aria-label={isMuted ? t('chat.unmute') : t('chat.mute')}
        >
          {isMuted ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
        </button>

        <button
          onClick={onEndCall}
          className="${TOUCH_TARGET.base} rounded-full bg-gradient-to-tr from-red-600 to-rose-500 hover:from-red-500 hover:to-rose-400 text-[var(--nova-text-primary)] flex items-center justify-center shadow-xl shadow-red-600/40 active:scale-90 transition-all cursor-pointer"
          aria-label={t('chat.endCall')}
        >
          <Phone className="w-5 h-5 stroke-[2.4]" />
        </button>

        {isVideo && (
          <button
            onClick={onToggleCamera}
            className={`${TOUCH_TARGET.base} rounded-full flex items-center justify-center transition-all cursor-pointer active:scale-90 ${
              !isCameraOn
                ? 'bg-red-500/20 border border-red-500/50 text-red-400 hover:bg-red-500/35'
                : 'bg-[var(--nova-overlay-medium)] hover:bg-[var(--nova-overlay-strong)] text-[var(--nova-text-primary)]'
            }`}
            aria-label={isCameraOn ? t('chat.cameraOff') : t('chat.cameraOn')}
          >
            {!isCameraOn ? <VideoOff className="w-5 h-5" /> : <Video className="w-5 h-5" />}
          </button>
        )}
      </div>
    </div>
  );
};

export default CallOverlay;










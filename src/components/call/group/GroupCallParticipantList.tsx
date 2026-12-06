import React from 'react';
import { IconUserX as UserX, IconShieldCheck as ShieldCheck, IconDeviceDesktop as Monitor, IconMicrophoneOff as MicOff, IconVideoOff as VideoOff, IconBan as Ban, IconMicrophoneOff as MicOffIcon } from '@tabler/icons-react';
import { LazyMedia } from '@/components/LazyMedia';
import { Typography } from '../../../lib/ui';
import { COMPOSER_BUTTON } from '../../../lib/ui/composerSizes';
import type { TFunction } from 'i18next';

interface GroupCallParticipantListProps {
  participants: Map<string, any>;
  showParticipantList: boolean;
  setShowParticipantList: (value: boolean) => void;
  isHost: boolean;
  onParticipantClick: (fp: string) => void;
  callManager: any;
  t: (key: string) => string;
}

export const GroupCallParticipantList: React.FC<GroupCallParticipantListProps> = ({
  participants,
  showParticipantList,
  setShowParticipantList,
  isHost,
  onParticipantClick,
  callManager,
  t,
}) => {
  if (!showParticipantList) return null;

  return (
    <div className="fixed inset-y-0 right-0 z-40 w-72 max-w-[90vw] bg-[var(--nova-surface)] border-l border-[var(--nova-border-color)] shadow-lg shadow-black/40 animate-in slide-in-from-right-4 duration-300 flex flex-col">
      <div className="p-4 border-b border-white/10 flex items-center justify-between">
        <Typography.Title size="sm" as="h3" className="text-white">
          Participants ({participants.size})
        </Typography.Title>
        <button
          onClick={(e) => {
            e.stopPropagation();
            setShowParticipantList(false);
          }}
          aria-label="Close participants"
          className={`${COMPOSER_BUTTON.base} rounded-full bg-[var(--nova-overlay-weak)] hover:bg-[var(--nova-overlay-medium)] text-[var(--nova-text-primary)]/70 hover:text-[var(--nova-text-primary)] flex items-center justify-center transition`}
        >
          <UserX className="w-4 h-4" />
        </button>
      </div>
      <div className="flex-1 overflow-y-auto p-3 space-y-2">
        {Array.from(participants.entries()).map(([fp, p]) => (
          <div
            key={fp}
            className="flex items-center gap-3 p-2 rounded-xl hover:bg-white/5 transition cursor-pointer"
            onClick={() => { onParticipantClick(fp); setShowParticipantList(false); }}
          >
            <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-full overflow-hidden bg-[#1a1b24] border border-white/10 flex-shrink-0 relative">
              {p.avatar ? (
                <LazyMedia src={p.avatar} alt={p.name} className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full flex items-center justify-center bg-[var(--nova-accent-color)] text-white font-bold text-sm">
                  {p.name.slice(0, 2).toUpperCase()}
                </div>
              )}
              {p.isLocal && (
                <span className="absolute bottom-0 right-0 w-4 h-4 bg-emerald-400 rounded-full border-2 border-[#12131c] flex items-center justify-center">
                  <span className="w-2.5 h-2.5 text-white">✓</span>
                </span>
              )}
              {p.isScreenSharing && (
                <span className="absolute top-0 right-0 w-4 h-4 bg-amber-500 rounded-full border-2 border-[#12131c] flex items-center justify-center">
                  <Monitor className="w-2.5 h-2.5 text-black" />
                </span>
              )}
            </div>
            <div className="flex-1 min-w-0">
              <p className="font-medium text-white truncate flex items-center gap-1.5">
                {p.name}
                {p.isLocal && (
                  <span className="nova-caption text-emerald-400 bg-emerald-400/20 px-1.5 py-0.5 rounded">
                    You
                  </span>
                )}
              </p>
              <p className="nova-caption text-white/50 flex items-center gap-1">
                {p.isMuted && <MicOff className="w-3 h-3 text-amber-400" />}
                {p.isCameraOff && !p.isScreenSharing && <VideoOff className="w-3 h-3 text-white/50" />}
                {p.connectionStatus !== 'connected' && <span className="text-red-400">{p.connectionStatus}</span>}
                {p.isScreenSharing && (
                  <span className="text-amber-400 flex items-center gap-1">
                    <Monitor className="w-3 h-3" />
                    Sharing Screen
                  </span>
                )}
              </p>
            </div>
            <div className="flex items-center gap-1">
              {isHost && !p.isLocal && (
                <>
                  <button
                    onClick={(e) => { e.stopPropagation(); callManager?.muteParticipant(p.fingerprint); }}
                    className="w-6 h-6 rounded-full bg-red-500/90 text-white flex items-center justify-center"
                    title="Mute participant"
                    aria-label="Mute participant"
                  >
                    <MicOffIcon className="w-3 h-3" />
                  </button>
                  <button
                    onClick={(e) => { e.stopPropagation(); callManager?.kickParticipant(p.fingerprint); }}
                    className="w-6 h-6 rounded-full bg-red-600 text-white flex items-center justify-center"
                    title="Kick participant"
                    aria-label="Kick participant"
                  >
                    <Ban className="w-3 h-3" />
                  </button>
                </>
              )}
              <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default GroupCallParticipantList;
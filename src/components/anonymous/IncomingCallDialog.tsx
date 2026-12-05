import React from 'react';
import { useFocusTrap } from '../../lib/ui/useFocusTrap';
import type { TFunction } from 'i18next';

interface IncomingCallDialogProps {
  call: any;
  onDecline: () => void;
  onAccept: () => void;
  language: string;
  t: TFunction<'translation', undefined>;
}

export const IncomingCallDialog: React.FC<IncomingCallDialogProps> = ({
  call,
  onDecline,
  onAccept,
  language,
  t,
}) => {
  const dialogRef = useFocusTrap<HTMLDivElement>(true, () => {});

  if (!call || call.phase !== 'incoming') return null;

  return (
    <div
      ref={dialogRef}
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/80 p-4"
      role="dialog"
      aria-modal="true"
      aria-label={language === 'ru' ? 'Входящий звонок' : 'Incoming call'}
    >
      <div className="w-full max-w-sm rounded-2xl border border-white/10 bg-[#11131a] p-5 text-center">
        <p className="text-sm font-semibold text-white">{call.contactName}</p>
        <p className="mt-1 text-xs text-white/50">
          {call.mode === 'video'
            ? language === 'ru' ? 'Видеозвонок' : 'Video call'
            : language === 'ru' ? 'Аудиозвонок' : 'Voice call'}
        </p>
        <div className="mt-4 flex gap-2">
          <button
            type="button"
            onClick={onDecline}
            className="flex-1 rounded-xl border border-white/10 px-3 py-2 text-xs text-white/70 hover:bg-white/5"
          >
            {language === 'ru' ? 'Отклонить' : 'Decline'}
          </button>
          <button
            type="button"
            onClick={onAccept}
            className="flex-1 rounded-xl bg-emerald-500 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-400"
          >
            {language === 'ru' ? 'Принять' : 'Accept'}
          </button>
        </div>
      </div>
    </div>
  );
};
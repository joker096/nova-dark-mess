import React, { useState, useEffect } from 'react';
import { IconCopy as Copy, IconShare2 as Share2, IconLink as LinkIcon } from '@tabler/icons-react';
import { Typography } from '@/lib/ui';
import { LazyMedia } from '@/components/LazyMedia';
import QRCode from 'qrcode';
import type { TFunction } from 'i18next';

interface SetupSectionProps {
  usesLocalMode: boolean;
  isBusy: boolean;
  isConfigured: boolean;
  state: any;
  inviteLink: string;
  webInviteLink: string;
  inviteQr: string;
  qrError: string;
  createInvite: () => Promise<void>;
  shareInvite: () => Promise<void>;
  copyInvite: () => Promise<void>;
  copyWebInvite: () => Promise<void>;
  checkInbox: () => Promise<void>;
  onGenerateQr: (code: string) => Promise<void>;
  t: TFunction<'translation', undefined>;
}

export const SetupSection: React.FC<SetupSectionProps> = ({
  usesLocalMode,
  isBusy,
  isConfigured,
  state,
  inviteLink,
  webInviteLink,
  inviteQr,
  qrError,
  createInvite,
  shareInvite,
  copyInvite,
  copyWebInvite,
  checkInbox,
  onGenerateQr,
  t,
}) => {
  const [qrGenerating, setQrGenerating] = useState(false);

  useEffect(() => {
    if (inviteLink && !inviteQr && !qrGenerating) {
      setQrGenerating(true);
      QRCode.toDataURL(inviteLink, { width: 256, margin: 2 })
        .then((dataUrl) => {
          onGenerateQr(dataUrl);
        })
        .catch(() => {
          // qrError will be set by parent
        })
        .finally(() => {
          setQrGenerating(false);
        });
    }
  }, [inviteLink, inviteQr, qrGenerating, onGenerateQr]);

  if (usesLocalMode) {
    return (
      <div
        role="status"
        tabIndex={-1}
        className="rounded-xl border border-sky-400/25 bg-sky-400/10 p-3 focus:outline-none"
      >
        <h2 className="text-xs font-semibold text-sky-100">{t('anonymous.localModeTitle')}</h2>
        <Typography.Caption className="pt-1 leading-relaxed text-sky-100/80">
          {t('anonymous.localModeNote')}
        </Typography.Caption>
      </div>
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={() => void createInvite()}
        disabled={
          isBusy ||
          !isConfigured ||
          Boolean(state.pendingInbox && state.pendingInbox.expiresAt > Date.now())
        }
        className="w-full rounded-xl bg-[var(--nova-accent-color)] px-3 py-2.5 text-sm font-semibold text-white disabled:opacity-50"
      >
        {t('anonymous.createInvite')}
      </button>
      {inviteLink && (
        <div className="space-y-2 rounded-xl border border-white/10 bg-black/20 p-3">
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => void shareInvite()}
              className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-white/10 px-3 py-2 text-xs font-medium hover:bg-white/15"
            >
              {t('anonymous.shareInvite')}
            </button>
            <button
              type="button"
              onClick={() => void copyInvite()}
              className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-white/10 px-3 py-2 text-xs font-medium hover:bg-white/15"
            >
              <Copy className="h-4 w-4" />
              {t('anonymous.copyInvite')}
            </button>
            {webInviteLink && (
              <button
                type="button"
                onClick={() => void copyWebInvite()}
                className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-white/10 px-3 py-2 text-xs font-medium hover:bg-white/15"
              >
                <Copy className="h-4 w-4" />
                {t('anonymous.copyInviteWeb')}
              </button>
            )}
          </div>
          <div className="flex flex-col items-center gap-2 rounded-xl bg-white p-3">
            {inviteQr ? (
              <LazyMedia
                src={inviteQr}
                alt={t('anonymous.showQr')}
                eager
                className="h-48 w-48 max-w-full"
              />
            ) : (
              <p role={qrError ? 'alert' : 'status'} className="text-center text-xs text-red-600">
                {qrError ? t('anonymous.qrFailed') : t('anonymous.qrLoading')}
              </p>
            )}
            {qrError && <Typography.Caption className="text-center text-red-600">{qrError}</Typography.Caption>}
            <p className="text-center text-xs text-black/70">{t('anonymous.showQr')}</p>
          </div>
        </div>
      )}
      {state.pendingInbox && state.pendingInbox.expiresAt > Date.now() && (
        <p role="status" className="text-center text-xs text-amber-200/80">
          {t('anonymous.pending')}
        </p>
      )}
      {(state.pendingInbox || state.contacts.length > 0) && (
        <button
          type="button"
          onClick={() => void checkInbox()}
          disabled={isBusy}
          className="w-full rounded-xl border border-white/10 px-3 py-2 text-xs text-white/70 hover:bg-white/10 disabled:opacity-50"
        >
          {t('anonymous.refreshInbox')}
        </button>
      )}
    </>
  );
};
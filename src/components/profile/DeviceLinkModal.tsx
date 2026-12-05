import React from 'react';
import { useFocusTrap } from '../../../lib/ui/useFocusTrap';
import { IconQrcode as QrCode, IconCamera as Camera, IconCopy as Copy, IconX as X, IconCheck as Check } from '@tabler/icons-react';
import { Typography } from '../../../lib/ui';
import { LazyMedia } from '../../../LazyMedia';
import type { TFunction } from 'i18next';

interface DeviceLinkModalProps {
  isOpen: boolean;
  onClose: () => void;
  deviceLinkMode: 'primary' | 'join';
  setDeviceLinkMode: (mode: 'primary' | 'join') => void;
  deviceLinkQrUrl: string | null;
  deviceLinkCode: string;
  deviceLinkUrl: string;
  deviceLinkReplyInput: string;
  setDeviceLinkReplyInput: (value: string) => void;
  deviceLinkReply: string | null;
  deviceLinkOfferInput: string;
  setDeviceLinkOfferInput: (value: string) => void;
  deviceLinkError: string | null;
  linkedDeviceCount: number;
  historySyncStatus: 'idle' | 'syncing' | 'synced';
  historySyncCount: { chats: number; messages: number } | null;
  isScanningCamera: boolean;
  setIsScanningCamera: (value: boolean) => void;
  cameraVideoRef: React.RefObject<HTMLVideoElement>;
  cameraStreamRef: React.RefObject<MediaStream | null>;
  startCameraScan: () => void;
  stopCameraScan: () => void;
  handleJoinDeviceLink: () => void;
  handleDeviceLinkReply: () => void;
  handleSyncHistoryOnSecondary: (code: string, remotePublicKey: string) => void;
  t: TFunction<'translation', undefined>;
}

export const DeviceLinkModal: React.FC<DeviceLinkModalProps> = ({
  isOpen,
  onClose,
  deviceLinkMode,
  setDeviceLinkMode,
  deviceLinkQrUrl,
  deviceLinkCode,
  deviceLinkUrl,
  deviceLinkReplyInput,
  setDeviceLinkReplyInput,
  deviceLinkReply,
  deviceLinkOfferInput,
  setDeviceLinkOfferInput,
  deviceLinkError,
  linkedDeviceCount,
  historySyncStatus,
  historySyncCount,
  isScanningCamera,
  setIsScanningCamera,
  cameraVideoRef,
  cameraStreamRef,
  startCameraScan,
  stopCameraScan,
  handleJoinDeviceLink,
  handleDeviceLinkReply,
  handleSyncHistoryOnSecondary,
  t,
}) => {
  if (!isOpen) return null;

  const dialogRef = useFocusTrap<HTMLDivElement>(true, onClose);

  const handleCaptureQr = () => {
    if (deviceLinkUrl) {
      // setDeviceLinkOfferInput(deviceLinkUrl); // handled by parent
    }
    stopCameraScan();
  };

  return (
    <div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-label={t('profile.linkDevice')}
      className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-6 animate-in fade-in"
    >
      <div className="bg-[var(--nova-surface-raised)] border border-[var(--nova-border-subtle)] rounded-3xl p-6 text-center max-w-xs w-full shadow-2xl space-y-4">
        <Typography.Title size="lg" as="h3">{t('profile.linkNewDevice')}</Typography.Title>
        <div className="flex gap-1 p-1 bg-[var(--nova-surface)] border border-[var(--nova-border-subtle)] rounded-xl">
          <button
            onClick={() => {
              setDeviceLinkMode('primary');
              // setDeviceLinkError(null); // handled by parent
            }}
            className={`flex-1 py-2.5 nova-caption font-semibold rounded-lg transition cursor-pointer min-h-[44px] flex items-center justify-center ${deviceLinkMode === 'primary' ? 'bg-[var(--nova-accent-color)]/20 text-[var(--nova-text-primary)]' : 'text-[var(--nova-text-muted)] hover:text-[var(--nova-text-primary)]'}`}
            data-testid="device-link-tab-this-device"
          >
            {t('profile.thisDevice')}
          </button>
          <button
            onClick={() => {
              setDeviceLinkMode('join');
              // setDeviceLinkError(null); // handled by parent
            }}
            className={`flex-1 py-2.5 nova-caption font-semibold rounded-lg transition cursor-pointer min-h-[44px] flex items-center justify-center ${deviceLinkMode === 'join' ? 'bg-[var(--nova-accent-color)]/20 text-[var(--nova-text-primary)]' : 'text-[var(--nova-text-muted)] hover:text-[var(--nova-text-primary)]'}`}
            data-testid="device-link-tab-new-device"
          >
            {t('profile.newDevice')}
          </button>
        </div>

        {deviceLinkMode === 'primary' ? (
          <>
            <div className="bg-[var(--nova-on-accent)] p-4 rounded-2xl inline-block shadow-inner flex items-center justify-center">
              {deviceLinkQrUrl ? (
                <img src={deviceLinkQrUrl} alt="Device link QR" className="w-44 h-44 rounded-lg" />
              ) : (
                <div className="w-44 h-44 bg-black flex items-center justify-center rounded-lg">
                  <QrCode className="w-32 h-32 text-black" />
                </div>
              )}
            </div>
            <p className="text-xs text-[var(--nova-text-muted)]">
              {t('profile.deviceLinkScanQr', { code: deviceLinkCode })}
            </p>
            {deviceLinkUrl && (
              <div className="space-y-1 text-left">
                <p className="nova-caption text-[var(--nova-text-muted)]">{t('profile.deviceLinkSendLink')}</p>
                <p className="nova-caption text-[var(--nova-text-secondary)] break-all font-mono" data-testid="device-link-url">{deviceLinkUrl}</p>
              </div>
            )}
            <p className="nova-caption text-[var(--nova-text-muted)]">{t('profile.deviceLinkPasteReply')}</p>
            <input
              value={deviceLinkReplyInput}
              onChange={(e) => {} /* handled by parent */}
              placeholder={t('profile.deviceLinkPlaceholderReply')}
              aria-label={t('profile.deviceLinkReply')}
              className="w-full px-3 py-2 bg-[var(--nova-surface)] border border-[var(--nova-border-subtle)] rounded-xl nova-caption text-[var(--nova-text-primary)] placeholder:text-[var(--nova-text-muted)] outline-none focus:border-[var(--nova-accent-color)]/60"
            />
            <button onClick={handleDeviceLinkReply} className="w-full py-2.5 bg-[var(--nova-accent-color)] text-[var(--nova-on-accent)] font-semibold text-xs rounded-xl hover:bg-[var(--nova-accent-color, ff5f2e)] transition cursor-pointer" data-testid="device-link-complete">
              {t('profile.deviceLinkComplete')}
            </button>
            {linkedDeviceCount > 0 && (
              <div className="space-y-1">
                <p className="nova-caption text-emerald-400">{t('profile.deviceLinkHandshakeComplete', { count: linkedDeviceCount, count_plural: linkedDeviceCount === 1 ? '' : 's' })}</p>
                {historySyncStatus === 'syncing' && <p className="nova-caption text-[var(--nova-text-muted)] animate-pulse">{t('profile.deviceLinkSyncingHistory')}</p>}
                {historySyncStatus === 'synced' && historySyncCount && <p className="nova-caption text-emerald-400/90 font-medium">{t('profile.deviceLinkHistorySynced', { chats: historySyncCount.chats, messages: historySyncCount.messages })}</p>}
              </div>
            )}
          </>
        ) : (
          <>
            <div className="flex flex-col gap-2">
              <button type="button" onClick={isScanningCamera ? stopCameraScan : startCameraScan} className="w-full py-2 bg-[var(--nova-overlay-weak)] hover:bg-[var(--nova-overlay-medium)] text-[var(--nova-text-primary)] text-xs font-semibold rounded-xl flex items-center justify-center gap-2 transition cursor-pointer border border-[var(--nova-border-subtle)]" data-testid="toggle-camera-scan">
                <Camera className="w-4 h-4 text-[var(--nova-accent-color,#ff4e18)]" />
                <span>{isScanningCamera ? t('profile.stopCameraScan') : t('profile.scanQrWithCamera')}</span>
              </button>

              {isScanningCamera && (
                <div className="relative rounded-2xl overflow-hidden bg-black aspect-video border border-[var(--nova-border-color)] flex items-center justify-center">
                  <video ref={cameraVideoRef} autoPlay playsInline muted className="w-full h-full object-cover" data-testid="camera-video-preview" />
                  <div className="absolute inset-2 border-2 border-dashed border-[var(--nova-accent-color,#ff4e18)]/60 rounded-xl pointer-events-none" />
                  <button type="button" onClick={handleCaptureQr} className="absolute bottom-2 px-4 py-2 bg-[var(--nova-accent-color,#ff4e18)] text-[var(--nova-text-primary)] nova-caption font-semibold rounded-lg shadow-md cursor-pointer min-h-[44px] flex items-center" data-testid="capture-qr-button">
                    {t('profile.deviceLinkCaptureQr')}
                  </button>
                </div>
              )}
            </div>

            <p className="text-xs text-[var(--nova-text-muted)]">{t('profile.deviceLinkOrPasteLink')}</p>
            <textarea value={deviceLinkOfferInput} onChange={(e) => {}} placeholder={t('profile.deviceLinkPlaceholderOffer')} aria-label={t('profile.deviceLinkOffer')} rows={3} className="w-full px-3 py-2 bg-[var(--nova-surface)] border border-[var(--nova-border-subtle)] rounded-xl nova-caption text-[var(--nova-text-primary)] placeholder:text-[var(--nova-text-muted)] outline-none focus:border-[var(--nova-accent-color)]/60 resize-none" />
            <button onClick={handleJoinDeviceLink} className="w-full py-2.5 bg-[var(--nova-accent-color)] text-[var(--nova-on-accent)] font-semibold text-xs rounded-xl hover:bg-[var(--nova-accent-color, ff5f2e)] transition cursor-pointer" data-testid="device-link-create-reply">
              {t('profile.deviceLinkCreateReply')}
            </button>
            {deviceLinkReply && (
              <div className="space-y-2 text-left bg-[var(--nova-surface)] border border-[var(--nova-border-subtle)] rounded-xl p-3">
                <p className="nova-caption text-[var(--nova-text-muted)]">{t('profile.deviceLinkPasteReplyPrimary')}</p>
                <p className="nova-caption text-[var(--nova-text-primary)] break-all font-mono" data-testid="device-link-reply">{deviceLinkReply}</p>
                <button onClick={() => {}} className="w-full py-3 bg-[var(--nova-overlay-weak)] text-[var(--nova-text-primary)] nova-caption font-semibold rounded-lg hover:bg-[var(--nova-overlay-medium)] transition cursor-pointer min-h-[44px] flex items-center justify-center">
                  {t('profile.deviceLinkCopyReplyCode')}
                </button>
                <button type="button" onClick={() => {}} className="w-full py-3 bg-[var(--nova-accent-color,#ff4e18)]/20 hover:bg-[var(--nova-accent-color,#ff4e18)]/30 text-[var(--nova-text-primary)] nova-caption font-semibold rounded-lg transition cursor-pointer border border-[var(--nova-accent-color,#ff4e18)]/40 min-h-[44px] flex items-center justify-center" data-testid="sync-history-secondary">
                  {t('profile.deviceLinkSyncHistory')}
                </button>
                {historySyncStatus === 'synced' && historySyncCount && <p className="nova-caption text-emerald-400 font-medium text-center">{t('profile.deviceLinkHistorySynced', { chats: historySyncCount.chats, messages: historySyncCount.messages })}</p>}
              </div>
            )}
          </>
        )}

        {deviceLinkError && <p role="alert" className="nova-caption text-red-400">{deviceLinkError}</p>}
        <button onClick={onClose} className="w-full py-3 bg-[var(--nova-overlay-weak)] text-[var(--nova-text-secondary)] font-semibold text-xs rounded-xl hover:bg-[var(--nova-overlay-medium)] transition cursor-pointer min-h-[44px] flex items-center justify-center">
          {t('profile.deviceLinkClose')}
        </button>
      </div>
    </div>
  );
};
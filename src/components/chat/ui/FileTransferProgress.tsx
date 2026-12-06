import React from 'react';
import { IconX as X } from '@tabler/icons-react';
import type { TFunction } from 'i18next';

interface FileTransferProgressProps {
  fileTransfer: {
    id: string;
    fileName: string;
    bytes: number;
    total: number;
    direction: 'send' | 'receive';
  } | null;
  onCancel: () => void;
  t: TFunction<'translation', undefined>;
}

export const FileTransferProgress: React.FC<FileTransferProgressProps> = ({
  fileTransfer,
  onCancel,
  t,
}) => {
  if (!fileTransfer) return null;

  const percent =
    fileTransfer.total > 0
      ? Math.min(100, Math.round((fileTransfer.bytes / fileTransfer.total) * 100))
      : 0;
  const label =
    fileTransfer.direction === 'send'
      ? t('chat.fileSending')
      : t('chat.fileReceiving');

  return (
    <div
      role="status"
      aria-live="polite"
      data-testid="file-transfer-progress"
      className="fixed bottom-28 left-1/2 -translate-x-1/2 z-40 w-[min(92vw,360px)] rounded-2xl border border-[var(--nova-border-subtle)] bg-[var(--nova-surface)]/97 backdrop-blur-xl px-3 py-2.5 shadow-2xl shadow-black/60"
    >
      <div className="flex items-center justify-between gap-2 nova-caption text-[var(--nova-text-primary)]">
        <span className="truncate">{fileTransfer.fileName}</span>
        <span className="tabular-nums text-[var(--nova-text-muted)]">{percent}%</span>
      </div>
      <div
        className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[var(--nova-overlay-medium)]"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percent}
        aria-label={t('chat.fileTransfer')}
      >
        <div
          className="h-full rounded-full bg-[var(--nova-accent-color,#ff4e18)] transition-[width] duration-150"
          style={{ width: `${percent}%` }}
        />
      </div>
      <div className="mt-1 flex items-center justify-between nova-caption text-[var(--nova-text-muted)]">
        <span>{label}</span>
        <button
          type="button"
          onClick={onCancel}
          className="text-[var(--nova-accent-color,#ff4e18)] hover:underline cursor-pointer"
        >
          {t('common.cancel')}
        </button>
      </div>
    </div>
  );
};
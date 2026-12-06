import React from 'react';
import { LazyMedia } from '../../LazyMedia';
import { IconX as X, IconFileText as FileText } from '@tabler/icons-react';
import { TOUCH_TARGET } from '../../../lib/ui/designTokens';
import type { TFunction } from 'i18next';

interface StagedAttachmentPreviewProps {
  stagedAttachment: {
    images?: string[];
    document?: { name: string; size: string };
  } | null;
  onRemove: () => void;
  t: TFunction<'translation', undefined>;
}

export const StagedAttachmentPreview: React.FC<StagedAttachmentPreviewProps> = ({
  stagedAttachment,
  onRemove,
  t,
}) => {
  if (!stagedAttachment) return null;

  return (
    <div className="flex items-center justify-between gap-2.5 p-2 bg-[var(--nova-surface-raised)]/95 backdrop-blur-xl border border-[var(--nova-accent-color,#ff4e18)]/40 rounded-xl shadow-lg animate-in slide-in-from-bottom-2 duration-150">
      {stagedAttachment.images && stagedAttachment.images.length > 0 && (
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="flex items-center -space-x-2.5 overflow-hidden py-0.5 pl-1 shrink-0">
            {stagedAttachment.images.slice(0, 3).map((url, i) => (
              <LazyMedia
                key={i}
                src={url}
                alt=""
                className={`${TOUCH_TARGET.base} rounded-xl object-cover border-2 border-[var(--nova-border-color)] shadow-md`}
              />
            ))}
          </div>
          <div className="flex flex-col min-w-0">
            <span className="text-xs font-semibold text-[var(--nova-text-primary)] truncate">
              {stagedAttachment.images.length} {stagedAttachment.images.length === 1 ? t('composer.photoAttached') : t('composer.photosAttached')}
            </span>
            <span className="nova-caption text-[var(--nova-text-muted)]">{t('composer.readyToSend')}</span>
          </div>
        </div>
      )}

      {stagedAttachment.document && (
        <div className="flex items-center gap-2.5 pl-1 min-w-0">
          <div className={`${TOUCH_TARGET.base} rounded-xl bg-[var(--nova-overlay-medium)] border border-[var(--nova-border-subtle)] flex items-center justify-center text-[var(--nova-accent-color,#ff4e18)] shrink-0`}>
            <FileText className="w-4 h-4" />
          </div>
          <div className="flex flex-col min-w-0">
            <span className="text-xs font-semibold text-[var(--nova-text-primary)] truncate">
              {stagedAttachment.document.name}
            </span>
            <span className="nova-caption text-[var(--nova-text-muted)]">{stagedAttachment.document.size}</span>
          </div>
        </div>
      )}

      <button
        type="button"
        onClick={onRemove}
        className="p-1.5 rounded-xl bg-[var(--nova-overlay-weak)] hover:bg-[var(--nova-overlay-medium)] text-[var(--nova-text-muted)] hover:text-[var(--nova-text-primary)] transition cursor-pointer shrink-0 ml-auto"
        aria-label={t('a11y.removeAttachment')}
        title={t('a11y.removeAttachment')}
      >
        <X className="w-3.5 h-3.5" />
      </button>
    </div>
  );
};
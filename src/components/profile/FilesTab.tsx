import React from 'react';
import { IconFileText as FileText } from '@tabler/icons-react';
import { Typography, TOUCH_TARGET } from '../../../lib/ui';
import type { TFunction } from 'i18next';

interface FilesTabProps {
  extractedFiles: any[];
  t: TFunction<'translation', undefined>;
}

export const FilesTab: React.FC<FilesTabProps> = ({ extractedFiles, t }) => {
  return (
    <div className="space-y-2">
      {extractedFiles.length > 0 ? (
        extractedFiles.map((file, i) => (
          <div key={i} className="p-3 bg-[var(--nova-surface-raised)] rounded-2xl border border-[var(--nova-border-subtle)] flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="${TOUCH_TARGET.base} rounded-xl bg-[var(--nova-accent-color)]/15 text-[var(--nova-accent-color)] flex items-center justify-center shrink-0">
                <FileText className="w-4 h-4 sm:w-5 sm:h-5" />
              </div>
              <div>
                <p className="text-xs font-semibold text-[var(--nova-text-primary)] truncate max-w-[180px]">{file.name}</p>
                <p className="nova-caption text-[var(--nova-text-muted)]">{file.size} · {file.date}</p>
              </div>
            </div>
            <button onClick={() => {}} className="min-h-[44px] px-3 text-xs text-[var(--nova-accent-color)] hover:underline cursor-pointer flex items-center" aria-label={t('profile.download')}>
              {t('profile.download')}
            </button>
          </div>
        ))
      ) : (
        <div className="p-6 text-center text-[var(--nova-text-muted)]">{t('profile.noFiles')}</div>
      )}
    </div>
  );
};
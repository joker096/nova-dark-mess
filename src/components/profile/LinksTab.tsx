import React from 'react';
import { IconLink as Link2 } from '@tabler/icons-react';
import { Typography, TOUCH_TARGET } from '../../../lib/ui';
import type { TFunction } from 'i18next';

interface LinksTabProps {
  extractedLinks: any[];
  t: TFunction<'translation', undefined>;
}

export const LinksTab: React.FC<LinksTabProps> = ({ extractedLinks, t }) => {
  return (
    <div className="space-y-2">
      {extractedLinks.length > 0 ? (
        extractedLinks.map((link, i) => (
          <button
            type="button"
            key={i}
            onClick={() => {}}
            className="w-full p-3 bg-[var(--nova-surface-raised)] rounded-2xl border border-[var(--nova-border-subtle)] flex items-center gap-3 hover:border-[var(--nova-border-color)] transition cursor-pointer text-left"
          >
            <div className="${TOUCH_TARGET.base} rounded-xl bg-[var(--nova-surface-high)] text-[var(--nova-accent-color)] flex items-center justify-center shrink-0">
              <Link2 className="w-4 h-4 sm:w-5 sm:h-5" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold text-[var(--nova-text-primary)] truncate">{link.title}</p>
              <p className="nova-caption text-[var(--nova-text-muted)] truncate">{link.url}</p>
            </div>
          </button>
        ))
      ) : (
        <div className="p-6 text-center text-[var(--nova-text-muted)]">{t('profile.noLinks')}</div>
      )}
    </div>
  );
};
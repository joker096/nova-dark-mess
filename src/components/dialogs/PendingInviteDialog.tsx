import React, { forwardRef } from 'react';
import { IconUsers as Users } from '@tabler/icons-react';
import { Typography, TOUCH_TARGET } from '../../lib/ui';
import type { TFunction } from 'i18next';

interface PendingInviteData {
  chatId: string;
  groupName: string;
}

interface PendingInviteDialogProps {
  pendingInvite: PendingInviteData | null;
  onClose: () => void;
  onAccept: (chatId: string) => void;
  t: TFunction<'translation', undefined>;
  focusTrapRef: React.RefObject<HTMLDivElement | null>;
}

export const PendingInviteDialog = forwardRef<HTMLDivElement, PendingInviteDialogProps>(
  ({ pendingInvite, onClose, onAccept, t, focusTrapRef }, ref) => {
    if (!pendingInvite) return null;

    const handleAccept = () => {
      onAccept(pendingInvite.chatId);
      onClose();
    };

    const setRefs = (el: HTMLDivElement | null) => {
      if (ref) {
        if (typeof ref === 'function') ref(el);
        else ref.current = el;
      }
      if (focusTrapRef) focusTrapRef.current = el;
    };

    return (
      <div
        className="fixed inset-0 z-[60] flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
        onClick={onClose}
      >
        <div
          ref={setRefs}
          role="dialog"
          aria-modal="true"
          aria-label={t('chat.joinTitle')}
          data-testid="join-group-dialog"
          className="w-full max-w-sm bg-[var(--nova-surface)] border border-[var(--nova-border-color)] rounded-3xl shadow-2xl shadow-black/80 p-5 space-y-4"
          onClick={(event) => event.stopPropagation()}
        >
          <div className="flex items-center gap-3">
            <div className={`${TOUCH_TARGET.base} rounded-2xl bg-[var(--nova-accent-color,#ff4e18)]/15 border border-[var(--nova-accent-color,#ff4e18)]/40 flex items-center justify-center text-[var(--nova-accent-color,#ff4e18)] shrink-0`}>
              <Users className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h3 className="font-bold text-sm text-[var(--nova-text-primary)] truncate">
                {pendingInvite.groupName}
              </h3>
              <Typography.Caption className="text-[var(--nova-text-muted)]">{t('chat.joinTitle')}</Typography.Caption>
            </div>
          </div>
          <p className="text-xs leading-relaxed text-[var(--nova-text-secondary)]">
            {t('chat.joinPrompt', { group: pendingInvite.groupName })}
          </p>
          <div className="flex items-center gap-2 justify-end">
            <button
              type="button"
              onClick={onClose}
              className="px-3 py-2 rounded-xl bg-[var(--nova-overlay-weak)] hover:bg-[var(--nova-overlay-medium)] text-xs font-semibold text-[var(--nova-text-secondary)] transition cursor-pointer active:bg-[var(--nova-overlay-strong)]"
            >
              {t('chat.joinDecline')}
            </button>
            <button
              type="button"
              onClick={handleAccept}
              className="px-3 py-2 rounded-xl bg-[var(--nova-accent-color,#ff4e18)] hover:bg-[var(--nova-accent-color,#ff5d2b)] text-xs font-semibold text-white transition cursor-pointer active:bg-[var(--nova-overlay-strong)]"
            >
              {t('chat.joinAccept')}
            </button>
          </div>
        </div>
      </div>
    );
  }
);

PendingInviteDialog.displayName = 'PendingInviteDialog';
import React from 'react';
import { useFocusTrap } from '../../lib/ui/useFocusTrap';
import type { TFunction } from 'i18next';

interface DeleteContactDialogProps {
  contact: any;
  onClose: () => void;
  onDelete: (contactId: string) => void;
  isBusy: boolean;
  t: TFunction<'translation', undefined>;
}

export const DeleteContactDialog: React.FC<DeleteContactDialogProps> = ({
  contact,
  onClose,
  onDelete,
  isBusy,
  t,
}) => {
  const dialogRef = useFocusTrap<HTMLDivElement>(true, onClose);

  if (!contact) return null;

  return (
    <div
      ref={dialogRef}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="delete-contact-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-sm rounded-2xl border border-white/10 bg-[#11131a] p-4"
        onClick={(event) => event.stopPropagation()}
      >
        <h2 id="delete-contact-title" className="text-sm font-semibold text-white">
          {t('anonymous.deleteContactConfirm')}
        </h2>
        <p className="mt-2 text-xs leading-relaxed text-white/60">
          {contact.messages.length > 0
            ? t('anonymous.deleteContactHistory', { count: contact.messages.length })
            : t('anonymous.deleteContactBody')}
        </p>
        <div className="mt-4 flex gap-2">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 rounded-xl border border-white/10 px-3 py-2 text-xs text-white/70 hover:bg-white/5"
          >
            {t('common.cancel')}
          </button>
          <button
            type="button"
            onClick={() => onDelete(contact.id)}
            disabled={isBusy}
            className="flex-1 rounded-xl bg-red-500/20 px-3 py-2 text-xs font-medium text-red-200 hover:bg-red-500/30 disabled:opacity-50"
          >
            {t('common.delete')}
          </button>
        </div>
      </div>
    </div>
  );
};
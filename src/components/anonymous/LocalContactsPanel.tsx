import React from 'react';
import { IconLink as LinkIcon, IconTrash as Trash2 } from '@tabler/icons-react';
import { Typography } from '../../lib/ui';
import type { TFunction } from 'i18next';
import type { StoredContact } from '../../components/AnonymousMessengerScreen';

interface LocalContactsPanelProps {
  localOnlyContacts: { id: string; contact: any }[];
  localPendingInvitesCount: number;
  onClose: () => void;
  onSelectContact: (contactId: string) => void;
  onDeleteContact: (contactId: string) => void;
  t: TFunction<'translation', undefined>;
}

export const LocalContactsPanel: React.FC<LocalContactsPanelProps> = ({
  localOnlyContacts,
  localPendingInvitesCount,
  onClose,
  onSelectContact,
  onDeleteContact,
  t,
}) => {
  return (
    <section
      id="local-contacts-panel"
      aria-label={t('anonymous.localContactsTitle')}
      data-testid="local-contacts-panel"
      className="shrink-0 border-b border-white/10 bg-[#0d0f15] px-4 py-3"
    >
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-xs font-semibold text-white/80">
          {t('anonymous.localContactsTitle')}
        </h2>
        <button
          type="button"
          onClick={onClose}
          aria-label={t('common.close')}
          className="rounded-full px-2 text-sm text-white/50 hover:text-white"
        >
          ×
        </button>
      </div>
      {localOnlyContacts.length === 0 ? (
        <Typography.Caption className="pt-2 text-white/45">{t('anonymous.noLocalContacts')}</Typography.Caption>
      ) : (
        <ul className="mt-2 space-y-1">
          {localOnlyContacts.map((entry) => {
            const name =
              entry.contact.peerInvite.displayName?.trim() ||
              `Contact ${entry.id.slice(-6)}`;
            return (
              <li key={entry.id} className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => onSelectContact(entry.id)}
                  className="min-w-0 flex-1 truncate rounded-xl px-2 py-1.5 text-left text-xs text-white/70 hover:bg-white/10"
                >
                  {name}
                </button>
                <button
                  type="button"
                  onClick={() => onDeleteContact(entry.id)}
                  aria-label={`${t('anonymous.deleteContact')}: ${name}`}
                  className="rounded-lg p-1.5 text-white/35 hover:bg-red-500/10 hover:text-red-300"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </li>
            );
          })}
        </ul>
      )}
      {localPendingInvitesCount > 0 && (
        <Typography.Caption className="pt-2 text-sky-200/70">
          {t('anonymous.localPendingNote', { count: localPendingInvitesCount })}
        </Typography.Caption>
      )}
    </section>
  );
};
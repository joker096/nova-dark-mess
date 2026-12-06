import React from 'react';
import { SettingsSheet } from '../settingsPrimitives';
import { getPhoneAccessContacts, grantPhoneAccess, revokePhoneAccess } from '../../../lib/social/socialPrivacy';
import { Avatar, Typography } from '../../../lib/ui';
import type { TFunction } from 'i18next';

interface PhoneAccessSheetProps {
  open: boolean;
  onClose: () => void;
  t: TFunction<'translation', undefined>;
}

export const PhoneAccessSheet: React.FC<PhoneAccessSheetProps> = ({
  open,
  onClose,
  t,
}) => {
  if (!open) return null;

  const contacts = getPhoneAccessContacts();

  const handleGrant = () => {
    grantPhoneAccess('new_contact');
    // In a real app, this would open a contact picker
  };

  return (
    <SettingsSheet
      open={open}
      onClose={onClose}
      title={t('settings.phoneAccess')}
      description={t('settings.phoneAccessDesc')}
      testId="settings-phone-access-sheet"
    >
      <div className="space-y-3">
        <button
          type="button"
          onClick={handleGrant}
          className="w-full flex items-center gap-3 px-3 py-3 rounded-xl bg-[var(--nova-overlay-weak)] hover:bg-[var(--nova-accent-color)]/10 border border-[var(--nova-border-subtle)] transition cursor-pointer"
        >
          <div className="w-10 h-10 rounded-xl bg-[var(--nova-accent-color)]/20 border border-[var(--nova-accent-color)]/30 flex items-center justify-center text-[var(--nova-accent-color)]">
            <span className="text-2xl">➕</span>
          </div>
          <div className="flex-1 min-w-0">
            <p className="font-semibold text-[var(--nova-text-primary)]">{t('settings.addContact')}</p>
            <p className="nova-caption text-[var(--nova-text-muted)]">{t('settings.addContactDesc')}</p>
          </div>
        </button>

        {contacts.length > 0 && (
          <div className="space-y-2">
            <Typography.Overline className="font-bold text-[var(--nova-text-muted)] uppercase tracking-wider">
              {t('settings.authorizedContacts')}
            </Typography.Overline>
            {contacts.map((contact) => (
              <div
                key={contact.id}
                className="flex items-center justify-between p-2 rounded-xl bg-[var(--nova-overlay-weak)] border border-[var(--nova-border-subtle)]"
              >
                <div className="flex items-center gap-3">
                  <Avatar src={contact.avatar} name={contact.name} size={40} />
                  <div>
                    <p className="font-medium text-[var(--nova-text-primary)]">{contact.name}</p>
                    <p className="nova-caption text-[var(--nova-text-muted)]">{contact.hasAccess ? t('settings.phoneAccessGranted') : t('settings.phoneAccessNotGranted')}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => revokePhoneAccess(contact.id)}
                  className="p-1.5 rounded-lg bg-red-500/20 text-red-400 hover:bg-red-500/30 transition"
                  aria-label={t('settings.revokeAccess')}
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </SettingsSheet>
  );
};
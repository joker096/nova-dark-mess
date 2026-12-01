import React from 'react';
import { createPortal } from 'react-dom';
import { IconX as X, IconUsers as Users, IconMail as Mail, IconPhone as Phone } from '@tabler/icons-react';
import { useLanguage } from '../context/LanguageContext';
import { useFocusTrap } from '../lib/ui/useFocusTrap';
import { Typography } from '../lib/ui';
import { LazyMedia } from './LazyMedia';
import type { ParsedContact } from '../lib/contacts/vcfParser';

interface ContactsListModalProps {
  isOpen: boolean;
  onClose: () => void;
  contacts: ParsedContact[];
}

function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

/** Local address book: contacts the user imported from a VCF file. */
export const ContactsListModal: React.FC<ContactsListModalProps> = ({
  isOpen,
  onClose,
  contacts,
}) => {
  const { t } = useLanguage();
  const focusTrap = useFocusTrap<HTMLDivElement>(isOpen, onClose);

  if (!isOpen) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[70] flex items-end justify-center bg-black/70 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      onClick={onClose}
      role="presentation"
    >
      <div
        ref={focusTrap}
        role="dialog"
        aria-modal="true"
        aria-labelledby="contacts-list-title"
        onClick={(event) => event.stopPropagation()}
        className="flex max-h-[min(80dvh,640px)] w-full max-w-md flex-col overflow-hidden rounded-t-3xl border border-[var(--nova-border-subtle)] bg-[var(--nova-surface)] text-[var(--nova-text-primary)] shadow-2xl sm:rounded-3xl"
      >
        <div className="flex shrink-0 items-start justify-between gap-3 border-b border-[var(--nova-border-subtle)] p-4">
          <div className="min-w-0">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-2xl border border-[var(--nova-accent-color)]/30 bg-[var(--nova-accent-color)]/20 text-[var(--nova-accent-color)]">
                <Users className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <Typography.Title size="sm" as="h2" id="contacts-list-title" className="leading-tight">
                  {t('chats.myContacts', { defaultValue: 'My contacts' })}
                </Typography.Title>
                <p className="mt-1 text-[12px] leading-relaxed text-[var(--nova-text-muted)]">
                  {t('chats.myContactsCount', {
                    count: contacts.length,
                    defaultValue: '{{count}} imported contacts',
                  })}
                </p>
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('common.close')}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-[var(--nova-text-secondary)] transition hover:bg-[var(--nova-overlay-weak)] hover:text-[var(--nova-text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--nova-accent-color)]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
          {contacts.length === 0 ? (
            <div className="flex flex-col items-center gap-2 px-6 py-10 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--nova-overlay-weak)] text-[var(--nova-text-secondary)]">
                <Users className="h-5 w-5" />
              </div>
              <Typography.Body size="sm" className="font-semibold">
                {t('chats.myContactsEmptyTitle', { defaultValue: 'No imported contacts' })}
              </Typography.Body>
              <Typography.Caption className="text-[var(--nova-text-muted)]">
                {t('chats.myContactsEmptyBody', {
                  defaultValue: 'Import a VCF file from the New Chat menu to see contacts here.',
                })}
              </Typography.Caption>
            </div>
          ) : (
            <ul className="divide-y divide-[var(--nova-border-subtle)]">
              {contacts.map((contact, index) => {
                const name = contact.name || contact.phone || '';
                const secondary = contact.phone || contact.email || contact.nickname;
                return (
                  <li
                    key={`${name}-${index}`}
                    className="flex items-center gap-3 px-4 py-3"
                  >
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[var(--nova-surface-raised)] text-xs font-semibold text-[var(--nova-text-primary)]">
                      {contact.avatar ? (
                        <LazyMedia
                          src={contact.avatar}
                          alt={name}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        initials(name)
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-[var(--nova-text-primary)]">
                        {name}
                      </p>
                      {secondary && (
                        <p className="mt-0.5 flex items-center gap-1 truncate text-xs text-[var(--nova-text-muted)]">
                          {contact.phone ? (
                            <Phone className="h-3 w-3 shrink-0" aria-hidden="true" />
                          ) : contact.email ? (
                            <Mail className="h-3 w-3 shrink-0" aria-hidden="true" />
                          ) : null}
                          <span className="truncate">{secondary}</span>
                        </p>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </div>,
    document.body,
  );
};

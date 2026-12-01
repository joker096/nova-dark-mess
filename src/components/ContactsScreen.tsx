import React, { useState, useMemo } from 'react';
import { useLanguage } from '../context/LanguageContext';
import { useAccount } from '../hooks/useAccount';
import { Avatar, Typography, NovaIconButton, NovaInput } from '../lib/ui';
import { IconSearch as Search, IconPlus as Plus, IconUserPlus as UserPlus, IconDownload as Download } from '@tabler/icons-react';
import { parseVCF, type ParsedContact } from '../lib/contacts/vcfParser';
import { useContactsStore } from '../hooks/useContactsStore';
import { SwipeableListItem } from './chat/SwipeableListItem';

interface ContactsScreenProps {
  onBack: () => void;
  onOpenChat: (contactId: string) => void;
}

export const ContactsScreen: React.FC<ContactsScreenProps> = ({ onBack, onOpenChat }) => {
  const { t } = useLanguage();
  const { account } = useAccount();
  const [searchQuery, setSearchQuery] = useState('');
  const [showImport, setShowImport] = useState(false);
  const [importText, setImportText] = useState('');

  // Get contacts from store (persisted VCF imports)
  const { contacts, importContacts: importContactsStore, deleteContact } = useContactsStore();

  const filteredContacts = useMemo(() => {
    if (!searchQuery.trim()) return contacts;
    const query = searchQuery.toLowerCase();
    return contacts.filter(
      (c) =>
        c.name.toLowerCase().includes(query) ||
        c.phone?.toLowerCase().includes(query) ||
        c.email?.toLowerCase().includes(query) ||
        c.nickname?.toLowerCase().includes(query),
    );
  }, [contacts, searchQuery]);

  const handleImport = async () => {
    if (!importText.trim()) return;
    try {
      const result = parseVCF(importText);
      if (result.contacts.length > 0) {
        await importContactsStore(result.contacts);
        setImportText('');
        setShowImport(false);
      }
    } catch (err) {
      console.error('Failed to import contacts:', err);
    }
  };

  const getContactId = (contact: ParsedContact) => {
    // Create a stable ID from the contact's primary identifier
    return `contact-${contact.phone || contact.email || contact.name}`.replace(/[^a-zA-Z0-9-]/g, '-');
  };

  return (
    <div className="flex h-full flex-col bg-[var(--nova-canvas)]">
      {/* Header */}
      <header className="flex items-center gap-2 border-b border-[var(--nova-border-color)] bg-[var(--nova-surface)] px-3 py-2.5 shrink-0">
        <NovaIconButton
          label={t('common.back')}
          icon={<Search className="h-5 w-5" />}
          size={44}
          variant="subtle"
          onClick={onBack}
        />
        <div className="flex-1 min-w-0 relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--nova-text-muted)] pointer-events-none" />
          <NovaInput
            placeholder={t('contacts.searchPlaceholder', { defaultValue: 'Search contacts...' })}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10"
            autoFocus
          />
        </div>
        <NovaIconButton
          label={t('contacts.addContact')}
          icon={<UserPlus className="h-5 w-5" />}
          size={44}
          variant="subtle"
          onClick={() => setShowImport(true)}
        />
      </header>

      {/* Import Modal */}
      {showImport && (
        <div className="fixed inset-0 z-[90] flex items-end justify-center bg-black/75 p-2 backdrop-blur-md sm:items-center sm:p-4" onClick={() => setShowImport(false)}>
          <div role="dialog" aria-modal="true" aria-labelledby="import-title" className="w-full max-w-md overflow-hidden rounded-[26px] border border-[var(--nova-border-color)] bg-[var(--nova-surface)] text-[var(--nova-text-primary)] shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between border-b border-[var(--nova-border-color)] p-4">
              <h4 id="import-title" className="text-sm font-bold">{t('contacts.importTitle')}</h4>
              <button type="button" onClick={() => setShowImport(false)} className="flex h-7 w-7 items-center justify-center rounded-full bg-[var(--nova-overlay-weak)] text-[var(--nova-text-primary)]/60" aria-label={t('common.close')}>
                <Search className="h-3.5 w-3.5 rotate-45" />
              </button>
            </div>
            <div className="p-4 space-y-3">
              <p className="text-[13px] text-[var(--nova-text-primary)]/70">{t('contacts.importDesc')}</p>
              <textarea
                value={importText}
                onChange={(e) => setImportText(e.target.value)}
                placeholder="BEGIN:VCARD\nVERSION:3.0\nFN:John Doe\nTEL:+1234567890\nEMAIL:john@example.com\nEND:VCARD"
                rows={8}
                className="w-full rounded-xl border border-[var(--nova-border-color)] bg-[var(--nova-surface-raised)] px-3 py-2 text-sm text-[var(--nova-text-primary)] placeholder-[var(--nova-text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--nova-accent-color)] resize-none font-mono"
              />
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setShowImport(false)}
                  className="flex-1 rounded-xl border border-[var(--nova-border-color)] bg-[var(--nova-surface)] py-2.5 text-sm font-semibold text-[var(--nova-text-secondary)] transition hover:bg-[var(--nova-surface-high)]"
                >
                  {t('common.cancel')}
                </button>
                <button
                  type="button"
                  onClick={handleImport}
                  disabled={!importText.trim()}
                  className="flex-1 rounded-xl bg-[var(--nova-accent-color)] py-2.5 text-sm font-semibold text-white transition hover:brightness-110 disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  {t('contacts.importBtn')}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Contacts List */}
      <div className="flex-1 overflow-y-auto">
        {filteredContacts.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full px-4 py-12 text-center">
            <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full border border-[var(--nova-border-color)] bg-[var(--nova-surface-raised)] text-[var(--nova-text-muted)]">
              <Download className="h-7 w-7" />
            </div>
            <Typography.Title size="md" className="text-[var(--nova-text-secondary)]">
              {searchQuery ? t('contacts.noResults') : t('contacts.emptyTitle')}
            </Typography.Title>
            <Typography.Caption className="mt-1 max-w-[280px] text-[var(--nova-text-muted)]">
              {searchQuery
                ? t('contacts.noResultsDesc')
                : t('contacts.emptyDesc')}
            </Typography.Caption>
            {!searchQuery && (
              <button
                type="button"
                onClick={() => setShowImport(true)}
                className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[var(--nova-accent-color)] px-4 py-2 text-sm font-semibold text-white transition hover:brightness-110"
              >
                <Download className="h-4 w-4" />
                {t('contacts.importBtn')}
              </button>
            )}
          </div>
        ) : (
          <ul className="divide-y divide-[var(--nova-border-color)]" role="list">
            {filteredContacts.map((contact) => {
              const contactId = getContactId(contact);
              return (
                <li key={contactId}>
                  <SwipeableListItem
                    itemId={contactId}
                    onPress={() => onOpenChat(contactId)}
                    onDelete={() => deleteContact(contactId)}
                    rowClassName="px-3 py-2.5"
                  >
                    <Avatar
                      src={contact.avatar}
                      name={contact.name}
                      size="md"
                      status={contact.phone ? 'online' : undefined}
                    />
                    <div className="min-w-0 flex-1">
                      <Typography.Title size="sm" className="truncate text-[var(--nova-text-primary)]">
                        {contact.name}
                      </Typography.Title>
                      <div className="flex items-center gap-1.5 mt-0.5">
                        {contact.phone && (
                          <Typography.Caption className="truncate text-[var(--nova-text-muted)]">
                            {contact.phone}
                          </Typography.Caption>
                        )}
                        {contact.email && (
                          <Typography.Caption className="truncate text-[var(--nova-text-muted)]">
                            {contact.email}
                          </Typography.Caption>
                        )}
                      </div>
                    </div>
                    <Plus className="h-5 w-5 shrink-0 text-[var(--nova-text-muted)] opacity-0 group-hover:opacity-100 transition" />
                  </SwipeableListItem>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
};
import React from 'react';
import { IconSearch as SearchIcon, IconLink as LinkIcon } from '@tabler/icons-react';
import { SwipeableListItem } from '../chat/SwipeableListItem';
import { Typography } from '../../lib/ui';
import type { TFunction } from 'i18next';

interface ContactsPanelProps {
  visibleContacts: any[];
  contactSearch: string;
  setContactSearch: (query: string) => void;
  inviteInput: string;
  setInviteInput: (value: string) => void;
  inviteError: string;
  setInviteError: (error: string) => void;
  selectedContactId: string | null;
  setSelectedContactId: (id: string) => void;
  setContactPendingDeleteId: (id: string | null) => void;
  state: any;
  t: TFunction<'translation', undefined>;
}

export const ContactsPanel: React.FC<ContactsPanelProps> = ({
  visibleContacts,
  contactSearch,
  setContactSearch,
  inviteInput,
  setInviteInput,
  inviteError,
  setInviteError,
  selectedContactId,
  setSelectedContactId,
  setContactPendingDeleteId,
  state,
  t,
}) => {
  return (
    <section
      className={`anon-contacts-panel order-1 flex min-w-0 flex-col self-start overflow-hidden rounded-2xl border border-white/10 bg-[#11131a] xl:order-2 ${state.contacts.length > 0 ? 'min-h-[360px]' : ''}`}
    >
      <div className="space-y-2 border-b border-white/10 p-2.5">
        <div className="flex items-center justify-between px-0.5">
          <h2 className="text-xs font-semibold text-white/70">{t('anonymous.contactListTitle')}</h2>
          <span className="rounded-full bg-white/10 px-2 py-0.5 nova-caption font-medium text-white/60">
            {state.contacts.length}
          </span>
        </div>
        <label className="relative block">
          <SearchIcon
            className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-white/35"
            aria-hidden="true"
          />
          <input
            type="search"
            value={contactSearch}
            onChange={(event) => setContactSearch(event.target.value)}
            aria-label={t('anonymous.searchContacts')}
            placeholder={t('anonymous.searchContacts')}
            style={{ paddingLeft: '2rem' }}
            className="w-full rounded-xl border border-white/10 bg-black/30 py-2 pl-8 pr-3 text-sm text-white placeholder-white/35 outline-none transition focus:border-[var(--nova-accent-color)]/60"
          />
        </label>
        <form
          onSubmit={(event) => {
            event.preventDefault();
          }}
          className="flex items-start gap-1.5"
        >
          <label className="relative min-w-0 flex-1">
            <LinkIcon
              className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-white/35"
              aria-hidden="true"
            />
            <input
              value={inviteInput}
              onChange={(event) => {
                setInviteInput(event.target.value);
                if (inviteError) setInviteError('');
              }}
              aria-label={t('anonymous.addByLink')}
              placeholder={t('anonymous.addByLinkPlaceholder')}
              autoComplete="off"
              spellCheck={false}
              style={{ paddingLeft: '2rem' }}
              className="w-full rounded-xl border border-white/10 bg-black/30 py-2 pl-8 pr-3 text-sm text-white placeholder-white/35 outline-none transition focus:border-[var(--nova-accent-color)]/60"
            />
          </label>
          <button
            type="submit"
            disabled={!inviteInput.trim()}
            className="shrink-0 rounded-xl bg-[var(--nova-accent-color)] px-3 py-2 text-xs font-semibold text-white transition hover:brightness-110 disabled:opacity-50"
          >
            {t('common.add')}
          </button>
        </form>
        {inviteError && (
          <p role="alert" className="break-words px-0.5 nova-caption text-red-300">
            {inviteError}
          </p>
        )}
      </div>
      <div className="flex min-h-0 flex-1 flex-col md:flex-row">
        <div className="max-h-60 shrink-0 overflow-y-auto border-b border-white/10 md:max-h-none md:w-56 md:border-b-0 md:border-r">
          {visibleContacts.map((entry) => {
            const name =
              entry.contact.peerInvite.displayName?.trim() ||
              `Contact ${entry.id.slice(-6)}`;
            const isSelected = selectedContactId === entry.id;
            const parts = name.split(/\s+/).filter(Boolean);
            const initials = parts.length > 1
              ? `${parts[0][0]}${parts[parts.length - 1][0]}`
              : name.slice(0, 2);
            return (
              <SwipeableListItem
                key={entry.id}
                itemId={entry.id}
                isSelected={isSelected}
                onPress={() => setSelectedContactId(entry.id)}
                onDelete={() => setContactPendingDeleteId(entry.id)}
                className="mb-1"
                rowClassName="min-w-0 flex-1 px-2.5 py-2 text-left"
                leading={
                  <span
                    aria-hidden="true"
                    className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full nova-caption font-semibold uppercase ${
                      isSelected
                        ? 'bg-[var(--nova-accent-color)]/25 text-[var(--nova-accent-color)]'
                        : 'bg-white/10 text-white/55'
                    }`}
                  >
                    {initials}
                  </span>
                }
                trailing={
                  <span className="shrink-0 nova-caption text-white/35">
                    {entry.id.slice(-6)}
                  </span>
                }
              >
                <span className={`block truncate text-sm ${isSelected ? 'text-white' : 'text-white/70'}`}>
                  {name}
                </span>
              </SwipeableListItem>
            );
          })}
          {state.pendingInbox && (
            <div className="px-3 py-3 text-xs text-amber-200/70">{t('anonymous.pending')}</div>
          )}
          {state.contacts.length === 0 && !state.pendingInbox && (
            <div className="flex flex-col items-center gap-1.5 px-4 py-6 text-center">
              <span className="flex h-11 w-11 items-center justify-center rounded-full bg-white/5 text-white/35">
                <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" /></svg>
              </span>
              <p className="text-xs font-medium text-white/55">{t('anonymous.emptyContacts')}</p>
              <p className="nova-caption leading-relaxed text-white/35">
                {t('anonymous.emptyContactsHint')}
              </p>
            </div>
          )}
          {state.contacts.length > 0 && visibleContacts.length === 0 && (
            <p className="p-4 text-center text-xs text-white/40">{t('anonymous.noSearchResults')}</p>
          )}
        </div>
      </div>
    </section>
  );
};
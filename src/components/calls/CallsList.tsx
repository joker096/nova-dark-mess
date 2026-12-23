import { useMemo, useState } from 'react';
import { useReducedMotion } from 'motion/react';
import {
  ChevronRight,
  PhoneIncoming,
  PhoneMissed,
  PhoneOutgoing,
  PhoneCall,
  Search,
  Users,
} from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { chatRepository } from '../../lib/chats/chatRepository';
import { LazyMedia } from '../LazyMedia';
import { ProfileAudioCallOverlay } from '../profile/ProfileAudioCallOverlay';

type CallType = 'missed' | 'incoming' | 'outgoing';

interface CallEntry {
  id: string;
  chatId: string;
  name: string;
  avatar: string;
  type: CallType;
  durationSec: number;
  time: string;
}

interface CallTarget {
  name: string;
  avatar: string;
}

const DEMO_CALLS: Array<{ type: CallType; durationSec: number }> = [
  { type: 'missed', durationSec: 0 },
  { type: 'outgoing', durationSec: 212 },
  { type: 'incoming', durationSec: 64 },
  { type: 'missed', durationSec: 0 },
  { type: 'outgoing', durationSec: 540 },
];

function formatDuration(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

/**
 * Call log tab from the Messenger UI Kit: flat rows with avatar, contact name,
 * call direction or duration, time and a chevron. A "New call" row opens the
 * call-contact picker (Call_Create screen), and tapping a row starts a call.
 */
export function CallsList() {
  const { t } = useLanguage();
  const reduceMotion = useReducedMotion();
  const [activeCall, setActiveCall] = useState<CallTarget | null>(null);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [query, setQuery] = useState('');

  const contacts = useMemo(
    () =>
      chatRepository
        .listChats()
        .filter((chat) => chat.type === 'direct' && !chat.isChannel && !chat.isRelay && !chat.id.startsWith('bot'))
        .map((chat) => ({ id: chat.id, name: chat.name, avatar: chat.avatar, time: chat.time })),
    [],
  );

  const entries = useMemo<CallEntry[]>(
    () =>
      contacts.slice(0, DEMO_CALLS.length).map((chat, index) => ({
        id: `call-${chat.id}`,
        chatId: chat.id,
        name: chat.name,
        avatar: chat.avatar,
        type: DEMO_CALLS[index].type,
        durationSec: DEMO_CALLS[index].durationSec,
        time: chat.time,
      })),
    [contacts],
  );

  const filteredContacts = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return contacts;
    return contacts.filter((contact) => contact.name.toLowerCase().includes(q));
  }, [contacts, query]);

  const startCall = (target: CallTarget) => {
    setPickerOpen(false);
    setQuery('');
    setActiveCall(target);
  };

  return (
    <div className="nova-call-list flex-1 overflow-y-auto px-4 pt-1 pb-28" data-testid="calls-list">
      <div className="nova-call-list-rows">
        <button
          type="button"
          data-testid="calls-new-call"
          onClick={() => setPickerOpen(true)}
          className={`nova-call-row nova-call-new flex w-full items-center gap-3 px-3 py-3 text-left cursor-pointer ${reduceMotion ? '' : 'transition active:scale-[0.99]'}`}
        >
          <span className="nova-call-new-icon flex h-12 w-12 shrink-0 items-center justify-center rounded-full">
            <PhoneCall className="h-5 w-5" aria-hidden="true" />
          </span>
          <span className="nova-call-row-name min-w-0 flex-1 truncate text-[15px] font-semibold text-[var(--text-primary)]">
            {t('calls.newCall', { defaultValue: 'New call' })}
          </span>
          <ChevronRight className="h-5 w-5 shrink-0 text-[var(--text-tertiary)]" aria-hidden="true" />
        </button>

        {entries.map((entry) => {
          const Icon =
            entry.type === 'missed'
              ? PhoneMissed
              : entry.type === 'incoming'
                ? PhoneIncoming
                : PhoneOutgoing;
          const label =
            entry.type === 'missed'
              ? t('calls.missed', { defaultValue: 'Missed call' })
              : `${t(entry.type === 'incoming' ? 'calls.incoming' : 'calls.outgoing', {
                  defaultValue: entry.type === 'incoming' ? 'Incoming call' : 'Outgoing call',
                })} · ${formatDuration(entry.durationSec)}`;
          return (
            <button
              key={entry.id}
              type="button"
              data-testid={`call-row-${entry.chatId}`}
              onClick={() => startCall({ name: entry.name, avatar: entry.avatar })}
              className={`nova-call-row flex w-full items-center gap-3 px-3 py-3 text-left cursor-pointer ${reduceMotion ? '' : 'transition active:scale-[0.99]'}`}
              aria-label={`${entry.name}, ${label}, ${entry.time}`}
            >
              <span className="relative block h-12 w-12 shrink-0 overflow-hidden rounded-full bg-[var(--bg-surface-2)] nova-avatar-ring">
                <LazyMedia src={entry.avatar} alt="" className="h-full w-full object-cover" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="nova-call-row-name block truncate text-[15px] font-semibold text-[var(--text-primary)]">
                  {entry.name}
                </span>
                <span
                  className={`nova-call-row-meta mt-0.5 flex items-center gap-1.5 text-[13px] ${
                    entry.type === 'missed' ? 'is-missed' : ''
                  }`}
                >
                  <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span className="truncate">{label}</span>
                </span>
              </span>
              <span className="shrink-0 text-right text-[12px] text-[var(--text-tertiary)]">
                {entry.time}
              </span>
              <ChevronRight className="h-5 w-5 shrink-0 text-[var(--text-tertiary)]" aria-hidden="true" />
            </button>
          );
        })}
        {entries.length === 0 && (
          <div className="flex flex-col items-center justify-center py-16 text-center text-sm text-[var(--text-tertiary)]">
            {t('calls.empty', { defaultValue: 'No calls yet' })}
          </div>
        )}
      </div>

      {/* Call_Create screen: contact picker before a call. */}
      {pickerOpen && (
        <div
          className={`nova-call-picker fixed inset-0 z-40 flex flex-col ${reduceMotion ? '' : 'animate-in fade-in'}`}
          role="dialog"
          aria-modal="true"
          aria-label={t('calls.pickContact', { defaultValue: 'Call' })}
          data-testid="call-picker"
          onClick={(event) => {
            if (event.target === event.currentTarget) setPickerOpen(false);
          }}
        >
          <div className="nova-call-picker-sheet flex h-full w-full flex-col">
            <header className="flex items-center justify-between px-4 py-3 shrink-0">
              <button
                type="button"
                data-testid="call-picker-cancel"
                onClick={() => {
                  setPickerOpen(false);
                  setQuery('');
                }}
                className="min-h-10 px-1 text-sm font-semibold text-[var(--nova-accent-color)] cursor-pointer"
              >
                {t('common.cancel')}
              </button>
              <h2 className="text-base font-bold text-[var(--text-primary)]">
                {t('calls.pickContact', { defaultValue: 'Call' })}
              </h2>
              <span className="w-12" aria-hidden="true" />
            </header>

            <div className="px-4 pb-2">
              <div className="nova-call-picker-search flex items-center gap-2 rounded-full px-4 py-2.5">
                <Search className="h-4 w-4 shrink-0 text-[var(--text-tertiary)]" aria-hidden="true" />
                <input
                  type="search"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder={t('calls.searchPlaceholder', { defaultValue: 'Search contacts' })}
                  aria-label={t('calls.searchPlaceholder', { defaultValue: 'Search contacts' })}
                  className="min-w-0 flex-1 bg-transparent text-sm text-[var(--text-primary)] outline-none placeholder:text-[var(--text-tertiary)]"
                />
              </div>
            </div>

            <div className="flex-1 overflow-y-auto px-4 pb-8">
              <button
                type="button"
                data-testid="call-picker-group"
                onClick={() =>
                  startCall({
                    name: t('calls.startGroup', { defaultValue: 'Start a group call' }),
                    avatar: '',
                  })
                }
                className={`nova-call-row flex w-full items-center gap-3 px-3 py-3 text-left cursor-pointer ${reduceMotion ? '' : 'transition active:scale-[0.99]'}`}
              >
                <span className="nova-call-new-icon flex h-12 w-12 shrink-0 items-center justify-center rounded-full">
                  <Users className="h-5 w-5" aria-hidden="true" />
                </span>
                <span className="min-w-0 flex-1 truncate text-[15px] font-semibold text-[var(--text-primary)]">
                  {t('calls.startGroup', { defaultValue: 'Start a group call' })}
                </span>
                <ChevronRight className="h-5 w-5 shrink-0 text-[var(--text-tertiary)]" aria-hidden="true" />
              </button>

              {filteredContacts.map((contact, index) => {
                const busy = index % 4 === 3;
                return (
                  <button
                    key={contact.id}
                    type="button"
                    data-testid={`call-picker-row-${contact.id}`}
                    onClick={() => startCall({ name: contact.name, avatar: contact.avatar })}
                    className={`nova-call-row flex w-full items-center gap-3 px-3 py-3 text-left cursor-pointer ${reduceMotion ? '' : 'transition active:scale-[0.99]'}`}
                  >
                    <span className="relative block h-12 w-12 shrink-0 overflow-hidden rounded-full bg-[var(--bg-surface-2)]">
                      <LazyMedia src={contact.avatar} alt="" className="h-full w-full object-cover" />
                      <span
                        className={`nova-contact-dot absolute bottom-0 right-0 h-3.5 w-3.5 rounded-full border-2 ${busy ? 'is-busy' : 'is-online'}`}
                        aria-hidden="true"
                      />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[15px] font-semibold text-[var(--text-primary)]">
                        {contact.name}
                      </span>
                      <span className={`block text-[13px] ${busy ? 'is-busy' : 'is-online'} nova-contact-state`}>
                        {busy ? t('common.busy', { defaultValue: 'Busy' }) : t('common.online', { defaultValue: 'Online' })}
                      </span>
                    </span>
                    <ChevronRight className="h-5 w-5 shrink-0 text-[var(--text-tertiary)]" aria-hidden="true" />
                  </button>
                );
              })}
              {filteredContacts.length === 0 && (
                <p className="py-10 text-center text-sm text-[var(--text-tertiary)]">
                  {t('common.noResults', { defaultValue: 'Nothing found' })}
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      {activeCall && (
        <ProfileAudioCallOverlay
          isOpen
          contactName={activeCall.name}
          avatar={activeCall.avatar}
          closeLabel={t('common.endCall')}
          onEndCall={() => setActiveCall(null)}
        />
      )}
    </div>
  );
}

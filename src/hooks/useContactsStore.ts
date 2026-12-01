import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { ParsedContact } from '../lib/contacts/vcfParser';

interface ContactsState {
  contacts: ParsedContact[];
  importContacts: (newContacts: ParsedContact[]) => Promise<void>;
  deleteContact: (id: string) => void;
  clearContacts: () => void;
}

const STORAGE_KEY = 'nova-contacts';

export const useContactsStore = create<ContactsState>()(
  persist(
    (set, get) => ({
      contacts: [],

      importContacts: async (newContacts: ParsedContact[]) => {
        const current = get().contacts;
        // Deduplicate by phone/email/name
        const existingKeys = new Set(
          current.map((c) => c.phone || c.email || c.name).filter(Boolean),
        );

        const uniqueNew = newContacts.filter((c) => {
          const key = c.phone || c.email || c.name;
          return key && !existingKeys.has(key);
        });

        if (uniqueNew.length > 0) {
          set({ contacts: [...current, ...uniqueNew] });
        }
      },

      deleteContact: (id: string) => {
        set((state) => ({
          contacts: state.contacts.filter((c) => {
            const key = c.phone || c.email || c.name;
            return `contact-${key}`.replace(/[^a-zA-Z0-9-]/g, '-') !== id;
          }),
        }));
      },

      clearContacts: () => set({ contacts: [] }),
    }),
    {
      name: STORAGE_KEY,
      version: 1,
    },
  ),
);
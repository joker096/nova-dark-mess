/**
 * Contacts imported from a vCard file (names, phones, e-mails).
 *
 * They hold personal data, so they are persisted only in the encrypted vault
 * (after unlock) and never fall back to plaintext `localStorage`: without a
 * vault they live in memory for the session only. Reads are synchronous through
 * an in-memory cache that `hydrateImportedContacts` fills after unlock.
 */
import { mergeImportedContacts, type ParsedContact } from './vcfParser';

export const IMPORTED_CONTACTS_KEY = 'nova_imported_contacts';

/** The subset of EncryptedDatabase this store needs. */
export interface ImportedContactsPersistence {
  isReady(): boolean;
  loadSetting<T>(key: string): Promise<T | null>;
  saveSetting(key: string, value: unknown): Promise<void>;
}

let persistence: ImportedContactsPersistence | null = null;
let cache: ParsedContact[] = [];

function parseContacts(value: unknown): ParsedContact[] {
  if (!Array.isArray(value)) return [];
  return value.filter(
    (entry): entry is ParsedContact =>
      typeof entry === 'object' && entry !== null && typeof (entry as ParsedContact).name === 'string',
  );
}

export function getImportedContacts(): ParsedContact[] {
  return cache;
}

export function setImportedContacts(contacts: ParsedContact[]): void {
  cache = contacts;
  const db = persistence;
  if (db?.isReady()) {
    // Errors are swallowed on purpose: the session copy stays usable and the
    // next successful write stores the full list.
    db.saveSetting(IMPORTED_CONTACTS_KEY, contacts).catch(() => undefined);
  }
}

/** Binds the encrypted database and loads stored contacts. */
export async function hydrateImportedContacts(db: ImportedContactsPersistence): Promise<void> {
  persistence = db;
  const stored = parseContacts(await db.loadSetting<unknown>(IMPORTED_CONTACTS_KEY));
  // Preserve pre-unlock imports without collapsing different people who share
  // a name. Use the same phone/email identity rules as normal VCF imports.
  const merged = mergeImportedContacts(stored, cache);
  const changed = merged.length !== stored.length || merged.some((contact, index) => contact !== stored[index]);
  cache = merged;
  if (changed) await db.saveSetting(IMPORTED_CONTACTS_KEY, cache);
}

/** Forgets the vault and cached contacts (lock/logout). Stored data is untouched. */
export function resetImportedContactsStore(): void {
  persistence = null;
  cache = [];
}

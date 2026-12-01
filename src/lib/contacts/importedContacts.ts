import type { ParsedContact } from './vcfParser';

/** Contacts imported from a VCF file, kept locally on this device. */
export const IMPORTED_CONTACTS_KEY = 'nova_imported_contacts_v1';
/** Fired after the stored list changes, so open screens can refresh. */
export const IMPORTED_CONTACTS_CHANGED_EVENT = 'nova:imported-contacts-changed';

const CONTACT_FIELDS = ['name', 'nickname', 'phone', 'email', 'avatar', 'note'] as const;

function contactName(contact: ParsedContact): string {
  return (contact.name || contact.phone || '').trim();
}

function contactKey(contact: ParsedContact): string {
  return contactName(contact).toLowerCase();
}

function sanitizeContact(value: unknown): ParsedContact | null {
  if (!value || typeof value !== 'object') return null;
  const source = value as Record<string, unknown>;
  const contact: Partial<ParsedContact> = {};

  for (const field of CONTACT_FIELDS) {
    const next = source[field];
    if (typeof next === 'string' && next.trim()) {
      contact[field] = next;
    }
  }

  const name = contactName(contact as ParsedContact);
  if (!name) return null;
  contact.name = name;
  return contact as ParsedContact;
}

/** Merge contacts, keeping the first entry per name (case-insensitive). */
export function mergeImportedContacts(
  existing: ParsedContact[],
  incoming: ParsedContact[],
): ParsedContact[] {
  const merged: ParsedContact[] = [];
  const seen = new Set<string>();

  for (const contact of [...existing, ...incoming]) {
    const sanitized = sanitizeContact(contact);
    if (!sanitized) continue;
    const key = contactKey(sanitized);
    if (seen.has(key)) continue;
    seen.add(key);
    merged.push(sanitized);
  }

  return merged;
}

export function loadImportedContacts(): ParsedContact[] {
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(IMPORTED_CONTACTS_KEY);
  } catch {
    return [];
  }
  if (!raw) return [];

  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return mergeImportedContacts([], parsed as ParsedContact[]);
  } catch {
    return [];
  }
}

function persist(contacts: ParsedContact[]): void {
  try {
    localStorage.setItem(IMPORTED_CONTACTS_KEY, JSON.stringify(contacts));
  } catch {
    void 0;
  }
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event(IMPORTED_CONTACTS_CHANGED_EVENT));
  }
}

/** Add contacts to the stored list, skipping names that already exist. */
export function addImportedContacts(contacts: ParsedContact[]): ParsedContact[] {
  const merged = mergeImportedContacts(loadImportedContacts(), contacts);
  persist(merged);
  return merged;
}

export function saveImportedContacts(contacts: ParsedContact[]): ParsedContact[] {
  const next = mergeImportedContacts([], contacts);
  persist(next);
  return next;
}

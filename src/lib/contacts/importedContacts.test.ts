/// <reference types="vitest/globals" />

import { describe, it, expect, beforeEach } from 'vitest';
import {
  IMPORTED_CONTACTS_KEY,
  addImportedContacts,
  loadImportedContacts,
  mergeImportedContacts,
} from './importedContacts';
import type { ParsedContact } from './vcfParser';

beforeEach(() => {
  localStorage.clear();
});

describe('importedContacts', () => {
  it('returns an empty list when nothing is stored', () => {
    expect(loadImportedContacts()).toEqual([]);
  });

  it('persists imported contacts and reloads them', () => {
    addImportedContacts([
      { name: 'Ada Lovelace', phone: '+380501112233' },
      { name: 'Grace Hopper', email: 'grace@example.com', nickname: 'amazing' },
    ]);

    expect(loadImportedContacts()).toEqual([
      { name: 'Ada Lovelace', phone: '+380501112233' },
      { name: 'Grace Hopper', email: 'grace@example.com', nickname: 'amazing' },
    ]);
    expect(JSON.parse(localStorage.getItem(IMPORTED_CONTACTS_KEY)!)).toHaveLength(2);
  });

  it('keeps existing entries and skips duplicate names on re-import', () => {
    addImportedContacts([{ name: 'Ada Lovelace', phone: '+380501112233' }]);
    const merged = addImportedContacts([
      { name: 'ada lovelace', phone: '+380509998877' },
      { name: 'Alan Turing', phone: '+380507776655' },
    ]);

    expect(merged).toHaveLength(2);
    expect(merged[0].phone).toBe('+380501112233');
    expect(merged[1].name).toBe('Alan Turing');
  });

  it('ignores corrupt or malformed storage', () => {
    localStorage.setItem(IMPORTED_CONTACTS_KEY, '{not json');
    expect(loadImportedContacts()).toEqual([]);

    localStorage.setItem(IMPORTED_CONTACTS_KEY, JSON.stringify([{ phone: '' }, { name: 42 }]));
    expect(loadImportedContacts()).toEqual([]);
  });

  it('falls back to the phone number when a name is missing', () => {
    const merged = mergeImportedContacts([], [{ name: '', phone: '+380501112233' } as ParsedContact]);
    expect(merged).toEqual([{ name: '+380501112233', phone: '+380501112233' }]);
  });
});

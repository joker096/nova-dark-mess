import { beforeEach, describe, expect, it } from 'vitest';
import {
  IMPORTED_CONTACTS_KEY,
  getImportedContacts,
  hydrateImportedContacts,
  resetImportedContactsStore,
  setImportedContacts,
  type ImportedContactsPersistence,
} from './importedContactsStore';

function makeDb(initial: unknown = null) {
  const data = new Map<string, unknown>();
  if (initial !== null) data.set(IMPORTED_CONTACTS_KEY, initial);
  const db: ImportedContactsPersistence & { data: Map<string, unknown>; ready: boolean; failSave: boolean } = {
    data,
    ready: true,
    failSave: false,
    isReady: () => db.ready,
    loadSetting: async <T,>(key: string) => (data.has(key) ? (data.get(key) as T) : null),
    saveSetting: async (key, value) => {
      if (db.failSave) throw new Error('db write failed');
      data.set(key, JSON.parse(JSON.stringify(value)));
    },
  };
  return db;
}
const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

describe('importedContactsStore', () => {
  beforeEach(() => {
    resetImportedContactsStore();
    localStorage.clear();
  });

  it('keeps contacts in memory only and never writes plaintext storage without a vault', () => {
    setImportedContacts([{ name: 'Ann', phone: '+100' }]);
    expect(getImportedContacts()).toEqual([{ name: 'Ann', phone: '+100' }]);
    expect(localStorage.length).toBe(0);
  });

  it('loads stored contacts after unlock and ignores malformed entries', async () => {
    const db = makeDb([{ name: 'Bob' }, { phone: 'no-name' }, 'junk']);
    await hydrateImportedContacts(db);
    expect(getImportedContacts()).toEqual([{ name: 'Bob' }]);
  });

  it('merges contacts imported before unlock finished and saves them', async () => {
    setImportedContacts([{ name: 'Early' }, { name: 'Bob', note: 'dup' }]);
    const db = makeDb([{ name: 'Bob' }]);
    await hydrateImportedContacts(db);
    expect(getImportedContacts().map((c) => c.name)).toEqual(['Bob', 'Early']);
    expect((db.data.get(IMPORTED_CONTACTS_KEY) as unknown[]).length).toBe(2);
  });

  it('preserves same-name contacts with distinct phone numbers during unlock hydration', async () => {
    setImportedContacts([{ name: 'Alex', phone: '+10000000002' }]);
    const db = makeDb([{ name: 'Alex', phone: '+10000000001' }]);
    await hydrateImportedContacts(db);
    expect(getImportedContacts()).toEqual([
      { name: 'Alex', phone: '+10000000001' },
      { name: 'Alex', phone: '+10000000002' },
    ]);
    expect(db.data.get(IMPORTED_CONTACTS_KEY)).toEqual(getImportedContacts());
  });

  it('clears decrypted contacts and unbinds the old vault on reset', async () => {
    const db = makeDb();
    await hydrateImportedContacts(db);
    setImportedContacts([{ name: 'Old account contact', phone: '+100' }]);
    await flush();

    resetImportedContactsStore();
    expect(getImportedContacts()).toEqual([]);

    setImportedContacts([{ name: 'New session contact', phone: '+200' }]);
    await flush();
    expect(db.data.get(IMPORTED_CONTACTS_KEY)).toEqual([
      { name: 'Old account contact', phone: '+100' },
    ]);
    expect(localStorage.length).toBe(0);
  });

  it('writes changes to the vault and survives a write failure in memory', async () => {
    const db = makeDb();
    await hydrateImportedContacts(db);
    setImportedContacts([{ name: 'Cy' }]);
    await flush();
    expect(db.data.get(IMPORTED_CONTACTS_KEY)).toEqual([{ name: 'Cy' }]);
    db.failSave = true;
    setImportedContacts([{ name: 'Cy' }, { name: 'Di' }]);
    await flush();
    expect(getImportedContacts().map((c) => c.name)).toEqual(['Cy', 'Di']);
    expect(localStorage.length).toBe(0);
  });
});

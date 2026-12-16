import { describe, it, expect } from 'vitest';
import { parseVCF, matchContactsWithChats, mergeImportedContacts, ParsedContact } from './vcfParser';

describe('VCF Parser', () => {
  const sampleVCF3 = `BEGIN:VCARD
VERSION:3.0
FN:John Doe
N:Doe;John;;;
TEL;TYPE=CELL:+1-555-123-4567
EMAIL:john.doe@example.com
NICKNAME:JD
NOTE:Friend from college
END:VCARD`;

  const sampleVCF4 = `BEGIN:VCARD
VERSION:4.0
FN:Jane Smith
N:Smith;Jane;;;
TEL;TYPE=HOME,VOICE:+44 20 7946 0958
EMAIL:jane.smith@company.co.uk
ORG:Acme Corp
TITLE:Engineer
END:VCARD`;

  const sampleMultiVCF = `BEGIN:VCARD
VERSION:3.0
FN:Alice Johnson
TEL:+1-555-000-1111
END:VCARD
BEGIN:VCARD
VERSION:3.0
FN:Bob Wilson
TEL:+1-555-000-2222
EMAIL:bob@test.com
END:VCARD`;

  const vcfWithFolding = `BEGIN:VCARD
VERSION:3.0
FN:Long Name That Gets
 Folded Across Multiple
 Lines
TEL:+1-555-999-8888
END:VCARD`;

  it('parses vCard 3.0 with basic fields', () => {
    const result = parseVCF(sampleVCF3);
    expect(result.contacts).toHaveLength(1);
    expect(result.errors).toHaveLength(0);
    const contact = result.contacts[0];
    expect(contact.name).toBe('John Doe');
    expect(contact.phone).toBe('+15551234567');
    expect(contact.email).toBe('john.doe@example.com');
    expect(contact.nickname).toBe('JD');
    expect(contact.note).toBe('Friend from college');
  });

  it('parses vCard 4.0', () => {
    const result = parseVCF(sampleVCF4);
    expect(result.contacts).toHaveLength(1);
    const contact = result.contacts[0];
    expect(contact.name).toBe('Jane Smith');
    expect(contact.phone).toBe('+442079460958');
    expect(contact.email).toBe('jane.smith@company.co.uk');
  });

  it('parses multiple vCards in one file', () => {
    const result = parseVCF(sampleMultiVCF);
    expect(result.contacts).toHaveLength(2);
    expect(result.contacts[0].name).toBe('Alice Johnson');
    expect(result.contacts[1].name).toBe('Bob Wilson');
  });

  it('handles line folding', () => {
    const result = parseVCF(vcfWithFolding);
    expect(result.contacts).toHaveLength(1);
    expect(result.contacts[0].name).toBe('Long Name That Gets Folded Across Multiple Lines');
  });

  it('prefers FN over an earlier structured N field', () => {
    const result = parseVCF(`BEGIN:VCARD
VERSION:3.0
N:Doe;John;;;
FN:John Doe
TEL:+1-555-123-4567
END:VCARD`);
    expect(result.contacts[0].name).toBe('John Doe');
  });

  it('formats the structured N field when FN is absent', () => {
    const result = parseVCF(`BEGIN:VCARD
VERSION:3.0
N:Doe;John;Quincy;Dr.;Jr.
END:VCARD`);
    expect(result.contacts[0].name).toBe('Dr. John Quincy Doe Jr.');
  });

  it('generates nickname from name when not provided', () => {
    const vcf = `BEGIN:VCARD
VERSION:3.0
FN:Mary Jane Watson
TEL:+1-555-777-6666
END:VCARD`;
    const result = parseVCF(vcf);
    expect(result.contacts[0].nickname).toBe('MW');
  });

  it('handles missing fields gracefully', () => {
    const vcf = `BEGIN:VCARD
VERSION:3.0
FN:Minimal Contact
END:VCARD`;
    const result = parseVCF(vcf);
    expect(result.contacts).toHaveLength(1);
    expect(result.contacts[0].name).toBe('Minimal Contact');
    expect(result.contacts[0].phone).toBeUndefined();
    expect(result.contacts[0].email).toBeUndefined();
  });

  it('returns error for empty/invalid input', () => {
    const result = parseVCF('');
    expect(result.contacts).toHaveLength(0);
    expect(result.errors).toContain('No valid vCard found in file');
  });

  it('reports non-vCard text instead of silently returning an empty result', () => {
    const result = parseVCF('This file does not contain a vCard.');
    expect(result.contacts).toHaveLength(0);
    expect(result.errors).toContain('No valid vCard found in file');
  });

  it('reports vCards that have neither a display name nor a phone number', () => {
    const result = parseVCF(`BEGIN:VCARD
VERSION:3.0
EMAIL:missing-identity@example.com
END:VCARD`);
    expect(result.contacts).toHaveLength(0);
    expect(result.errors).toContain('Skipped vCard without a name or phone number');
  });

  it('keeps phone-only vCards displayable and persistable', () => {
    const result = parseVCF(`BEGIN:VCARD
VERSION:3.0
TEL:+1-555-123-4567
END:VCARD`);
    expect(result.contacts).toEqual([
      expect.objectContaining({ name: '+15551234567', phone: '+15551234567' }),
    ]);
  });

  it('cleans phone numbers correctly', () => {
    const vcf = `BEGIN:VCARD
VERSION:3.0
FN:Test User
TEL:+1 (555) 123-4567
END:VCARD`;
    const result = parseVCF(vcf);
    expect(result.contacts[0].phone).toBe('+15551234567');
  });
});

describe('Imported contact merging', () => {
  it('deduplicates by normalized phone or email, including duplicates in one file', () => {
    const existing: ParsedContact[] = [{ name: 'Alice', phone: '+1 (555) 123-4567' }];
    const incoming: ParsedContact[] = [
      { name: 'Alice Duplicate', phone: '+15551234567' },
      { name: 'Bob', email: 'BOB@example.com' },
      { name: 'Robert', email: 'bob@example.com' },
      { name: 'Charlie', phone: '+442079460958' },
    ];
    expect(mergeImportedContacts(existing, incoming)).toEqual([
      existing[0],
      incoming[1],
      incoming[3],
    ]);
  });

  it('does not collapse same-name contacts with different phone numbers', () => {
    const first = { name: 'Alex', phone: '+10000000001' };
    const second = { name: 'Alex', phone: '+10000000002' };
    expect(mergeImportedContacts([first], [second])).toEqual([first, second]);
  });

  it('uses the name as a fallback only when both contacts lack phone and email', () => {
    expect(mergeImportedContacts(
      [{ name: 'Sam' }],
      [{ name: ' sam ' }, { name: 'Sam', phone: '+123' }],
    )).toEqual([{ name: 'Sam' }, { name: 'Sam', phone: '+123' }]);
  });
});

describe('Contact Matching', () => {
  const existingChats = [
    { id: 'katie', name: 'Katie Rogers', phone: '+1-555-123-4567', nickname: '@katie' },
    { id: 'kurt', name: 'Kurt Williamson', phone: '+44-20-7946-0958', nickname: '@kurt' },
    { id: 'stacy', name: 'Stacy Roberts', nickname: '@stacy' },
  ];

  const importedContacts: ParsedContact[] = [
    { name: 'Katie Rogers', phone: '+15551234567', nickname: 'KR' },
    { name: 'Kurt Williamson', phone: '+442079460958', nickname: 'KW' },
    { name: 'New Person', phone: '+1-555-000-0000', nickname: 'NP' },
    { name: 'Stacy Roberts', nickname: 'SR' },
  ];

  it('matches contacts by phone number', () => {
    const matches = matchContactsWithChats(importedContacts, existingChats);
    expect(matches[0].matchType).toBe('phone');
    expect(matches[0].matchedChatId).toBe('katie');
    expect(matches[1].matchType).toBe('phone');
    expect(matches[1].matchedChatId).toBe('kurt');
  });

  it('matches contacts by name when phone not available', () => {
    const matches = matchContactsWithChats(importedContacts, existingChats);
    expect(matches[3].matchType).toBe('name');
    expect(matches[3].matchedChatId).toBe('stacy');
  });

  it('returns none for unknown contacts', () => {
    const matches = matchContactsWithChats(importedContacts, existingChats);
    expect(matches[2].matchType).toBe('none');
    expect(matches[2].matchedChatId).toBeUndefined();
  });
});
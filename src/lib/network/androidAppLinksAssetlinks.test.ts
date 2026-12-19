import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const statements = JSON.parse(
  readFileSync(resolve(process.cwd(), 'public/.well-known/assetlinks.json'), 'utf8'),
) as Array<{
  relation?: string[];
  target?: {
    namespace?: string;
    package_name?: string;
    sha256_cert_fingerprints?: string[];
  };
}>;

describe('Android Digital Asset Links statement list', () => {
  it('is a JSON statement array (an empty array deliberately means not yet verified)', () => {
    expect(Array.isArray(statements)).toBe(true);
  });

  it('only contains valid Mess&Anger Android app association statements', () => {
    for (const statement of statements) {
      expect(statement.relation).toContain('delegate_permission/common.handle_all_urls');
      expect(statement.target?.namespace).toBe('android_app');
      expect(statement.target?.package_name).toBe('com.messanger.e2e');
      expect(statement.target?.sha256_cert_fingerprints?.length).toBeGreaterThan(0);
      for (const fingerprint of statement.target?.sha256_cert_fingerprints ?? []) {
        expect(fingerprint).toMatch(/^([0-9A-Fa-f]{2}:){31}[0-9A-Fa-f]{2}$/);
      }
    }
  });
});

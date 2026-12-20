import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { DEFAULT_PUBLIC_APP_URL } from './publicAppUrl';

const androidManifest = readFileSync(
  resolve(process.cwd(), 'src-tauri/gen/android/app/src/main/AndroidManifest.xml'),
  'utf8',
);

describe('Android App Links manifest', () => {
  it('requests Android window resize for native keyboard insets', () => {
    expect(androidManifest).toMatch(
      /<activity\\b(?=[^>]*\\bandroid:name="\\.MainActivity")[^>]*\\bandroid:windowSoftInputMode="adjustResize"/s,
    );
  });

  it('uses the canonical app host and never claims the retired domain', () => {
    const canonicalHost = new URL(DEFAULT_PUBLIC_APP_URL).hostname;

    expect(androidManifest).toContain(`android:host="${canonicalHost}"`);
    expect(androidManifest).toContain('android:autoVerify="true"');
    expect(androidManifest).not.toContain('mess.cvr.name');
  });
});

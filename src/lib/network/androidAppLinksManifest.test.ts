import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { DEFAULT_PUBLIC_APP_URL } from './publicAppUrl';

const androidManifest = readFileSync(
  resolve(process.cwd(), 'src-tauri/gen/android/app/src/main/AndroidManifest.xml'),
  'utf8',
);
const androidMainActivity = readFileSync(
  resolve(process.cwd(), 'src-tauri/gen/android/app/src/main/java/com/messanger/e2e/MainActivity.kt'),
  'utf8',
);

describe('Android App Links manifest', () => {
  it('requests Android window resize for native keyboard insets', () => {
    expect(androidManifest).toContain('android:windowSoftInputMode="adjustResize"');
  });

  it('applies the IME bottom inset to the edge-to-edge WebView content', () => {
    expect(androidMainActivity).toContain(
      'insets.getInsets(WindowInsetsCompat.Type.ime())',
    );
    expect(androidMainActivity).toContain('val decor = window.decorView');
    expect(androidMainActivity).toContain(
      'ViewCompat.setOnApplyWindowInsetsListener(decor)',
    );
    expect(androidMainActivity).toContain(
      'maxOf(bars.bottom, cutout.bottom, ime.bottom)',
    );
    expect(androidMainActivity).toContain('WindowInsetsCompat.CONSUMED');
  });

  it('uses the canonical app host and never claims the retired domain', () => {
    const canonicalHost = new URL(DEFAULT_PUBLIC_APP_URL).hostname;

    expect(androidManifest).toContain(`android:host="${canonicalHost}"`);
    expect(androidManifest).toContain('android:autoVerify="true"');
    expect(androidManifest).not.toContain('mess.cvr.name');
  });
});

import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const read = (path: string) => readFileSync(resolve(process.cwd(), path), 'utf8');
const androidManifest = read('src-tauri/gen/android/app/src/main/AndroidManifest.xml');
const androidActivity = read('src-tauri/gen/android/app/src/main/java/com/messanger/e2e/MainActivity.kt');
const indexHtml = read('index.html');
const tauriConfig = read('src-tauri/tauri.conf.json');
const server = read('server.js');

describe('Android App Links and native IME configuration', () => {
  it('uses the canonical app host and never registers the retired host', () => {
    expect(androidManifest).toContain('android:host="app.130.49.175.224.nip.io"');
    expect(androidManifest).not.toContain('mess.cvr.name');
    expect(indexHtml).not.toContain('mess.cvr.name');
    expect(tauriConfig).not.toContain('mess.cvr.name');
    expect(server).not.toContain('mess.cvr.name');
  });

  it('requests Android window resize for the native keyboard', () => {
    expect(androidManifest).toContain('android:windowSoftInputMode="adjustResize"');
    expect(indexHtml).toContain('interactive-widget=resizes-content');
  });

  it('passes IME insets to WebView while avoiding duplicate system-bar padding', () => {
    expect(androidActivity).toContain('WindowInsetsCompat.Builder(insets)');
    expect(androidActivity).toContain('WindowInsetsCompat.Type.systemBars() or WindowInsetsCompat.Type.displayCutout()');
    expect(androidActivity).toContain('.setInsets(safeAreaTypes, Insets.NONE)');
    expect(androidActivity).not.toContain('WindowInsetsCompat.CONSUMED');
  });
});

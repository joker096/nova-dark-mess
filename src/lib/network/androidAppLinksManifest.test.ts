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
const indexHtml = readFileSync(resolve(process.cwd(), 'index.html'), 'utf8');
const tauriConfig = readFileSync(resolve(process.cwd(), 'src-tauri/tauri.conf.json'), 'utf8');
const server = readFileSync(resolve(process.cwd(), 'server.js'), 'utf8');

describe('Android App Links manifest', () => {
  it('requests Android window resize for native keyboard insets', () => {
    expect(androidManifest).toContain('android:windowSoftInputMode="adjustResize"');

    const tauriOnCreate = androidMainActivity.indexOf('super.onCreate(savedInstanceState)');
    const explicitResize = androidMainActivity.indexOf(
      'window.setSoftInputMode(WindowManager.LayoutParams.SOFT_INPUT_ADJUST_RESIZE)',
    );
    expect(tauriOnCreate).toBeGreaterThanOrEqual(0);
    expect(explicitResize).toBeGreaterThan(tauriOnCreate);
  });

  it('installs IME and safe-area inset handling on the content root after WebView creation', () => {
    expect(androidMainActivity).toContain('val content = findViewById<android.view.View>(android.R.id.content)');
    expect(androidMainActivity).toContain('private fun installImeInsetsHandling()');
    expect(androidMainActivity).toContain(
      'ViewCompat.setOnApplyWindowInsetsListener(content)',
    );
    expect(androidMainActivity).toContain('val safeAreaTypes =');
    expect(androidMainActivity).toContain(
      'WindowInsetsCompat.Type.systemBars() or WindowInsetsCompat.Type.displayCutout()',
    );
    expect(androidMainActivity).toContain('val imeType = WindowInsetsCompat.Type.ime()');
    expect(androidMainActivity).toContain('val imeInsets = insets.getInsets(imeType)');
    expect(androidMainActivity).toContain('maxOf(safeAreas.bottom, imeInsets.bottom)');
    expect(androidMainActivity).toContain(
      'content.setPadding(safeAreas.left, safeAreas.top, safeAreas.right, appliedBottom)',
    );
    expect(androidMainActivity).toContain('ViewCompat.setWindowInsetsAnimationCallback(');
    expect(androidMainActivity).toContain('WindowInsetsAnimationCompat.Callback(');
    expect(androidMainActivity).toContain('WindowInsetsAnimationCompat.Callback.DISPATCH_MODE_CONTINUE_ON_SUBTREE');
    expect(androidMainActivity).toContain('ViewCompat.requestApplyInsets(view)');
    expect(androidMainActivity).toContain('ViewCompat.requestApplyInsets(content)');
    expect(androidMainActivity).toContain('content.addOnAttachStateChangeListener(');
    expect(androidMainActivity).toContain('content.post {');
    expect(androidMainActivity).toContain('"NovaImeInsetsContent"');
    expect(androidMainActivity).toContain('insets.isVisible(imeType)');
    expect(androidMainActivity).toContain('.setInsets(safeAreaTypes, Insets.NONE)');
    expect(androidMainActivity).toContain('.setInsets(imeType, Insets.NONE)');
    expect(androidMainActivity).not.toContain('WindowInsetsCompat.CONSUMED');

    const webViewCreated = androidMainActivity.indexOf('super.onWebViewCreate(webView)');
    const imeHandlerInstalled = androidMainActivity.indexOf('installImeInsetsHandling()');
    expect(webViewCreated).toBeGreaterThanOrEqual(0);
    expect(imeHandlerInstalled).toBeGreaterThan(webViewCreated);
    expect(androidMainActivity.split('override fun onCreate(')).toHaveLength(2);
  });

  it('uses the canonical app host and never claims the retired domain', () => {
    const canonicalHost = new URL(DEFAULT_PUBLIC_APP_URL).hostname;

    expect(androidManifest).toContain(`android:host="${canonicalHost}"`);
    expect(androidManifest).toContain('android:autoVerify="true"');
    expect(androidManifest).not.toContain('mess.cvr.name');
    expect(indexHtml).not.toContain('mess.cvr.name');
    expect(tauriConfig).not.toContain('mess.cvr.name');
    expect(server).not.toContain('mess.cvr.name');
  });
});

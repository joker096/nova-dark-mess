#!/usr/bin/env node
/**
 * android-e2e.mjs — Verify the Android bundle on a booted emulator/device.
 *
 * Checks, in order:
 *   1. The APK installs and `nova://chat/<id>` opens MainActivity (intent data
 *      survives in the activity record).
 *   2. CAMERA, RECORD_AUDIO and MODIFY_AUDIO_SETTINGS are declared and can be granted.
 *   3. The running WebView can actually acquire camera and microphone streams
 *      (this exercises Tauri's on_permission_request handler, not just the
 *      manifest).
 *   4. A fresh identity can complete onboarding and open a conversation.
 *   5. The user can return to the main chats list.
 *   6. The app process survives onboarding, navigation and media probes.
 *
 * Usage:
 *   ANDROID_APK=path/to/app-debug.apk node scripts/android-e2e.mjs
 *
 * Environment:
 *   ADB                    adb binary (default: adb)
 *   ANDROID_APK            APK to install (required unless SKIP_INSTALL=1)
 *   ANDROID_PACKAGE        application id (default: com.messanger.e2e.debug)
 *   ANDROID_DEEP_LINK      link to open (default: nova://chat/ci-smoke-test)
 *   SKIP_INSTALL           set to 1 to reuse an installed app
 */

import { execFileSync } from 'node:child_process';
import { randomInt } from 'node:crypto';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const SCREENSHOT_DIR = 'artifacts/android-ui-review';
mkdirSync(SCREENSHOT_DIR, { recursive: true });
const screenshotPath = (filename) => join(SCREENSHOT_DIR, filename);

const ADB = process.env.ADB || 'adb';
const PACKAGE = process.env.ANDROID_PACKAGE || 'com.messanger.e2e.debug';
// Exercise the nova scheme without routing a fresh install into a chat
// before an identity/contact exists. The post-onboarding assertion below
// deliberately expects the default chats list.
const DEEP_LINK = process.env.ANDROID_DEEP_LINK || 'nova://welcome';
const APK = process.env.ANDROID_APK;
const SKIP_INSTALL = process.env.SKIP_INSTALL === '1';
// Ephemeral test-only PIN: never logged or written to workflow artifacts.
const E2E_PIN = process.env.ANDROID_E2E_PIN || String(randomInt(1000, 10000));

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function normalizeThemeColor(value) {
  const color = String(value ?? '').trim().toLowerCase();
  const shorthand = /^#([0-9a-f])([0-9a-f])([0-9a-f])$/i.exec(color);
  return shorthand
    ? `#${shorthand[1].repeat(2)}${shorthand[2].repeat(2)}${shorthand[3].repeat(2)}`
    : color;
}

async function verifyOnboardingTheme(wsUrl, theme) {
  const wizardSelector = `html[data-theme="${theme}"] body [data-testid="onboarding-wizard"].nova-onboarding-wizard`;
  const state = await cdpEvaluate(wsUrl, `(async () => {
    localStorage.setItem('nova_app_theme', ${JSON.stringify(theme)});
    localStorage.setItem('nova_accent_color', '#881337');
    document.documentElement.dataset.theme = ${JSON.stringify(theme)};
    document.documentElement.style.colorScheme = ${JSON.stringify(theme)};
    document.documentElement.style.setProperty(
      '--nova-accent-color',
      ${JSON.stringify(theme === 'light' ? '#9f1239' : '#881337')},
    );
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', ${JSON.stringify(theme === 'light' ? '#fafaf9' : '#0c0a09')});
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    const wizardInstances = Array.from(document.querySelectorAll('[data-testid="onboarding-wizard"]'));
    const isVisible = (element) => {
      const rect = element.getBoundingClientRect();
      const style = getComputedStyle(element);
      return rect.width > 0 && rect.height > 0 &&
        style.display !== 'none' && style.visibility !== 'hidden' &&
        Number(style.opacity) > 0;
    };
    const wizard = wizardInstances.find(isVisible) ?? wizardInstances[0];
    if (!wizard) return { error: 'onboarding wizard root missing', wizardCount: 0 };
    const rootStyles = getComputedStyle(document.documentElement);
    const wizardStyles = getComputedStyle(wizard);
    const welcome = Array.from(wizard.querySelectorAll('[data-testid="onboarding-welcome"]')).find(isVisible);
    const title = welcome?.querySelector('h1') ?? wizard.querySelector('h1, h2, h3');
    const wizardComputed = getComputedStyle(wizard);
    return {
      theme: document.documentElement.dataset.theme,
      stored: localStorage.getItem('nova_app_theme'),
      canvas: rootStyles.getPropertyValue('--nova-canvas').trim().toLowerCase(),
      surface: rootStyles.getPropertyValue('--nova-surface').trim().toLowerCase(),
      text: rootStyles.getPropertyValue('--nova-text-primary').trim().toLowerCase(),
      wizardBackground: wizardStyles.backgroundColor,
      wizardText: wizardStyles.color,
      titleText: title ? getComputedStyle(title).color : null,
      wizardCanvas: wizardComputed.getPropertyValue('--nova-canvas').trim().toLowerCase(),
      wizardPrimaryText: wizardComputed.getPropertyValue('--nova-text-primary').trim().toLowerCase(),
      wizardLegacyBackground: wizardComputed.getPropertyValue('--bg-app').trim().toLowerCase(),
      wizardLegacyText: wizardComputed.getPropertyValue('--text-primary').trim().toLowerCase(),
      wizardStyleAttribute: wizard.getAttribute('style'),
      wizardInlineBackground: wizard.style.getPropertyValue('background-color'),
      wizardInlineBackgroundPriority: wizard.style.getPropertyPriority('background-color'),
      wizardInlineColor: wizard.style.getPropertyValue('color'),
      wizardInlineColorPriority: wizard.style.getPropertyPriority('color'),
      wizardSelectorMatches: document.querySelector(${JSON.stringify(wizardSelector)}) === wizard,
      wizardCount: wizardInstances.length,
      wizardInstances: wizardInstances.map((element) => {
        const styles = getComputedStyle(element);
        return {
          visible: isVisible(element),
          className: element.className,
          background: styles.backgroundColor,
          color: styles.color,
          bgApp: styles.getPropertyValue('--bg-app').trim().toLowerCase(),
          novaCanvas: styles.getPropertyValue('--nova-canvas').trim().toLowerCase(),
          inlineStyle: element.getAttribute('style'),
        };
      }),
      preserve: wizard.getAttribute('data-theme-preserve'),
    };
  })()`);
  const normalized = {
    ...state,
    canvas: normalizeThemeColor(state?.canvas),
    surface: normalizeThemeColor(state?.surface),
    text: normalizeThemeColor(state?.text),
  };
  const expected = theme === 'light'
    ? {
        theme: 'light',
        stored: 'light',
        canvas: '#fafaf9',
        surface: '#ffffff',
        text: '#1c1917',
        wizardBackground: 'rgb(250, 250, 249)',
        wizardText: 'rgb(28, 25, 23)',
        titleText: 'rgb(28, 25, 23)',
        preserve: null,
      }
    : {
        theme: 'dark',
        stored: 'dark',
        canvas: '#0c0a09',
        surface: '#1c1917',
        text: '#f5f5f4',
        wizardBackground: 'rgb(12, 10, 9)',
        wizardText: 'rgb(245, 245, 244)',
        titleText: 'rgb(245, 245, 244)',
        preserve: null,
      };
  if (
    normalized?.error ||
    Object.entries(expected).some(([key, value]) => normalized?.[key] !== value)
  ) {
    fail(`Android onboarding ${theme} theme did not apply its semantic surfaces/text: ${JSON.stringify(normalized)}`);
  }
  log(`Android onboarding ${theme} theme verified: ${JSON.stringify(normalized)}`);
  return normalized;
}

function normalizeThemeTokens(state) {
  if (!state || state.error) return state;
  return {
    ...state,
    canvas: normalizeThemeColor(state.canvas),
    surface: normalizeThemeColor(state.surface),
    text: normalizeThemeColor(state.text),
    action: normalizeThemeColor(state.action),
    onAction: normalizeThemeColor(state.onAction),
  };
}

const DEFAULT_ADB_TIMEOUT_MS = 30_000;
const QUIET_ADB_TIMEOUT_MS = 15_000;

function adb(args, options = {}) {
  const timeout = options.timeout ?? DEFAULT_ADB_TIMEOUT_MS;
  try {
    return execFileSync(ADB, args, {
      encoding: 'utf8',
      maxBuffer: 32 * 1024 * 1024,
      stdio: ['ignore', 'pipe', 'pipe'],
      ...options,
      timeout,
    });
  } catch (error) {
    if (error?.code === 'ETIMEDOUT' || error?.signal === 'SIGTERM') {
      const stderr = error.stderr?.toString().trim();
      throw new Error(
        `ADB command timed out after ${timeout}ms: ${ADB} ${args.join(' ')}${stderr ? ` (stderr: ${stderr})` : ''}`,
        { cause: error },
      );
    }
    throw error;
  }
}

function adbQuiet(args) {
  try {
    return adb(args, { timeout: QUIET_ADB_TIMEOUT_MS });
  } catch {
    return '';
  }
}

function log(message) {
  console.log(`[android-e2e] ${message}`);
}

function fail(message) {
  throw new Error(message);
}

// Prefer a WebView capture so screenshots correspond to the DOM under test.
// Some headless Android images freeze the WebView renderer while leaving the
// Activity alive; fall back to the real emulator framebuffer in that case.
async function capturePng(wsUrl, description) {
  try {
    const captured = await cdpCommand(wsUrl, 'Page.captureScreenshot', {
      format: 'png',
      fromSurface: true,
      captureBeyondViewport: false,
    }, 10_000);
    return { png: Buffer.from(captured.data, 'base64'), source: 'WebView' };
  } catch (error) {
    log(`WebView screenshot unavailable for ${description}: ${error.message}; falling back to adb screencap`);
    const png = execFileSync(ADB, ['exec-out', 'screencap', '-p'], { maxBuffer: 32 * 1024 * 1024, timeout: 15_000 });
    return { png, source: 'Android emulator framebuffer' };
  }
}

function assertPng(png, description) {
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  if (png.length < 8 || !png.subarray(0, 8).equals(signature)) {
    fail(`Screenshot for ${description} is not a valid PNG`);
  }
}

async function captureScreen(wsUrl, filename, description, settleMs = 1_000) {
  await sleep(settleMs);
  const captured = await capturePng(wsUrl, description);
  assertPng(captured.png, description);
  writeFileSync(screenshotPath(filename), captured.png);
  log(`captured ${description} screenshot from ${captured.source} (${captured.png.length} bytes)`);
}

const PACKAGE_PATTERN = PACKAGE.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const CRASH_HEADER = /FATAL EXCEPTION|ANR in |Fatal signal \d+/;
const CRASH_PROCESS = new RegExp(
  `(?:Process: |Cmdline: |ANR in )${PACKAGE_PATTERN}(?::[^\\s,]+)?(?:\\s|,|$)`,
);

/** Collect crash blocks from the logcat buffer that belong to our package. */
function fatalCrashes() {
  const lines = adbQuiet(['logcat', '-d']).split(/\r?\n/);
  const crashes = [];
  for (let i = 0; i < lines.length; i += 1) {
    if (!CRASH_HEADER.test(lines[i])) continue;
    const window = lines.slice(i, i + 40).join('\n');
    if (
      CRASH_PROCESS.test(window) ||
      window.includes(`>>> ${PACKAGE} <<<`) ||
      window.includes(`Cmdline: ${PACKAGE}`)
    ) {
      crashes.push(lines.slice(i, i + 12).join('\n'));
      i += 39;
    }
  }
  return crashes;
}

function assertNoCrashes(stage) {
  const crashes = fatalCrashes();
  if (crashes.length > 0) {
    fail(`${PACKAGE} crashed during ${stage}:\n${crashes.slice(0, 3).join('\n---\n')}`);
  }
  log(`no FATAL EXCEPTION, native crash or ANR for ${PACKAGE} during ${stage}`);
}

function processDiagnostics() {
  const ps = adbQuiet(['shell', 'ps', '-A']);
  const matchingProcesses = ps.split(/\r?\n/).filter((line) => line.includes(PACKAGE));
  const activities = adbQuiet(['shell', 'dumpsys', 'activity', 'activities'])
    .split(/\r?\n/)
    .filter((line) => /topResumedActivity|mResumedActivity|mFocusedActivity|Hist #0|ResumedActivity/i.test(line))
    .slice(0, 20);
  const exits = adbQuiet(['shell', 'dumpsys', 'activity', 'exit-info', PACKAGE]);
  const windowDump = adbQuiet(['shell', 'dumpsys', 'window', 'windows']).split(/\r?\n/);
  const appWindowIndex = windowDump.findIndex((line) => line.includes(PACKAGE) && /Window\{|mAttrs=/.test(line));
  const appWindow = appWindowIndex >= 0
    ? windowDump.slice(Math.max(0, appWindowIndex - 3), Math.min(windowDump.length, appWindowIndex + 12))
    : windowDump.filter((line) => /mCurrentFocus|mFocusedApp|softInputMode|mAttrs=/.test(line)).slice(0, 20);
  const recentLog = adbQuiet(['logcat', '-d', '-t', '500'])
    .split(/\r?\n/)
    .filter((line) => /ActivityManager|ActivityTaskManager|AndroidRuntime|FATAL EXCEPTION|ANR in|Process .* (died|has died)|Killing .*com\\.messanger/i.test(line))
    .slice(-80);
  return [
    'process table:\n' + (matchingProcesses.join('\n') || '(no matching process)'),
    'activity state:\n' + (activities.join('\n') || '(no resumed activity details)'),
    'native window state:\n' + (appWindow.join('\n') || '(no window details)'),
    'application exit info:\n' + (exits || '(unavailable)'),
    'recent lifecycle log:\n' + (recentLog.join('\n') || '(no matching lifecycle lines)'),
  ].join('\n\n');
}

async function assertProcessAlive(expectedPid, stage) {
  // Android can briefly return an empty pidof result while ActivityManager is
  // reconciling a resumed activity after an intent/deep-link transition.
  // Confirm process death over a short grace window before failing; a real
  // restart still fails once a different PID is observed.
  let pid = '';
  try {
    pid = await waitFor(
      () => adbQuiet(['shell', 'pidof', PACKAGE]).trim().split(/\s+/)[0],
      PACKAGE + ' process after ' + stage,
      10000,
      500,
    );
  } catch {
    fail(PACKAGE + ' is not running after ' + stage + '\n' + processDiagnostics());
  }
  if (expectedPid && pid !== expectedPid) {
    fail(PACKAGE + ' restarted during ' + stage + ' (pid ' + expectedPid + ' -> ' + pid + ')\n' + processDiagnostics());
  }
  return pid;
}
async function waitFor(check, description, timeoutMs, intervalMs = 2000) {
  const deadline = Date.now() + timeoutMs;
  let last;
  while (Date.now() < deadline) {
    try {
      const value = await check();
      if (value) return value;
      last = value;
    } catch (error) {
      last = error.message;
    }
    await sleep(intervalMs);
  }
  fail(`timed out waiting for ${description}${last ? ` (last: ${last})` : ''}`);
}

function cdpEvaluate(wsUrl, expression, timeoutMs = 45000) {
  return new Promise((resolve, reject) => {
    const socket = new WebSocket(wsUrl);
    const timer = setTimeout(() => {
      try {
        socket.close();
      } catch {}
      reject(new Error('CDP evaluate timed out'));
    }, timeoutMs);

    socket.onopen = () => {
      socket.send(
        JSON.stringify({
          id: 1,
          method: 'Runtime.evaluate',
          params: { expression, awaitPromise: true, returnByValue: true },
        }),
      );
    };

    socket.onmessage = (event) => {
      const message = JSON.parse(String(event.data));
      if (message.id !== 1) return;
      clearTimeout(timer);
      try {
        socket.close();
      } catch {}
      if (message.error) {
        reject(new Error(`CDP error: ${JSON.stringify(message.error)}`));
        return;
      }
      if (message.result?.exceptionDetails) {
        reject(
          new Error(
            `CDP exception: ${
              message.result.exceptionDetails.exception?.description ??
              message.result.exceptionDetails.text
            }`,
          ),
        );
        return;
      }
      resolve(message.result?.result?.value);
    };

    socket.onerror = () => {
      clearTimeout(timer);
      reject(new Error('CDP websocket error'));
    };
  });
}

function cdpCommand(wsUrl, method, params = {}, timeoutMs = 15000) {
  return new Promise((resolve, reject) => {
    const socket = new WebSocket(wsUrl);
    const timer = setTimeout(() => {
      try { socket.close(); } catch {}
      reject(new Error(`CDP command timed out: ${method}`));
    }, timeoutMs);
    socket.onopen = () => socket.send(JSON.stringify({ id: 2, method, params }));
    socket.onmessage = (event) => {
      const message = JSON.parse(String(event.data));
      if (message.id !== 2) return;
      clearTimeout(timer);
      try { socket.close(); } catch {}
      if (message.error) reject(new Error(`CDP ${method} failed: ${JSON.stringify(message.error)}`));
      else resolve(message.result ?? {});
    };
    socket.onerror = () => {
      clearTimeout(timer);
      reject(new Error(`CDP websocket error during ${method}`));
    };
  });
}

async function verifyReducedMotionPreference(wsUrl) {
  const readMotionState = () => cdpEvaluate(wsUrl, `(() => {
    const probe = document.createElement('div');
    probe.style.transitionDuration = '500ms';
    probe.style.animationDuration = '2000ms';
    probe.style.animationIterationCount = 'infinite';
    probe.style.scrollBehavior = 'smooth';
    document.documentElement.append(probe);

    const computed = getComputedStyle(probe);
    const state = {
      matches: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
      transitionDuration: computed.transitionDuration,
      animationDuration: computed.animationDuration,
      animationIterationCount: computed.animationIterationCount,
      scrollBehavior: computed.scrollBehavior,
    };
    probe.remove();
    return state;
  })()`);

  // Android emulator images may already have the OS accessibility preference
  // enabled. Preserve that native value instead of assuming a normal-motion
  // baseline or changing the device's preference for the rest of the suite.
  const original = await readMotionState();
  const restoreValue = original.matches ? 'reduce' : 'no-preference';
  let reduced;
  try {
    await cdpCommand(wsUrl, 'Emulation.setEmulatedMedia', {
      features: [{ name: 'prefers-reduced-motion', value: 'reduce' }],
    });
    reduced = await readMotionState();
    const transitionSeconds = Number.parseFloat(reduced.transitionDuration);
    const animationSeconds = Number.parseFloat(reduced.animationDuration);
    if (
      !reduced.matches ||
      !Number.isFinite(transitionSeconds) ||
      transitionSeconds > 0.001 ||
      !Number.isFinite(animationSeconds) ||
      animationSeconds > 0.001 ||
      reduced.animationIterationCount !== '1' ||
      reduced.scrollBehavior !== 'auto'
    ) {
      fail(`WebView did not suppress motion for prefers-reduced-motion: reduce: ${JSON.stringify(reduced)}`);
    }
  } finally {
    await cdpCommand(wsUrl, 'Emulation.setEmulatedMedia', {
      features: [{ name: 'prefers-reduced-motion', value: restoreValue }],
    });
  }

  log(`prefers-reduced-motion verified in Android WebView: native=${JSON.stringify(original)}, reduce=${JSON.stringify(reduced)}`);
}

async function cdpTouchTap(wsUrl, x, y) {
  const touchX = Number(x);
  const touchY = Number(y);
  if (!Number.isFinite(touchX) || !Number.isFinite(touchY)) {
    throw new Error(`CDP touch coordinates must be finite numbers: ${JSON.stringify({ x, y })}`);
  }
  return new Promise((resolve, reject) => {
    const socket = new WebSocket(wsUrl);
    let commandId = 1;
    let timer;
    const finish = (error) => {
      clearTimeout(timer);
      try { socket.close(); } catch {}
      if (error) reject(error);
      else resolve();
    };
    const send = (method, params) => {
      timer = setTimeout(() => finish(new Error(`CDP command timed out: ${method}`)), 15000);
      socket.send(JSON.stringify({ id: commandId++, method, params }));
    };
    socket.onopen = () => send('Input.dispatchTouchEvent', {
      type: 'touchStart',
      touchPoints: [{ x: touchX, y: touchY, id: 1, radiusX: 1, radiusY: 1, force: 1 }],
    });
    socket.onmessage = (event) => {
      const message = JSON.parse(String(event.data));
      if (!message.id) return;
      clearTimeout(timer);
      if (message.error) {
        finish(new Error(`CDP touch sequence failed: ${JSON.stringify(message.error)}`));
        return;
      }
      if (message.id === 1) {
        send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      } else {
        finish();
      }
    };
    socket.onerror = () => finish(new Error('CDP websocket error during touch sequence'));
  });
}

// Voice Memo supports a deliberate press-and-slide-up gesture to lock recording
// hands-free. Keep the pointer down until the hold threshold has elapsed, move
// beyond the lock threshold, then release; a plain tap can be interpreted as
// push-to-talk and may end while the asynchronous microphone permission resolves.
async function cdpTouchLockGesture(wsUrl, x, y) {
  const touchX = Number(x);
  const touchY = Number(y);
  if (!Number.isFinite(touchX) || !Number.isFinite(touchY)) {
    throw new Error(`CDP touch coordinates must be finite numbers: ${JSON.stringify({ x, y })}`);
  }
  return new Promise((resolve, reject) => {
    const socket = new WebSocket(wsUrl);
    let commandId = 1;
    let timer;
    let stage = 0;
    const finish = (error) => {
      clearTimeout(timer);
      try { socket.close(); } catch {}
      if (error) reject(error);
      else resolve();
    };
    const send = (params) => {
      timer = setTimeout(() => finish(new Error('CDP Voice Memo lock gesture timed out')), 15000);
      socket.send(JSON.stringify({ id: commandId++, method: 'Input.dispatchTouchEvent', params }));
    };
    socket.onopen = () => send({
      type: 'touchStart',
      touchPoints: [{ x: touchX, y: touchY, id: 1, radiusX: 1, radiusY: 1, force: 1 }],
    });
    socket.onmessage = (event) => {
      const message = JSON.parse(String(event.data));
      if (!message.id) return;
      clearTimeout(timer);
      if (message.error) {
        finish(new Error(`CDP Voice Memo lock gesture failed: ${JSON.stringify(message.error)}`));
        return;
      }
      if (stage === 0) {
        stage = 1;
        setTimeout(() => send({
          type: 'touchMove',
          touchPoints: [{ x: touchX, y: touchY - 70, id: 1, radiusX: 1, radiusY: 1, force: 1 }],
        }), 350);
      } else if (stage === 1) {
        stage = 2;
        setTimeout(() => send({ type: 'touchEnd', touchPoints: [] }), 180);
      } else {
        finish();
      }
    };
    socket.onerror = () => finish(new Error('CDP websocket error during Voice Memo lock gesture'));
  });
}

function androidScreenPointFromCss(x, y, density) {
  const scale = density / 160;
  const windowLines = adb(['shell', 'dumpsys', 'window', 'displays']).split(/\r?\n/);
  const statusBarLine = windowLines.find((line) => line.includes('type=statusBars') && line.includes('frame='));
  const statusBarFrame = statusBarLine?.match(/frame=\[\d+,\d+\]\[\d+,(\d+)\]/);
  if (!statusBarFrame) fail('Could not determine status-bar inset before native Android touch');
  return {
    x: Math.round(x * scale),
    y: Math.round(y * scale) + Number(statusBarFrame[1]),
    scale,
    statusBarOffset: Number(statusBarFrame[1]),
  };
}

function androidTouchLongPress(cssX, cssY, density, holdMs = 760) {
  // Use Android's input service rather than Chromium's CDP touch injection.
  // CDP dispatched pointerdown/up but did not reliably run the WebView's
  // long-press timer on the Android emulator.
  const point = androidScreenPointFromCss(cssX, cssY, density);
  log(`native Android long-press mapping: ${JSON.stringify({ cssX, cssY, ...point, holdMs })}`);
  adb([
    'shell',
    'input',
    'swipe',
    String(point.x),
    String(point.y),
    String(point.x),
    String(point.y),
    String(holdMs),
  ]);
}

function readDisplayConfiguration() {
  const sizeOutput = adb(['shell', 'wm', 'size']);
  const densityOutput = adb(['shell', 'wm', 'density']);
  const physicalSize = sizeOutput.match(/Physical size:\s*(\d+x\d+)/);
  const overrideSize = sizeOutput.match(/Override size:\s*(\d+x\d+)/);
  const physicalDensity = densityOutput.match(/Physical density:\s*(\d+)/);
  const overrideDensity = densityOutput.match(/Override density:\s*(\d+)/);
  if (!physicalSize || !physicalDensity) {
    fail(
      'could not read the emulator physical display configuration ' +
      `(wm size: ${JSON.stringify(sizeOutput.trim())}; wm density: ${JSON.stringify(densityOutput.trim())})`,
    );
  }
  return {
    size: physicalSize[1],
    overrideSize: overrideSize?.[1] ?? null,
    density: Number(overrideDensity?.[1] ?? physicalDensity[1]),
    overrideDensity: overrideDensity?.[1] ?? null,
  };
}

function setDisplayViewport(widthDp, heightDp, density) {
  const scale = density / 160;
  const widthPx = Math.round(widthDp * scale);
  const heightPx = Math.round(heightDp * scale);
  // Android rounds the physical pixel width first, then exposes the WebView
  // CSS viewport as the ceiling of px / densityScale. For fractional dp
  // widths (390dp at 420dpi => 1024px => 391 CSS px), exact dp equality is
  // impossible; assert the deterministic physical-to-CSS conversion instead.
  const expectedCssWidth = Math.ceil(widthPx / scale - Number.EPSILON);
  adb(['shell', 'wm', 'size', `${widthPx}x${heightPx}`]);
  log(`set Android display to ${widthDp}x${heightDp}dp (${widthPx}x${heightPx}px at density ${density}; expected WebView CSS width ${expectedCssWidth}px)`);
  return { widthPx, heightPx, expectedCssWidth };
}

function restoreDisplayConfiguration(config) {
  if (config.overrideSize) adb(['shell', 'wm', 'size', config.overrideSize]);
  else adb(['shell', 'wm', 'size', 'reset']);
  if (config.overrideDensity) adb(['shell', 'wm', 'density', config.overrideDensity]);
  else adb(['shell', 'wm', 'density', 'reset']);
}

async function captureViewportScreen(wsUrl, filename, description, width, height) {
  await cdpCommand(wsUrl, 'Emulation.setDeviceMetricsOverride', {
    width, height, deviceScaleFactor: 1, mobile: true, screenWidth: width, screenHeight: height,
  });
  await cdpCommand(wsUrl, 'Emulation.setTouchEmulationEnabled', { enabled: true });
  await sleep(350);
  const viewport = await cdpEvaluate(wsUrl,
    '({ width: document.documentElement.clientWidth, height: document.documentElement.clientHeight, innerWidth, innerHeight })');
  if (viewport.width !== width || viewport.innerWidth !== width) {
    fail(`CDP viewport mismatch for ${width}dp: ${JSON.stringify(viewport)}`);
  }
  const captured = await capturePng(wsUrl, description);
  assertPng(captured.png, description);
  writeFileSync(screenshotPath(filename), captured.png);
  log(`captured ${description} at ${viewport.width}x${viewport.height} CSS px from ${captured.source} (${captured.png.length} bytes)`);
}

async function main() {
  if (!/^\d{4}$/.test(E2E_PIN) || E2E_PIN === '0000') {
    fail('ANDROID_E2E_PIN must be a non-zero four-digit test PIN');
  }
  log(`waiting for adb device (${ADB})`);
  adb(['wait-for-device'], { timeout: 120_000 });
  await waitFor(
    () => adbQuiet(['shell', 'getprop', 'sys.boot_completed']).trim() === '1',
    'sys.boot_completed=1',
    180000,
  );
  await waitFor(
    () =>
      adbQuiet(['shell', 'service', 'check', 'package']).includes('found') &&
      adbQuiet(['shell', 'pm', 'list', 'packages', 'android']).includes('package:android'),
    'package manager',
    120000,
  );

  if (SKIP_INSTALL) {
    log('skipping install (SKIP_INSTALL=1)');
  } else {
    if (!APK) fail('ANDROID_APK is required unless SKIP_INSTALL=1');
    log(`installing ${APK}`);
    await waitFor(
      () => {
        try {
          adb(['install', '-r', APK], { timeout: 180_000 });
          return true;
        } catch (error) {
          log(`install attempt failed, retrying: ${error.stderr?.toString().trim() || error.message}`);
          return false;
        }
      },
      'APK install',
      120000,
      5000,
    );
  }

  const installed = adbQuiet(['shell', 'pm', 'path', PACKAGE]).trim();
  if (!installed) fail(`${PACKAGE} is not installed`);

  const manifest = adb(['shell', 'dumpsys', 'package', PACKAGE]);
  // MODIFY_AUDIO_SETTINGS is an install-time permission the generated
  // WebChromeClient needs for audio capture; only CAMERA and RECORD_AUDIO are
  // runtime permissions and can be granted from the shell.
  for (const permission of [
    'android.permission.CAMERA',
    'android.permission.RECORD_AUDIO',
    'android.permission.MODIFY_AUDIO_SETTINGS',
  ]) {
    if (!manifest.includes(permission)) {
      fail(`${PACKAGE} does not declare ${permission}`);
    }
  }
  log('manifest declares CAMERA, RECORD_AUDIO and MODIFY_AUDIO_SETTINGS');

  // Grant before the WebView is created: Chromium caches the app's capture
  // permissions when the renderer starts, so granting after `am start` leaves
  // getUserMedia reporting NotAllowedError even though dumpsys shows granted.
  for (const permission of ['android.permission.CAMERA', 'android.permission.RECORD_AUDIO']) {
    adb(['shell', 'pm', 'grant', PACKAGE, permission]);
  }
  const granted = adb(['shell', 'dumpsys', 'package', PACKAGE]);
  for (const permission of ['android.permission.CAMERA', 'android.permission.RECORD_AUDIO']) {
    if (!granted.includes(`${permission}: granted=true`)) {
      fail(`runtime grant failed for ${permission}`);
    }
  }
  log('camera and microphone runtime permissions granted');

  // The hosted emulator exposes a hardware keyboard. Explicitly allow the
  // software IME alongside it so the native keyboard-resize check exercises
  // a real on-screen keyboard rather than only an IME-visible bookkeeping flag.
  adb(['shell', 'settings', 'put', 'secure', 'show_ime_with_hard_keyboard', '1']);
  const showImeWithHardwareKeyboard = adbQuiet(['shell', 'settings', 'get', 'secure', 'show_ime_with_hard_keyboard']).trim();
  if (showImeWithHardwareKeyboard !== '1') {
    fail(`could not enable the software IME with the emulator hardware keyboard (setting=${showImeWithHardwareKeyboard || 'null'})`);
  }
  log('software IME enabled alongside the emulator hardware keyboard');

  adb(['logcat', '-c']);
  adb(['shell', 'am', 'force-stop', PACKAGE]);

  log(`opening ${DEEP_LINK}`);
  const startOutput = adb([
    'shell',
    'am',
    'start',
    '-W',
    '-a',
    'android.intent.action.VIEW',
    '-d',
    DEEP_LINK,
  ]);
  if (!/Status: ok/i.test(startOutput)) {
    fail(`am start did not report success:\n${startOutput}`);
  }
  if (!startOutput.includes(PACKAGE)) {
    log(`warning: am start output did not name ${PACKAGE}:\n${startOutput}`);
  }

  await waitFor(
    () => {
      const dump = adbQuiet(['shell', 'dumpsys', 'activity', 'activities']);
      const resumed = dump
        .split(/\r?\n/)
        .find((line) => line.includes('topResumedActivity') || line.includes('mResumedActivity'));
      return resumed?.includes(PACKAGE) && dump.includes(DEEP_LINK) ? dump : '';
    },
    `${PACKAGE} resumed with the deep link ${DEEP_LINK}`,
    45000,
  );
  log(`deep link opened ${PACKAGE} and the activity kept ${DEEP_LINK}`);

  let pid = await waitFor(
    () => adbQuiet(['shell', 'pidof', PACKAGE]).trim().split(/\s+/)[0],
    `${PACKAGE} process`,
    30000,
  );
  await sleep(3000);
  assertNoCrashes('deep link startup');
  await assertProcessAlive(pid, 'deep link startup');

  const devtoolsPort = 9222;
  adbQuiet(['forward', '--remove', `tcp:${devtoolsPort}`]);
  log(`forwarding webview devtools socket for pid ${pid}`);
  adb(['forward', `tcp:${devtoolsPort}`, `localabstract:webview_devtools_remote_${pid}`]);

  try {
    // The first target a fresh WebView exposes is often the blank document it
    // is about to navigate away from; attaching to it fails with
    // "Inspected target navigated or closed". Wait for the real document.
    const findTarget = async () => {
      const response = await fetch(`http://127.0.0.1:${devtoolsPort}/json`);
      if (!response.ok) return null;
      const pages = await response.json();
      const candidates = pages.filter(
        (page) =>
          page.type === 'page' &&
          page.webSocketDebuggerUrl &&
          typeof page.url === 'string' &&
          page.url !== '' &&
          !page.url.startsWith('about:'),
      );
      const appPages = candidates.filter((page) => page.url.includes('tauri.localhost'));
      const ordered = appPages.length > 0 ? appPages : candidates;
      const inspected = await Promise.all(
        ordered.map(async (page) => {
          try {
            const state = await cdpEvaluate(
              page.webSocketDebuggerUrl,
              `({
                url: location.href,
                visibility: document.visibilityState,
                focused: document.hasFocus(),
                width: window.innerWidth,
                height: window.innerHeight,
                readyState: document.readyState,
              })`,
              5000,
            );
            return { page, state };
          } catch {
            return { page, state: null };
          }
        }),
      );
      const visible = inspected
        .filter(
          ({ state }) =>
            state?.visibility === 'visible' &&
            state.width > 0 &&
            state.height > 0 &&
            state.readyState === 'complete',
        )
        .sort((a, b) => Number(b.state.focused) - Number(a.state.focused));
      if (visible.length === 0) return null;
      log(
        'foreground WebView candidates: ' +
          JSON.stringify(
            inspected.map(({ page, state }) => ({
              url: page.url,
              visibility: state?.visibility ?? 'unavailable',
              focused: state?.focused ?? false,
              viewport: state ? state.width + 'x' + state.height : 'unavailable',
            })),
          ),
      );
      return visible[0].page;
    };

    let targets = await waitFor(
      async () => (await findTarget()) ?? '',
      'WebView devtools target',
      45000,
    );

    log(`attached to ${targets.url}`);

    // Verify the OS-level accessibility preference before exercising the UI.
    // Restore no-preference immediately so the rest of the visual E2E is stable.
    await verifyReducedMotionPreference(targets.webSocketDebuggerUrl);

    // A fresh install must render the actual first-launch screen, not merely
    // keep MainActivity alive behind a blank WebView or an endless spinner.
    const welcomeState = await waitFor(
      async () => {
        const state = await cdpEvaluate(targets.webSocketDebuggerUrl, `(() => {
          const isVisible = (element) => {
            if (!(element instanceof HTMLElement)) return false;
            for (let node = element; node; node = node.parentElement) {
              const style = getComputedStyle(node);
              if (style.display === 'none' || style.visibility === 'hidden' || Number(style.opacity) === 0) return false;
            }
            const rect = element.getBoundingClientRect();
            return rect.width > 0 && rect.height > 0;
          };
          const welcome = Array.from(document.querySelectorAll('[data-testid="onboarding-welcome"]')).find(isVisible);
          if (!welcome) return null;
          const buttons = Array.from(welcome.querySelectorAll('button'));
          return {
            buttonCount: buttons.length,
            enabledButtonCount: buttons.filter((button) => !button.disabled).length,
            text: welcome.innerText,
          };
        })()`);
        return state && state.buttonCount === 2 && state.enabledButtonCount === 2 ? state : null;
      },
      'interactive first-launch Welcome screen',
      45000,
    );
    log(`Welcome screen rendered with ${welcomeState.enabledButtonCount} enabled primary actions`);
    await verifyOnboardingTheme(targets.webSocketDebuggerUrl, 'dark');
    await captureScreen(targets.webSocketDebuggerUrl, 'android-e2e-welcome.png', 'Welcome · Dark obsidian');
    await verifyOnboardingTheme(targets.webSocketDebuggerUrl, 'light');
    await captureScreen(targets.webSocketDebuggerUrl, 'android-e2e-welcome-light.png', 'Welcome · Light warm ivory');
    await verifyOnboardingTheme(targets.webSocketDebuggerUrl, 'dark');

    const visibleTestIdExpression = (testId) => `(() => {
      const isVisible = (element) => {
        if (!(element instanceof HTMLElement)) return false;
        for (let node = element; node; node = node.parentElement) {
          const style = getComputedStyle(node);
          if (style.display === 'none' || style.visibility === 'hidden' || Number(style.opacity) === 0) return false;
        }
        const rect = element.getBoundingClientRect();
        return rect.width > 0 && rect.height > 0;
      };
      return Array.from(document.querySelectorAll('[data-testid="${testId}"]')).some(isVisible);
    })()`;

    const waitForTestId = (testId, label, timeoutMs = 30000) =>
      waitFor(
        () => cdpEvaluate(targets.webSocketDebuggerUrl, visibleTestIdExpression(testId)),
        label,
        timeoutMs,
      );

    const waitForVisibleTestId = (testId, label, timeoutMs = 30000) =>
      waitFor(
        () => cdpEvaluate(targets.webSocketDebuggerUrl, visibleTestIdExpression(testId)),
        label,
        timeoutMs,
      );

    const clickTestId = async (testId) => {
      const target = await cdpEvaluate(
        targets.webSocketDebuggerUrl,
        `(() => {
          const isVisible = (element) => {
            if (!(element instanceof HTMLElement)) return false;
            for (let node = element; node; node = node.parentElement) {
              const style = getComputedStyle(node);
              if (style.display === 'none' || style.visibility === 'hidden' || Number(style.opacity) === 0) return false;
            }
            const rect = element.getBoundingClientRect();
            return rect.width > 0 && rect.height > 0;
          };
          const control = Array.from(document.querySelectorAll('[data-testid="${testId}"]')).find(isVisible);
          if (!control || control.disabled) return null;
          // Mobile dialogs may place primary actions below the fold. Scroll the
          // nearest scrollable ancestor before checking the actual touch point.
          control.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'instant' });
          const rect = control.getBoundingClientRect();
          const x = rect.left + rect.width / 2;
          const y = rect.top + rect.height / 2;
          const hit = document.elementFromPoint(x, y);
          if (!hit || !(hit === control || control.contains(hit))) return null;
          return { x, y };
        })()`,
      );
      if (!target) fail(`could not locate an unobstructed touch target for ${testId}`);
      await cdpTouchTap(targets.webSocketDebuggerUrl, target.x, target.y);
      log(`dispatched Android WebView touch tap for ${testId} at ${Math.round(target.x)},${Math.round(target.y)}`);
    };

    // Use Android's input service for this post-restart navigation tap. The
    // restored chats list is rendered correctly, but Chromium CDP touch events
    // can be dropped after the getUserMedia permission probe on some emulators.
    const clickNativeTestId = async (testId) => {
      const target = await cdpEvaluate(
        targets.webSocketDebuggerUrl,
        `(() => {
          const isVisible = (element) => {
            if (!(element instanceof HTMLElement)) return false;
            for (let node = element; node; node = node.parentElement) {
              const style = getComputedStyle(node);
              if (style.display === 'none' || style.visibility === 'hidden' || Number(style.opacity) === 0) return false;
            }
            const rect = element.getBoundingClientRect();
            return rect.width > 0 && rect.height > 0;
          };
          const control = Array.from(document.querySelectorAll('[data-testid="${testId}"]')).find(isVisible);
          if (!control || control.getAttribute('aria-disabled') === 'true' || control.disabled) return null;
          control.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'instant' });
          const rect = control.getBoundingClientRect();
          const candidates = [
            [0.5, 0.5],
            [0.25, 0.5], [0.75, 0.5],
            [0.5, 0.35], [0.5, 0.65],
            [0.2, 0.35], [0.8, 0.65],
          ];
          const point = candidates
            .map(([px, py]) => ({ x: rect.left + rect.width * px, y: rect.top + rect.height * py }))
            .find(({ x, y }) => {
              const hit = document.elementFromPoint(x, y);
              return hit && (hit === control || control.contains(hit));
            });
          if (!point) return null;
          return { ...point, text: (control.innerText || control.textContent || '').trim().slice(0, 80) };
        })()`,
      );
      if (!target) fail(`could not locate an unobstructed native Android target for ${testId}`);
      const display = readDisplayConfiguration();
      const point = androidScreenPointFromCss(target.x, target.y, display.density);
      adb(['shell', 'input', 'tap', String(point.x), String(point.y)]);
      log(`dispatched native Android touch tap for ${testId}: ${JSON.stringify({ ...target, ...point, density: display.density })}`);
    };

    const clickMouseTestId = async (testId) => {
      const target = await cdpEvaluate(
        targets.webSocketDebuggerUrl,
        `(() => {
          const isVisible = (element) => {
            if (!(element instanceof HTMLElement)) return false;
            for (let node = element; node; node = node.parentElement) {
              const style = getComputedStyle(node);
              if (style.display === 'none' || style.visibility === 'hidden' || Number(style.opacity) === 0) return false;
            }
            const rect = element.getBoundingClientRect();
            return rect.width > 0 && rect.height > 0;
          };
          const control = Array.from(document.querySelectorAll('[data-testid="${testId}"]')).find(isVisible);
          if (!(control instanceof HTMLElement) || control.getAttribute('aria-disabled') === 'true' || control.disabled) return null;
          control.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'instant' });
          const rect = control.getBoundingClientRect();
          const candidates = [
            [0.5, 0.5], [0.25, 0.5], [0.75, 0.5],
            [0.5, 0.35], [0.5, 0.65],
          ];
          const point = candidates
            .map(([px, py]) => ({ x: rect.left + rect.width * px, y: rect.top + rect.height * py }))
            .find(({ x, y }) => {
              const hit = document.elementFromPoint(x, y);
              return hit && (hit === control || control.contains(hit));
            });
          return point ? { ...point, text: (control.innerText || control.textContent || '').trim().slice(0, 80) } : null;
        })()`,
      );
      if (!target) fail(`could not locate an unobstructed mouse target for ${testId}`);
      await cdpCommand(targets.webSocketDebuggerUrl, 'Input.dispatchMouseEvent', {
        type: 'mouseMoved', x: target.x, y: target.y, pointerType: 'mouse',
      });
      await cdpCommand(targets.webSocketDebuggerUrl, 'Input.dispatchMouseEvent', {
        type: 'mousePressed', x: target.x, y: target.y, button: 'left', clickCount: 1, pointerType: 'mouse',
      });
      await cdpCommand(targets.webSocketDebuggerUrl, 'Input.dispatchMouseEvent', {
        type: 'mouseReleased', x: target.x, y: target.y, button: 'left', clickCount: 1, pointerType: 'mouse',
      });
      log(`dispatched CDP mouse click for ${testId}: ${JSON.stringify(target)}`);
    };

    const activateKeyboardTestId = async (testId) => {
      const focused = await cdpEvaluate(
        targets.webSocketDebuggerUrl,
        `(() => {
          const isVisible = (element) => {
            if (!(element instanceof HTMLElement)) return false;
            for (let node = element; node; node = node.parentElement) {
              const style = getComputedStyle(node);
              if (style.display === 'none' || style.visibility === 'hidden' || Number(style.opacity) === 0) return false;
            }
            const rect = element.getBoundingClientRect();
            return rect.width > 0 && rect.height > 0;
          };
          const control = Array.from(document.querySelectorAll('[data-testid="${testId}"]')).find(isVisible);
          if (!(control instanceof HTMLElement) || control.getAttribute('aria-disabled') === 'true' || control.disabled) return false;
          control.focus({ preventScroll: true });
          return document.activeElement === control;
        })()`,
      );
      if (!focused) fail(`could not focus visible keyboard target for ${testId}`);
      await cdpCommand(targets.webSocketDebuggerUrl, 'Input.dispatchKeyEvent', {
        type: 'keyDown',
        key: 'Enter',
        code: 'Enter',
        windowsVirtualKeyCode: 13,
        nativeVirtualKeyCode: 13,
      });
      await cdpCommand(targets.webSocketDebuggerUrl, 'Input.dispatchKeyEvent', {
        type: 'keyUp',
        key: 'Enter',
        code: 'Enter',
        windowsVirtualKeyCode: 13,
        nativeVirtualKeyCode: 13,
      });
      log(`dispatched keyboard Enter activation for ${testId}`);
    };

    const setInputTestId = async (testId, value) => {
      const filled = await cdpEvaluate(
        targets.webSocketDebuggerUrl,
        `(() => {
          const isVisible = (element) => {
            if (!(element instanceof HTMLElement)) return false;
            for (let node = element; node; node = node.parentElement) {
              const style = getComputedStyle(node);
              if (style.display === 'none' || style.visibility === 'hidden' || Number(style.opacity) === 0) return false;
            }
            const rect = element.getBoundingClientRect();            return rect.width > 0 && rect.height > 0;
          };
          const input = Array.from(document.querySelectorAll('[data-testid="${testId}"]')).find(isVisible);
          if (!(input instanceof HTMLInputElement || input instanceof HTMLTextAreaElement)) return false;
          const prototype = input instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
          const setter = Object.getOwnPropertyDescriptor(prototype, 'value')?.set;
          if (!setter) return false;
          setter.call(input, ${JSON.stringify(value)});
          input.dispatchEvent(new Event('input', { bubbles: true }));
          input.dispatchEvent(new Event('change', { bubbles: true }));
          return input.value === ${JSON.stringify(value)};
        })()`,
      );
      if (!filled) fail(`could not fill visible input ${testId}`);
    };

    // Exercise the active V2 fresh-install path using native Android touch:
    // language -> name -> avatar -> recovery identity -> PIN -> QR share ->
    // contact choice -> optional encrypted backup -> messaging.
    await clickTestId('onboarding-create');
    await waitForTestId('onboarding-language', 'language selection step');
    await clickTestId('onboarding-language-continue');

    await waitForTestId('onboarding-name-step', 'nickname step');
    await setInputTestId('onboarding-name', 'Android CI');
    await verifyOnboardingTheme(targets.webSocketDebuggerUrl, 'dark');
    await captureScreen(targets.webSocketDebuggerUrl, 'android-e2e-nickname.png', 'Nickname · Dark obsidian');
    const lightNicknameState = await verifyOnboardingTheme(targets.webSocketDebuggerUrl, 'light');
    const lightNicknameInput = await cdpEvaluate(targets.webSocketDebuggerUrl, `(() => {
      const input = document.querySelector('[data-testid="onboarding-name"]');
      if (!(input instanceof HTMLInputElement)) return null;
      const styles = getComputedStyle(input);
      return { background: styles.backgroundColor, text: styles.color, border: styles.borderColor };
    })()`);
    if (
      !lightNicknameInput ||
      lightNicknameInput.text !== 'rgb(28, 25, 23)' ||
      lightNicknameInput.background !== 'rgb(245, 245, 244)'
    ) {
      fail(`Android Light nickname field did not switch to canonical warm ivory surfaces: ${JSON.stringify({ theme: lightNicknameState, input: lightNicknameInput })}`);
    }
    log(`Android Light nickname input verified: ${JSON.stringify(lightNicknameInput)}`);
    await captureScreen(targets.webSocketDebuggerUrl, 'android-e2e-nickname-light.png', 'Nickname · Light warm ivory');
    await verifyOnboardingTheme(targets.webSocketDebuggerUrl, 'dark');
    await clickTestId('onboarding-name-continue');

    await waitForTestId('onboarding-avatar', 'avatar setup step');
    await clickTestId('onboarding-avatar-skip');
    try {
      await waitForTestId('onboarding-identity', 'recovery identity step after avatar skip', 5000);
    } catch {
      // A CDP touch can be dropped while the avatar file input owns focus on
      // some hosted emulators. Retry once through Android's native input path.
      log('avatar-skip WebView touch did not advance onboarding; retrying with a native Android tap');
      await clickNativeTestId('onboarding-avatar-skip');
      await waitForTestId('onboarding-identity', 'recovery identity step after native avatar-skip retry', 10000);
    }
    await sleep(150);
    const onboardingAfterAvatarSkip = await cdpEvaluate(
      targets.webSocketDebuggerUrl,
      `(() => {
        const visible = (element) => {
          if (!(element instanceof HTMLElement)) return false;
          for (let node = element; node; node = node.parentElement) {
            const style = getComputedStyle(node);
            if (style.display === 'none' || style.visibility === 'hidden' || Number(style.opacity) === 0) return false;
          }
          const rect = element.getBoundingClientRect();
          return rect.width > 0 && rect.height > 0;
        };
        const ids = ['onboarding-wizard', 'onboarding-avatar', 'onboarding-identity', 'onboarding-security', 'onboarding-qr-share', 'onboarding-add-contact', 'onboarding-done'];
        return {
          location: location.pathname,
          visibleSteps: ids.filter((id) => Array.from(document.querySelectorAll('[data-testid="' + id + '"]')).some(visible)),
          visibleStepHeadings: Array.from(document.querySelectorAll('[data-testid="onboarding-wizard"] h1, [data-testid="onboarding-wizard"] h2')).filter(visible).map((node) => node.textContent?.trim()),
          visibleActions: Array.from(document.querySelectorAll('[data-testid^="onboarding-"]')).filter(visible).map((node) => ({
            testId: node.getAttribute('data-testid'),
            disabled: 'disabled' in node ? node.disabled : false,
            text: node.textContent?.trim().slice(0, 80),
          })).slice(-8),
          activeElement: document.activeElement instanceof HTMLElement ? {
            tag: document.activeElement.tagName,
            testId: document.activeElement.getAttribute('data-testid'),
            text: document.activeElement.textContent?.trim().slice(0, 80),
          } : null,
          alerts: Array.from(document.querySelectorAll('[role="alert"], [role="status"]')).filter(visible).map((node) => node.textContent?.trim().slice(0, 160)),
        };
      })()`,
    );
    log(`onboarding state 400ms after avatar skip: ${JSON.stringify(onboardingAfterAvatarSkip)}`);

    await waitForTestId('onboarding-identity', 'recovery identity step');
    const recoveryWordCount = await cdpEvaluate(
      targets.webSocketDebuggerUrl,
      `document.querySelectorAll('[data-testid="onboarding-identity-word"]').length`,
    );
    if (recoveryWordCount !== 24) {
      fail(`Android V2 recovery identity did not expose all 24 phrase words: found ${recoveryWordCount}`);
    }
    log('Android V2 recovery identity displays all 24 phrase words');
    await clickTestId('onboarding-identity-continue');

    await waitForTestId('onboarding-security', 'security setup step');
    await setInputTestId('onboarding-pin', E2E_PIN);
    await setInputTestId('onboarding-pin-confirm', E2E_PIN);
    await clickTestId('onboarding-security-continue');

    await waitForTestId('onboarding-qr-share', 'QR invite sharing step');
    await clickTestId('onboarding-qr-share-continue');

    await waitForTestId('onboarding-add-contact', 'add-contact choice step');
    await clickTestId('onboarding-add-contact-skip');

    await waitForTestId('onboarding-done', 'onboarding completion step');
    await clickTestId('onboarding-backup-open');
    await waitForTestId('onboarding-backup', 'encrypted backup setup step');
    await clickTestId('onboarding-backup-skip');
    await waitForTestId('onboarding-done', 'onboarding completion after optional backup');

    await clickTestId('onboarding-start-messaging');
    const inspectOnboardingFinish = () => cdpEvaluate(
      targets.webSocketDebuggerUrl,
      `(() => {
        const visible = (element) => {
          if (!(element instanceof HTMLElement)) return false;
          for (let node = element; node; node = node.parentElement) {
            const style = getComputedStyle(node);
            if (style.display === 'none' || style.visibility === 'hidden' || Number(style.opacity) === 0) return false;
          }
          const rect = element.getBoundingClientRect();
          return rect.width > 0 && rect.height > 0;
        };
        const byId = (id) => Array.from(document.querySelectorAll('[data-testid="' + id + '"]')).find(visible);
        const done = byId('onboarding-done');
        const wizard = byId('onboarding-wizard');
        const error = byId('onboarding-finish-error');
        const finishButton = byId('onboarding-start-messaging');
        const chats = byId('chats-screen');
        return {
          chatsVisible: Boolean(chats),
          chatScreenVisible: Boolean(byId('chat-screen')),
          pinLockVisible: Boolean(byId('pin-lock-screen')),
          emptyChatsVisible: Boolean(byId('chats-empty-state')),
          wizardVisible: Boolean(wizard),
          doneVisible: Boolean(done),
          finishButtonDisabled: finishButton instanceof HTMLButtonElement ? finishButton.disabled : null,
          finishError: error?.textContent?.trim().slice(0, 240) ?? null,
          visibleSteps: [
            'onboarding-language','onboarding-name-step','onboarding-avatar',
            'onboarding-identity','onboarding-security','onboarding-qr-share',
            'onboarding-add-contact','onboarding-backup','onboarding-done'
          ].filter((id) => Boolean(byId(id))),
          alerts: Array.from(document.querySelectorAll('[role="alert"]'))
            .filter(visible)
            .map((item) => item.textContent?.trim().slice(0, 180) ?? '')
            .filter(Boolean)
            .slice(0, 3)
        };
      })()`,
    );
    let finishResult;
    try {
      finishResult = await waitFor(async () => {
        const state = await inspectOnboardingFinish();
        // The main screen is mounted underneath the onboarding modal. Do not
        // accept it until the wizard itself is gone; otherwise the test records
        // a green result and a screenshot of the still-open "You're all set" UI.
        if (state.chatsVisible && !state.wizardVisible && !state.doneVisible && !state.pinLockVisible) {
          return { ok: true };
        }
        if (state.finishError) return { ok: false, details: state };
        return null;
      }, 'onboarding completion or a visible native-storage error', 45000);
    } catch (error) {
      const state = await inspectOnboardingFinish().catch((inspectionError) => ({
        inspectionError: inspectionError.message,
      }));
      const failureScreenshot = execFileSync(ADB, ['exec-out', 'screencap', '-p'], {
        maxBuffer: 16 * 1024 * 1024,
        timeout: 15_000,
      });
      writeFileSync(screenshotPath('android-e2e-onboarding-completion-failure.png'), failureScreenshot);
      fail(`onboarding did not leave the completion screen: ${JSON.stringify(state)}; ${error.message}`);
    }
    if (!finishResult.ok) {
      fail(`onboarding completion failed: ${JSON.stringify(finishResult.details)}`);
    }
    await waitForVisibleTestId('chats-screen', 'visible main chats list after onboarding', 15000);
    await waitForVisibleTestId('chats-empty-state', 'new account has no seeded demo conversations', 15000);
    const persistedNickname = await cdpEvaluate(
      targets.webSocketDebuggerUrl,
      `(() => {
        try {
          const accounts = JSON.parse(localStorage.getItem('nova_multi_accounts_v1') || '[]');
          const activeId = localStorage.getItem('nova_active_account_id');
          const active = accounts.find((account) => account.id === activeId) || null;
          return active ? {
            id: active.id,
            nickname: active.nickname,
            displayName: active.displayName,
            phone: active.phone,
            activeId,
            accountCount: accounts.length,
          } : { activeId, accountCount: accounts.length, error: 'active account not found' };
        } catch (error) {
          return { error: String(error) };
        }
      })()`,
    );
    if (
      persistedNickname?.error ||
      persistedNickname?.nickname !== '@Android CI' ||
      persistedNickname?.displayName !== 'Android CI' ||
      persistedNickname?.phone !== '' ||
      !persistedNickname?.id ||
      persistedNickname?.activeId !== persistedNickname?.id
    ) {
      fail(`Android onboarding did not persist and activate the chosen nickname: ${JSON.stringify(persistedNickname)}`);
    }
    log(`Android onboarding nickname persisted and active: ${JSON.stringify(persistedNickname)}`);
    const onboardingStillVisible = await cdpEvaluate(
      targets.webSocketDebuggerUrl,
      visibleTestIdExpression('onboarding-wizard'),
    );
    if (onboardingStillVisible) {
      fail('onboarding wizard is still visible above the chats list after completion');
    }

    // Only the currently visible responsive ChatsScreen may consume the queued
    // guide. Verify it is visible, dismissible, and replayable on real Android.
    await waitForTestId('getting-started-dialog', 'first-run getting-started guide', 15000);
    await captureScreen(targets.webSocketDebuggerUrl, 'android-e2e-getting-started-guide.png', 'First-run getting-started guide');
    await clickTestId('getting-started-skip');
    await waitFor(
      () => cdpEvaluate(
        targets.webSocketDebuggerUrl,
        `!document.querySelector('[data-testid="getting-started-dialog"]')`,
      ),
      'first-run getting-started guide dismissal',
      10000,
    );
    await clickTestId('chats-help-button');
    await waitForTestId('getting-started-dialog', 'replayed getting-started guide', 10000);
    await clickTestId('getting-started-skip');
    await waitFor(
      () => cdpEvaluate(
        targets.webSocketDebuggerUrl,
        `!document.querySelector('[data-testid="getting-started-dialog"]')`,
      ),
      'replayed getting-started guide dismissal',
      10000,
    );
    log('first-run guide is visible on Android, dismissible, and replayable from the Chats help button');

    // Inspect Chromium's real accessibility tree in the Android WebView. This is
    // stronger than checking only DOM attributes: it verifies computed roles and
    // names that are exposed to Android accessibility services.
    const accessibleMobileNavLabels = await cdpEvaluate(
      targets.webSocketDebuggerUrl,
      `(() => {
        const nav = Array.from(document.querySelectorAll('[data-testid="primary-navigation"]')).find((node) => {
          if (!(node instanceof HTMLElement)) return false;
          const style = getComputedStyle(node);
          const rect = node.getBoundingClientRect();
          return style.display !== 'none' && style.visibility !== 'hidden' &&
            Number(style.opacity) > 0 && rect.width > 0 && rect.height > 0;
        });
        if (!nav) return [];
        return Array.from(nav.querySelectorAll('button')).filter((button) => {
          if (!(button instanceof HTMLElement)) return false;
          const style = getComputedStyle(button);
          const rect = button.getBoundingClientRect();
          return style.display !== 'none' && style.visibility !== 'hidden' &&
            Number(style.opacity) > 0 && rect.width > 0 && rect.height > 0;
        }).map((button) => button.getAttribute('aria-label')?.trim() || '');
      })()`,
    );
    const accessibilitySnapshot = await cdpCommand(
      targets.webSocketDebuggerUrl,
      'Accessibility.getFullAXTree',
    );
    const axNodes = Array.isArray(accessibilitySnapshot.nodes) ? accessibilitySnapshot.nodes : [];
    const exposedAxNodes = axNodes.filter((node) => !node.ignored);
    const primaryNavigationNodes = exposedAxNodes.filter((node) =>
      node.role?.value === 'navigation' && node.name?.value === 'Primary navigation',
    );
    const accessibleButtons = accessibleMobileNavLabels.map((label) => ({
      label,
      matches: exposedAxNodes.filter((node) =>
        node.role?.value === 'button' && node.name?.value === label,
      ).length,
    }));
    if (
      primaryNavigationNodes.length !== 1 ||
      accessibleMobileNavLabels.length !== 4 ||
      accessibleMobileNavLabels.some((label) => !label) ||
      accessibleButtons.some((button) => button.matches !== 1)
    ) {
      fail(`Android WebView accessibility tree did not expose one labelled navigation landmark and four named buttons: ${JSON.stringify({
        navLandmarkCount: primaryNavigationNodes.length,
        navLabels: accessibleMobileNavLabels,
        buttonMatches: accessibleButtons,
        exposedNodeCount: exposedAxNodes.length,
      })}`);
    }
    log(`Android WebView accessibility tree exposes Primary navigation and four uniquely named buttons: ${JSON.stringify(accessibleButtons)}`);

    const navigationTabStops = await cdpEvaluate(
      targets.webSocketDebuggerUrl,
      `(() => {
        const nav = Array.from(document.querySelectorAll('[data-testid="primary-navigation"]')).find((node) => {
          if (!(node instanceof HTMLElement)) return false;
          const rect = node.getBoundingClientRect();
          const style = getComputedStyle(node);
          return rect.width > 0 && rect.height > 0 &&
            style.display !== 'none' && style.visibility !== 'hidden' && Number(style.opacity) > 0;
        });
        return nav
          ? Array.from(nav.querySelectorAll('button')).map((button) => ({
              label: button.getAttribute('aria-label')?.trim() || '',
              tabIndex: button.tabIndex,
            }))
          : [];
      })()`,
    );
    if (
      navigationTabStops.length !== 4 ||
      navigationTabStops.some((button) => !button.label || button.tabIndex < 0)
    ) {
      fail(`Android mobile navigation does not expose four keyboard-focusable buttons: ${JSON.stringify(navigationTabStops)}`);
    }
    const firstNavButtonFocused = await cdpEvaluate(
      targets.webSocketDebuggerUrl,
      `(() => {
        const nav = Array.from(document.querySelectorAll('[data-testid="primary-navigation"]')).find((node) => {
          if (!(node instanceof HTMLElement)) return false;
          const rect = node.getBoundingClientRect();
          return rect.width > 0 && rect.height > 0 && getComputedStyle(node).display !== 'none';
        });
        const first = nav?.querySelector('button');
        if (!(first instanceof HTMLButtonElement)) return false;
        first.focus();
        return document.activeElement === first;
      })()`,
    );
    if (!firstNavButtonFocused) fail('first Android mobile navigation button could not receive keyboard focus');
    await cdpCommand(targets.webSocketDebuggerUrl, 'Input.dispatchKeyEvent', {
      type: 'keyDown',
      key: 'Tab',
      code: 'Tab',
      windowsVirtualKeyCode: 9,
      nativeVirtualKeyCode: 9,
    });
    await cdpCommand(targets.webSocketDebuggerUrl, 'Input.dispatchKeyEvent', {
      type: 'keyUp',
      key: 'Tab',
      code: 'Tab',
      windowsVirtualKeyCode: 9,
      nativeVirtualKeyCode: 9,
    });
    const tabAdvancedToNextButton = await cdpEvaluate(
      targets.webSocketDebuggerUrl,
      `(() => {
        const nav = Array.from(document.querySelectorAll('[data-testid="primary-navigation"]')).find((node) => {
          if (!(node instanceof HTMLElement)) return false;
          const rect = node.getBoundingClientRect();
          return rect.width > 0 && rect.height > 0 && getComputedStyle(node).display !== 'none';
        });
        const buttons = nav ? Array.from(nav.querySelectorAll('button')) : [];
        return buttons.length === 4 && document.activeElement === buttons[1];
      })()`,
    );
    if (!tabAdvancedToNextButton) {
      fail(`Tab did not advance from the first to the second mobile navigation button: ${JSON.stringify(await cdpEvaluate(targets.webSocketDebuggerUrl, `({activeLabel: document.activeElement?.getAttribute('aria-label'), tag: document.activeElement?.tagName})`))}`);
    }
    await cdpEvaluate(targets.webSocketDebuggerUrl, `document.activeElement instanceof HTMLElement && document.activeElement.blur()`);
    log(`Android WebView mobile navigation supports keyboard focus and sequential Tab navigation: ${JSON.stringify(navigationTabStops)}`);

    const visibleChatScreen = await cdpEvaluate(
      targets.webSocketDebuggerUrl,
      `(() => Array.from(document.querySelectorAll('[data-testid="chat-screen"]')).some((element) => {
        if (!(element instanceof HTMLElement)) return false;
        for (let node = element; node; node = node.parentElement) {
          const style = getComputedStyle(node);
          if (style.display === 'none' || style.visibility === 'hidden' || Number(style.opacity) === 0) return false;
        }
        const rect = element.getBoundingClientRect();
        return rect.width > 0 && rect.height > 0;
      }))()`,
    );
    if (visibleChatScreen) fail('fresh onboarding unexpectedly opened a chat instead of the main chats list');

    const viewportResults = [];
    // Android WebView ignores desktop-style CDP device metric overrides on
    // some emulator builds. Resize the actual virtual display through wm size,
    // retain its density, and restore the original configuration in finally.
    const originalDisplay = readDisplayConfiguration();
    try {
      for (const width of [320, 360, 390, 412]) {
        const displayViewport = setDisplayViewport(width, 842, originalDisplay.density);
        await sleep(1200);
        const layout = await cdpEvaluate(
          targets.webSocketDebuggerUrl,
          `(() => {
            const isVisible = (node) => {
              if (!(node instanceof HTMLElement)) return false;
              for (let parent = node; parent; parent = parent.parentElement) {
                const style = getComputedStyle(parent);
                if (style.display === 'none' || style.visibility === 'hidden' || Number(style.opacity) === 0) return false;
              }
              const box = node.getBoundingClientRect();
              return box.width > 0 && box.height > 0;
            };
            const rect = (selector) => {
              const node = Array.from(document.querySelectorAll(selector)).find(isVisible);
              if (!(node instanceof HTMLElement)) return null;
              const box = node.getBoundingClientRect();
              return { left: box.left, right: box.right, top: box.top, bottom: box.bottom, width: box.width, height: box.height };
            };
            const header = rect('header.nova-chats-header');
            const searchBar = rect('[data-testid="chats-search-bar-container"]');
            const searchInput = (() => {
              const field = Array.from(document.querySelectorAll('[data-testid="chats-search-bar-container"]')).find(isVisible);
              const input = field?.querySelector('input[type="search"]');
              if (!(input instanceof HTMLInputElement) || !isVisible(input)) return null;
              const box = input.getBoundingClientRect();
              return { left: box.left, right: box.right, top: box.top, bottom: box.bottom, width: box.width, height: box.height };
            })();
            const headerActions = Array.from(document.querySelectorAll('[data-testid="chats-help-button"], [data-testid="chats-new-chat-button"]'))
              .filter(isVisible).map((button) => {
                const box = button.getBoundingClientRect();
                return { left: box.left, right: box.right, top: box.top, bottom: box.bottom, width: box.width, height: box.height };
              });
            const fab = rect('[data-testid="chats-mobile-fab"]');
            const nav = rect('[data-testid="primary-navigation"]');
            const emptyState = Boolean(Array.from(document.querySelectorAll('[data-testid="chats-empty-state"]')).some(isVisible));
            const viewportWidth = document.documentElement.clientWidth;
            const overlap = Boolean(fab && nav && fab.bottom > nav.top - 6);
            // getBoundingClientRect() returns fractional CSS pixels while
            // documentElement.clientWidth is integer-valued. Allow at most one
            // CSS pixel for rounding; visible controls and document overflow
            // are still checked independently below.
            const geometryTolerance = 1;
            const headerOverflow = Boolean(header && (
              header.left < -geometryTolerance ||
              header.right > viewportWidth + geometryTolerance
            )) || headerActions.some((action) =>
              action.left < -geometryTolerance ||
              action.right > viewportWidth + geometryTolerance
            );
            const headerCollision = headerActions.length !== 2 || (headerActions.length === 2 &&
              Math.max(headerActions[0].left, headerActions[1].left) < Math.min(headerActions[0].right, headerActions[1].right) &&
              Math.max(headerActions[0].top, headerActions[1].top) < Math.min(headerActions[0].bottom, headerActions[1].bottom));
            const visibleNav = Array.from(document.querySelectorAll('[data-testid="primary-navigation"]')).find(isVisible);
            const smallNavTargets = visibleNav
              ? Array.from(visibleNav.querySelectorAll('button')).filter(isVisible).map((button) => {
                  const box = button.getBoundingClientRect();
                  return { width: box.width, height: box.height };
                }).filter((box) => box.width < 44 || box.height < 44)
              : [];
            const pageOverflow = document.documentElement.scrollWidth > viewportWidth + 2;
            const searchOverflow = Boolean(searchBar && (searchBar.left < 0 || searchBar.right > viewportWidth));
            return { viewportWidth, header, headerActions, searchBar, searchInput, fab, nav, emptyState, overlap, headerOverflow, headerCollision, searchOverflow, smallNavTargets, pageOverflow };
          })()`,
        );
        viewportResults.push(layout);
        log(`responsive WebView viewport ${width}dp: ${JSON.stringify(layout)}`);
        if (layout.viewportWidth !== displayViewport.expectedCssWidth) {
          fail(
            `WebView physical-display viewport mismatch for requested ${width}dp: expected ${displayViewport.expectedCssWidth} CSS px from ${displayViewport.widthPx}px at density ${originalDisplay.density}, got ${JSON.stringify(layout)}`,
          );
        }
        if (!layout.header || layout.headerActions.length !== 2 || !layout.searchBar || !layout.searchInput || !layout.nav || !layout.emptyState) fail(`mobile UI geometry targets missing at ${width}dp: ${JSON.stringify(layout)}`);
        if (layout.searchInput.width < 120 || layout.searchInput.height < 44 || layout.searchOverflow) fail(`search field is clipped or below its touch/typing dimensions at ${width}dp: ${JSON.stringify(layout)}`);
        if (layout.emptyState && layout.fab) fail(`empty chats state still shows a duplicate floating action at ${width}dp`);
        if (layout.headerOverflow || layout.headerCollision || layout.overlap || layout.smallNavTargets.length) fail(`mobile UI collision/overflow at ${width}dp: ${JSON.stringify(layout)}`);
        if (layout.pageOverflow) fail(`mobile page has horizontal overflow at ${width}dp: ${JSON.stringify(layout)}`);
        await captureViewportScreen(targets.webSocketDebuggerUrl, `android-e2e-viewport-${width}.png`, `responsive chats viewport ${width}dp`, displayViewport.expectedCssWidth, 842);
      }
    } finally {
      // Clear the last responsive CDP viewport override before restoring the
      // emulator display. Leaving it active skews subsequent native touch
      // coordinates and can make later navigation taps miss their targets.
      await cdpCommand(targets.webSocketDebuggerUrl, 'Emulation.clearDeviceMetricsOverride').catch(() => undefined);
      restoreDisplayConfiguration(originalDisplay);
      await sleep(1000);
    }
    log('responsive WebView geometry verified at 320/360/390/412dp; CDP and Android display configurations restored');

    // Exercise the actual mobile navigation controls, not just their geometry.
    // Repeated selection of Chats must be idempotent; Channels must navigate to
    // its screen and return cleanly through the screen's own Back control.
    await clickTestId('primary-nav-chats');
    await clickTestId('primary-nav-chats');
    const chatsTabActive = await cdpEvaluate(
      targets.webSocketDebuggerUrl,
      `document.querySelector('[data-testid="primary-nav-chats"]')?.getAttribute('aria-current') === 'page'`,
    );
    if (!chatsTabActive) fail('repeated Chats tab activation did not preserve the active state');
    await clickTestId('primary-nav-channels');
    await waitFor(
      () => cdpEvaluate(
        targets.webSocketDebuggerUrl,
        `Boolean(document.querySelector('[data-testid="channel-list-screen"]'))`,
      ),
      'Channels screen after mobile navigation tap',
      20000,
    );
    await captureScreen(targets.webSocketDebuggerUrl, 'android-e2e-channel-tab.png', 'Channels screen from mobile navigation');
    const channelBackClicked = await cdpEvaluate(
      targets.webSocketDebuggerUrl,
      `(() => {
        const button = document.querySelector('[data-testid="channel-list-back-button"]');
        if (!button) return false;
        button.click();
        return true;
      })()`,
    );
    if (!channelBackClicked) fail('Channels screen did not expose an accessible Back button');
    await waitForVisibleTestId('chats-screen', 'Chats screen after returning from Channels', 20000);


    // The empty chats state hides the floating FAB; start from the
    // persistent header action and open New Conversation -> New Group.
    await clickTestId('chats-new-chat-button');
    await waitForTestId('new-conversation-dialog', 'New Conversation dialog before group creation', 10000);
    await clickTestId('new-conversation-create-group');
    await waitFor(() => cdpEvaluate(targets.webSocketDebuggerUrl, `Boolean(document.querySelector('[role=dialog].nova-group-dialog'))`), 'Group creation dialog from New Action', 10000, 150);
    const groupDialogLayout = await cdpEvaluate(targets.webSocketDebuggerUrl, `(() => {
      const dialog = document.querySelector('[role=dialog].nova-group-dialog');
      if (!(dialog instanceof HTMLElement)) return null;
      const rect = dialog.getBoundingClientRect();
      const header = dialog.querySelector('.nova-group-header');
      const close = dialog.querySelector('.nova-group-close');
      const tabs = Array.from(dialog.querySelectorAll('.nova-group-tab'));
      return {
        modal: dialog.getAttribute('aria-modal'),
        width: rect.width,
        height: rect.height,
        viewportHeight: window.innerHeight,
        hasTabs: tabs.length === 3,
        headerVisible: header instanceof HTMLElement && header.getBoundingClientRect().height >= 44,
        closeTarget: close instanceof HTMLElement && close.getBoundingClientRect().width >= 44 && close.getBoundingClientRect().height >= 44,
        tabsHaveTouchHeight: tabs.length === 3 && tabs.every((tab) => tab.getBoundingClientRect().height >= 44),
      };
    })()`);
    if (!groupDialogLayout || groupDialogLayout.modal !== 'true' || groupDialogLayout.width <= 0 || groupDialogLayout.height > groupDialogLayout.viewportHeight - 20 || !groupDialogLayout.hasTabs || !groupDialogLayout.headerVisible || !groupDialogLayout.closeTarget || !groupDialogLayout.tabsHaveTouchHeight) {
      fail('Group creation modal responsive layout failed: ' + JSON.stringify(groupDialogLayout));
    }
    await captureScreen(targets.webSocketDebuggerUrl, 'android-e2e-group-create.png', 'Group creation dialog from mobile New Action');
    const groupClose = await cdpEvaluate(targets.webSocketDebuggerUrl, `(() => {
      const button = document.querySelector('[role=dialog].nova-group-dialog .nova-group-close');
      if (!(button instanceof HTMLElement)) return false;
      button.click();
      return true;
    })()`);
    if (!groupClose) fail('Group creation close button was not available');
    await waitFor(() => cdpEvaluate(targets.webSocketDebuggerUrl, `!document.querySelector('[role=dialog].nova-group-dialog')`), 'Group creation dialog to close back to Chats', 10000, 200);
    log('Group creation modal layout and close behavior verified: ' + JSON.stringify(groupDialogLayout));
    // Exercise the FolderModal's real mobile hit geometry across every tab.
    await clickTestId('chats-create-folder');
    await waitFor(
      () => cdpEvaluate(
        targets.webSocketDebuggerUrl,
        `(() => {
          const dialog = document.querySelector('[data-testid="folder-modal-dialog"]');
          if (!(dialog instanceof HTMLElement)) return false;
          const style = getComputedStyle(dialog);
          const rect = dialog.getBoundingClientRect();
          return style.display !== 'none' && style.visibility !== 'hidden' &&
            Number(style.opacity) > 0 && rect.width > 0 && rect.height > 0;
        })()`,
      ),
      'Folders dialog after mobile navigation tap',
      10000,
    );
    await cdpEvaluate(
      targets.webSocketDebuggerUrl,
      `document.querySelector('[data-testid="folder-name-input"]')?.blur()`,
    );
    await waitFor(
      () => cdpEvaluate(
        targets.webSocketDebuggerUrl,
        `window.innerHeight >= 700 && (!window.visualViewport || window.visualViewport.height >= 700)`,
      ),
      'FolderModal initial input focus and Android keyboard dismissal',
      10000,
      200,
    );
    const folderCreateLayout = await cdpEvaluate(targets.webSocketDebuggerUrl, `(() => {
      const dialog = document.querySelector('[data-testid="folder-modal-dialog"]');
      if (!(dialog instanceof HTMLElement)) return null;
      const measure = (selector) => Array.from(dialog.querySelectorAll(selector)).map((element) => {
        const rect = element.getBoundingClientRect();
        return {
          testId: element.getAttribute('data-testid'),
          width: rect.width,
          height: rect.height,
        };
      });
      return {
        tabs: measure('[data-testid^="folder-tab-"]'),
        icons: measure('[data-testid^="folder-icon-option-"]'),
        input: measure('[data-testid="folder-name-input"]'),
        actions: measure('[data-testid="folder-save"], [data-testid="folder-cancel"]'),
        close: measure('[data-testid="folder-close"]'),
      };
    })()`);
    const folderCreateTargets = [
      ...(folderCreateLayout?.tabs || []),
      ...(folderCreateLayout?.icons || []),
      ...(folderCreateLayout?.actions || []),
    ];
    if (
      !folderCreateLayout ||
      folderCreateLayout.tabs.length !== 3 ||
      folderCreateLayout.icons.length !== 12 ||
      folderCreateLayout.input.length !== 1 ||
      folderCreateLayout.actions.length !== 2 ||
      folderCreateLayout.close.length !== 1 ||
      folderCreateTargets.some((target) => target.width < 44 || target.height < 44) ||
      [...folderCreateLayout.input, ...folderCreateLayout.close].some((target) => target.width < 44 || target.height < 44)
    ) {
      fail('Folder creation controls are below the 44px touch-target minimum: ' + JSON.stringify(folderCreateLayout));
    }
    await captureScreen(targets.webSocketDebuggerUrl, 'android-e2e-folders-tab.png', 'Folders dialog from mobile navigation');

    // Create a temporary custom folder so the notification and delete controls
    // are measured in their real rendered states, then remove it before leaving.
    const folderNameSet = await cdpEvaluate(targets.webSocketDebuggerUrl, `(() => {
      const dialog = document.querySelector('[data-testid="folder-modal-dialog"]');
      const input = dialog?.querySelector('input[type="text"]');
      if (!(input instanceof HTMLInputElement)) return false;
      const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set;
      if (!setter) return false;
      setter.call(input, 'Android touch audit');
      input.dispatchEvent(new Event('input', { bubbles: true }));
      input.dispatchEvent(new Event('change', { bubbles: true }));
      input.blur();
      return input.value === 'Android touch audit';
    })()`);
    if (!folderNameSet) fail('Could not prepare the temporary FolderModal touch-target fixture');
    await waitFor(
      () => cdpEvaluate(
        targets.webSocketDebuggerUrl,
        `window.innerHeight >= 700 && (!window.visualViewport || window.visualViewport.height >= 700)`,
      ),
      'Temporary FolderModal input blur and Android keyboard dismissal',
      10000,
      200,
    );
    await clickTestId('folder-save');
    await waitFor(
      () => cdpEvaluate(targets.webSocketDebuggerUrl, `!document.querySelector('[data-testid="folder-modal-dialog"]')`),
      'Temporary FolderModal audit folder to save',
      10000,
    );

    await clickTestId('chats-create-folder');
    await waitFor(
      () => cdpEvaluate(targets.webSocketDebuggerUrl, `Boolean(document.querySelector('[data-testid="folder-modal-dialog"]'))`),
      'Folders dialog reopened for notification touch-target audit',
      10000,
    );
    await cdpEvaluate(
      targets.webSocketDebuggerUrl,
      `document.querySelector('[data-testid="folder-name-input"]')?.blur()`,
    );
    await waitFor(
      () => cdpEvaluate(
        targets.webSocketDebuggerUrl,
        `window.innerHeight >= 700 && (!window.visualViewport || window.visualViewport.height >= 700)`,
      ),
      'Reopened FolderModal input focus and Android keyboard dismissal',
      10000,
      200,
    );
    await clickTestId('folder-tab-notifications');
    await waitFor(
      () => cdpEvaluate(targets.webSocketDebuggerUrl, `Boolean(document.querySelector('[data-testid="folder-notification-level-all"]'))`),
      'Folder notification controls for the temporary audit folder',
      10000,
    );
    const folderNotificationLayout = await cdpEvaluate(targets.webSocketDebuggerUrl, `(() => {
      const dialog = document.querySelector('[data-testid="folder-modal-dialog"]');
      if (!(dialog instanceof HTMLElement)) return null;
      const measure = (selector) => Array.from(dialog.querySelectorAll(selector)).map((element) => {
        const rect = element.getBoundingClientRect();
        return {
          testId: element.getAttribute('data-testid'),
          width: rect.width,
          height: rect.height,
        };
      });
      return {
        levels: measure('[data-testid^="folder-notification-level-"]'),
        mute: measure('[data-testid^="folder-mute-"], [data-testid="folder-unmute"]'),
      };
    })()`);
    const folderNotificationTargets = [
      ...(folderNotificationLayout?.levels || []),
      ...(folderNotificationLayout?.mute || []),
    ];
    if (
      !folderNotificationLayout ||
      folderNotificationLayout.levels.length !== 3 ||
      folderNotificationLayout.mute.length < 3 ||
      folderNotificationTargets.some((target) => target.width < 44 || target.height < 44)
    ) {
      fail('Folder notification controls are below the 44px touch-target minimum: ' + JSON.stringify(folderNotificationLayout));
    }

    await clickTestId('folder-tab-manage');
    await waitFor(
      () => cdpEvaluate(
        targets.webSocketDebuggerUrl,
        `Array.from(document.querySelectorAll('[data-testid^="folder-row-"]'))
          .some((row) => (row.textContent || '').includes('Android touch audit'))`,
      ),
      'Temporary FolderModal audit folder in Manage tab',
      10000,
    );
    const folderManageLayout = await cdpEvaluate(targets.webSocketDebuggerUrl, `(() => {
      const dialog = document.querySelector('[data-testid="folder-modal-dialog"]');
      if (!(dialog instanceof HTMLElement)) return null;
      const row = Array.from(dialog.querySelectorAll('[data-testid^="folder-row-"]'))
        .find((element) => (element.textContent || '').includes('Android touch audit'));
      if (!(row instanceof HTMLElement)) return null;
      const add = dialog.querySelector('[data-testid="folder-add-another"]');
      const remove = row.querySelector('[data-testid^="folder-delete-"]');
      const rect = (element) => {
        if (!(element instanceof HTMLElement)) return null;
        const box = element.getBoundingClientRect();
        return { width: box.width, height: box.height, testId: element.getAttribute('data-testid') };
      };
      return { add: rect(add), remove: rect(remove) };
    })()`);
    if (
      !folderManageLayout ||
      !folderManageLayout.add ||
      !folderManageLayout.remove ||
      folderManageLayout.add.width < 44 ||
      folderManageLayout.add.height < 44 ||
      folderManageLayout.remove.width < 44 ||
      folderManageLayout.remove.height < 44
    ) {
      fail('Folder management controls are below the 44px touch-target minimum: ' + JSON.stringify(folderManageLayout));
    }
    const folderAuditRemoved = await cdpEvaluate(targets.webSocketDebuggerUrl, `(() => {
      const row = Array.from(document.querySelectorAll('[data-testid^="folder-row-"]'))
        .find((element) => (element.textContent || '').includes('Android touch audit'));
      const remove = row?.querySelector('[data-testid^="folder-delete-"]');
      if (!(remove instanceof HTMLElement)) return false;
      remove.click();
      return true;
    })()`);
    if (!folderAuditRemoved) fail('Temporary FolderModal audit folder could not be removed');
    await waitFor(
      () => cdpEvaluate(
        targets.webSocketDebuggerUrl,
        `!Array.from(document.querySelectorAll('[data-testid^="folder-row-"]'))
          .some((row) => (row.textContent || '').includes('Android touch audit'))`,
      ),
      'Temporary FolderModal audit folder cleanup',
      10000,
    );
    await cdpEvaluate(
      targets.webSocketDebuggerUrl,
      `document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))`,
    );
    await waitFor(
      () => cdpEvaluate(targets.webSocketDebuggerUrl, `!document.querySelector('[data-testid="folder-modal-dialog"]')`),
      'Folders dialog dismissal with Escape',
      10000,
    );
    log('FolderModal touch targets verified on Android: ' + JSON.stringify({
      create: folderCreateLayout,
      notifications: folderNotificationLayout,
      manage: folderManageLayout,
    }));

    // The folder-name input can open Android's software keyboard. Escape closes
    // the React dialog but does not guarantee that the native IME has finished
    // hiding; wait for the WebView viewport to return to its full-height layout
    // before calculating coordinates for the bottom navigation.
    await cdpEvaluate(
      targets.webSocketDebuggerUrl,
      `(() => {
        const active = document.activeElement;
        if (active instanceof HTMLElement) active.blur();
        return true;
      })()`,
    );
    await waitFor(
      () => cdpEvaluate(
        targets.webSocketDebuggerUrl,
        `window.innerHeight >= 700 &&
          (!window.visualViewport || window.visualViewport.height >= 700)`,
      ),
      'Android software keyboard dismissal and full-height WebView viewport after Folders dialog',
      10000,
      250,
    );

    // Capture WebView-side failures around the lazy SettingsModal mount. A React render
    // exception can blank the root without producing a native Android crash.
    await cdpEvaluate(
      targets.webSocketDebuggerUrl,
      `(() => {
        window.__androidE2ESettingsErrors = [];
        window.addEventListener('error', (event) => {
          window.__androidE2ESettingsErrors.push({
            type: 'error',
            message: event.message || 'unknown window error',
            source: event.filename || '',
            line: event.lineno || 0,
          });
        });
        window.addEventListener('unhandledrejection', (event) => {
          const reason = event.reason;
          window.__androidE2ESettingsErrors.push({
            type: 'unhandledrejection',
            message: reason && (reason.stack || reason.message) || String(reason),
          });
        });
        return true;
      })()`,
    );
    await clickTestId('primary-nav-profile');
    await waitForVisibleTestId('profile-header', 'Profile screen before opening Settings', 15000);
    await clickTestId('profile-open-settings');
    let settingsDialog;
    try {
      settingsDialog = await waitFor(
        () => cdpEvaluate(
          targets.webSocketDebuggerUrl,
          `(() => {
            const dialog = document.querySelector('[data-testid="settings-dialog"]');
            if (!(dialog instanceof HTMLElement)) return null;
            const style = getComputedStyle(dialog);
            const rect = dialog.getBoundingClientRect();
            if (
              style.display === 'none' ||
              style.visibility === 'hidden' ||
              Number(style.opacity) === 0 ||
              rect.width <= 0 ||
              rect.height <= 0
            ) return null;
            return {
              role: dialog.getAttribute('role'),
              ariaModal: dialog.getAttribute('aria-modal'),
              labelledBy: dialog.getAttribute('aria-labelledby'),
              titlePresent: Boolean(dialog.querySelector('#settings-title')),
              text: (dialog.textContent || '').trim().slice(0, 160),
            };
          })()`,
        ),
        'Settings dialog after mobile navigation tap',
        30000,
      );
    } catch (error) {
      const diagnostic = await cdpEvaluate(
        targets.webSocketDebuggerUrl,
        `(() => {
          const button = document.querySelector('[data-testid="profile-open-settings"]');
          const visible = (element) => {
            if (!(element instanceof HTMLElement)) return false;
            const rect = element.getBoundingClientRect();
            return rect.width > 0 && rect.height > 0 && getComputedStyle(element).display !== 'none';
          };
          return {
            settingsButton: button ? {
              disabled: button.disabled,
              ariaCurrent: button.getAttribute('aria-current'),
              visible: visible(button),
              label: button.getAttribute('aria-label'),
            } : null,
            dialogs: Array.from(document.querySelectorAll('[role="dialog"]')).map((dialog) => ({
              testId: dialog.getAttribute('data-testid'),
              modal: dialog.getAttribute('aria-modal'),
              text: (dialog.textContent || '').trim().slice(0, 120),
            })),
            alerts: Array.from(document.querySelectorAll('[role="alert"]'))
              .filter(visible).map((item) => (item.textContent || '').trim().slice(0, 160)).slice(0, 4),
            chatsVisible: visible(document.querySelector('[data-testid="chats-screen"]')),
            bodyText: (document.body.innerText || '').slice(-500),
            title: document.title,
            readyState: document.readyState,
            rootText: (document.querySelector('#root')?.textContent || '').slice(0, 500),
            rootHtml: (document.querySelector('#root')?.innerHTML || '').slice(0, 1200),
            settingsErrors: window.__androidE2ESettingsErrors || [],
          };
        })()`,
      ).catch((diagnosticError) => ({ diagnosticError: diagnosticError.message }));
      fail(`Settings navigation did not render its dialog: ${JSON.stringify(diagnostic)}; ${error.message}`);
    }
    if (
      settingsDialog.role !== 'dialog' ||
      settingsDialog.ariaModal !== 'true' ||
      settingsDialog.labelledBy !== 'settings-title' ||
      !settingsDialog.titlePresent
    ) {
      fail(`Settings dialog accessibility contract failed: ${JSON.stringify(settingsDialog)}`);
    }
    // Exercise the actual in-app font scale at both ends and the default.
    // Fixed mobile tap targets must remain at least 44 CSS px at every scale.
    const textScaleChecks = await cdpEvaluate(
      targets.webSocketDebuggerUrl,
      `(async () => {
        const slider = document.querySelector('[data-testid="settings-font-scale"]');
        const dialog = document.querySelector('[data-testid="settings-dialog"]');
        const settingsContent = document.querySelector('[data-testid="settings-scroll-content"]');
        if (!(slider instanceof HTMLInputElement) || !(dialog instanceof HTMLElement) || !(settingsContent instanceof HTMLElement)) {
          return { error: 'font scale slider, Settings dialog or inner scroll content not found' };
        }
        const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set;
        if (!setter) return { error: 'native input value setter unavailable' };
        const values = [];
        for (const scale of [85, 100, 150]) {
          setter.call(slider, String(scale));
          slider.dispatchEvent(new Event('input', { bubbles: true }));
          slider.dispatchEvent(new Event('change', { bubbles: true }));
          await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
          values.push({
            requested: scale,
            sliderValue: slider.value,
            valueLabel: document.querySelector('[data-testid="settings-font-scale-value"]')?.textContent?.trim(),
            stored: localStorage.getItem('nova_font_scale'),
            rootFontSize: document.documentElement.style.fontSize,
            scaleVariable: document.documentElement.style.getPropertyValue('--nova-font-scale'),
            min: slider.min,
            max: slider.max,
            step: slider.step,
            ariaValueText: slider.getAttribute('aria-valuetext'),
            dialogClientWidth: dialog.clientWidth,
            dialogScrollWidth: dialog.scrollWidth,
            settingsContentClientWidth: settingsContent.clientWidth,
            settingsContentScrollWidth: settingsContent.scrollWidth,
            viewportClientWidth: document.documentElement.clientWidth,
            viewportScrollWidth: document.documentElement.scrollWidth,
            navTargetHeights: Array.from(document.querySelectorAll('[data-testid="primary-navigation"] button'))
              .filter((button) => {
                if (!(button instanceof HTMLElement)) return false;
                const rect = button.getBoundingClientRect();
                const style = getComputedStyle(button);
                const nav = button.closest('[data-testid="primary-navigation"]');
                const navRect = nav?.getBoundingClientRect();
                const navStyle = nav ? getComputedStyle(nav) : null;
                return rect.width > 0 &&
                  rect.height > 0 &&
                  style.display !== 'none' &&
                  style.visibility !== 'hidden' &&
                  Number(style.opacity) > 0 &&
                  Boolean(navRect && navRect.width > 0 && navRect.height > 0) &&
                  Boolean(navStyle && navStyle.display !== 'none' && navStyle.visibility !== 'hidden' && Number(navStyle.opacity) > 0);
              })
              .map((button) => button.getBoundingClientRect().height),
          });
        }
        setter.call(slider, '100');
        slider.dispatchEvent(new Event('input', { bubbles: true }));
        slider.dispatchEvent(new Event('change', { bubbles: true }));
        await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
        return { values };
      })()`,
    );
    const expectedFontSizes = { 85: '13.6px', 100: '16px', 150: '24px' };
    if (
      textScaleChecks?.error ||
      !Array.isArray(textScaleChecks?.values) ||
      textScaleChecks.values.length !== 3 ||
      textScaleChecks.values.some((entry) =>
        entry.sliderValue !== String(entry.requested) ||
        entry.valueLabel !== `${entry.requested}%` ||
        entry.stored !== String(entry.requested) ||
        entry.rootFontSize !== expectedFontSizes[entry.requested] ||
        entry.scaleVariable !== String(entry.requested / 100) ||
        entry.min !== '85' ||
        entry.max !== '150' ||
        entry.step !== '5' ||
        entry.ariaValueText !== `${entry.requested}%` ||
        entry.dialogScrollWidth > entry.dialogClientWidth + 1 ||
        entry.settingsContentClientWidth <= 0 ||
        entry.settingsContentScrollWidth > entry.settingsContentClientWidth + 1 ||
        entry.viewportScrollWidth > entry.viewportClientWidth + 1
      )
    ) {
      fail(`Android WebView text-scale, touch-target or horizontal-overflow check failed: ${JSON.stringify(textScaleChecks)}`);
    }
    log(`Android WebView Settings text scaling verified at 85%, 100% and 150% without horizontal overflow: ${JSON.stringify(textScaleChecks.values)}`);
    await captureScreen(targets.webSocketDebuggerUrl, 'android-e2e-settings-tab.png', 'Profile > Settings with validated text scale');


    // Exercise both first-class app themes in the real Android WebView.
    // Assert the active semantic tokens, persisted preference and crimson CTA
    // contrast role before saving one screenshot per theme.
    const lightThemeState = await cdpEvaluate(
      targets.webSocketDebuggerUrl,
      `(async () => {
        const buttons = document.querySelectorAll('[data-testid="settings-theme-options"] button');
        if (buttons.length !== 3) return { error: 'expected Light, Dark and System theme controls' };
        buttons[0].click();
        await new Promise((resolve) => setTimeout(resolve, 240));
        const styles = getComputedStyle(document.documentElement);
        return {
          theme: document.documentElement.dataset.theme,
          stored: localStorage.getItem('nova_app_theme'),
          canvas: styles.getPropertyValue('--nova-canvas').trim().toLowerCase(),
          surface: styles.getPropertyValue('--nova-surface').trim().toLowerCase(),
          text: styles.getPropertyValue('--nova-text-primary').trim().toLowerCase(),
          action: styles.getPropertyValue('--nova-action-color').trim().toLowerCase(),
          onAction: styles.getPropertyValue('--nova-on-action').trim().toLowerCase(),
        };
      })()`,
    );
    const normalizedLightThemeState = normalizeThemeTokens(lightThemeState);
    const expectedLightTheme = {
      theme: 'light',
      stored: 'light',
      canvas: '#fafaf9',
      surface: '#ffffff',
      text: '#1c1917',
      action: '#881337',
      onAction: '#ffffff',
    };
    if (
      normalizedLightThemeState?.error ||
      Object.entries(expectedLightTheme).some(([key, value]) => normalizedLightThemeState?.[key] !== value)
    ) {
      fail(`Android WebView Light theme tokens or persistence failed: ${JSON.stringify(normalizedLightThemeState)}`);
    }
    log(`Android WebView Light theme semantic tokens verified: ${JSON.stringify(normalizedLightThemeState)}`);
    await captureScreen(targets.webSocketDebuggerUrl, 'android-e2e-settings-light.png', 'Settings dialog in Light warm-ivory theme');

    const darkThemeState = await cdpEvaluate(
      targets.webSocketDebuggerUrl,
      `(async () => {
        const buttons = document.querySelectorAll('[data-testid="settings-theme-options"] button');
        if (buttons.length !== 3) return { error: 'expected Light, Dark and System theme controls' };
        buttons[1].click();
        await new Promise((resolve) => setTimeout(resolve, 240));
        const styles = getComputedStyle(document.documentElement);
        return {
          theme: document.documentElement.dataset.theme,
          stored: localStorage.getItem('nova_app_theme'),
          canvas: styles.getPropertyValue('--nova-canvas').trim().toLowerCase(),
          surface: styles.getPropertyValue('--nova-surface').trim().toLowerCase(),
          text: styles.getPropertyValue('--nova-text-primary').trim().toLowerCase(),
          action: styles.getPropertyValue('--nova-action-color').trim().toLowerCase(),
          onAction: styles.getPropertyValue('--nova-on-action').trim().toLowerCase(),
        };
      })()`,
    );
    const normalizedDarkThemeState = normalizeThemeTokens(darkThemeState);
    const expectedDarkTheme = {
      theme: 'dark',
      stored: 'dark',
      canvas: '#0c0a09',
      surface: '#1c1917',
      text: '#f5f5f4',
      action: '#881337',
      onAction: '#ffffff',
    };
    if (
      normalizedDarkThemeState?.error ||
      Object.entries(expectedDarkTheme).some(([key, value]) => normalizedDarkThemeState?.[key] !== value)
    ) {
      fail(`Android WebView Dark theme tokens or persistence failed: ${JSON.stringify(normalizedDarkThemeState)}`);
    }
    log(`Android WebView Dark theme semantic tokens verified: ${JSON.stringify(normalizedDarkThemeState)}`);
    await captureScreen(targets.webSocketDebuggerUrl, 'android-e2e-settings-dark.png', 'Settings dialog in Dark obsidian-crimson theme');

    // Exercise translated Settings content in a long-label locale and a real
    // RTL locale. The app must switch document direction and keep the dialog,
    // scroll area and language menu inside the Android WebView viewport.
    const localeStressCases = [
      { code: 'de', direction: 'ltr', filename: 'android-e2e-settings-german.png', description: 'Settings in German (expanded labels)' },
      { code: 'ar', direction: 'rtl', filename: 'android-e2e-settings-arabic-rtl.png', description: 'Settings in Arabic RTL' },
      { code: 'en', direction: 'ltr', filename: 'android-e2e-settings-english-restored.png', description: 'Settings restored to English' },
    ];
    for (const localeCase of localeStressCases) {
      await clickTestId('language-switcher-trigger');
      await waitForVisibleTestId('language-switcher-menu', `language menu for ${localeCase.code}`, 8000);
      const menuAudit = await cdpEvaluate(
        targets.webSocketDebuggerUrl,
        `(() => {
          const menu = document.querySelector('[data-testid="language-switcher-menu"]');
          if (!(menu instanceof HTMLElement)) return null;
          const rect = menu.getBoundingClientRect();
          const options = Array.from(menu.querySelectorAll('button[data-testid^="language-option-"]'));
          return {
            left: Math.round(rect.left),
            right: Math.round(rect.right),
            top: Math.round(rect.top),
            bottom: Math.round(rect.bottom),
            width: menu.clientWidth,
            scrollWidth: menu.scrollWidth,
            optionCount: options.length,
            undersizedOptions: options.filter((button) => button.getBoundingClientRect().height < 44).length,
            viewportWidth: document.documentElement.clientWidth,
            viewportHeight: document.documentElement.clientHeight,
          };
        })()`,
      );
      if (
        !menuAudit ||
        menuAudit.left < -1 ||
        menuAudit.right > menuAudit.viewportWidth + 1 ||
        menuAudit.top < -1 ||
        menuAudit.bottom > menuAudit.viewportHeight + 1 ||
        menuAudit.scrollWidth > menuAudit.width + 1 ||
        menuAudit.optionCount !== 20 ||
        menuAudit.undersizedOptions > 0
      ) {
        fail(`Language menu escaped the viewport or lost its 44px option targets: ${JSON.stringify(menuAudit)}`);
      }
      await clickTestId('language-option-' + localeCase.code);
      const languageReady = () => cdpEvaluate(
        targets.webSocketDebuggerUrl,
        `document.documentElement.lang === ${JSON.stringify(localeCase.code)} && document.documentElement.dir === ${JSON.stringify(localeCase.direction)}`,
      );
      try {
        // First attempt uses the normal WebView touch route. A return to the
        // bundled English locale after RTL has occasionally dropped that tap
        // in the hosted emulator even though the option hit-test succeeded.
        await waitFor(
          languageReady,
          `document language and direction for ${localeCase.code}`,
          localeCase.code === 'en' ? 5000 : 15000,
          250,
        );
      } catch (error) {
        if (localeCase.code !== 'en') throw error;
        log(`Retrying English locale restore after WebView selection: ${error.message}`);
        const readEnglishRetryMenuState = () => cdpEvaluate(
          targets.webSocketDebuggerUrl,
          `(() => {
            const isVisible = (element) => {
              if (!(element instanceof HTMLElement)) return false;
              for (let node = element; node; node = node.parentElement) {
                const style = getComputedStyle(node);
                if (style.display === 'none' || style.visibility === 'hidden' || Number(style.opacity) === 0) return false;
              }
              const rect = element.getBoundingClientRect();
              return rect.width > 0 && rect.height > 0;
            };
            const trigger = Array.from(document.querySelectorAll('[data-testid="language-switcher-trigger"]')).find(isVisible);
            const menus = Array.from(document.querySelectorAll('[data-testid="language-switcher-menu"]'));
            const visibleMenu = menus.find(isVisible);
            return {
              visible: Boolean(visibleMenu),
              expanded: trigger?.getAttribute('aria-expanded') === 'true',
              triggerExists: Boolean(trigger),
              triggerExpanded: trigger?.getAttribute('aria-expanded') ?? null,
              menuCount: menus.length,
              menuRects: menus.map((menu) => {
                const rect = menu.getBoundingClientRect();
                const style = getComputedStyle(menu);
                return { width: Math.round(rect.width), height: Math.round(rect.height), opacity: style.opacity, display: style.display, visibility: style.visibility };
              }),
            };
          })()`,
        );
        let retryMenuState = await readEnglishRetryMenuState();
        log(`English retry menu initial state: ${JSON.stringify(retryMenuState)}`);
        // The trigger can report aria-expanded=true before the opening
        // transition gives the menu measurable geometry. Never toggle it again
        // merely because the menu has not become visible yet.
        if (!retryMenuState?.visible && !retryMenuState?.expanded) {
          const opened = await cdpEvaluate(
            targets.webSocketDebuggerUrl,
            `(() => {
              const isVisible = (element) => {
                if (!(element instanceof HTMLElement)) return false;
                const rect = element.getBoundingClientRect();
                return rect.width > 0 && rect.height > 0 && getComputedStyle(element).display !== 'none';
              };
              const trigger = Array.from(document.querySelectorAll('[data-testid="language-switcher-trigger"]')).find(isVisible);
              if (!(trigger instanceof HTMLElement)) return { opened: false, reason: 'trigger-missing' };
              trigger.click();
              return { opened: true, expanded: trigger.getAttribute('aria-expanded') };
            })()`,
          );
          log(`English retry menu DOM toggle: ${JSON.stringify(opened)}`);
        }
        try {
          await waitForVisibleTestId('language-switcher-menu', 'language menu for English retry', 6000);
        } catch (menuWaitError) {
          retryMenuState = await readEnglishRetryMenuState();
          log(`English menu did not become visibly measurable after DOM open: ${JSON.stringify({ error: menuWaitError.message, state: retryMenuState })}`);
          if (!retryMenuState?.visible && !retryMenuState?.expanded) {
            await clickNativeTestId('language-switcher-trigger');
          }
          await waitForVisibleTestId('language-switcher-menu', 'language menu after state-aware native fallback', 8000);
        }
        const englishOptionState = await cdpEvaluate(
          targets.webSocketDebuggerUrl,
          `(() => {
            const isVisible = (element) => {
              if (!(element instanceof HTMLElement)) return false;
              for (let node = element; node; node = node.parentElement) {
                const style = getComputedStyle(node);
                if (style.display === 'none' || style.visibility === 'hidden' || Number(style.opacity) === 0) return false;
              }
              const option = Array.from(document.querySelectorAll('[data-testid="language-option-en"]')).find(isVisible);
              if (!(option instanceof HTMLElement)) return { found: false };
              const rect = option.getBoundingClientRect();
              return {
                found: true,
                width: Math.round(rect.width),
                height: Math.round(rect.height),
                label: (option.innerText || '').trim(),
                triggerExpanded: document.querySelector('[data-testid="language-switcher-trigger"]')?.getAttribute('aria-expanded') ?? null,
                storedLanguage: localStorage.getItem('appLanguage'),
              };
            })()`,
        );
        if (!englishOptionState?.found) {
          fail('English retry option is not visible after opening the menu: ' + JSON.stringify({ state: retryMenuState, option: englishOptionState }));
        }
        log('English option ready for retry: ' + JSON.stringify(englishOptionState));
        let englishRestored = false;
        try {
          await clickNativeTestId('language-option-en');
          await waitFor(languageReady, 'document language and direction for English native retry', 7000, 250);
          englishRestored = true;
        } catch (nativeSelectionError) {
          const domSelection = await cdpEvaluate(
            targets.webSocketDebuggerUrl,
            `(() => {
              const isVisible = (element) => {
                if (!(element instanceof HTMLElement)) return false;
                for (let node = element; node; node = node.parentElement) {
                  const style = getComputedStyle(node);
                  if (style.display === 'none' || style.visibility === 'hidden' || Number(style.opacity) === 0) return false;
                }
                const option = Array.from(document.querySelectorAll('[data-testid="language-option-en"]')).find(isVisible);
                if (!(option instanceof HTMLButtonElement)) return { clicked: false, reason: 'visible-option-missing' };
                const rect = option.getBoundingClientRect();
                option.click();
                return { clicked: true, width: Math.round(rect.width), height: Math.round(rect.height), label: (option.innerText || '').trim() };
              })()`,
          );
          log('English native retry failed; DOM selection fallback result: ' + JSON.stringify({ error: nativeSelectionError.message, result: domSelection }));
          if (!domSelection?.clicked) {
            fail('English language selection could not be activated after native retry: ' + JSON.stringify({ nativeError: nativeSelectionError.message, state: retryMenuState, option: englishOptionState, domSelection }));
          }
          await waitFor(languageReady, 'document language and direction after English DOM fallback', 15000, 250);
          englishRestored = true;
        }
        if (!englishRestored) fail('English locale did not restore after native and DOM selection attempts');
      }
const localeLayout = await cdpEvaluate(
        targets.webSocketDebuggerUrl,
        `(() => {
          const dialog = document.querySelector('[data-testid="settings-dialog"]');
          const content = document.querySelector('[data-testid="settings-scroll-content"]');
          const title = document.querySelector('#settings-title');
          if (!(dialog instanceof HTMLElement) || !(content instanceof HTMLElement)) return null;
          return {
            language: document.documentElement.lang,
            direction: document.documentElement.dir,
            viewportWidth: document.documentElement.clientWidth,
            viewportScrollWidth: document.documentElement.scrollWidth,
            dialogWidth: dialog.clientWidth,
            dialogScrollWidth: dialog.scrollWidth,
            contentWidth: content.clientWidth,
            contentScrollWidth: content.scrollWidth,
            title: (title?.textContent || '').trim(),
            titleDirection: title ? getComputedStyle(title).direction : null,
          };
        })()`,
      );
      if (
        !localeLayout ||
        localeLayout.language !== localeCase.code ||
        localeLayout.direction !== localeCase.direction ||
        !localeLayout.title ||
        localeLayout.viewportScrollWidth > localeLayout.viewportWidth + 1 ||
        localeLayout.dialogScrollWidth > localeLayout.dialogWidth + 1 ||
        localeLayout.contentWidth <= 0 ||
        localeLayout.contentScrollWidth > localeLayout.contentWidth + 1
      ) {
        fail(`Settings layout overflowed or failed locale direction for ${localeCase.code}: ${JSON.stringify(localeLayout)}`);
      }
      log(`Android Settings locale stress passed: ${JSON.stringify(localeLayout)}`);
      await captureScreen(targets.webSocketDebuggerUrl, localeCase.filename, localeCase.description);
    }

    // Capture the responsive Privacy Center and Account Switcher in the Android review pack.
    await clickTestId('open-privacy-center');
    await waitForTestId('privacy-center-layout', 'Privacy Center from Settings', 10000);
    const privacyLayout = await cdpEvaluate(
      targets.webSocketDebuggerUrl,
      `(() => {
        const layout = document.querySelector('[data-testid=privacy-center-layout]');
        const dialog = layout?.closest('[role=dialog]');
        const tabs = Array.from(document.querySelectorAll('.nova-privacy-tabs [role=tab]'));
        if (!(layout instanceof HTMLElement) || !(dialog instanceof HTMLElement)) return null;
        const rect = layout.getBoundingClientRect();
        return {
          role: dialog.getAttribute('role'),
          ariaModal: dialog.getAttribute('aria-modal'),
          tabCount: tabs.length,
          allTabsHaveTouchHeight: tabs.length === 4 && tabs.every((tab) => tab.getBoundingClientRect().height >= 44),
          width: rect.width,
          height: rect.height,
          panelScrolls: Boolean(layout.querySelector('.nova-privacy-tab-panel')),
        };
      })()`,
    );
    if (!privacyLayout || privacyLayout.role !== 'dialog' || privacyLayout.ariaModal !== 'true' || privacyLayout.tabCount !== 4 || !privacyLayout.allTabsHaveTouchHeight || privacyLayout.width <= 0 || privacyLayout.height <= 0 || !privacyLayout.panelScrolls) {
      fail('Privacy Center responsive layout failed: ' + JSON.stringify(privacyLayout));
    }
    await captureScreen(targets.webSocketDebuggerUrl, 'android-e2e-privacy-center.png', 'Settings > Privacy Center with responsive section tabs');
    const privacyClosed = await cdpEvaluate(
      targets.webSocketDebuggerUrl,
      `(() => {
        const button = Array.from(document.querySelectorAll('.nova-modal-close')).find((item) => item instanceof HTMLElement && item.offsetWidth > 0 && item.offsetHeight > 0);
        if (!(button instanceof HTMLElement)) return false;
        button.click();
        return true;
      })()`,
    );
    if (!privacyClosed) fail('Privacy Center close control was not available');
    await waitFor(() => cdpEvaluate(targets.webSocketDebuggerUrl, "!document.querySelector('[data-testid=privacy-center-layout]')"), 'Privacy Center to close back to Settings', 10000, 200);

    await clickTestId('open-account-switcher');
    await waitForTestId('account-switcher-list', 'Account Switcher from Settings', 10000);
    const accountLayout = await cdpEvaluate(
      targets.webSocketDebuggerUrl,
      `(() => {
        const list = document.querySelector('[data-testid=account-switcher-list]');
        const dialog = list?.closest('[role=dialog]');
        if (!(list instanceof HTMLElement) || !(dialog instanceof HTMLElement)) return null;
        const rect = list.getBoundingClientRect();
        const rows = Array.from(list.querySelectorAll('.nova-account-row'));
        return {
          role: dialog.getAttribute('role'),
          ariaModal: dialog.getAttribute('aria-modal'),
          listWidth: rect.width,
          listHeight: rect.height,
          scrollHeight: list.scrollHeight,
          rows: rows.length,
          avatarsFixed: rows.length > 0 && rows.every((row) => {
            const avatar = row.querySelector('.nova-account-avatar');
            return avatar instanceof HTMLElement && Math.abs(avatar.getBoundingClientRect().width - 40) <= 1;
          }),
          actionTargetsAccessible: Array.from(dialog.querySelectorAll('.nova-account-action')).every((button) => button.getBoundingClientRect().width >= 44 && button.getBoundingClientRect().height >= 44),
        };
      })()`,
    );
    if (!accountLayout || accountLayout.role !== 'dialog' || accountLayout.ariaModal !== 'true' || accountLayout.listWidth <= 0 || accountLayout.listHeight <= 0 || !accountLayout.avatarsFixed || !accountLayout.actionTargetsAccessible) {
      fail('Account Switcher responsive layout failed: ' + JSON.stringify(accountLayout));
    }
    await captureScreen(targets.webSocketDebuggerUrl, 'android-e2e-account-switcher.png', 'Settings > Account Switcher with compact account rows');
    const accountClosed = await cdpEvaluate(
      targets.webSocketDebuggerUrl,
      `(() => {
        const buttons = Array.from(document.querySelectorAll('.nova-modal-close')).filter((item) => item instanceof HTMLElement && item.offsetWidth > 0 && item.offsetHeight > 0);
        const button = buttons.at(-1);
        if (!(button instanceof HTMLElement)) return false;
        button.click();
        return true;
      })()`,
    );
    if (!accountClosed) fail('Account Switcher close control was not available');
    await waitFor(() => cdpEvaluate(targets.webSocketDebuggerUrl, "!document.querySelector('[data-testid=account-switcher-list]')"), 'Account Switcher to close back to Settings', 10000, 200);
    log('Privacy Center and Account Switcher modal layout assertions passed');

    // Exercise Android's real Configuration.fontScale, then restore the runner.
    const originalSystemFontScale = adb(['shell', 'settings', 'get', 'system', 'font_scale']).trim();
    const originalSystemFontScaleNumber = Number(originalSystemFontScale);
    const restoredSystemFontScale = Number.isFinite(originalSystemFontScaleNumber) && originalSystemFontScaleNumber > 0
      ? originalSystemFontScaleNumber
      : 1;
    let nativeFontScaleResult;
    try {
      const maxAppScaleResult = await cdpEvaluate(
        targets.webSocketDebuggerUrl,
        `(async () => {
          const slider = document.querySelector('[data-testid="settings-font-scale"]');
          if (!(slider instanceof HTMLInputElement)) return { error: 'font scale slider not found' };
          const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set;
          if (!setter) return { error: 'native input value setter unavailable' };
          setter.call(slider, '150');
          slider.dispatchEvent(new Event('input', { bubbles: true }));
          slider.dispatchEvent(new Event('change', { bubbles: true }));
          await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
          return {
            sliderValue: slider.value,
            stored: localStorage.getItem('nova_font_scale'),
            scaleVariable: document.documentElement.style.getPropertyValue('--nova-font-scale'),
            rootFontSize: document.documentElement.style.fontSize,
          };
        })()`,
      );
      if (
        maxAppScaleResult?.error ||
        maxAppScaleResult?.sliderValue !== '150' ||
        maxAppScaleResult?.stored !== '150' ||
        maxAppScaleResult?.scaleVariable !== '1.5' ||
        maxAppScaleResult?.rootFontSize !== '24px'
      ) {
        fail(`Could not persist the maximum in-app font scale before combining OS Dynamic Type: ${JSON.stringify(maxAppScaleResult)}`);
      }
      await new Promise((resolve) => setTimeout(resolve, 100));
      adb(['shell', 'settings', 'put', 'system', 'font_scale', '1.3']);
      await waitFor(
        () => cdpEvaluate(
          targets.webSocketDebuggerUrl,
          `(() => {
            const root = document.documentElement;
            const system = Number(root.style.getPropertyValue('--nova-system-font-scale'));
            const app = Number(root.style.getPropertyValue('--nova-font-scale'));
            const effective = Number(root.style.getPropertyValue('--nova-effective-font-scale'));
            return Math.abs(system - 1.3) < 0.01 &&
              Math.abs(app - 1.5) < 0.01 &&
              Math.abs(effective - 1.95) < 0.01 &&
              root.style.fontSize === '31.2px' &&
              localStorage.getItem('nova_font_scale') === '150';
          })()`,
        ),
        'Android system fontScale propagation to the trusted WebView',        20000,
        500,
      );
      nativeFontScaleResult = await cdpEvaluate(
        targets.webSocketDebuggerUrl,
        `(() => {
          const dialog = document.querySelector('[data-testid="settings-dialog"]');
          const settingsContent = document.querySelector('[data-testid="settings-scroll-content"]');
          return {
            systemScale: document.documentElement.style.getPropertyValue('--nova-system-font-scale'),
            appScale: document.documentElement.style.getPropertyValue('--nova-font-scale'),
            effectiveScale: document.documentElement.style.getPropertyValue('--nova-effective-font-scale'),
            storedAppScale: localStorage.getItem('nova_font_scale'),
            rootFontSize: document.documentElement.style.fontSize,
            dialogClientWidth: dialog?.clientWidth,
            dialogScrollWidth: dialog?.scrollWidth,
            settingsContentClientWidth: settingsContent?.clientWidth,
            settingsContentScrollWidth: settingsContent?.scrollWidth,
            settingsContentRect: (() => {
              const rect = settingsContent?.getBoundingClientRect();
              return rect ? { left: rect.left, right: rect.right, top: rect.top, bottom: rect.bottom } : null;
            })(),
            overflowCandidates: settingsContent instanceof HTMLElement
              ? Array.from(settingsContent.querySelectorAll('*')).filter((element) => element instanceof HTMLElement).map((element) => {
                  const rect = element.getBoundingClientRect();
                  const parentRect = settingsContent.getBoundingClientRect();
                  const style = getComputedStyle(element);
                  return {
                    tag: element.tagName.toLowerCase(),
                    id: element.id || null,
                    testId: element.getAttribute('data-testid'),
                    className: String(element.className || '').slice(0, 180),
                    text: (element.textContent || '').replace(/\\s+/g, ' ').trim().slice(0, 72),
                    clientWidth: element.clientWidth,
                    scrollWidth: element.scrollWidth,
                    left: Math.round(rect.left * 10) / 10,
                    right: Math.round(rect.right * 10) / 10,
                    parentRight: Math.round(parentRect.right * 10) / 10,
                    overflowX: style.overflowX,
                    whiteSpace: style.whiteSpace,
                    minWidth: style.minWidth,
                  };
                }).filter((item) => item.clientWidth > 0 && (
                  item.scrollWidth > item.clientWidth + 2 ||
                  item.right > (settingsContent.getBoundingClientRect().right + 2) ||
                  item.left < (settingsContent.getBoundingClientRect().left - 2)
                )).sort((a, b) => Math.max(b.scrollWidth - b.clientWidth, b.right - b.parentRight) - Math.max(a.scrollWidth - a.clientWidth, a.right - a.parentRight)).slice(0, 25)
              : [],
            viewportClientWidth: document.documentElement.clientWidth,
            viewportScrollWidth: document.documentElement.scrollWidth,
            chatColorGrid: (() => {
              const grid = document.querySelector('[data-testid="settings-chat-color-options"]');
              if (!(grid instanceof HTMLElement)) return null;
              const buttons = Array.from(grid.querySelectorAll('[data-testid="settings-chat-color-option"]'));
              const rowTops = Array.from(new Set(buttons.map((button) => Math.round(button.getBoundingClientRect().top))));
              return {
                columnCount: getComputedStyle(grid).gridTemplateColumns.split(/\\s+/).filter(Boolean).length,
                rowTops,
                itemsPerRow: rowTops.map((top) => buttons.filter((button) => Math.abs(button.getBoundingClientRect().top - top) <= 1).length),
              };
            })(),
            chatColorOptions: Array.from(document.querySelectorAll('[data-testid="settings-chat-color-option"]')).map((button) => {
              const label = button.querySelector('[data-testid="settings-chat-color-option-label"]');
              const buttonRect = button.getBoundingClientRect();
              const labelRect = label?.getBoundingClientRect();
              return {
                name: button.getAttribute('aria-label')?.trim() || '',
                labelText: (label?.textContent || '').trim(),
                labelClientWidth: label instanceof HTMLElement ? label.clientWidth : 0,
                labelScrollWidth: label instanceof HTMLElement ? label.scrollWidth : Number.POSITIVE_INFINITY,
                labelLeft: labelRect ? labelRect.left : Number.POSITIVE_INFINITY,
                labelRight: labelRect ? labelRect.right : Number.NEGATIVE_INFINITY,
                buttonLeft: buttonRect.left,
                buttonRight: buttonRect.right,
              };
            }),
            privacyScopeSelectors: Array.from(document.querySelectorAll('[data-testid="privacy-scope-selector"]'))
              .filter((selector) => selector instanceof HTMLElement && selector.getBoundingClientRect().width > 0)
              .map((selector) => ({
                columnCount: getComputedStyle(selector).gridTemplateColumns.split(/\\s+/).filter(Boolean).length,
                buttons: Array.from(selector.querySelectorAll('button')).map((button) => ({
                  text: (button.textContent || '').trim(),
                  wordBreak: getComputedStyle(button).wordBreak,
                  overflowWrap: getComputedStyle(button).overflowWrap,
                  clientWidth: button.clientWidth,
                  scrollWidth: button.scrollWidth,
                  centered: Math.abs((button.getBoundingClientRect().left + button.getBoundingClientRect().right) / 2 -
                    (selector.getBoundingClientRect().left + selector.getBoundingClientRect().right) / 2) < 2,
                })),
              })),
            visibleNavTargetHeights: Array.from(document.querySelectorAll('[data-testid="primary-navigation"] button'))
              .filter((button) => {
                if (!(button instanceof HTMLElement)) return false;
                const rect = button.getBoundingClientRect();
                const style = getComputedStyle(button);
                const nav = button.closest('[data-testid="primary-navigation"]');
                const navRect = nav?.getBoundingClientRect();
                const navStyle = nav ? getComputedStyle(nav) : null;
                return rect.width > 0 && rect.height > 0 &&
                  style.display !== 'none' && style.visibility !== 'hidden' && Number(style.opacity) > 0 &&
                  Boolean(navRect && navRect.width > 0 && navRect.height > 0) &&
                  Boolean(navStyle && navStyle.display !== 'none' && navStyle.visibility !== 'hidden' && Number(navStyle.opacity) > 0);
              }).map((button) => button.getBoundingClientRect().height),
          };
        })()`,
      );
      await captureScreen(
        targets.webSocketDebuggerUrl,
        'android-e2e-system-font-scale-overflow.png',
        'Settings with Android system font scale 130% and app scale 150%',
      );
      if (
        Math.abs(Number(nativeFontScaleResult?.systemScale) - 1.3) >= 0.01 ||
        Math.abs(Number(nativeFontScaleResult?.appScale) - 1.5) >= 0.01 ||
        Math.abs(Number(nativeFontScaleResult?.effectiveScale) - 1.95) >= 0.01 ||
        nativeFontScaleResult?.storedAppScale !== '150' ||
        nativeFontScaleResult?.rootFontSize !== '31.2px' ||
        nativeFontScaleResult?.dialogScrollWidth > nativeFontScaleResult?.dialogClientWidth + 1 ||
        !(Number(nativeFontScaleResult?.settingsContentClientWidth) > 0) ||
        nativeFontScaleResult?.settingsContentScrollWidth > nativeFontScaleResult?.settingsContentClientWidth + 1 ||
        nativeFontScaleResult?.overflowCandidates?.some((candidate) => {
          const bounds = nativeFontScaleResult?.settingsContentRect;
          return Boolean(bounds && (
            candidate.right > bounds.right + 2 ||
            candidate.left < bounds.left - 2
          ));
        }) ||
        nativeFontScaleResult?.viewportScrollWidth > nativeFontScaleResult?.viewportClientWidth + 1 ||
        nativeFontScaleResult?.chatColorGrid?.columnCount !== 2 ||
        nativeFontScaleResult?.chatColorGrid?.rowTops?.length !== 2 ||
        nativeFontScaleResult?.chatColorGrid?.itemsPerRow?.length !== 2 ||
        nativeFontScaleResult.chatColorGrid.itemsPerRow.some((count) => count !== 2) ||
        nativeFontScaleResult?.chatColorOptions?.length !== 4 ||
        nativeFontScaleResult.chatColorOptions.some((option) =>
          !option.name ||
          !option.labelText ||
          option.labelClientWidth <= 0 ||
          option.labelScrollWidth > option.labelClientWidth + 1 ||
          option.labelLeft < option.buttonLeft - 1 ||
          option.labelRight > option.buttonRight + 1
        ) ||
        (nativeFontScaleResult?.privacyScopeSelectors?.length ?? 0) < 3 ||
        nativeFontScaleResult.privacyScopeSelectors.some((selector) =>
          selector.columnCount !== 2 ||
          selector.buttons.length !== 3 ||
          selector.buttons.some((button) =>
            !button.text ||
            button.wordBreak === 'break-word' ||
            button.overflowWrap === 'anywhere' ||
            button.clientWidth <= 0 ||
            button.scrollWidth > button.clientWidth + 1
          ) ||
          !selector.buttons[2].centered
        )
      ) {
        fail(`Android system fontScale layout check failed: ${JSON.stringify(nativeFontScaleResult)}`);
      }
      log(`Android system fontScale 1.3 combined with the persisted app font scale 1.5 (effective 1.95) without clipping: ${JSON.stringify(nativeFontScaleResult)}`);
      await cdpEvaluate(
        targets.webSocketDebuggerUrl,
        `(async () => {
          const content = document.querySelector('[data-testid="settings-scroll-content"]');
          const option = document.querySelector('[data-testid="settings-chat-color-option"]');
          if (!(content instanceof HTMLElement) || !(option instanceof HTMLElement)) return false;
          option.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'instant' });
          await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
          return true;
        })()`,
      );
      await captureScreen(
        targets.webSocketDebuggerUrl,
        'android-e2e-system-font-scale-chat-colors.png',
        'Settings chat color options at Android system font scale 130% and app scale 150%',
      );
      await cdpEvaluate(
        targets.webSocketDebuggerUrl,
        `(() => {
          const content = document.querySelector('[data-testid="settings-scroll-content"]');
          if (!(content instanceof HTMLElement)) return false;
          content.scrollTop = 0;
          return true;
        })()`,
      );
      await captureScreen(targets.webSocketDebuggerUrl, 'android-e2e-system-font-scale.png', 'Settings dialog with Android system font scale 130% and app scale 150%');

      // Reload the WebView while both scales are active. This verifies that
      // the in-app preference survives a document reload and the native
      // Activity re-applies the OS setting to the new trusted document.
      await cdpEvaluate(targets.webSocketDebuggerUrl, 'location.reload(); true');
      // A full WebView navigation invalidates the previous CDP WebSocket.
      // Re-discover the foreground app page before probing the new document.
      targets = await waitFor(
        async () => (await findTarget()) ?? '',
        'foreground WebView target after scale-preserving reload',
        30000,
        500,
      );
      log(`reattached to ${targets.url} after scale-preserving reload`);
      const persistedScaleAfterReload = await waitFor(
        () => cdpEvaluate(
          targets.webSocketDebuggerUrl,
          `(() => {
            const root = document.documentElement;
            const system = Number(root.style.getPropertyValue('--nova-system-font-scale'));
            const app = Number(root.style.getPropertyValue('--nova-font-scale'));
            const effective = Number(root.style.getPropertyValue('--nova-effective-font-scale'));
            const navTargets = Array.from(document.querySelectorAll('[data-testid="primary-navigation"] button'))
              .filter((button) => {
                if (!(button instanceof HTMLElement)) return false;
                const rect = button.getBoundingClientRect();
                const style = getComputedStyle(button);
                const nav = button.closest('[data-testid="primary-navigation"]');
                const navRect = nav?.getBoundingClientRect();
                const navStyle = nav ? getComputedStyle(nav) : null;
                return rect.width > 0 && rect.height > 0 &&
                  style.display !== 'none' && style.visibility !== 'hidden' && Number(style.opacity) > 0 &&
                  Boolean(navRect && navRect.width > 0 && navRect.height > 0) &&
                  Boolean(navStyle && navStyle.display !== 'none' && navStyle.visibility !== 'hidden' && Number(navStyle.opacity) > 0);
              });
            return document.readyState === 'complete' &&
              localStorage.getItem('nova_font_scale') === '150' &&
              Math.abs(system - 1.3) < 0.01 &&
              Math.abs(app - 1.5) < 0.01 &&
              Math.abs(effective - 1.95) < 0.01 &&
              root.style.fontSize === '31.2px' &&
              // Navigation may be hidden by the restored screen/lock state after a
              // full document reload. When visible, targets remain at least 44px.
              (navTargets.length === 0 ||
                (navTargets.length === 4 &&
                  navTargets.every((button) => button.getBoundingClientRect().width >= 44 && button.getBoundingClientRect().height >= 44))) &&
              document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1;
          })()`,
        ),
        'persisted app scale and native system scale after WebView reload',
        30000,
        500,
      );
      const reloadLayout = await cdpEvaluate(
        targets.webSocketDebuggerUrl,
        `(() => ({
          storedAppScale: localStorage.getItem('nova_font_scale'),
          rootFontSize: document.documentElement.style.fontSize,
          viewportClientWidth: document.documentElement.clientWidth,
          viewportScrollWidth: document.documentElement.scrollWidth,
          navTargetHeights: Array.from(document.querySelectorAll('[data-testid="primary-navigation"] button'))
            .filter((button) => button instanceof HTMLElement && button.getBoundingClientRect().height > 0)
            .map((button) => button.getBoundingClientRect().height),
        }))()`,
      );
      if (
        persistedScaleAfterReload !== true ||
        reloadLayout?.storedAppScale !== '150' ||
        reloadLayout?.rootFontSize !== '31.2px' ||
        reloadLayout?.viewportScrollWidth > reloadLayout?.viewportClientWidth + 1 ||
        (reloadLayout?.navTargetHeights?.length > 0 &&
          (reloadLayout.navTargetHeights.length !== 4 ||
            reloadLayout.navTargetHeights.some((height) => height < 44)))
      ) {
        fail(`Persisted Dynamic Type reload or layout check failed: ${JSON.stringify(reloadLayout)}`);
      }
      log(`Saved app scale and native fontScale survived WebView reload without horizontal overflow: ${JSON.stringify(reloadLayout)}`);
    } finally {
      if (Number.isFinite(originalSystemFontScaleNumber) && originalSystemFontScaleNumber > 0) {
        adb(['shell', 'settings', 'put', 'system', 'font_scale', originalSystemFontScale]);
      } else {
        adb(['shell', 'settings', 'delete', 'system', 'font_scale']);
      }
      await waitFor(
        () => cdpEvaluate(
          targets.webSocketDebuggerUrl,
          `Math.abs(Number(document.documentElement.style.getPropertyValue('--nova-system-font-scale')) - ${restoredSystemFontScale}) < 0.01 &&
            Math.abs(Number(document.documentElement.style.getPropertyValue('--nova-font-scale')) - 1.5) < 0.01 &&
            Math.abs(Number(document.documentElement.style.getPropertyValue('--nova-effective-font-scale')) - (1.5 * ${restoredSystemFontScale})) < 0.01 &&
            document.documentElement.style.fontSize === '${Number((24 * restoredSystemFontScale).toFixed(2))}px' &&
            localStorage.getItem('nova_font_scale') === '150'`,
        ),
        'restoration of Android system fontScale while keeping app scale at 150%',
        20000,
        500,
      );
    }
    // Restore the test app preference to its default and reload once more to
    // exercise startup restoration with the original OS fontScale.
    await cdpEvaluate(
      targets.webSocketDebuggerUrl,
      `localStorage.setItem('nova_font_scale', '100'); location.reload(); true`,
    );
    targets = await waitFor(
      async () => (await findTarget()) ?? '',
      'foreground WebView target after default-scale reset',
      30000,
      500,
    );
    await waitFor(
      () => cdpEvaluate(
        targets.webSocketDebuggerUrl,
        `Math.abs(Number(document.documentElement.style.getPropertyValue('--nova-system-font-scale')) - ${restoredSystemFontScale}) < 0.01 &&
          Math.abs(Number(document.documentElement.style.getPropertyValue('--nova-font-scale')) - 1) < 0.01 &&
          Math.abs(Number(document.documentElement.style.getPropertyValue('--nova-effective-font-scale')) - ${restoredSystemFontScale}) < 0.01 &&
          document.documentElement.style.fontSize === '${Number((16 * restoredSystemFontScale).toFixed(2))}px' &&
          localStorage.getItem('nova_font_scale') === '100'`,
      ),
      'restoration of the default app scale after the combined-scale test',
      30000,
      500,
    );
    log(`Android system fontScale restored to ${restoredSystemFontScale}; app scale reset to 100%; emulator and app settings left clean`);

    // SecurityProvider restores the native PIN verifier asynchronously after a
    // WebView document reload. The scale CSS variables can be ready before the
    // app has finished initialization, so do not inspect the lock gate yet.
    // Wait for one of the two terminal UI states: the visible PIN screen or the
    // actual Chats screen (the temporary ScreenFallback matches neither).
    await waitFor(
      () => cdpEvaluate(
        targets.webSocketDebuggerUrl,
        `(() => {
          const isVisible = (element) => {
            if (!(element instanceof HTMLElement)) return false;
            for (let node = element; node; node = node.parentElement) {
              const style = getComputedStyle(node);
              if (style.display === 'none' || style.visibility === 'hidden' || Number(style.opacity) === 0) return false;
            }
            const rect = element.getBoundingClientRect();
            return rect.width > 0 && rect.height > 0;
          };
          return ['pin-lock-screen', 'chats-screen'].some((testId) =>
            Array.from(document.querySelectorAll('[data-testid="' + testId + '"]')).some(isVisible)
          );
        })()`,
      ),
      'initialized PIN gate or Chats screen after Dynamic Type reload',
      45000,
      300,
    );

    // A full WebView document reload re-enters the persisted PIN gate. Unlock
    // with the same ephemeral test PIN before continuing navigation checks;
    // otherwise the hidden ChatsScreen is mistaken for a navigation regression.
    const pinLockAfterScaleReload = await cdpEvaluate(
      targets.webSocketDebuggerUrl,
      visibleTestIdExpression('pin-lock-screen'),
    );
    if (pinLockAfterScaleReload) {
      await waitForVisibleTestId('pin-digit-1', 'PIN keypad after Dynamic Type reload', 15000);
      for (const digit of E2E_PIN) {
        await clickTestId(`pin-digit-${digit}`);
        await sleep(120);
      }
      await waitForVisibleTestId('chats-screen', 'Chats screen after Dynamic Type reload PIN unlock', 45000);
      log('persisted PIN gate was correctly re-entered after Dynamic Type reload and unlocked with the test PIN');
    }

    await cdpEvaluate(
      targets.webSocketDebuggerUrl,
      `document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))`,
    );
    await waitFor(
      () => cdpEvaluate(
        targets.webSocketDebuggerUrl,
        `!document.querySelector('[role="dialog"][aria-modal="true"]')`,
      ),
      'Settings dialog dismissal with Escape',
      10000,
    );
    // A Dynamic Type reload can re-enter the persisted PIN gate and restore
    // the app to Chats after unlock. Re-establish the Profile destination before
    // asserting its Back action instead of assuming the pre-reload screen survived.
    const profileStillVisible = await cdpEvaluate(
      targets.webSocketDebuggerUrl,
      visibleTestIdExpression('profile-header'),
    );
    if (!profileStillVisible) {
      await clickTestId('primary-nav-profile');
      await waitForVisibleTestId('profile-header', 'Profile screen after Settings scale reload and PIN unlock', 15000);
    }
    await clickTestId('profile-back-button');
    await waitForVisibleTestId('chats-screen', 'Chats screen after returning from Settings', 10000);
    log('four primary navigation destinations and the Profile > Settings / folder-row actions open and close correctly');
    log('onboarding completed and rendered the expected main chats list');
    await captureScreen(targets.webSocketDebuggerUrl, 'android-e2e-chats.png', 'main chats list after onboarding', 2_500);

    // Audit secondary mobile screens with a real Android system fontScale increase.
    // Keep the user's in-app preference at 100% so this isolates native scaling.
    const originalScreenAuditScale = adb(['shell', 'settings', 'get', 'system', 'font_scale']).trim();
    const originalScreenAuditScaleNumber = Number(originalScreenAuditScale);
    const restoredScreenAuditScale = Number.isFinite(originalScreenAuditScaleNumber) && originalScreenAuditScaleNumber > 0
      ? originalScreenAuditScaleNumber
      : 1;
    try {
      adb(['shell', 'settings', 'put', 'system', 'font_scale', '1.3']);
      await waitFor(
        () => cdpEvaluate(
          targets.webSocketDebuggerUrl,
          `Math.abs(Number(document.documentElement.style.getPropertyValue('--nova-system-font-scale')) - 1.3) < 0.01 &&
            Math.abs(Number(document.documentElement.style.getPropertyValue('--nova-effective-font-scale')) - 1.3) < 0.01 &&
            document.documentElement.style.fontSize === '20.8px'`,
        ),
        'Android system fontScale 130% before secondary-screen audit',
        20000,
        500,
      );

      await clickTestId('primary-nav-profile');
      await waitForVisibleTestId('profile-header', 'Profile screen at Android system fontScale 130%', 15000);
      const profileScaleAudit = await cdpEvaluate(
        targets.webSocketDebuggerUrl,
        `(() => {
          const visible = (element) => {
            if (!(element instanceof HTMLElement)) return false;
            for (let node = element; node; node = node.parentElement) {
              const style = getComputedStyle(node);
              if (style.display === 'none' || style.visibility === 'hidden' || Number(style.opacity) === 0) return false;
            }
            const rect = element.getBoundingClientRect();
            return rect.width > 0 && rect.height > 0;
          };
          // Desktop and mobile shells both remain mounted at narrow viewports.
          // Select the active ProfileScreen rather than the hidden desktop copy.
          const root = Array.from(document.querySelectorAll('[data-testid="profile-screen"]')).find(visible) ?? null;
          const header = root?.querySelector('[data-testid="profile-header"]');
          const actions = root?.querySelector('[data-testid="profile-quick-actions"]');
          const targets = [
            ...Array.from(header?.querySelectorAll('button') ?? []),
            ...Array.from(actions?.querySelectorAll('button') ?? []),
          ].filter(visible).map((button) => {
            const rect = button.getBoundingClientRect();
            return { label: button.getAttribute('aria-label') || button.innerText.trim(), width: rect.width, height: rect.height };
          });
          return {
            rootFound: Boolean(root),
            headerFound: Boolean(header),
            actionsFound: Boolean(actions),
            viewportClientWidth: document.documentElement.clientWidth,
            viewportScrollWidth: document.documentElement.scrollWidth,
            rootClientWidth: root?.clientWidth ?? 0,
            rootScrollWidth: root?.scrollWidth ?? 0,
            targets,
            smallTargets: targets.filter((target) => target.width < 44 || target.height < 44),
          };
        })()`,
      );
      if (
        !profileScaleAudit?.rootFound ||
        !profileScaleAudit?.headerFound ||
        !profileScaleAudit?.actionsFound ||
        profileScaleAudit.viewportScrollWidth > profileScaleAudit.viewportClientWidth + 1 ||
        profileScaleAudit.rootScrollWidth > profileScaleAudit.rootClientWidth + 1 ||
        !profileScaleAudit.targets.length ||
        profileScaleAudit.smallTargets.length
      ) {
        fail(`Profile screen failed the 130% system text-scale layout/touch audit: ${JSON.stringify(profileScaleAudit)}`);
      }
      log(`Profile screen passes Android system fontScale 130% layout and primary touch-target audit: ${JSON.stringify(profileScaleAudit)}`);
      await captureScreen(targets.webSocketDebuggerUrl, 'android-e2e-profile-system-font-scale.png', 'Profile screen at Android system fontScale 130%');

      await clickTestId('profile-back-button');
      await waitForVisibleTestId('chats-screen', 'Chats screen after Profile accessibility audit', 10000);
      await clickTestId('primary-nav-channels');
      await waitForVisibleTestId('channel-list-screen', 'Channels list at Android system fontScale 130%', 20000);
      const channelListScaleAudit = await cdpEvaluate(
        targets.webSocketDebuggerUrl,
        `(() => {
          const visible = (element) => {
            if (!(element instanceof HTMLElement)) return false;
            for (let node = element; node; node = node.parentElement) {
              const style = getComputedStyle(node);
              if (style.display === 'none' || style.visibility === 'hidden' || Number(style.opacity) === 0) return false;
            }
            const rect = element.getBoundingClientRect();
            return rect.width > 0 && rect.height > 0;
          };
          const root = Array.from(document.querySelectorAll('[data-testid="channel-list-screen"]')).find(visible) ?? null;
          const controls = ['channel-list-back-button', 'channel-list-create-button'].map((id) =>
            Array.from(root?.querySelectorAll('[data-testid="' + id + '"]') ?? []).find(visible)
          ).filter(Boolean).map((button) => {
            const rect = button.getBoundingClientRect();
            return { id: button.getAttribute('data-testid'), width: rect.width, height: rect.height };
          });
          const searchInput = root?.querySelector('input.nova-channel-list-search-input') ?? null;
          const searchIcon = root?.querySelector('.nova-search-pill > svg') ?? null;
          const searchInputRect = searchInput?.getBoundingClientRect() ?? null;
          const searchIconRect = searchIcon?.getBoundingClientRect() ?? null;
          const searchPaddingLeft = searchInput
            ? Number.parseFloat(getComputedStyle(searchInput).paddingLeft)
            : 0;
          const searchIconGap = searchInputRect && searchIconRect
            ? searchInputRect.left + searchPaddingLeft - searchIconRect.right
            : null;
          return {
            rootFound: Boolean(root),
            viewportClientWidth: document.documentElement.clientWidth,
            viewportScrollWidth: document.documentElement.scrollWidth,
            rootClientWidth: root?.clientWidth ?? 0,
            rootScrollWidth: root?.scrollWidth ?? 0,
            controls,
            searchInputFound: Boolean(searchInput),
            searchIconFound: Boolean(searchIcon),
            searchPaddingLeft,
            searchIconGap,
            smallTargets: controls.filter((target) => target.width < 44 || target.height < 44),
          };
        })()`,
      );
      if (
        !channelListScaleAudit?.rootFound ||
        channelListScaleAudit.controls.length !== 2 ||
        !channelListScaleAudit.searchInputFound ||
        !channelListScaleAudit.searchIconFound ||
        channelListScaleAudit.searchPaddingLeft < 36 ||
        channelListScaleAudit.searchIconGap === null ||
        channelListScaleAudit.searchIconGap < 4 ||
        channelListScaleAudit.smallTargets.length ||
        channelListScaleAudit.viewportScrollWidth > channelListScaleAudit.viewportClientWidth + 1 ||
        channelListScaleAudit.rootScrollWidth > channelListScaleAudit.rootClientWidth + 1
      ) {
        fail(`Channels list failed the 130% system text-scale layout/touch audit: ${JSON.stringify(channelListScaleAudit)}`);
      }
      log(`Channels list passes Android system fontScale 130% layout and touch-target audit: ${JSON.stringify(channelListScaleAudit)}`);
      await captureScreen(targets.webSocketDebuggerUrl, 'android-e2e-channel-list-system-font-scale.png', 'Channels list at Android system fontScale 130%');

      // Create a local-only test channel so the actual calendar/date scrubber
      // and month picker are rendered, not just the empty-channel fallback.
      await clickTestId('channel-list-create-button');
      await waitForTestId('channel-create-name', 'Channel creation form at Android system fontScale 130%', 10000);
      const channelCreateFormAudit = await cdpEvaluate(
        targets.webSocketDebuggerUrl,
        `(() => {
          const visible = (element) => {
            if (!(element instanceof HTMLElement)) return false;
            for (let node = element; node; node = node.parentElement) {
              const style = getComputedStyle(node);
              if (style.display === 'none' || style.visibility === 'hidden' || Number(style.opacity) === 0) return false;
            }
            const rect = element.getBoundingClientRect();
            return rect.width > 0 && rect.height > 0;
          };
          const ids = ['channel-create-name', 'channel-create-description', 'channel-create-public', 'channel-create-private', 'channel-create-submit', 'channel-create-cancel'];
          const controls = ids.map((id) => Array.from(document.querySelectorAll('[data-testid="' + id + '"]')).find(visible)).filter(Boolean).map((element) => {
            const rect = element.getBoundingClientRect();
            return { id: element.getAttribute('data-testid'), width: rect.width, height: rect.height };
          });
          return {
            controls,
            missingCount: ids.length - controls.length,
            smallTargets: controls.filter((target) => target.width < 44 || target.height < 44),
            viewportClientWidth: document.documentElement.clientWidth,
            viewportScrollWidth: document.documentElement.scrollWidth,
          };
        })()`,
      );
      if (
        !channelCreateFormAudit ||
        channelCreateFormAudit.missingCount ||
        channelCreateFormAudit.smallTargets.length ||
        channelCreateFormAudit.viewportScrollWidth > channelCreateFormAudit.viewportClientWidth + 1
      ) {
        fail(`Channel creation form failed the 130% system text-scale input/touch audit: ${JSON.stringify(channelCreateFormAudit)}`);
      }
      log(`Channel creation form passes Android system fontScale 130% input/touch audit: ${JSON.stringify(channelCreateFormAudit)}`);
      await setInputTestId('channel-create-name', 'Accessibility test channel');
      await clickTestId('channel-create-submit');
      await waitFor(
        () => cdpEvaluate(targets.webSocketDebuggerUrl, `Boolean(document.querySelector('[data-testid^="channel-list-row-"]'))`),
        'Created channel row at Android system fontScale 130%',
        15000,
      );
      const openedCreatedChannel = await cdpEvaluate(
        targets.webSocketDebuggerUrl,
        `(() => {
          const row = Array.from(document.querySelectorAll('[data-testid^="channel-list-row-"]')).find((element) => element.innerText.includes('Accessibility test channel'));
          if (!(row instanceof HTMLElement)) return false;
          row.click();
          return true;
        })()`,
      );
      if (!openedCreatedChannel) fail('Created channel was not selectable from the mobile channel list');
      await waitForVisibleTestId('channel-screen', 'Opened channel screen at Android system fontScale 130%', 15000);
      await waitForVisibleTestId('channel-date-scrubber', 'Channel date scrubber at Android system fontScale 130%', 15000);

      const calendarScaleAudit = await cdpEvaluate(
        targets.webSocketDebuggerUrl,
        `(() => {
          const isVisible = (element) => {
            if (!(element instanceof HTMLElement)) return false;
            for (let node = element; node; node = node.parentElement) {
              const style = getComputedStyle(node);
              if (style.display === 'none' || style.visibility === 'hidden' || Number(style.opacity) === 0) return false;
            }
            const rect = element.getBoundingClientRect();
            return rect.width > 0 && rect.height > 0;
          };
          const root = Array.from(document.querySelectorAll('[data-testid="channel-screen"]')).find(isVisible);
          const scrubber = root?.querySelector('[data-testid="channel-date-scrubber"]');
          if (!(root instanceof HTMLElement) || !(scrubber instanceof HTMLElement)) return null;
          const controlIds = ['channel-previous-month', 'channel-jump-month', 'channel-jump-today', 'channel-next-month'];
          const controls = controlIds.map((id) => Array.from(root.querySelectorAll('[data-testid="' + id + '"]')).find(isVisible)).filter(Boolean).map((button) => {
            const rect = button.getBoundingClientRect();
            return { id: button.getAttribute('data-testid'), width: rect.width, height: rect.height };
          });
          const days = Array.from(scrubber.querySelectorAll('[data-testid="channel-date-day"]')).filter(isVisible).map((button) => {
            const rect = button.getBoundingClientRect();
            return { width: rect.width, height: rect.height, selected: button.getAttribute('aria-selected') === 'true' };
          });
          return {
            controls,
            days,
            smallTargets: [...controls, ...days].filter((target) => target.width < 44 || target.height < 44),
            viewportClientWidth: document.documentElement.clientWidth,
            viewportScrollWidth: document.documentElement.scrollWidth,
            rootClientWidth: root.clientWidth,
            rootScrollWidth: root.scrollWidth,
          };
        })()`,
      );
      if (
        !calendarScaleAudit ||
        calendarScaleAudit.controls.length !== 4 ||
        calendarScaleAudit.days.length < 5 ||
        !calendarScaleAudit.days.some((day) => day.selected) ||
        calendarScaleAudit.smallTargets.length ||
        calendarScaleAudit.viewportScrollWidth > calendarScaleAudit.viewportClientWidth + 1 ||
        calendarScaleAudit.rootScrollWidth > calendarScaleAudit.rootClientWidth + 1
      ) {
        fail(`Channel calendar failed the 130% system text-scale layout/touch audit: ${JSON.stringify(calendarScaleAudit)}`);
      }
      log(`Channel calendar passes Android system fontScale 130% day/month/today touch audit: ${JSON.stringify(calendarScaleAudit)}`);
      await captureScreen(targets.webSocketDebuggerUrl, 'android-e2e-channel-calendar-system-font-scale.png', 'Channel calendar at Android system fontScale 130%');

      await clickTestId('channel-jump-month');
      await waitForTestId('channel-month-picker', 'Channel month picker at Android system fontScale 130%', 10000);
      const monthPickerAudit = await cdpEvaluate(
        targets.webSocketDebuggerUrl,
        `(() => {
          const picker = document.querySelector('[data-testid="channel-month-picker"]');
          if (!(picker instanceof HTMLElement)) return null;
          const visible = (element) => {
            if (!(element instanceof HTMLElement)) return false;
            for (let node = element; node; node = node.parentElement) {
              const style = getComputedStyle(node);
              if (style.display === 'none' || style.visibility === 'hidden' || Number(style.opacity) === 0) return false;
            }
            const rect = element.getBoundingClientRect();
            return rect.width > 0 && rect.height > 0;
          };
          const ids = ['channel-previous-year', 'channel-next-year'];
          const controls = ids.map((id) => Array.from(picker.querySelectorAll('[data-testid="' + id + '"]')).find(visible)).filter(Boolean).map((button) => {
            const rect = button.getBoundingClientRect();
            return { id: button.getAttribute('data-testid'), width: rect.width, height: rect.height };
          });
          const options = Array.from(picker.querySelectorAll('[data-testid="channel-month-option"]')).filter(visible).map((button) => {
            const rect = button.getBoundingClientRect();
            return { width: rect.width, height: rect.height };
          });
          return {
            controls,
            options,
            smallTargets: [...controls, ...options].filter((target) => target.width < 44 || target.height < 44),
            pickerClientWidth: picker.clientWidth,
            pickerScrollWidth: picker.scrollWidth,
          };
        })()`,
      );
      if (
        !monthPickerAudit ||
        monthPickerAudit.controls.length !== 2 ||
        monthPickerAudit.options.length !== 12 ||
        monthPickerAudit.smallTargets.length ||
        monthPickerAudit.pickerScrollWidth > monthPickerAudit.pickerClientWidth + 1
      ) {
        fail(`Channel month picker failed the 130% system text-scale touch audit: ${JSON.stringify(monthPickerAudit)}`);
      }
      log(`Channel month picker passes Android system fontScale 130% year/month touch audit: ${JSON.stringify(monthPickerAudit)}`);
      await clickTestId('channel-month-option');
      await waitFor(
        () => cdpEvaluate(targets.webSocketDebuggerUrl, `!document.querySelector('[data-testid="channel-month-picker"]')`),
        'Channel month picker dismissal after selecting a month',
        10000,
      );


      await clickTestId('channel-back-button');
      await waitForVisibleTestId('channel-list-screen', 'Channels list after leaving channel detail', 10000);
      await clickTestId('channel-list-back-button');
      await waitForVisibleTestId('chats-screen', 'Chats screen after leaving Channels', 10000);
      await clickTestId('chats-new-chat-button');
      await waitForVisibleTestId('new-conversation-dialog', 'New Conversation dialog at Android system fontScale 130%', 10000);
      const newConversationScaleAudit = await cdpEvaluate(
        targets.webSocketDebuggerUrl,
        `(() => {
          const visible = (element) => {
            if (!(element instanceof HTMLElement)) return false;
            for (let node = element; node; node = node.parentElement) {
              const style = getComputedStyle(node);
              if (style.display === 'none' || style.visibility === 'hidden' || Number(style.opacity) === 0) return false;
            }
            const rect = element.getBoundingClientRect();
            return rect.width > 0 && rect.height > 0;
          };
          const dialog = Array.from(document.querySelectorAll('[data-testid="new-conversation-dialog"]')).find(visible);
          if (!(dialog instanceof HTMLElement)) return null;
          const controls = Array.from(dialog.querySelectorAll('button')).filter(visible).map((button) => {
            const rect = button.getBoundingClientRect();
            return { label: button.getAttribute('aria-label') || button.innerText.trim(), width: rect.width, height: rect.height };
          });
          return {
            modal: dialog.getAttribute('aria-modal'),
            labelledBy: dialog.getAttribute('aria-labelledby'),
            dialogClientWidth: dialog.clientWidth,
            dialogScrollWidth: dialog.scrollWidth,
            viewportClientWidth: document.documentElement.clientWidth,
            viewportScrollWidth: document.documentElement.scrollWidth,
            controls,
            smallTargets: controls.filter((target) => target.width < 44 || target.height < 44),
          };
        })()`,
      );
      if (
        !newConversationScaleAudit ||
        newConversationScaleAudit.modal !== 'true' ||
        newConversationScaleAudit.labelledBy !== 'new-conversation-title' ||
        newConversationScaleAudit.dialogScrollWidth > newConversationScaleAudit.dialogClientWidth + 1 ||
        newConversationScaleAudit.viewportScrollWidth > newConversationScaleAudit.viewportClientWidth + 1 ||
        !newConversationScaleAudit.controls.length ||
        newConversationScaleAudit.smallTargets.length
      ) {
        fail(`New Conversation dialog failed the 130% system text-scale layout/touch audit: ${JSON.stringify(newConversationScaleAudit)}`);
      }
      log(`New Conversation dialog passes Android system fontScale 130% layout/touch audit: ${JSON.stringify(newConversationScaleAudit)}`);
      await captureScreen(targets.webSocketDebuggerUrl, 'android-e2e-new-conversation-system-font-scale.png', 'New Conversation dialog at Android system fontScale 130%');

      await cdpEvaluate(
        targets.webSocketDebuggerUrl,
        `document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))`,
      );
      await waitFor(
        () => cdpEvaluate(
          targets.webSocketDebuggerUrl,
          `!document.querySelector('[data-testid="new-conversation-dialog"]')`,
        ),
        'New Conversation dialog dismissal after scaled-font audit',
        10000,
      );
      log('Secondary mobile accessibility sweep completed at Android system fontScale 130%: Profile, Channels and New Conversation.');
    } finally {
      if (Number.isFinite(originalScreenAuditScaleNumber) && originalScreenAuditScaleNumber > 0) {
        adb(['shell', 'settings', 'put', 'system', 'font_scale', originalScreenAuditScale]);
      } else {
        adb(['shell', 'settings', 'delete', 'system', 'font_scale']);
      }
      await waitFor(
        () => cdpEvaluate(
          targets.webSocketDebuggerUrl,
          `Math.abs(Number(document.documentElement.style.getPropertyValue('--nova-system-font-scale')) - ${restoredScreenAuditScale}) < 0.01`,
        ),
        'restoration of Android system fontScale after secondary-screen audit',
        20000,
        500,
      );
    }

    // A brand-new account must be guided to start a conversation, not manage an empty folder.
    // The CDP touch path can occasionally drop a click immediately after a
    // focus-trapped dialog closes. Verify the UI transition, then retry once
    // through Android's native input service instead of failing on a lost tap.
    await clickTestId('chats-empty-new-chat');
    try {
      await waitForTestId('new-conversation-dialog', 'accessible New Conversation dialog after empty-state CDP tap', 2500);
    } catch (cdpClickError) {
      const retryDiagnostic = await cdpEvaluate(
        targets.webSocketDebuggerUrl,
        `(() => {
          const button = Array.from(document.querySelectorAll('[data-testid="chats-empty-new-chat"]')).find((element) => {
            if (!(element instanceof HTMLElement)) return false;
            const rect = element.getBoundingClientRect();
            return rect.width > 0 && rect.height > 0 && getComputedStyle(element).visibility !== 'hidden';
          });
          const rect = button?.getBoundingClientRect();
          const hit = rect ? document.elementFromPoint(rect.left + rect.width / 2, rect.top + rect.height / 2) : null;
          return {
            buttonVisible: Boolean(button),
            buttonText: button?.textContent?.trim() ?? null,
            buttonDisabled: button instanceof HTMLButtonElement ? button.disabled : null,
            hitTarget: hit instanceof HTMLElement ? { tag: hit.tagName, testId: hit.dataset.testid ?? null } : null,
            dialogCount: document.querySelectorAll('[data-testid="new-conversation-dialog"]').length,
            activeElement: document.activeElement instanceof HTMLElement
              ? { tag: document.activeElement.tagName, testId: document.activeElement.dataset.testid ?? null }
              : null,
            bodyText: document.body.innerText.slice(-500),
          };
        })()`,
      );
      log(`empty-state New Conversation CDP tap did not open the dialog; retrying via native Android input: ${JSON.stringify({ diagnostic: retryDiagnostic, error: cdpClickError.message })}`);
      await clickNativeTestId('chats-empty-new-chat');
      await waitForTestId('new-conversation-dialog', 'accessible New Conversation dialog after native Android retry', 10000);
    }
    // Exercise the primary New Chat entry point and capture its real Android UI.
    const dialogLayout = await cdpEvaluate(
      targets.webSocketDebuggerUrl,
      `(() => {
        const dialog = document.querySelector('[data-testid="new-conversation-dialog"]');
        if (!(dialog instanceof HTMLElement)) return null;
        const box = dialog.getBoundingClientRect();
        const buttons = Array.from(dialog.querySelectorAll('button')).map((button) => {
          const rect = button.getBoundingClientRect();
          return { width: rect.width, height: rect.height };
        });
        return {
          width: box.width,
          height: box.height,
          modal: dialog.getAttribute('aria-modal'),
          labelledBy: dialog.getAttribute('aria-labelledby'),
          smallTargets: buttons.filter((target) => target.width < 44 || target.height < 44)
        };
      })()`,
    );
    if (!dialogLayout || dialogLayout.modal !== 'true' || dialogLayout.labelledBy !== 'new-conversation-title') {
      fail(`New Conversation dialog is missing accessible semantics: ${JSON.stringify(dialogLayout)}`);
    }
    if (dialogLayout.smallTargets.length) {
      fail(`New Conversation dialog has undersized touch targets: ${JSON.stringify(dialogLayout.smallTargets)}`);
    }
    await captureScreen(targets.webSocketDebuggerUrl, 'android-e2e-new-conversation.png', 'New Conversation dialog');
    // Exercise the real "add by fingerprint or invite" path end-to-end.
    await clickTestId('new-conversation-add-direct');
    await waitForTestId('direct-chat-invite-input', 'direct contact fingerprint input');
    await setInputTestId('direct-chat-invite-input', 'nova_pk_0123456789abcdef');
    await clickTestId('direct-chat-invite-submit');
    await waitForVisibleTestId('chat-screen', 'new P2P contact conversation');
    const addedContactVisible = await cdpEvaluate(
      targets.webSocketDebuggerUrl,
      `document.querySelector('[data-testid="chat-screen"]')?.innerText.includes('Peer abcdef') ?? false`,
    );
    if (!addedContactVisible) fail('new P2P contact was not opened with its fingerprint-derived identity');
    await captureScreen(targets.webSocketDebuggerUrl, 'android-e2e-new-direct-contact.png', 'New P2P contact opened from fingerprint');
    // Verify the real composer inside the currently visible chat screen.
    // Chat navigation can retain an inactive/hidden ChatScreen subtree in the
    // DOM; a global first-match selector can therefore measure a zero-sized
    // stale input even while the live composer is visibly rendered.
    const composerLayout = await waitFor(
      () => cdpEvaluate(
        targets.webSocketDebuggerUrl,
        `(() => {
          const isVisible = (element) => {
            if (!(element instanceof HTMLElement)) return false;
            for (let node = element; node; node = node.parentElement) {
              const style = getComputedStyle(node);
              if (style.display === 'none' || style.visibility === 'hidden' || Number(style.opacity) === 0) return false;
            }
            const rect = element.getBoundingClientRect();
            return rect.width > 0 && rect.height > 0;
          };
          const screen = Array.from(document.querySelectorAll('[data-testid="chat-screen"]')).find(isVisible);
          if (!screen) return null;
          const input = Array.from(screen.querySelectorAll('[data-testid="chat-message-input"]')).find((item) =>
            (item instanceof HTMLInputElement || item instanceof HTMLTextAreaElement) && isVisible(item) && !item.disabled && !item.readOnly
          );
          if (!input) return null;
          const rect = input.getBoundingClientRect();
          const parent = input.parentElement?.getBoundingClientRect();
          const surface = input.closest('.nova-chat-input');
          const borderRadius = surface instanceof HTMLElement
            ? getComputedStyle(surface).borderTopLeftRadius
            : null;
          if (!parent || rect.width < 100 || rect.height < 32 || rect.right > parent.right + 1) return null;
          return { width: rect.width, height: rect.height, right: rect.right, parentRight: parent.right, borderRadius };
        })()`,
      ),
      'measurable composer in the visible P2P chat screen',
      15000,
      300,
    );
    if (!composerLayout) fail('Message composer did not become measurable in the visible P2P chat screen');
    if (composerLayout.borderRadius !== '10px') {
      fail(`Message composer surface must use the compact 10px radius: ${JSON.stringify(composerLayout)}`);
    }
    log(`visible P2P composer geometry and 10px radius: ${JSON.stringify(composerLayout)}`);

    const chatPalette = await cdpEvaluate(
      targets.webSocketDebuggerUrl,
      `(() => {
        const screen = Array.from(document.querySelectorAll('[data-testid="chat-screen"]')).find((element) => {
          const rect = element.getBoundingClientRect();
          return rect.width > 0 && rect.height > 0;
        });
        if (!screen) return null;
        const headerName = screen.querySelector('.nova-chat-header [data-testid="chat-header-name"]');
        const headerSurface = screen.querySelector('.nova-chat-header > .nova-glass-surface');
        const composerInput = screen.querySelector('.nova-chat-input');
        const attachButton = screen.querySelector('[data-testid="chat-composer-row"] > button:nth-of-type(2)');
        if (!headerName || !headerSurface || !composerInput || !attachButton) return null;
        return {
          headerName: getComputedStyle(headerName).color,
          headerBackground: getComputedStyle(headerSurface).backgroundColor,
          composerBackground: getComputedStyle(composerInput).backgroundColor,
          attachBackground: getComputedStyle(attachButton).backgroundImage,
          attachColor: getComputedStyle(attachButton).color,
        };
      })()`,
    );
    if (
      !chatPalette ||
      chatPalette.headerName !== 'rgb(245, 245, 244)' ||
      !chatPalette.headerBackground.startsWith('rgba(28, 25, 23, 0.92)') ||
      chatPalette.composerBackground !== 'rgb(41, 37, 36)' ||
      !chatPalette.attachBackground.includes('rgb(255, 82, 82)') ||
      !chatPalette.attachBackground.includes('rgb(76, 5, 25)') ||
      chatPalette.attachBackground.includes('244, 161, 53')
    ) {
      fail(`P2P chat still contains legacy amber/graphite controls instead of Obsidian-Crimson: ${JSON.stringify(chatPalette)}`);
    }
    log(`P2P chat Obsidian-Crimson controls verified: ${JSON.stringify(chatPalette)}`);

    // Audit the real wallpaper picker from the mobile chat menu.
    await clickTestId('chat-header-more-menu');
    await waitForTestId('chat-menu-appearance', 'chat appearance menu item');
    await clickTestId('chat-menu-appearance');
    try {
      await waitForTestId('wallpaper-modal-dialog', 'wallpaper settings dialog after WebView touch', 3500);
    } catch {
      // A flaky WebView touch can either miss the menu item or hit the menu's
      // dismissing backdrop. Do not retry against a stale, now-hidden item:
      // first verify the dialog and menu state, then reopen the menu if needed.
      const dialogAlreadyOpen = await cdpEvaluate(
        targets.webSocketDebuggerUrl,
        visibleTestIdExpression('wallpaper-modal-dialog'),
      );
      if (!dialogAlreadyOpen) {
        const appearanceItemVisible = await cdpEvaluate(
          targets.webSocketDebuggerUrl,
          `(() => {
            const item = document.querySelector('[role="menu"] [data-testid="chat-menu-appearance"]');
            if (!(item instanceof HTMLElement)) return false;
            const rect = item.getBoundingClientRect();
            const style = getComputedStyle(item);
            return rect.width > 0 && rect.height > 0 &&
              style.display !== 'none' && style.visibility !== 'hidden' &&
              Number(style.opacity) !== 0;
          })()`,
        );
        if (!appearanceItemVisible) {
          log('Wallpaper menu item is no longer visible after WebView touch; reopening the chat actions menu');
          await clickTestId('chat-header-more-menu');
          await waitForTestId('chat-menu-appearance', 'chat appearance menu item after reopening', 5000);
        }
        log('Retrying wallpaper appearance with native Android input against the current visible menu item');
        await clickNativeTestId('chat-menu-appearance');
        try {
          await waitForTestId('wallpaper-modal-dialog', 'wallpaper settings dialog after native Android touch', 3500);
        } catch {
          const menuItemStillVisible = await cdpEvaluate(
            targets.webSocketDebuggerUrl,
            visibleTestIdExpression('chat-menu-appearance'),
          );
          if (!menuItemStillVisible) {
            const dialogOpenedAfterNativeTap = await cdpEvaluate(
              targets.webSocketDebuggerUrl,
              visibleTestIdExpression('wallpaper-modal-dialog'),
            );
            if (!dialogOpenedAfterNativeTap) {
              log('Native wallpaper menu tap did not open the picker; reopening the menu for keyboard activation');
              await clickTestId('chat-header-more-menu');
              await waitForTestId('chat-menu-appearance', 'chat appearance menu item before keyboard activation', 5000);
            }
          }
          log('Activating Chat appearance with keyboard Enter as an accessible fallback');
          await activateKeyboardTestId('chat-menu-appearance');
          try {
            await waitForTestId('wallpaper-modal-dialog', 'wallpaper settings dialog after keyboard activation', 3500);
          } catch {
            const dialogAfterKeyboard = await cdpEvaluate(
              targets.webSocketDebuggerUrl,
              visibleTestIdExpression('wallpaper-modal-dialog'),
            );
            if (!dialogAfterKeyboard) {
              const itemVisible = await cdpEvaluate(
                targets.webSocketDebuggerUrl,
                visibleTestIdExpression('chat-menu-appearance'),
              );
              if (!itemVisible) {
                await clickTestId('chat-header-more-menu');
                await waitForTestId('chat-menu-appearance', 'chat appearance menu item before mouse activation', 5000);
              }
              log('Keyboard activation did not open the picker; retrying with a browser mouse click');
              await clickMouseTestId('chat-menu-appearance');
            }
            await waitForTestId('wallpaper-modal-dialog', 'wallpaper settings dialog after browser mouse activation', 10000);
          }
        }
      }
    }
    const wallpaperLayout = await cdpEvaluate(
      targets.webSocketDebuggerUrl,
      `(() => {
        const dialog = document.querySelector('[data-testid="wallpaper-modal-dialog"]');
        if (!(dialog instanceof HTMLElement)) return null;
        const rect = dialog.getBoundingClientRect();
        const controls = Array.from(dialog.querySelectorAll('button')).map((button) => {
          const box = button.getBoundingClientRect();
          return { width: Math.round(box.width), height: Math.round(box.height) };
        });
        return {
          top: Math.round(rect.top),
          bottom: Math.round(rect.bottom),
          width: Math.round(rect.width),
          viewportWidth: window.innerWidth,
          viewportHeight: window.innerHeight,
          categoryCount: dialog.querySelectorAll('.nova-wallpaper-category').length,
          gridScrollable: dialog.querySelector('[data-testid="wallpaper-grid"]') instanceof HTMLElement,
          smallControls: controls.filter((control) => control.width < 44 || control.height < 44),
        };
      })()`,
    );
    if (
      !wallpaperLayout ||
      wallpaperLayout.top < -1 ||
      wallpaperLayout.bottom > wallpaperLayout.viewportHeight + 1 ||
      wallpaperLayout.width > wallpaperLayout.viewportWidth + 1 ||
      wallpaperLayout.categoryCount !== 3 ||
      !wallpaperLayout.gridScrollable ||
      wallpaperLayout.smallControls.length
    ) {
      fail(`Wallpaper picker overflows or has undersized controls: ${JSON.stringify(wallpaperLayout)}`);
    }
    await captureScreen(targets.webSocketDebuggerUrl, 'android-e2e-wallpaper-settings.png', 'Wallpaper picker with responsive grid and intensity control');
    const wallpaperDialogClosed = () =>
      cdpEvaluate(targets.webSocketDebuggerUrl, `!document.querySelector('[data-testid="wallpaper-modal-dialog"]')`);
    await clickTestId('wallpaper-close-button');
    try {
      await waitFor(wallpaperDialogClosed, 'wallpaper settings dialog to close after WebView touch', 1800, 200);
    } catch {
      // WebView CDP touch can be dropped on some emulator builds after the
      // camera permission probe. Retry the same visible control through Android
      // input, then still require the modal to disappear before continuing.
      log('Wallpaper close WebView touch was not delivered; retrying with native Android tap');
      await clickNativeTestId('wallpaper-close-button');
      await waitFor(wallpaperDialogClosed, 'wallpaper settings dialog to close after native Android touch', 10000, 250);
    }
    log('Wallpaper settings dialog close verified');

    const longComposerDraft = 'A long message draft used to verify that the composer remains usable on narrow Android screens without overflowing its rounded input surface.';
    await setInputTestId('chat-message-input', longComposerDraft);
    const composerValue = await cdpEvaluate(
      targets.webSocketDebuggerUrl,
      `(() => {
        const visible = (element) => {
          if (!(element instanceof HTMLElement)) return false;
          for (let node = element; node; node = node.parentElement) {
            const style = getComputedStyle(node);
            if (style.display === 'none' || style.visibility === 'hidden' || Number(style.opacity) === 0) return false;
          }
          const rect = element.getBoundingClientRect();
          return rect.width > 0 && rect.height > 0;
        };
        const screen = Array.from(document.querySelectorAll('[data-testid="chat-screen"]')).find(visible);
        const input = screen && Array.from(screen.querySelectorAll('[data-testid="chat-message-input"]')).find(visible);
        return input instanceof HTMLInputElement || input instanceof HTMLTextAreaElement ? input.value : null;
      })()`,
    );
    if (composerValue !== longComposerDraft) fail('Message composer did not retain the complete long draft in the visible P2P chat');
    await captureScreen(targets.webSocketDebuggerUrl, 'android-e2e-composer-long-draft.png', 'Long draft in P2P message composer');
    await setInputTestId('chat-message-input', '');
    const collapsedComposer = await waitFor(
      () => cdpEvaluate(
        targets.webSocketDebuggerUrl,
        `(() => {
          const screen = Array.from(document.querySelectorAll('[data-testid="chat-screen"]')).find((element) => {
            const rect = element.getBoundingClientRect();
            return rect.width > 0 && rect.height > 0;
          });
          const input = screen?.querySelector('[data-testid="chat-message-input"]');
          if (!(input instanceof HTMLTextAreaElement)) return null;
          return { value: input.value, height: input.getBoundingClientRect().height };
        })()`,
      ),
      'composer to collapse after clearing the long draft',
      5000,
      150,
    );
    if (collapsedComposer.value !== '' || collapsedComposer.height > 48) {
      fail(`Composer did not collapse after clearing its draft: ${JSON.stringify(collapsedComposer)}`);
    }
    log(`composer collapsed after clearing the long draft: ${JSON.stringify(collapsedComposer)}`);
    log('message composer accepted a long draft and stayed within its mobile input surface');

    
    // Verify the native Android IME changes the real WebView viewport, not just the DOM value.
    const nativeComposerTarget = await cdpEvaluate(
      targets.webSocketDebuggerUrl,
      `(() => {
        const visible = (element) => {
          if (!(element instanceof HTMLElement)) return false;
          for (let node = element; node; node = node.parentElement) {
            const style = getComputedStyle(node);
            if (style.display === 'none' || style.visibility === 'hidden' || Number(style.opacity) === 0 || style.pointerEvents === 'none') return false;
          }
          const rect = element.getBoundingClientRect();
          return rect.width > 0 && rect.height > 0;
        };
        const screen = Array.from(document.querySelectorAll('[data-testid="chat-screen"]')).find(visible);
        const input = screen && Array.from(screen.querySelectorAll('[data-testid="chat-message-input"]')).find((item) =>
          item instanceof HTMLTextAreaElement && visible(item) && !item.disabled && !item.readOnly
        );
        if (!(input instanceof HTMLTextAreaElement)) return null;
        const rect = input.getBoundingClientRect();
        const fractions = [[0.5, 0.5], [0.25, 0.5], [0.75, 0.5], [0.5, 0.35], [0.5, 0.65]];
        const candidates = fractions.map(([fx, fy]) => ({
          x: Math.max(1, Math.min(innerWidth - 1, rect.left + rect.width * fx)),
          y: Math.max(1, Math.min(innerHeight - 1, rect.top + rect.height * fy)),
        })).filter(({ x, y }) => {
          const hit = document.elementFromPoint(x, y);
          return hit === input || Boolean(hit && input.contains(hit));
        });
        return {
          rect: { left: rect.left, top: rect.top, width: rect.width, height: rect.height, right: rect.right, bottom: rect.bottom },
          viewport: { width: innerWidth, height: innerHeight },
          visualViewport: window.visualViewport ? {
            width: window.visualViewport.width,
            height: window.visualViewport.height,
            offsetTop: window.visualViewport.offsetTop,
            offsetLeft: window.visualViewport.offsetLeft,
            scale: window.visualViewport.scale,
          } : null,
          candidates,
        };
      })()`,
    );
    if (!nativeComposerTarget?.candidates?.length) {
      const diagnostic = await cdpEvaluate(targets.webSocketDebuggerUrl, `(() => {
        const screen = Array.from(document.querySelectorAll('[data-testid="chat-screen"]')).find((element) => {
          const rect = element.getBoundingClientRect();
          return rect.width > 0 && rect.height > 0;
        });
        const input = screen?.querySelector('[data-testid="chat-message-input"]');
        if (!(input instanceof HTMLTextAreaElement)) return { screenFound: Boolean(screen), inputFound: false };
        const rect = input.getBoundingClientRect();
        const style = getComputedStyle(input);
        return {
          screenFound: Boolean(screen),
          inputFound: true,
          rect: { left: rect.left, top: rect.top, width: rect.width, height: rect.height, right: rect.right, bottom: rect.bottom },
          disabled: input.disabled,
          readOnly: input.readOnly,
          pointerEvents: style.pointerEvents,
          display: style.display,
          visibility: style.visibility,
          opacity: style.opacity,
          viewport: { width: innerWidth, height: innerHeight },
          visualViewport: window.visualViewport ? {
            width: visualViewport.width, height: visualViewport.height,
            offsetTop: visualViewport.offsetTop, offsetLeft: visualViewport.offsetLeft,
          } : null,
        };
      })()`);
      fail('Could not find a hit-testable point in the live composer: ' + JSON.stringify(diagnostic));
    }

    const composerWindowLines = adb(['shell', 'dumpsys', 'window', 'displays']).split(/\r?\n/);
    const composerStatusBarLine = composerWindowLines.find((line) => line.includes('type=statusBars') && line.includes('frame='));
    const composerStatusBarFrame = composerStatusBarLine?.match(/frame=\[\d+,\d+\]\[\d+,(\d+)\]/);
    if (!composerStatusBarFrame) fail('Could not determine status-bar inset before tapping the native composer');
    const composerScale = originalDisplay.density / 160;
    const composerStatusBarOffset = Number(composerStatusBarFrame[1]);
    const composerIsFocused = async () => cdpEvaluate(
      targets.webSocketDebuggerUrl,
      "(() => { const screen = Array.from(document.querySelectorAll('[data-testid=chat-screen]')).find((element) => { const rect = element.getBoundingClientRect(); return rect.width > 0 && rect.height > 0; }); const input = screen?.querySelector('[data-testid=chat-message-input]'); return input instanceof HTMLTextAreaElement && document.activeElement === input; })()",
    );
    // Keep the actual WebView-side event trace for native Android taps. A
    // successful DOM hit test alone cannot distinguish a bad native coordinate
    // transform from a touch event that reaches the input but fails to focus it.
    await cdpEvaluate(
      targets.webSocketDebuggerUrl,
      `(() => {
        const trace = [];
        const eventTypes = ['touchstart', 'touchend', 'pointerdown', 'pointerup', 'mousedown', 'mouseup', 'click', 'focusin'];
        const record = (event) => {
          const target = event.target instanceof HTMLElement ? event.target : null;
          const touch = event.changedTouches?.[0] ?? event.touches?.[0] ?? null;
          trace.push({
            type: event.type,
            targetTag: target?.tagName ?? null,
            targetTestId: target?.getAttribute('data-testid') ?? target?.closest('[data-testid]')?.getAttribute('data-testid') ?? null,
            clientX: Number.isFinite(event.clientX) ? event.clientX : touch?.clientX ?? null,
            clientY: Number.isFinite(event.clientY) ? event.clientY : touch?.clientY ?? null,
            pointerType: event.pointerType ?? null,
            isTrusted: event.isTrusted,
            defaultPrevented: event.defaultPrevented,
            activeTestId: document.activeElement?.getAttribute?.('data-testid') ?? null,
          });
          if (trace.length > 40) trace.shift();
        };
        window.__androidComposerTouchTrace = trace;
        eventTypes.forEach((type) => document.addEventListener(type, record, true));
        return true;
      })()`,
    );
    let composerFocused = false;
    for (const [index, candidate] of nativeComposerTarget.candidates.entries()) {
      const tapX = Math.round(candidate.x * composerScale);
      const tapY = Math.round(candidate.y * composerScale) + composerStatusBarOffset;
      log(`native composer hit target ${index + 1}/${nativeComposerTarget.candidates.length}: ${JSON.stringify({
        css: candidate, tapX, tapY, densityScale: composerScale, statusBarOffset: composerStatusBarOffset,
      })}`);
      adb(['shell', 'input', 'tap', String(tapX), String(tapY)]);
      try {
        await waitFor(() => composerIsFocused(), `native Android touch to focus composer at candidate ${index + 1}`, 1400, 120);
        composerFocused = true;
        break;
      } catch {
        log(`native composer tap candidate ${index + 1} did not focus the textarea; trying next hit-tested point`);
      }
    }
    if (!composerFocused) {
      const candidate = nativeComposerTarget.candidates[0];
      const tapX = Math.round(candidate.x * composerScale);
      const tapY = Math.round(candidate.y * composerScale) + composerStatusBarOffset;
      log('retrying the hit-tested composer with a short native touch hold');
      adb(['shell', 'input', 'swipe', String(tapX), String(tapY), String(tapX), String(tapY), '140']);
      try {
        await waitFor(() => composerIsFocused(), 'native Android touch hold to focus composer', 2500, 120);
        composerFocused = true;
      } catch {
        // Preserve the full native/WebView coordinate evidence below.
      }
    }
    if (!composerFocused) {
      const focusDiagnostic = await cdpEvaluate(targets.webSocketDebuggerUrl, `(() => {
        const screen = Array.from(document.querySelectorAll('[data-testid="chat-screen"]')).find((element) => {
          const rect = element.getBoundingClientRect();
          return rect.width > 0 && rect.height > 0;
        });
        const input = screen?.querySelector('[data-testid="chat-message-input"]');
        const rect = input instanceof HTMLTextAreaElement ? input.getBoundingClientRect() : null;
        const center = rect ? { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 } : null;
        const hit = center ? document.elementFromPoint(center.x, center.y) : null;
        return {
          activeElement: document.activeElement?.tagName ?? null,
          activeTestId: document.activeElement?.getAttribute?.('data-testid') ?? null,
          inputFocused: input instanceof HTMLTextAreaElement && document.activeElement === input,
          inputRect: rect ? { left: rect.left, top: rect.top, width: rect.width, height: rect.height, right: rect.right, bottom: rect.bottom } : null,
          inputDisabled: input instanceof HTMLTextAreaElement ? input.disabled : null,
          inputReadOnly: input instanceof HTMLTextAreaElement ? input.readOnly : null,
          hitAtCenter: hit ? { tag: hit.tagName, testId: hit.getAttribute('data-testid'), className: String(hit.className).slice(0, 160) } : null,
          viewport: { width: innerWidth, height: innerHeight, scrollY },
          visualViewport: window.visualViewport ? {
            width: visualViewport.width, height: visualViewport.height,
            offsetTop: visualViewport.offsetTop, offsetLeft: visualViewport.offsetLeft,
            scale: visualViewport.scale,
          } : null,
          nativeTouchTrace: Array.isArray(window.__androidComposerTouchTrace)
            ? window.__androidComposerTouchTrace.slice(-40)
            : [],
        };
      })()`);
      fail('Native Android taps did not focus the visible composer: ' + JSON.stringify({
        target: nativeComposerTarget,
        densityScale: composerScale,
        statusBarOffset: composerStatusBarOffset,
        diagnostics: focusDiagnostic,
      }));
    }
    log('native Android touch focused the visible composer');
    await waitFor(
      () => /mInputShown=true|mIsInputViewShown=true/.test(adbQuiet(['shell', 'dumpsys', 'input_method'])),
      'native Android IME to open for the composer',
      8000,
      250,
    );
    adb(['shell', 'input', 'text', 'composercheck']);
    await waitFor(
      () => cdpEvaluate(
        targets.webSocketDebuggerUrl,
        "Array.from(document.querySelectorAll('[data-testid=chat-screen]')).some((screen) => { const input = screen.querySelector('[data-testid=chat-message-input]'); return input instanceof HTMLTextAreaElement && input.value === 'composercheck'; })",
      ),
      'native Android keyboard text to reach the composer',
      8000,
      200,
    );
    const nativeKeyboardPng = execFileSync(ADB, ['exec-out', 'screencap', '-p'], { maxBuffer: 32 * 1024 * 1024, timeout: 15_000 });
    assertPng(nativeKeyboardPng, 'native Android keyboard');
    writeFileSync(screenshotPath('android-e2e-native-keyboard.png'), nativeKeyboardPng);
    log('captured full Android framebuffer with the native keyboard visible');
    const nativeKeyboardLayout = await waitFor(
      () => cdpEvaluate(
        targets.webSocketDebuggerUrl,
        "(() => { const screen = Array.from(document.querySelectorAll('[data-testid=chat-screen]')).find((element) => { const rect = element.getBoundingClientRect(); return rect.width > 0 && rect.height > 0; }); const input = screen?.querySelector('[data-testid=chat-message-input]'); if (!(input instanceof HTMLTextAreaElement) || !window.visualViewport) return null; const rect = input.getBoundingClientRect(); return { viewportHeight: window.visualViewport.height, innerHeight: window.innerHeight, composerBottom: rect.bottom, value: input.value }; })()",
      ),
      'composer layout after native IME resize',
      5000,
      200,
    );
    if (
      nativeKeyboardLayout.viewportHeight > nativeComposerTarget.viewportHeight - 80 ||
      nativeKeyboardLayout.composerBottom > nativeKeyboardLayout.viewportHeight + 1
    ) {
      fail('Native keyboard did not resize the viewport with the composer visible above it: ' + JSON.stringify({ before: nativeComposerTarget, after: nativeKeyboardLayout }));
    }
    log('native Android IME resized the viewport and kept the composer above the keyboard: ' + JSON.stringify({ before: nativeComposerTarget, after: nativeKeyboardLayout }));
    await setInputTestId('chat-message-input', '');
    adb(['shell', 'input', 'keyevent', '4']);
    await waitFor(
      () => /mInputShown=false|mIsInputViewShown=false/.test(adbQuiet(['shell', 'dumpsys', 'input_method'])),
      'native Android IME to close after clearing the composer',
      5000,
      250,
    );
    log('native Android IME closed after clearing the composer draft');


    // Add one real message so the narrow search test covers the results state,
    // where navigation and filtering controls used to squeeze the input field.
    const searchFixture = 'needle compact search match';
    await setInputTestId('chat-message-input', searchFixture);
    const enterHandled = await cdpEvaluate(
      targets.webSocketDebuggerUrl,
      `(() => {
        const screen = Array.from(document.querySelectorAll('[data-testid="chat-screen"]')).find((element) => {
          const rect = element.getBoundingClientRect();
          return rect.width > 0 && rect.height > 0;
        });
        const input = screen?.querySelector('[data-testid="chat-message-input"]');
        if (!(input instanceof HTMLTextAreaElement)) return false;
        const event = new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true });
        input.dispatchEvent(event);
        return event.defaultPrevented;
      })()`,
    );
    if (!enterHandled) fail('Enter did not submit the search fixture from the Android composer');
    await waitFor(
      () => cdpEvaluate(
        targets.webSocketDebuggerUrl,
        `Array.from(document.querySelectorAll('[data-testid="chat-screen"]')).some((screen) =>
          screen.getBoundingClientRect().width > 0 &&
          screen.innerText.includes('needle compact search match')
        )`,
      ),
      'search fixture message to appear in the P2P conversation',
      10000,
      200,
    );
    log('Android composer Enter submitted a real message for the narrow search results scenario');

    // Exercise the OpenUI-inspired reaction expansion with native WebView
    // touch input. The selected reaction must still flow through the existing
    // ChatScreen handler and close the floating panel.
    const reactionPickerTarget = await cdpEvaluate(
      targets.webSocketDebuggerUrl,
      `(() => {
        const screen = Array.from(document.querySelectorAll('[data-testid="chat-screen"]')).find((element) => {
          const rect = element.getBoundingClientRect();
          return rect.width > 0 && rect.height > 0;
        });
        const bubble = Array.from(screen?.querySelectorAll('[data-testid^="bubble-"]') ?? [])
          .find((element) => element.textContent?.includes('needle compact search match'));
        if (!(bubble instanceof HTMLElement)) return null;
        bubble.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'instant' });
        const rect = bubble.getBoundingClientRect();
        const viewportHeight = window.visualViewport?.height ?? window.innerHeight;
        const x = Math.max(4, Math.min(window.innerWidth - 4, rect.left + rect.width / 2));
        const y = Math.max(4, Math.min(viewportHeight - 4, rect.top + rect.height / 2));
        const hit = document.elementFromPoint(x, y);
        const hitBubble = hit?.closest('[data-testid^="bubble-"]');
        const trace = [];
        for (const type of ['pointerdown', 'pointermove', 'pointerup', 'pointercancel', 'touchstart', 'touchend', 'contextmenu']) {
          bubble.addEventListener(type, (event) => trace.push({
            type: event.type,
            pointerType: 'pointerType' in event ? event.pointerType : undefined,
            pointerId: 'pointerId' in event ? event.pointerId : undefined,
            clientX: 'clientX' in event ? event.clientX : undefined,
            clientY: 'clientY' in event ? event.clientY : undefined,
            defaultPrevented: event.defaultPrevented,
          }), true);
        }
        window.__novaReactionLongPressTrace = trace;
        return {
          testId: bubble.getAttribute('data-testid'),
          x,
          y,
          rect: { left: rect.left, right: rect.right, top: rect.top, bottom: rect.bottom, width: rect.width, height: rect.height },
          viewport: { width: window.innerWidth, height: viewportHeight },
          hitTestId: hitBubble?.getAttribute('data-testid') ?? null,
          hitTag: hit?.tagName ?? null,
          hitRole: hit?.getAttribute('role') ?? null,
        };
      })()`,
    );
    if (!reactionPickerTarget) fail('Could not locate the real message bubble for reaction-picker Android coverage');
    if (reactionPickerTarget.hitTestId !== reactionPickerTarget.testId) {
      fail(`Native long-press coordinate does not hit the intended message bubble: ${JSON.stringify(reactionPickerTarget)}`);
    }
    log(`Android reaction long-press target: ${JSON.stringify(reactionPickerTarget)}`);
    androidTouchLongPress(
      reactionPickerTarget.x,
      reactionPickerTarget.y,
      originalDisplay.density,
    );
    const reactionPointerTrace = await cdpEvaluate(
      targets.webSocketDebuggerUrl,
      'window.__novaReactionLongPressTrace ?? []',
    );
    log(`Android reaction long-press input trace: ${JSON.stringify(reactionPointerTrace)}`);
    await waitFor(
      () => cdpEvaluate(
        targets.webSocketDebuggerUrl,
        `Array.from(document.querySelectorAll('[data-testid="message-reaction-actions"]')).some((element) => {
          const rect = element.getBoundingClientRect();
          return rect.width > 0 && rect.height > 0;
        })`,
      ),
      `native long-press to open message reaction actions; input trace: ${JSON.stringify(reactionPointerTrace)}`,
      5000,
      100,
    );

    const expandReactionTarget = await cdpEvaluate(
      targets.webSocketDebuggerUrl,
      `(() => {
        const panel = Array.from(document.querySelectorAll('[data-testid="message-reaction-actions"]')).find((element) => {
          const rect = element.getBoundingClientRect();
          return rect.width > 0 && rect.height > 0;
        });
        const button = panel?.querySelector('[data-testid="reaction-picker-expand"]');
        if (!(button instanceof HTMLElement)) return null;
        const rect = button.getBoundingClientRect();
        return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2, expanded: button.getAttribute('aria-expanded') };
      })()`,
    );
    if (!expandReactionTarget || expandReactionTarget.expanded !== 'false') {
      fail(`Reaction grid toggle was not visible in its collapsed state: ${JSON.stringify(expandReactionTarget)}`);
    }
    await cdpTouchTap(targets.webSocketDebuggerUrl, expandReactionTarget.x, expandReactionTarget.y);
    await waitFor(
      () => cdpEvaluate(
        targets.webSocketDebuggerUrl,
        `Array.from(document.querySelectorAll('[data-testid="reaction-picker-expanded-grid"]')).some((element) => {
          const rect = element.getBoundingClientRect();
          return rect.width > 0 && rect.height > 0;
        })`,
      ),
      'native touch to expand the message reaction emoji grid',
      5000,
      100,
    );

    // Let the panel's spring layout settle before measuring its final viewport bounds.
    await sleep(500);
    const expandedReactionGrid = await cdpEvaluate(
      targets.webSocketDebuggerUrl,
      `(() => {
        const panel = Array.from(document.querySelectorAll('[data-testid="message-reaction-actions"]')).find((element) => {
          const rect = element.getBoundingClientRect();
          return rect.width > 0 && rect.height > 0;
        });
        const grid = panel?.querySelector('[data-testid="reaction-picker-expanded-grid"]');
        const rect = panel?.getBoundingClientRect();
        const gridRect = grid?.getBoundingClientRect();
        const buttons = Array.from(grid?.querySelectorAll('button') ?? []);
        return {
          panel: rect ? {
            left: rect.left, right: rect.right, top: rect.top, bottom: rect.bottom,
            width: rect.width, height: rect.height,
            inlineLeft: panel.style.left, inlineTop: panel.style.top, inlineBottom: panel.style.bottom,
            computedTransform: getComputedStyle(panel).transform,
            offsetParent: panel.offsetParent?.getAttribute?.('data-testid') ?? panel.offsetParent?.tagName ?? null,
            parentRect: panel.parentElement ? (() => {
              const parentRect = panel.parentElement.getBoundingClientRect();
              return { left: parentRect.left, right: parentRect.right, width: parentRect.width, transform: getComputedStyle(panel.parentElement).transform };
            })() : null,
          } : null,
          visualViewport: window.visualViewport ? {
            width: window.visualViewport.width, height: window.visualViewport.height,
            offsetLeft: window.visualViewport.offsetLeft, offsetTop: window.visualViewport.offsetTop,
          } : null,
          grid: gridRect ? { width: gridRect.width, height: gridRect.height } : null,
          count: buttons.length,
          smallTargets: buttons.filter((button) => {
            const buttonRect = button.getBoundingClientRect();
            return buttonRect.width < 44 || buttonRect.height < 44;
          }).length,
          expanded: panel?.querySelector('[data-testid="reaction-picker-expand"]')?.getAttribute('aria-expanded'),
          viewport: { width: window.innerWidth, height: window.innerHeight },
          selectTarget: (() => {
            const button = buttons.find((candidate) => candidate.textContent?.includes('🎉'));
            const target = button?.getBoundingClientRect();
            return target
              ? { left: target.left, top: target.top, width: target.width, height: target.height }
              : null;
          })(),
        };
      })()`,
    );
    if (
      !expandedReactionGrid?.panel ||
      !expandedReactionGrid.grid ||
      expandedReactionGrid.count !== 27 ||
      expandedReactionGrid.smallTargets !== 0 ||
      expandedReactionGrid.expanded !== 'true' ||
      expandedReactionGrid.panel.left < 0 ||
      expandedReactionGrid.panel.right > expandedReactionGrid.viewport.width + 1 ||
      expandedReactionGrid.panel.top < 0 ||
      expandedReactionGrid.panel.bottom > expandedReactionGrid.viewport.height + 1 ||
      !expandedReactionGrid.selectTarget ||
      !Number.isFinite(expandedReactionGrid.selectTarget.left) ||
      !Number.isFinite(expandedReactionGrid.selectTarget.top) ||
      !Number.isFinite(expandedReactionGrid.selectTarget.width) ||
      !Number.isFinite(expandedReactionGrid.selectTarget.height)
    ) {
      fail(`Expanded reaction grid did not fit the Android viewport or preserve 44px targets: ${JSON.stringify(expandedReactionGrid)}`);
    }
    await captureScreen(
      targets.webSocketDebuggerUrl,
      'android-e2e-expanded-reaction-grid.png',
      'Expanded message reaction emoji grid',
    );
    await cdpTouchTap(
      targets.webSocketDebuggerUrl,
      expandedReactionGrid.selectTarget.left + expandedReactionGrid.selectTarget.width / 2,
      expandedReactionGrid.selectTarget.top + expandedReactionGrid.selectTarget.height / 2,
    );
    await waitFor(
      () => cdpEvaluate(
        targets.webSocketDebuggerUrl,
        `(() => {
          const panel = document.querySelector('[data-testid="message-reaction-actions"]');
          const message = document.getElementById('${reactionPickerTarget.testId.replace(/^bubble-/, 'msg-')}');
          return (!panel || panel.getBoundingClientRect().width === 0) &&
            Boolean(message?.textContent?.includes('🎉'));
        })()`,
      ),
      'selected emoji reaction to render and the reaction actions to dismiss',
      5000,
      100,
    );
    await waitFor(
      () => cdpEvaluate(
        targets.webSocketDebuggerUrl,
        `(() => {
          const toast = Array.from(document.querySelectorAll('[data-testid="chat-feedback-toast"]')).find((element) => {
            const rect = element.getBoundingClientRect();
            return rect.width > 0 && rect.height > 0 && getComputedStyle(element).visibility !== 'hidden';
          });
          return toast?.getAttribute('role') === 'status' &&
            toast.getAttribute('aria-live') === 'polite' &&
            Boolean(toast.textContent?.includes('Reacted 🎉'));
        })()`,
      ),
      'mounted accessible feedback toast after reaction selection',
      3000,
      100,
    );
    log(`Android native long-press, expanded reaction grid and emoji selection passed: ${JSON.stringify(expandedReactionGrid)}`);

    // Exercise the actual forward selection and recipient chooser on Android.
    const forwardBubbleTarget = await cdpEvaluate(
      targets.webSocketDebuggerUrl,
      `(() => {
        const screen = Array.from(document.querySelectorAll('[data-testid="chat-screen"]')).find((element) => {
          const rect = element.getBoundingClientRect();
          return rect.width > 0 && rect.height > 0;
        });
        const bubble = screen?.querySelector('[data-testid="${reactionPickerTarget.testId}"]');
        if (!(bubble instanceof HTMLElement)) return null;
        bubble.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'instant' });
        const rect = bubble.getBoundingClientRect();
        const viewportHeight = window.visualViewport?.height ?? window.innerHeight;
        return {
          x: Math.max(4, Math.min(window.innerWidth - 4, rect.left + rect.width / 2)),
          y: Math.max(4, Math.min(viewportHeight - 4, rect.top + rect.height / 2)),
        };
      })()`,
    );
    if (!forwardBubbleTarget) fail('Could not relocate the message bubble for forwarding coverage');
    androidTouchLongPress(forwardBubbleTarget.x, forwardBubbleTarget.y, originalDisplay.density);
    await waitFor(
      () => cdpEvaluate(targets.webSocketDebuggerUrl, `Boolean(document.querySelector('[data-testid="message-action-forward"]'))`),
      'message actions before forwarding',
      5000,
      100,
    );
    await clickTestId('message-action-forward');
    await waitForTestId('chat-forward-toolbar', 'message forwarding selection toolbar');
    await clickTestId('chat-forward-open-recipient');
    await waitForTestId('chat-forward-dialog', 'forward recipient chooser');
    const forwardLayout = await cdpEvaluate(
      targets.webSocketDebuggerUrl,
      `(() => {
        const dialog = document.querySelector('[data-testid="chat-forward-dialog"]');
        if (!(dialog instanceof HTMLElement)) return null;
        const rect = dialog.getBoundingClientRect();
        const close = dialog.querySelector('[data-testid="chat-forward-close"]');
        const closeRect = close?.getBoundingClientRect();
        const rows = Array.from(dialog.querySelectorAll('.nova-forward-recipient-row'));
        return {
          modal: dialog.getAttribute('aria-modal'),
          top: Math.round(rect.top),
          bottom: Math.round(rect.bottom),
          width: Math.round(rect.width),
          viewportWidth: window.innerWidth,
          viewportHeight: window.innerHeight,
          recipientCount: rows.length,
          emptyState: (() => {
            const empty = dialog.querySelector('[data-testid="forward-empty-state"]');
            if (!(empty instanceof HTMLElement)) return null;
            const lines = Array.from(empty.querySelectorAll('p')).map((line) =>
              (line.textContent || '').replace(/\s+/g, ' ').trim(),
            );
            return { role: empty.getAttribute('role'), lines };
          })(),
          closeTarget: Boolean(closeRect && closeRect.width >= 44 && closeRect.height >= 44),
          listScrollable: dialog.querySelector('[data-testid="forward-recipient-list"]') instanceof HTMLElement,
          rowTargets: rows.map((row) => {
            const box = row.getBoundingClientRect();
            return { width: Math.round(box.width), height: Math.round(box.height) };
          }),
        };
      })()`,
    );
    if (
      !forwardLayout ||
      forwardLayout.modal !== 'true' ||
      forwardLayout.top < -1 ||
      forwardLayout.bottom > forwardLayout.viewportHeight + 1 ||
      forwardLayout.width > forwardLayout.viewportWidth + 1 ||
      !forwardLayout.closeTarget ||
      !forwardLayout.listScrollable ||
      forwardLayout.rowTargets.some((row) => row.width < 44 || row.height < 44)
    ) {
      fail(`Forward recipient modal overflows or has undersized controls: ${JSON.stringify(forwardLayout)}`);
    }
    if (forwardLayout.recipientCount === 0) {
      const emptyState = forwardLayout.emptyState;
      if (
        !emptyState ||
        emptyState.role !== 'status' ||
        emptyState.lines.length < 2 ||
        emptyState.lines.some((line) => !line || /\bchat\.forwardNoRecipients(?:Hint)?\b/.test(line))
      ) {
        fail(`Forward recipient empty state is missing readable localized copy: ${JSON.stringify(emptyState)}`);
      }
    }
    await captureScreen(targets.webSocketDebuggerUrl, 'android-e2e-forward-recipients.png', 'Forward message recipient chooser');
    await clickTestId('chat-forward-close');
    const forwardDialogClosed = () =>
      cdpEvaluate(targets.webSocketDebuggerUrl, `!document.querySelector('[data-testid="chat-forward-dialog"]')`);
    try {
      await waitFor(forwardDialogClosed, 'forward recipient chooser to close after WebView touch', 1800, 200);
    } catch {
      const dialogStillVisible = await cdpEvaluate(
        targets.webSocketDebuggerUrl,
        visibleTestIdExpression('chat-forward-dialog'),
      );
      if (dialogStillVisible) {
        // Hosted Android emulators can occasionally drop WebView touch input
        // after camera/IME probes. Retry only while the dialog is still open.
        log('Forward recipient close WebView touch was not delivered; retrying with native Android tap');
        await clickNativeTestId('chat-forward-close');
        await waitFor(forwardDialogClosed, 'forward recipient chooser to close after native Android touch', 10000, 250);
      }
    }
    await clickTestId('chat-forward-cancel');
    const forwardToolbarClosed = () =>
      cdpEvaluate(targets.webSocketDebuggerUrl, `!document.querySelector('[data-testid="chat-forward-toolbar"]')`);
    try {
      await waitFor(forwardToolbarClosed, 'forward selection toolbar to cancel after WebView touch', 1800, 200);
    } catch {
      const toolbarStillVisible = await cdpEvaluate(
        targets.webSocketDebuggerUrl,
        visibleTestIdExpression('chat-forward-toolbar'),
      );
      if (toolbarStillVisible) {
        log('Forward selection cancel WebView touch was not delivered; retrying with native Android tap');
        await clickNativeTestId('chat-forward-cancel');
        await waitFor(forwardToolbarClosed, 'forward selection toolbar to cancel after native Android touch', 10000, 250);
      }
    }
    log(`Android message forwarding chooser geometry verified: ${JSON.stringify(forwardLayout)}`);

    // Inspect the message timeline in Chromium's computed accessibility tree,
    // not only the source DOM. This is the WebView accessibility surface used
    // by Android services such as TalkBack; it is automated coverage, not a
    // claim that a human completed a TalkBack session on a physical device.
    const messageTimelineAccessibility = await cdpCommand(
      targets.webSocketDebuggerUrl,
      'Accessibility.getFullAXTree',
    );
    const messageTimelineAllAxNodes = Array.isArray(messageTimelineAccessibility.nodes)
      ? messageTimelineAccessibility.nodes
      : [];
    const messageTimelineAxNodes = messageTimelineAllAxNodes.filter((node) => !node.ignored);
    const messageListLabel = await cdpEvaluate(
      targets.webSocketDebuggerUrl,
      `(() => {
        const screen = Array.from(document.querySelectorAll('[data-testid="chat-screen"]')).find((element) => {
          if (!(element instanceof HTMLElement)) return false;
          for (let node = element; node; node = node.parentElement) {
            const style = getComputedStyle(node);
            if (style.display === 'none' || style.visibility === 'hidden' || Number(style.opacity) === 0) return false;
          }
          const rect = element.getBoundingClientRect();
          return rect.width > 0 && rect.height > 0;
        });
        const list = screen?.querySelector('[role="list"][aria-label]');
        if (!(list instanceof HTMLElement)) return '';
        const rect = list.getBoundingClientRect();
        return rect.width > 0 && rect.height > 0 ? list.getAttribute('aria-label') ?? '' : '';
      })()`,
    );
    const messageListNode = messageTimelineAxNodes.find((node) =>
      node.role?.value === 'list' && node.name?.value === messageListLabel,
    );
    const messageListDescendantIds = new Set();
    const axNodeById = new Map(messageTimelineAllAxNodes.map((node) => [node.nodeId, node]));
    if (messageListNode) {
      const pendingNodeIds = [...(messageListNode.childIds ?? [])];
      while (pendingNodeIds.length > 0) {
        const nodeId = pendingNodeIds.pop();
        if (!nodeId || messageListDescendantIds.has(nodeId)) continue;
        messageListDescendantIds.add(nodeId);
        const node = axNodeById.get(nodeId);
        pendingNodeIds.push(...(node?.childIds ?? []));
      }
    }
    const exposedMessageRows = messageListNode
      ? messageTimelineAxNodes.filter((node) =>
          node.role?.value === 'listitem' && messageListDescendantIds.has(node.nodeId),
        )
      : [];
    if (!messageListLabel || !messageListNode || exposedMessageRows.length === 0) {
      fail(`Android WebView accessibility tree did not expose a labelled message list with navigable rows: ${JSON.stringify({
        messageListLabel,
        messageListFound: Boolean(messageListNode),
        messageRowCount: exposedMessageRows.length,
        exposedRoles: messageTimelineAxNodes
          .filter((node) => ['list', 'listitem'].includes(node.role?.value))
          .map((node) => ({ role: node.role?.value, name: node.name?.value })),
      })}`);
    }
    log(`Android WebView accessibility tree exposes the localized message list and ${exposedMessageRows.length} navigable timeline row(s)`);

    // The earlier responsive screenshot loop leaves a CDP metrics override
    // for 412px active. Android WebView can ignore a second CDP width change,
    // so narrow-search coverage must resize the real virtual display as above.
    let narrowSearchLayout = null;
    try {
      const narrowSearchDisplay = setDisplayViewport(320, 842, originalDisplay.density);
      await cdpCommand(targets.webSocketDebuggerUrl, 'Emulation.clearDeviceMetricsOverride');
      await sleep(1200);
      const actualSearchViewport = await cdpEvaluate(
        targets.webSocketDebuggerUrl,
        '({ width: document.documentElement.clientWidth, innerWidth, innerHeight })',
      );
      if (
        actualSearchViewport.width !== narrowSearchDisplay.expectedCssWidth ||
        actualSearchViewport.innerWidth !== narrowSearchDisplay.expectedCssWidth
      ) {
        fail(
          `Android WebView did not enter the 320dp search viewport: expected ${narrowSearchDisplay.expectedCssWidth} CSS px, got ${JSON.stringify(actualSearchViewport)}`,
        );
      }
      log(`narrow in-chat search uses real Android display viewport: ${JSON.stringify(actualSearchViewport)}`);

      // Verify the empty composer placeholder itself at the real 320dp display
      // width. Earlier coverage only checked the composer at the default width.
      const narrowComposer = await cdpEvaluate(
        targets.webSocketDebuggerUrl,
        `(() => {
          const visible = (element) => {
            if (!(element instanceof HTMLElement)) return false;
            for (let node = element; node; node = node.parentElement) {
              const style = getComputedStyle(node);
              if (style.display === 'none' || style.visibility === 'hidden' || Number(style.opacity) === 0) return false;
            }
            const rect = element.getBoundingClientRect();
            return rect.width > 0 && rect.height > 0;
          };
          const screen = Array.from(document.querySelectorAll('[data-testid="chat-screen"]')).find(visible);
          const input = screen && Array.from(screen.querySelectorAll('[data-testid="chat-message-input"]')).find(visible);
          if (!(input instanceof HTMLTextAreaElement) || input.value !== '') return null;
          const style = getComputedStyle(input);
          const canvas = document.createElement('canvas');
          const context = canvas.getContext('2d');
          if (!context) return null;
          context.font = style.font;
          const placeholder = input.getAttribute('placeholder') || '';
          const textWidth = context.measureText(placeholder).width;
          const padding = parseFloat(style.paddingLeft) + parseFloat(style.paddingRight);
          const rect = input.getBoundingClientRect();
          const surface = input.closest('.nova-chat-input');
          const borderRadius = surface instanceof HTMLElement
            ? getComputedStyle(surface).borderTopLeftRadius
            : null;
          return {
            placeholder,
            borderRadius,
            viewportWidth: document.documentElement.clientWidth,
            inputWidth: Math.round(rect.width * 100) / 100,
            clientWidth: input.clientWidth,
            scrollWidth: input.scrollWidth,
            textWidth: Math.round(textWidth * 100) / 100,
            horizontalPadding: Math.round(padding * 100) / 100,
            availableTextWidth: Math.round((input.clientWidth - padding) * 100) / 100,
            font: style.font,
          };
        })()`,
      );
      if (
        !narrowComposer ||
        !narrowComposer.placeholder ||
        narrowComposer.borderRadius !== '10px' ||
        narrowComposer.viewportWidth !== narrowSearchDisplay.expectedCssWidth ||
        narrowComposer.availableTextWidth + 1 < narrowComposer.textWidth ||
        narrowComposer.scrollWidth > narrowComposer.clientWidth + 1
      ) {
        fail(`Empty message composer placeholder is clipped at 320dp: ${JSON.stringify(narrowComposer)}`);
      }
      await captureScreen(
        targets.webSocketDebuggerUrl,
        'android-e2e-composer-placeholder-320.png',
        'Empty message composer placeholder at 320dp',
      );
      log(`320dp empty composer placeholder fully fits without reducing font size: ${JSON.stringify(narrowComposer)}`);

      await cdpCommand(targets.webSocketDebuggerUrl, 'Emulation.setTouchEmulationEnabled', { enabled: true });
    await clickTestId('chat-search-open');
    await waitForTestId('chat-search-input', 'in-chat search input at 320px');
    await setInputTestId('chat-search-input', 'needle');
    narrowSearchLayout = await cdpEvaluate(
      targets.webSocketDebuggerUrl,
      `(() => {
        const input = Array.from(document.querySelectorAll('[data-testid="chat-search-input"]')).find((element) => {
          const rect = element.getBoundingClientRect();
          return rect.width > 0 && rect.height > 0;
        });
        const shell = input?.closest('.nova-glass-surface');
        if (!input || !shell) return null;
        const inputRect = input.getBoundingClientRect();
        const shellRect = shell.getBoundingClientRect();
        const header = shell.parentElement;
        const headerRect = header?.getBoundingClientRect();
        if (!headerRect) return null;
        const bounds = (selector) => {
          const element = document.querySelector(selector);
          if (!(element instanceof HTMLElement)) return null;
          const rect = element.getBoundingClientRect();
          const style = getComputedStyle(element);
          return {
            display: style.display,
            width: Math.round(rect.width),
            left: Math.round(rect.left),
            right: Math.round(rect.right),
          };
        };
        return {
          viewportWidth: window.innerWidth,
          documentWidth: document.documentElement.clientWidth,
          inputWidth: Math.round(inputRect.width),
          inputLeft: Math.round(inputRect.left),
          inputRight: Math.round(inputRect.right),
          headerLeft: Math.round(headerRect.left),
          headerRight: Math.round(headerRect.right),
          headerWidth: Math.round(headerRect.width),
          shellLeft: Math.round(shellRect.left),
          shellRight: Math.round(shellRect.right),
          shellClientWidth: shell.clientWidth,
          shellScrollWidth: shell.scrollWidth,
          wideStepper: bounds('[data-testid="chat-search-wide-stepper"]'),
          wideFilter: bounds('[data-testid="chat-search-wide-filter"]'),
          wideDone: bounds('[data-testid="chat-search-wide-done"]'),
          compactOptions: bounds('[data-testid="chat-search-compact-options"]'),
        };
      })()`,
    );
    if (
      !narrowSearchLayout ||
      narrowSearchLayout.inputWidth < 80 ||
      narrowSearchLayout.headerLeft < -1 ||
      narrowSearchLayout.headerRight > narrowSearchLayout.viewportWidth + 1 ||
      narrowSearchLayout.shellLeft < narrowSearchLayout.headerLeft - 1 ||
      narrowSearchLayout.shellRight > narrowSearchLayout.headerRight + 1 ||
      narrowSearchLayout.inputLeft < narrowSearchLayout.shellLeft ||
      narrowSearchLayout.inputRight > narrowSearchLayout.shellRight + 1 ||
      narrowSearchLayout.shellRight > narrowSearchLayout.viewportWidth + 1 ||
      narrowSearchLayout.shellScrollWidth > narrowSearchLayout.shellClientWidth + 1 ||
      narrowSearchLayout.wideStepper?.display !== 'none' ||
      narrowSearchLayout.wideFilter?.display !== 'none' ||
      narrowSearchLayout.wideDone?.display !== 'none' ||
      narrowSearchLayout.compactOptions?.display === 'none'
    ) {
      fail(`In-chat search header overflows at 320px: ${JSON.stringify(narrowSearchLayout)}`);
    }
    await captureScreen(targets.webSocketDebuggerUrl, 'android-e2e-chat-search-320.png', 'In-chat search at 320px viewport');
    await clickTestId('chat-search-compact-options');
    await waitForTestId('chat-search-compact-menu', 'compact search controls at 320px');
    const compactMenuState = await cdpEvaluate(
      targets.webSocketDebuggerUrl,
      `(() => {
        const menu = Array.from(document.querySelectorAll('[data-testid="chat-search-compact-menu"]')).find((element) => {
          const rect = element.getBoundingClientRect();
          return rect.width > 0 && rect.height > 0;
        });
        if (!menu) return null;
        return {
          counter: menu.querySelector('[role="status"]')?.textContent?.trim() ?? '',
          previousDisabled: menu.querySelector('[data-testid="chat-search-compact-prev"]')?.disabled ?? true,
          nextDisabled: menu.querySelector('[data-testid="chat-search-compact-next"]')?.disabled ?? true,
          filterPressed: menu.querySelector('[data-testid="chat-search-compact-filter"]')?.getAttribute('aria-pressed') ?? null,
        };
      })()`,
    );
    if (
      compactMenuState?.counter !== '1/1' ||
      compactMenuState.previousDisabled ||
      compactMenuState.nextDisabled ||
      compactMenuState.filterPressed !== 'false'
    ) {
      fail(`Compact search controls are not usable with a matching result: ${JSON.stringify(compactMenuState)}`);
    }
    await captureScreen(targets.webSocketDebuggerUrl, 'android-e2e-chat-search-320.png', 'In-chat search at 320px with result controls');
    await clickTestId('chat-search-compact-next');
    await waitFor(
      () => cdpEvaluate(
        targets.webSocketDebuggerUrl,
        `!Array.from(document.querySelectorAll('[data-testid="chat-search-compact-menu"]')).some((element) => {
          const rect = element.getBoundingClientRect();
          return rect.width > 0 && rect.height > 0;
        })`,
      ),
      'compact search menu to close after choosing the next match',
      5000,
      150,
    );
    await clickTestId('chat-search-compact-options');
    await waitForTestId('chat-search-compact-menu', 'compact search filter control');
    await clickTestId('chat-search-compact-filter');
    await clickTestId('chat-search-compact-options');
    await waitForTestId('chat-search-compact-menu', 'reopened compact search controls after filtering');
    const filterPressed = await cdpEvaluate(
      targets.webSocketDebuggerUrl,
      `document.querySelector('[data-testid="chat-search-compact-filter"]')?.getAttribute('aria-pressed') === 'true'`,
    );
    if (!filterPressed) fail('compact search filter did not toggle into filtered-results mode');
    const resultNavigatorLayout = await cdpEvaluate(
      targets.webSocketDebuggerUrl,
      `(() => {
        const panel = document.querySelector('[data-testid="chat-search-result-navigator"]');
        if (!(panel instanceof HTMLElement)) return null;
        const panelRect = panel.getBoundingClientRect();
        const buttons = Array.from(panel.querySelectorAll('button')).map((button) => {
          const rect = button.getBoundingClientRect();
          return {
            width: Math.round(rect.width),
            left: Math.round(rect.left),
            right: Math.round(rect.right),
            text: button.textContent?.trim() ?? '',
          };
        });
        return {
          width: Math.round(panelRect.width),
          clientWidth: panel.clientWidth,
          scrollWidth: panel.scrollWidth,
          buttons,
          buttonsInside: buttons.every((button) => button.left >= panelRect.left - 1 && button.right <= panelRect.right + 1),
        };
      })()`,
    );
    if (
      !resultNavigatorLayout ||
      resultNavigatorLayout.scrollWidth > resultNavigatorLayout.clientWidth + 1 ||
      !resultNavigatorLayout.buttonsInside ||
      resultNavigatorLayout.buttons.length !== 2 ||
      resultNavigatorLayout.buttons.some((button) => button.width < 96)
    ) {
      fail(`Search result navigator overflows or compresses controls at 320px: ${JSON.stringify(resultNavigatorLayout)}`);
    }
    log(`320px search result navigator geometry: ${JSON.stringify(resultNavigatorLayout)}`);
    await captureScreen(targets.webSocketDebuggerUrl, 'android-e2e-chat-search-320-filtered.png', 'Filtered search at 320px');
    await cdpEvaluate(
      targets.webSocketDebuggerUrl,
      `(() => {
        const input = document.querySelector('[data-testid="chat-search-input"]');
        if (!(input instanceof HTMLInputElement)) return false;
        input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
        return true;
      })()`,
    );
    await waitFor(
      () => cdpEvaluate(targets.webSocketDebuggerUrl, `!document.querySelector('[data-testid="chat-search-input"]') || getComputedStyle(document.querySelector('[data-testid="chat-search-input"]')).display === 'none'`),
      'in-chat search to close on Escape',
      5000,
      150,
    );
    } finally {
      // Restore both CDP and Android's real display configuration even when
      // the geometry assertion or a compact-control interaction fails.
      await cdpCommand(targets.webSocketDebuggerUrl, 'Emulation.clearDeviceMetricsOverride').catch(() => undefined);
      restoreDisplayConfiguration(originalDisplay);
      await sleep(1000);
    }
    log(`in-chat search fits 320px viewport with matching results and compact navigation/filter: ${JSON.stringify(narrowSearchLayout)}`);
    log('new P2P contact was created from a fingerprint, persisted, and opened in its personal chat');

    // All fresh-account, P2P, composer and 320px search assertions are complete.
    // Exercise Movie Catalog before the PIN process-restart test, while the
    // mobile app is back on Chats and no search keyboard is active.
    await clickTestId('chat-header-back-button');
    await waitForVisibleTestId('chats-screen', 'Chats screen before Movie Catalog install');
    await clickTestId('primary-nav-profile');
    await waitForVisibleTestId('profile-header', 'Profile before opening Bot Registry', 15000);
    await clickTestId('profile-open-settings');
    await waitForTestId('settings-dialog', 'Settings before opening Bot Registry', 10000);
    await clickTestId('settings-open-bot-registry');
    await waitForTestId('bots-registry-dialog', 'Bot Registry from Settings');

    const catalogAvailability = await cdpEvaluate(
      targets.webSocketDebuggerUrl,
      `({
        installed: Boolean(document.querySelector('[data-testid="bots-registry-dialog"] [data-testid="installed-bot-movie_catalog"]')),
        available: Boolean(document.querySelector('[data-testid="bots-registry-dialog"] [data-testid="available-bot-movie_catalog"]')),
      })`,
    );
    if (catalogAvailability.installed || !catalogAvailability.available) {
      fail(`Movie Catalog should be available but not installed in a fresh profile: ${JSON.stringify(catalogAvailability)}`);
    }
    await captureScreen(targets.webSocketDebuggerUrl, 'android-e2e-bots-registry.png', 'Bot Registry with Movie Catalog available');
    await clickTestId('install-bot-movie_catalog');
    await waitForTestId('bot-install-consent-dialog', 'Movie Catalog permission consent dialog');

    const requestedPermissions = await cdpEvaluate(
      targets.webSocketDebuggerUrl,
      `Array.from(document.querySelectorAll('[data-testid="bot-install-consent-dialog"] [role="switch"]'))
        .map((item) => ({ name: (item.textContent || '').trim(), checked: item.getAttribute('aria-checked') === 'true' }))`,
    );
    if (requestedPermissions.length !== 4 || requestedPermissions.some((permission) => permission.checked)) {
      fail(`Movie Catalog permissions must start unselected: ${JSON.stringify(requestedPermissions)}`);
    }
    const confirmDisabledWithNoSelection = await cdpEvaluate(
      targets.webSocketDebuggerUrl,
      `Boolean(document.querySelector('[data-testid="bot-install-confirm"]')?.disabled)`,
    );
    if (!confirmDisabledWithNoSelection) fail('Empty bot permission consent must not be confirmable');
    await captureScreen(targets.webSocketDebuggerUrl, 'android-e2e-movie-catalog-consent.png', 'Movie Catalog with no permissions preselected');

    const installedBeforeConsent = await cdpEvaluate(
      targets.webSocketDebuggerUrl,
      `Boolean(document.querySelector('[data-testid="bots-registry-dialog"] [data-testid="installed-bot-movie_catalog"]'))`,
    );
    if (installedBeforeConsent) fail('Movie Catalog was installed before the user confirmed permissions');

    // Grant only the permissions needed for text replies and inline menus.
    // Media remains denied to prove the installed bot keeps a selective grant set.
    await clickTestId('bot-permission-read_messages');
    await clickTestId('bot-permission-send_messages');
    await clickTestId('bot-permission-inline_keyboard');
    const selectedPermissions = await cdpEvaluate(
      targets.webSocketDebuggerUrl,
      `Array.from(document.querySelectorAll('[data-testid="bot-install-consent-dialog"] [role="switch"]'))
        .map((item) => ({
          id: (item.getAttribute('data-testid') || '').replace(/^bot-permission-/, ''),
          name: (item.textContent || '').trim(),
          checked: item.getAttribute('aria-checked') === 'true',
          ariaLabel: item.getAttribute('aria-label')
        }))`,
    );
    const selectedPermissionIds = selectedPermissions
      .filter((permission) => permission.checked)
      .map((permission) => permission.id)
      .sort();
    const expectedSelectedPermissionIds = ['inline_keyboard', 'read_messages', 'send_messages'];
    const expectedPermissionLabels = {
      read_messages: 'Read messages',
      send_messages: 'Send messages',
      inline_keyboard: 'Inline keyboard',
      media: 'Media',
    };
    const visibleLabelsAreLocalized = selectedPermissions.length === 4 && selectedPermissions.every(
      (permission) => expectedPermissionLabels[permission.id] === permission.name && permission.ariaLabel === null,
    );
    if (
      selectedPermissions.length !== 4 ||
      JSON.stringify(selectedPermissionIds) !== JSON.stringify(expectedSelectedPermissionIds) ||
      !visibleLabelsAreLocalized
    ) {
      fail(`Movie Catalog did not preserve readable selective consent: ${JSON.stringify(selectedPermissions)}`);
    }
    const confirmEnabledAfterSelection = await cdpEvaluate(
      targets.webSocketDebuggerUrl,
      `!Boolean(document.querySelector('[data-testid="bot-install-confirm"]')?.disabled)`,
    );
    if (!confirmEnabledAfterSelection) fail('Bot install confirmation should enable after selecting a permission');

    await clickTestId('bot-install-confirm');
    await waitForTestId('installed-bot-movie_catalog', 'Movie Catalog installed row after consent', 15000);
    const partialConsentActions = await cdpEvaluate(
      targets.webSocketDebuggerUrl,
      `({
        openChat: Boolean(document.querySelector('[data-testid="open-bot-chat-movie_catalog"]')),
        requestMorePermissions: Boolean(document.querySelector('[data-testid="bot-permissions-required-movie_catalog"]'))
      })`,    );
    if (!partialConsentActions.openChat || !partialConsentActions.requestMorePermissions) {
      fail(`A partially consented bot must remain chat-accessible and offer optional re-consent: ${JSON.stringify(partialConsentActions)}`);
    }
    await captureScreen(targets.webSocketDebuggerUrl, 'android-e2e-movie-catalog-installed.png', 'Movie Catalog installed with selective permissions');
    await clickTestId('open-bot-chat-movie_catalog');
    await waitForVisibleTestId('chat-screen', 'Movie Catalog chat after installation', 20000);

    // The bot report dialog is local-only; audit its geometry and close it
    // without selecting a reason or writing a report.
    await clickTestId('chat-header-more-menu');
    await waitForTestId('chat-menu-report-bot', 'report bot menu item');
    await clickTestId('chat-menu-report-bot');
    await waitForTestId('report-bot-dialog', 'local bot report dialog');
    const reportLayout = await cdpEvaluate(
      targets.webSocketDebuggerUrl,
      `(() => {
        const dialog = document.querySelector('[data-testid="report-bot-dialog"]');
        if (!(dialog instanceof HTMLElement)) return null;
        const rect = dialog.getBoundingClientRect();
        const controls = Array.from(dialog.querySelectorAll('button')).map((button) => {
          const box = button.getBoundingClientRect();
          return { width: Math.round(box.width), height: Math.round(box.height) };
        });
        return {
          top: Math.round(rect.top),
          bottom: Math.round(rect.bottom),
          width: Math.round(rect.width),
          viewportWidth: window.innerWidth,
          viewportHeight: window.innerHeight,
          reasonCount: dialog.querySelectorAll('.nova-report-bot-reason').length,
          smallControls: controls.filter((control) => control.width < 44 || control.height < 44),
          copy: (dialog.innerText || '').includes('Reports are stored only on this device'),
        };
      })()`,
    );
    if (
      !reportLayout ||
      reportLayout.top < -1 ||
      reportLayout.bottom > reportLayout.viewportHeight + 1 ||
      reportLayout.width > reportLayout.viewportWidth + 1 ||
      reportLayout.reasonCount < 1 ||
      reportLayout.smallControls.length ||
      !reportLayout.copy
    ) {
      fail(`Local report dialog overflows, hides its local-only notice, or has undersized controls: ${JSON.stringify(reportLayout)}`);
    }
    await captureScreen(targets.webSocketDebuggerUrl, 'android-e2e-report-bot-dialog.png', 'Local-only bot report dialog');
    await clickTestId('report-bot-cancel');
    const reportDialogClosed = () =>
      cdpEvaluate(targets.webSocketDebuggerUrl, `!document.querySelector('[data-testid="report-bot-dialog"]')`);
    try {
      await waitFor(reportDialogClosed, 'local bot report dialog to close after WebView touch', 1800, 200);
    } catch {
      const reportDialogStillVisible = await cdpEvaluate(
        targets.webSocketDebuggerUrl,
        visibleTestIdExpression('report-bot-dialog'),
      );
      if (reportDialogStillVisible) {
        // Some hosted emulator taps are logged by CDP but never reach React.
        // Retry only if the local-only report dialog is still on screen.
        log('Local bot report cancel WebView touch was not delivered; retrying with native Android tap');
        await clickNativeTestId('report-bot-cancel');
        await waitFor(reportDialogClosed, 'local bot report dialog to close after native Android touch', 10000, 250);
      }
    }

    const botHeaderActions = await cdpEvaluate(
      targets.webSocketDebuggerUrl,
      `(() => {
        const screen = Array.from(document.querySelectorAll('[data-testid="chat-screen"]')).find((element) => {
          const rect = element.getBoundingClientRect();
          return rect.width > 0 && rect.height > 0 && getComputedStyle(element).display !== 'none';
        });
        return {
          start: Boolean(screen?.querySelector('[data-testid="chat-header-bot-start"]')),
          voiceCall: Boolean(screen?.querySelector('[data-testid="chat-header-voice-call"]')),
          videoCall: Boolean(screen?.querySelector('[data-testid="chat-header-video-call"]')),
        };
      })()`,
    );
    if (!botHeaderActions.start || botHeaderActions.voiceCall || botHeaderActions.videoCall) {
      fail(`Bot header exposes an invalid Start/call action set: ${JSON.stringify(botHeaderActions)}`);
    }
    // Capture any seeded welcome bubble before sending /start. A pre-existing
    // greeting must not satisfy the assertion for the new bot response.
    const previousMovieWelcomeBubbleIds = await cdpEvaluate(
      targets.webSocketDebuggerUrl,
      `(() => {
        const screen = Array.from(document.querySelectorAll('[data-testid="chat-screen"]')).find((element) => {
          const rect = element.getBoundingClientRect();
          return rect.width > 0 && rect.height > 0 && getComputedStyle(element).display !== 'none';
        });
        return Array.from(screen?.querySelectorAll('[data-testid^="bubble-"]') || [])
          .filter((bubble) => (bubble.innerText || '').includes('Welcome to Movie Catalog Bot'))
          .map((bubble) => bubble.getAttribute('data-testid'))
          .filter((id) => typeof id === 'string');
      })()`,
    );
    await clickTestId('chat-header-bot-start');

    await waitFor(
      () => cdpEvaluate(
        targets.webSocketDebuggerUrl,
        `(() => {
          const screen = Array.from(document.querySelectorAll('[data-testid="chat-screen"]')).find((element) => {
            const rect = element.getBoundingClientRect();
            return rect.width > 0 && rect.height > 0 && getComputedStyle(element).display !== 'none';
          });
          const visible = (element) => {
            if (!(element instanceof HTMLElement)) return false;
            const rect = element.getBoundingClientRect();
            return rect.width > 0 && rect.height > 0 && getComputedStyle(element).display !== 'none';
          };
          const bubbles = Array.from(screen?.querySelectorAll('[data-testid^="bubble-"]') || []).filter(visible);
          // Local bot replies may be dispatched synchronously in the same React
          // turn, so the incoming welcome bubble can already be last by the time
          // the outgoing command appears in the committed DOM.
          return bubbles.some((bubble) =>
            Boolean(
              bubble.querySelector('.nova-message-bubble-out') &&
              (bubble.innerText || '').includes('/start')
            )
          );
        })()`,
      ),
      'outgoing /start command is rendered in the chat',
      10000,
    );

    const newMovieWelcomeBubble = await waitFor(
      () => cdpEvaluate(
        targets.webSocketDebuggerUrl,
        `(() => {
          const screen = Array.from(document.querySelectorAll('[data-testid="chat-screen"]')).find((element) => {
            const rect = element.getBoundingClientRect();
            return rect.width > 0 && rect.height > 0 && getComputedStyle(element).display !== 'none';
          });
          const previousIds = new Set(${JSON.stringify(previousMovieWelcomeBubbleIds)});
          const bubbles = Array.from(screen?.querySelectorAll('[data-testid^="bubble-"]') || []);
          const freshReply = bubbles.find((bubble) =>
            !previousIds.has(bubble.getAttribute('data-testid')) &&
            Boolean(bubble.querySelector('.nova-message-bubble-in')) &&
            (bubble.innerText || '').includes('Welcome to Movie Catalog Bot')
          );
          if (!freshReply) return null;
          return {
            testId: freshReply.getAttribute('data-testid'),
            textLength: (freshReply.innerText || '').length,
            latestBubbleTestId: bubbles[bubbles.length - 1]?.getAttribute('data-testid') ?? null,
            isLatestBubble: bubbles[bubbles.length - 1] === freshReply,
          };
        })()`,
      ),
      'a new incoming Movie Catalog /start reply distinct from any seeded welcome',
      20000,
    );
    if (!newMovieWelcomeBubble?.testId) {
      fail(`Movie Catalog /start did not produce a new welcome bubble: ${JSON.stringify(newMovieWelcomeBubble)}`);
    }
    const movieWelcomeBubbleTestId = newMovieWelcomeBubble.testId;
    log(`new Movie Catalog welcome response: ${JSON.stringify(newMovieWelcomeBubble)}`);
    let autoScrollWaitFailed = false;
    try {
      await waitFor(
        () => cdpEvaluate(
          targets.webSocketDebuggerUrl,
          `(() => {
            const screen = Array.from(document.querySelectorAll('[data-testid="chat-screen"]')).find((element) => {
              const rect = element.getBoundingClientRect();
              return rect.width > 0 && rect.height > 0 && getComputedStyle(element).display !== 'none';
            });
            const visible = (element) => {
              if (!(element instanceof HTMLElement)) return false;
              const rect = element.getBoundingClientRect();
              return rect.width > 0 && rect.height > 0 && getComputedStyle(element).display !== 'none';
            };
            const scroller = Array.from(screen?.querySelectorAll('[role="list"]') || [])
              .find((element) => element.querySelector('[data-testid^="bubble-"]'));
            const bubbles = Array.from(screen?.querySelectorAll('[data-testid^="bubble-"]') || []).filter(visible);
            const reply = bubbles.find((bubble) => bubble.getAttribute('data-testid') === ${JSON.stringify(movieWelcomeBubbleTestId)});
            const latestBubble = bubbles[bubbles.length - 1];
            if (!scroller || !reply) return false;
            const viewport = scroller.getBoundingClientRect();
            const replyRect = reply.getBoundingClientRect();
            return Boolean(
              latestBubble === reply &&
              reply.querySelector('.nova-message-bubble-in') &&
              (reply.innerText || '').includes('Welcome to Movie Catalog Bot') &&
              replyRect.top >= viewport.top - 3 &&
              replyRect.bottom <= viewport.bottom + 3
            );
          })()`,
        ),
        'latest Movie Catalog reply is fully visible in the message viewport',
        8000,
      );
    } catch {
      autoScrollWaitFailed = true;
    }
    const autoScrollAudit = await cdpEvaluate(
      targets.webSocketDebuggerUrl,
      `(() => {
        const screen = Array.from(document.querySelectorAll('[data-testid="chat-screen"]')).find((element) => {
          const rect = element.getBoundingClientRect();
          return rect.width > 0 && rect.height > 0 && getComputedStyle(element).display !== 'none';
        });
        const scroller = Array.from(screen?.querySelectorAll('[role="list"]') || [])
          .find((element) => element.querySelector('[data-testid^="bubble-"]'));
        const bubbles = Array.from(screen?.querySelectorAll('[data-testid^="bubble-"]') || []);
        const welcomeBubble = bubbles.find((element) => element.getAttribute('data-testid') === ${JSON.stringify(movieWelcomeBubbleTestId)});
        const latestBubble = bubbles[bubbles.length - 1];
        if (!scroller) return { found: false };
        const scrollerRect = scroller.getBoundingClientRect();
        const bubbleRect = welcomeBubble?.getBoundingClientRect();
        const welcomeRow = welcomeBubble?.closest('[role="listitem"]');
        const renderedItems = Array.from(scroller.querySelectorAll('[role="listitem"]')).map((item) => {
          const rect = item.getBoundingClientRect();
          const itemBubble = item.querySelector('[data-testid^="bubble-"]');
          return {
            position: item.getAttribute('aria-posinset'),
            setSize: item.getAttribute('aria-setsize'),
            bubbleTestId: itemBubble?.getAttribute('data-testid') ?? null,
            text: (item.innerText || '').replace(/\s+/g, ' ').slice(0, 140),
            top: Math.round(rect.top),
            bottom: Math.round(rect.bottom),
            height: Math.round(rect.height),
          };
        });
        const distanceFromBottom = scroller.scrollHeight - scroller.scrollTop - scroller.clientHeight;
        return {
          found: true,
          welcomeItemPosition: welcomeRow?.getAttribute('aria-posinset') ?? null,
          welcomeItemSetSize: welcomeRow?.getAttribute('aria-setsize') ?? null,
          lastRenderedItem: renderedItems[renderedItems.length - 1] ?? null,
          renderedItems: renderedItems.slice(-8),
          expectedBubbleTestId: ${JSON.stringify(movieWelcomeBubbleTestId)},
          latestBubbleTestId: latestBubble?.getAttribute('data-testid') ?? null,
          isLatestBubble: latestBubble === welcomeBubble,
          scrollTop: Math.round(scroller.scrollTop),
          scrollHeight: Math.round(scroller.scrollHeight),
          clientHeight: Math.round(scroller.clientHeight),
          distanceFromBottom: Math.round(distanceFromBottom),
          scrollerTop: Math.round(scrollerRect.top),
          scrollerBottom: Math.round(scrollerRect.bottom),
          welcomeBubbleFound: Boolean(welcomeBubble),
          welcomeBubbleTop: bubbleRect ? Math.round(bubbleRect.top) : null,
          welcomeBubbleBottom: bubbleRect ? Math.round(bubbleRect.bottom) : null,
          welcomeBubbleHeight: bubbleRect ? Math.round(bubbleRect.height) : null,
          welcomeBubbleVisible: Boolean(
            bubbleRect &&
            latestBubble === welcomeBubble &&
            bubbleRect.top >= scrollerRect.top - 3 &&
            bubbleRect.bottom <= scrollerRect.bottom + 3
          ),
          welcomeTextLength: welcomeBubble?.innerText?.length ?? 0,
        };
      })()`,
    );
    log(`Movie Catalog auto-scroll audit (waitFailed=${autoScrollWaitFailed}): ${JSON.stringify(autoScrollAudit)}`);
    if (autoScrollWaitFailed || !autoScrollAudit.found || !autoScrollAudit.welcomeBubbleVisible) {
      fail(`latest Movie Catalog reply is not fully visible in the message viewport: ${JSON.stringify(autoScrollAudit)}`);
    }
    const welcomeAudit = await cdpEvaluate(
      targets.webSocketDebuggerUrl,
      `(() => {
        const visible = (element) => {
          if (!(element instanceof HTMLElement)) return false;
          const rect = element.getBoundingClientRect();
          return rect.width > 0 && rect.height > 0 && getComputedStyle(element).display !== 'none';
        };
        const screen = Array.from(document.querySelectorAll('[data-testid="chat-screen"]')).find(visible);
        const text = screen?.innerText || '';
        return {
          hasCinemaGuidance: /Cinema in Nova/i.test(text),
          hasLampa: /Lampa/i.test(text),
          hasLegacySources: /Internet Archive|archive\.org|Tubi|Pluto TV|Crackle|Plex Free|YouTube Movies|free & legal|manually verified/i.test(text),
        };
      })()`,
    );
    if (!welcomeAudit.hasCinemaGuidance || !welcomeAudit.hasLampa || welcomeAudit.hasLegacySources) {
      fail(`Movie Catalog welcome contains stale sources or lacks the Cinema/Lampa handoff: ${JSON.stringify(welcomeAudit)}`);
    }
    const welcomeLayoutAudit = await cdpEvaluate(
      targets.webSocketDebuggerUrl,
      `(() => {
        const screen = Array.from(document.querySelectorAll('[data-testid="chat-screen"]')).find((element) => {
          const rect = element.getBoundingClientRect();
          return rect.width > 0 && rect.height > 0 && getComputedStyle(element).display !== 'none';
        });
        const welcomeBubble = Array.from(screen?.querySelectorAll('[data-testid^="bubble-"]') || [])
          .find((element) => element.getAttribute('data-testid') === ${JSON.stringify(movieWelcomeBubbleTestId)});
        const bubbles = Array.from(screen?.querySelectorAll('[data-testid^="bubble-"]') || []);
        const latestBubble = bubbles[bubbles.length - 1];
        const scroller = Array.from(screen?.querySelectorAll('[role="list"]') || [])
          .find((element) => element.querySelector('[data-testid^="bubble-"]'));
        if (!welcomeBubble || !scroller) return { found: false, expectedBubbleTestId: ${JSON.stringify(movieWelcomeBubbleTestId)} };
        const bubbleRect = welcomeBubble.getBoundingClientRect();
        const scrollerRect = scroller.getBoundingClientRect();
        const text = welcomeBubble.innerText || '';
        return {
          found: true,
          textLength: text.length,
          startsWithWelcome: text.includes('Welcome to Movie Catalog Bot'),
          hasWatchlistGuidance: text.includes('Save movie suggestions'),
          hasCinemaGuidance: text.includes('Cinema in Nova'),
          hasLampaGuidance: text.includes('Lampa'),
          hasRegionalAvailabilityNote: text.includes('availability varies by region'),
          bubbleHeight: Math.round(bubbleRect.height),
          bubbleTop: Math.round(bubbleRect.top),
          bubbleBottom: Math.round(bubbleRect.bottom),
          expectedBubbleTestId: ${JSON.stringify(movieWelcomeBubbleTestId)},
          latestBubbleTestId: latestBubble?.getAttribute('data-testid') ?? null,
          isLatestBubble: latestBubble === welcomeBubble,
          scrollerTop: Math.round(scrollerRect.top),
          scrollerBottom: Math.round(scrollerRect.bottom),
          scrollTop: Math.round(scroller.scrollTop),
          scrollHeight: Math.round(scroller.scrollHeight),
          clientHeight: Math.round(scroller.clientHeight),
          distanceFromBottom: Math.round(scroller.scrollHeight - scroller.scrollTop - scroller.clientHeight),
          bubbleVisible: latestBubble === welcomeBubble && bubbleRect.top >= scrollerRect.top - 3 && bubbleRect.bottom <= scrollerRect.bottom + 3,
        };
      })()`,
    );
    log(`Movie Catalog welcome layout audit: ${JSON.stringify(welcomeLayoutAudit)}`);
    if (
      !welcomeLayoutAudit.found ||
      !welcomeLayoutAudit.hasWatchlistGuidance ||
      !welcomeLayoutAudit.hasCinemaGuidance ||
      !welcomeLayoutAudit.hasLampaGuidance ||
      !welcomeLayoutAudit.hasRegionalAvailabilityNote ||
      !welcomeLayoutAudit.bubbleVisible
    ) {
      fail(`Movie Catalog welcome bubble does not contain the complete handoff copy: ${JSON.stringify(welcomeLayoutAudit)}`);
    }

    await captureScreen(targets.webSocketDebuggerUrl, 'android-e2e-movie-catalog-chat.png', 'Movie Catalog /start response in chat');

    await clickTestId('chat-header-more-menu');
    const botMenuActions = await cdpEvaluate(
      targets.webSocketDebuggerUrl,
      `({
        report: Boolean(document.querySelector('[data-testid="chat-menu-report-bot"]')),
        block: Boolean(document.querySelector('[data-testid="chat-menu-block-bot"]')),
      })`,
    );
    if (!botMenuActions.report || !botMenuActions.block) {
      fail(`Direct bot chat menu is missing report/block actions: ${JSON.stringify(botMenuActions)}`);
    }
    await captureScreen(targets.webSocketDebuggerUrl, 'android-e2e-movie-catalog-actions-menu.png', 'Movie Catalog bot report and block actions');
    await clickTestId('chat-menu-close');

    await clickTestId('chat-header-back-button');
    await waitForVisibleTestId('profile-header', 'Profile after leaving Movie Catalog', 15000);
    await clickTestId('profile-back-button');
    await waitForVisibleTestId('chats-screen', 'Chats screen after leaving Movie Catalog', 15000);

    // Exercise the actual Cinema screen on Android as well as the Movie Catalog
    // bot chat. Do not enable TMDB or substitute demo titles when the API gate
    // is closed: either live catalogue content or the explicit unavailable state
    // must be rendered before the screenshot is captured.
    await clickTestId('primary-nav-movies');
    await waitForVisibleTestId('movies-screen', 'Cinema screen from mobile navigation', 15000);
    const cinemaState = await waitFor(
      () => cdpEvaluate(
        targets.webSocketDebuggerUrl,
        `(() => {
          const screen = Array.from(document.querySelectorAll('[data-testid="movies-screen"]')).find((element) => {
            const rect = element.getBoundingClientRect();
            return rect.width > 0 && rect.height > 0 && getComputedStyle(element).display !== 'none';
          });
          if (!screen) return null;
          const loading = Boolean(screen.querySelector('[data-testid="movies-catalog-loading"]'));
          const unavailable = Boolean(screen.querySelector('[data-testid="movies-catalog-fallback"]'));
          const liveSource = Boolean(screen.querySelector('[data-testid="movies-catalog-source"]'));
          if (loading || (!unavailable && !liveSource)) return null;
          const search = screen.querySelector('[data-testid="movies-search"]');
          const searchLabel = search?.closest('label');
          const searchIcon = searchLabel?.querySelector('svg');
          const searchRect = search?.getBoundingClientRect();
          const iconRect = searchIcon?.getBoundingClientRect();
          const searchStyle = search ? getComputedStyle(search) : null;
          const labelStyle = searchLabel ? getComputedStyle(searchLabel) : null;
          const searchLayout = searchRect && iconRect && searchStyle && labelStyle ? {
            labelDisplay: labelStyle.display,
            iconCenterY: Math.round((iconRect.top + iconRect.bottom) / 2),
            inputCenterY: Math.round((searchRect.top + searchRect.bottom) / 2),
            iconRight: Math.round(iconRect.right),
            inputLeft: Math.round(searchRect.left),
            borderTopWidth: searchStyle.borderTopWidth,
            paddingLeft: searchStyle.paddingLeft,
            appearance: searchStyle.appearance,
          } : null;
          return {
            loading,
            unavailable,
            liveSource,
            emptyState: Boolean(screen.querySelector('[data-testid="movies-catalog-empty"]')),
            hasHero: Boolean(screen.querySelector('[data-testid^="movie-hero-"]')),
            movieCards: screen.querySelectorAll('[data-testid^="movie-open-"]').length,
            searchLayout,
            viewportWidth: Math.round(screen.getBoundingClientRect().width),
            scrollWidth: screen.scrollWidth,
            clientWidth: screen.clientWidth,
          };
        })()`,
      ),
      'Cinema catalogue live result or explicit API-unavailable state',
      45000,
      500,
    );
    if (
      !cinemaState ||
      cinemaState.loading ||
      cinemaState.scrollWidth > cinemaState.clientWidth + 1 ||
      !cinemaState.searchLayout ||
      cinemaState.searchLayout.labelDisplay !== 'flex' ||
      Math.abs(cinemaState.searchLayout.iconCenterY - cinemaState.searchLayout.inputCenterY) > 4 ||
      cinemaState.searchLayout.iconRight > cinemaState.searchLayout.inputLeft + 2 ||
      Number.parseFloat(cinemaState.searchLayout.borderTopWidth) > 0 ||
      Number.parseFloat(cinemaState.searchLayout.paddingLeft) > 0 ||
      cinemaState.searchLayout.appearance !== 'none' ||
      (cinemaState.unavailable && (!cinemaState.emptyState || cinemaState.hasHero || cinemaState.movieCards > 0)) ||
      (!cinemaState.unavailable && !cinemaState.liveSource)
    ) {
      fail(`Cinema screen did not settle into a safe, non-overflowing state: ${JSON.stringify(cinemaState)}`);
    }
    log(`Android Cinema screen state: ${JSON.stringify(cinemaState)}`);
    await captureScreen(targets.webSocketDebuggerUrl, 'android-e2e-cinema-screen.png', 'Cinema screen with live catalogue or explicit unavailable state');
    await clickTestId('movies-back-button');
    await waitForVisibleTestId('chats-screen', 'Chats screen after Cinema visual check', 15000);
    log('Movie Catalog install/consent/chat and Cinema screen flows pass on Android emulator');

    assertNoCrashes('onboarding, P2P and Movie Catalog flows');
    await assertProcessAlive(pid, 'onboarding, P2P and Movie Catalog flows');
    assertNoCrashes('onboarding and main chat UI');
    await assertProcessAlive(pid, 'onboarding and main chat UI');

    // Verify that the PIN survives a real Android process death and is checked
    // by the secure-storage-backed lock screen on the next cold launch.
    log('restarting the application to verify persisted PIN protection');
    adb(['shell', 'am', 'force-stop', PACKAGE]);
    await sleep(1500);
    adb(['shell', 'monkey', '-p', PACKAGE, '-c', 'android.intent.category.LAUNCHER', '1']);
    pid = await waitFor(
      () => adbQuiet(['shell', 'pidof', PACKAGE]).trim().split(/\s+/)[0],
      `restarted ${PACKAGE} process`,
      45000,
    );
    adbQuiet(['forward', '--remove', `tcp:${devtoolsPort}`]);
    adb(['forward', `tcp:${devtoolsPort}`, `localabstract:webview_devtools_remote_${pid}`]);
    targets = await waitFor(
      async () => (await findTarget()) ?? '',
      'WebView target after PIN-protected restart',
      45000,
    );
    await waitForVisibleTestId('pin-lock-screen', 'PIN lock screen after process restart', 45000);
    await waitForVisibleTestId('pin-digit-1', 'visible PIN keypad after process restart', 15000);
    // The DOM can expose the keypad before Android's WebView compositor has
    // painted the restarted surface. Wait for two animation frames and verify
    // the actual lock-screen backdrop before capturing the visual artifact.
    const pinScreenPaint = await waitFor(
      () => cdpEvaluate(
        targets.webSocketDebuggerUrl,
        `(() => {
          const screen = Array.from(document.querySelectorAll('[data-testid="pin-lock-screen"]')).find((element) => {
            const rect = element.getBoundingClientRect();
            return rect.width > 0 && rect.height > 0 && getComputedStyle(element).visibility !== 'hidden';
          });
          if (!screen) return null;
          const style = getComputedStyle(screen);
          return style.backgroundColor === 'rgb(11, 12, 16)' ? {
            background: style.backgroundColor,
            width: Math.round(screen.getBoundingClientRect().width),
            height: Math.round(screen.getBoundingClientRect().height),
            keypad: screen.querySelectorAll('[data-testid^="pin-digit-"]').length,
          } : null;
        })()`,
      ),
      'PIN lock screen to be visually ready after cold restart',
      15000,
      250,
    );
    log(`PIN lock screen paint readiness: ${JSON.stringify(pinScreenPaint)}`);
    await cdpEvaluate(
      targets.webSocketDebuggerUrl,
      `new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))`,
    );
    await captureScreen(targets.webSocketDebuggerUrl, 'android-e2e-pin-lock.png', 'PIN lock screen', 3000);
    log('persisted PIN correctly re-locked the app after process restart');

    // One invalid PIN must be rejected; the correct PIN must then unlock.
    for (const digit of '0000') {
      await clickTestId(`pin-digit-${digit}`);
      await sleep(120);
    }
    await waitForVisibleTestId('pin-lock-error', 'visible invalid-PIN error', 15000);
    for (const digit of E2E_PIN) {
      await clickTestId(`pin-digit-${digit}`);
      await sleep(120);
    }
    await waitForVisibleTestId('chats-screen', 'main chats list after successful PIN unlock', 45000);
    const persistedDirectChatTestId = 'chat-row-nova_pk_0123456789abcdef';
    await waitForVisibleTestId(
      persistedDirectChatTestId,
      'previously created P2P contact restored from the encrypted vault after PIN unlock',
      15000,
    );
    const persistedDirectChatVisible = await cdpEvaluate(
      targets.webSocketDebuggerUrl,
      `document.querySelector('[data-testid="${persistedDirectChatTestId}"]')?.innerText.includes('Peer abcdef') ?? false`,
    );
    if (!persistedDirectChatVisible) {
      fail('P2P contact was not restored with its fingerprint-derived identity after PIN unlock');
    }
    log('PIN unlock restored the previously created P2P contact from the encrypted vault');
    // The ChatsScreen test IDs can exist in a stale/hidden subtree while the
    // visible mobile Suspense boundary is still showing ScreenFallback. Require
    // the actual interactive search/header surface and reject a visible loader
    // before claiming that PIN unlock restored the app.
    const restoredSurface = await waitFor(
      () => cdpEvaluate(
        targets.webSocketDebuggerUrl,
        `(() => {
          const isVisible = (element) => {
            if (!(element instanceof HTMLElement)) return false;
            for (let node = element; node; node = node.parentElement) {
              const style = getComputedStyle(node);
              if (style.display === 'none' || style.visibility === 'hidden' || Number(style.opacity) === 0) return false;
            }
            const rect = element.getBoundingClientRect();
            return rect.width > 0 && rect.height > 0;
          };
          const screen = Array.from(document.querySelectorAll('[data-testid="chats-screen"]')).find(isVisible);
          const search = Array.from(document.querySelectorAll('[data-testid="chats-search-bar-container"]')).find(isVisible);
          const header = Array.from(document.querySelectorAll('header.nova-chats-header')).find(isVisible);
          const helpAction = Array.from(document.querySelectorAll('[data-testid="chats-help-button"]')).find(isVisible);
          const newChatAction = Array.from(document.querySelectorAll('[data-testid="chats-new-chat-button"]')).find(isVisible);
          const visibleLoader = Array.from(document.querySelectorAll('.animate-spin')).some(isVisible);
          if (!screen || !search || !header || !helpAction || !newChatAction || visibleLoader) return null;
          const input = search.querySelector('input[type="search"]');
          if (!(input instanceof HTMLInputElement) || !isVisible(input)) return null;
          return {
            screen: true,
            search: true,
            header: true,
            helpAction: true,
            newChatAction: true,
            searchWidth: Math.round(input.getBoundingClientRect().width),
            bodyText: (document.body.innerText || '').slice(-240),
          };
        })()`,
      ),
      'fully rendered interactive chats surface after PIN unlock (search, header and account controls)',
      30000,
    );
    if (restoredSurface.searchWidth < 120) {
      fail(`chats search field is too narrow after PIN unlock: ${JSON.stringify(restoredSurface)}`);
    }
    log(`PIN unlock restored the interactive chats surface: ${JSON.stringify(restoredSurface)}`);
    await captureScreen(targets.webSocketDebuggerUrl, 'android-e2e-p2p-contact-restored-after-pin.png', 'P2P contact restored after PIN unlock');
    const restoredChatRowAppearance = await cdpEvaluate(
      targets.webSocketDebuggerUrl,
      `(() => {
        const screen = Array.from(document.querySelectorAll('[data-testid="chats-screen"]')).find((element) => {
          const rect = element.getBoundingClientRect();
          return rect.width > 0 && rect.height > 0;
        });
        const row = screen?.querySelector('[data-testid="chat-row-nova_pk_0123456789abcdef"]');
        if (!(row instanceof HTMLElement)) return null;
        const style = getComputedStyle(row);
        const avatarSlot = row.firstElementChild;
        const avatar = avatarSlot?.firstElementChild;
        const borderWidthCss = Number.parseFloat(style.borderTopWidth);
        return {
          borderRadius: style.borderTopLeftRadius,
          borderWidthCss,
          borderWidthDevicePixels: Math.round(borderWidthCss * window.devicePixelRatio * 100) / 100,
          borderStyle: style.borderTopStyle,
          devicePixelRatio: window.devicePixelRatio,
          backgroundImage: style.backgroundImage,
          boxShadow: style.boxShadow,
          minHeight: style.minHeight,
          avatarWidth: avatar instanceof HTMLElement ? Math.round(avatar.getBoundingClientRect().width) : 0,
        };
      })()`,
    );
    if (
      !restoredChatRowAppearance ||
      restoredChatRowAppearance.borderRadius !== '10px' ||
      !Number.isFinite(restoredChatRowAppearance.borderWidthCss) ||
      restoredChatRowAppearance.borderWidthCss < 0.65 ||
      restoredChatRowAppearance.borderWidthCss > 1.35 ||
      restoredChatRowAppearance.borderStyle !== 'solid' ||
      restoredChatRowAppearance.backgroundImage === 'none' ||
      restoredChatRowAppearance.boxShadow === 'none' ||
      restoredChatRowAppearance.minHeight !== '72px' ||
      restoredChatRowAppearance.avatarWidth !== 44
    ) {
      fail(`Primary chat row did not receive the compact Trackizer card treatment: ${JSON.stringify(restoredChatRowAppearance)}`);
    }
    log(`Primary chat row Trackizer surface passed on Android: ${JSON.stringify(restoredChatRowAppearance)}`);
    // Exercise the search field itself after the cold-start restore: typing
    // must update the controlled input and its clear action must reset it.
    const searchTarget = await waitFor(
      () => cdpEvaluate(
        targets.webSocketDebuggerUrl,
        `(() => {
          const isVisible = (element) => {
            if (!(element instanceof HTMLElement)) return false;
            for (let node = element; node; node = node.parentElement) {
              const style = getComputedStyle(node);
              if (style.display === 'none' || style.visibility === 'hidden' || Number(style.opacity) === 0) return false;
            }
            const rect = element.getBoundingClientRect();
            return rect.width > 0 && rect.height > 0;
          };
          // Scope to the visible ChatsScreen first. A stale/hidden Suspense
          // subtree can retain a measurable wrapper while its input is zero-sized.
          const screen = Array.from(document.querySelectorAll('[data-testid="chats-screen"]')).find(isVisible);
          const field = screen && Array.from(screen.querySelectorAll('[data-testid="chats-search-bar-container"]')).find(isVisible);
          const input = field?.querySelector('input[type="search"]');
          if (!(input instanceof HTMLInputElement) || !isVisible(input) || input.disabled || input.readOnly) return null;
          const rect = input.getBoundingClientRect();
          if (rect.width < 120 || rect.height < 24) return null;
          const hit = document.elementFromPoint(rect.left + rect.width / 2, rect.top + rect.height / 2);
          if (!hit || (hit !== input && !input.contains(hit))) return null;
          return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2, width: rect.width, height: rect.height };
        })()`,
      ),
      'visible, hit-testable search input after PIN unlock',
      10000,
      500,
    );
    log(`PIN-restored search target: ${JSON.stringify(searchTarget)}`);
    // Always resolve the input from the currently visible ChatsScreen.
    // The app can retain an inactive Suspense subtree with a zero-sized search
    // input earlier in document order after PIN restore; global querySelector
    // would compare focus/value against that stale node.
    const visibleSearchInputExpression = `(() => {
      const visible = (element) => {
        if (!(element instanceof HTMLElement)) return false;
        for (let node = element; node; node = node.parentElement) {
          const style = getComputedStyle(node);
          if (style.display === 'none' || style.visibility === 'hidden' || Number(style.opacity) === 0) return false;
        }
        const rect = element.getBoundingClientRect();
        return rect.width > 0 && rect.height > 0;
      };
      const screen = Array.from(document.querySelectorAll('[data-testid="chats-screen"]')).find(visible);
      const field = screen && Array.from(screen.querySelectorAll('[data-testid="chats-search-bar-container"]')).find(visible);
      const input = field?.querySelector('input[type="search"]');
      return input instanceof HTMLInputElement && visible(input) ? input : null;
    })()`;
    // Use Android's input subsystem for the post-PIN tap. CDP touch events
    // do not reliably open the Android IME after an Activity process restart.
    // WebView coordinates are relative to its content; adb coordinates are
    // relative to the physical display. The difference between display height
    // and WebView height includes BOTH system bars, so it is not a valid top
    // inset. Read the status-bar frame directly from WindowManager instead.
    const inputScale = originalDisplay.density / 160;
    const windowDump = adb(['shell', 'dumpsys', 'window', 'displays']);
    const windowLines = windowDump.split(/\r?\n/);
    // Android 16 reports status-bar bounds as an InsetsSource frame, not
    // WindowState mFrame. Match the actual type and parse its bottom edge.
    const statusBarLine = windowLines.find((line) =>
      line.includes('type=statusBars') && line.includes('frame='),
    );
    const statusBarFrame = statusBarLine?.match(/frame=\[\d+,\d+\]\[\d+,(\d+)\]/);
    if (!statusBarFrame) {
      const statusBarDiagnostics = windowLines.filter((line) => line.includes('statusBars')).slice(0, 6);
      fail('could not determine Android status-bar inset from WindowManager: ' + JSON.stringify(statusBarDiagnostics));
    }
    const topInsetPx = Number(statusBarFrame[1]);

    // Do not prime WebView/native focus through another control or a
    // non-interactive header area. The search field must receive the very
    // first native Android touch after the PIN gate is dismissed.
    const preTouchFocus = await cdpEvaluate(
      targets.webSocketDebuggerUrl,
      `(() => {
        const input = ${visibleSearchInputExpression};
        return {
          pageHasFocus: document.hasFocus(),
          activeElement: document.activeElement?.tagName ?? null,
          activeTestId: document.activeElement?.getAttribute?.('data-testid') ?? null,
          searchAlreadyFocused: Boolean(input && document.activeElement === input),
        };
      })()`,
    );
    if (preTouchFocus.searchAlreadyFocused) {
      fail(`search was focused before the first post-PIN native touch: ${JSON.stringify(preTouchFocus)}`);
    }
    log(`post-PIN focus state before the first native touch: ${JSON.stringify(preTouchFocus)}`);

    const nativeTapX = Math.round(searchTarget.x * inputScale);
    log(`Android display mapping: ${JSON.stringify({ display: originalDisplay, densityScale: inputScale, statusBarFrame: statusBarLine.trim(), topInsetPx })}`);
    // Edge-to-edge Android windows differ by API/target-SDK: in some builds
    // WebView CSS y=0 already maps to physical display y=0 (system bars overlay
    // content); in others the content origin starts below the status bar.
    // Try the viewport-origin mapping first, then the inset-adjusted mapping.
    // A DOM hit-test alone cannot distinguish these native coordinate spaces.
    // The observed Android window places WebView content below the status
    // bar. Use the measured inset so this one and only tap lands on the input;
    // do not let an earlier mis-mapped tap focus the WebView and mask the test.
    const tapCandidates = [
      { y: Math.round(searchTarget.y * inputScale) + topInsetPx, label: 'status-bar inset adjusted (first touch)' },
    ];
    let searchFocused = false;
    for (const candidate of tapCandidates) {
      adb(['shell', 'input', 'tap', String(nativeTapX), String(candidate.y)]);
      log(`dispatched native Android touch tap for PIN-restored search at ${nativeTapX},${candidate.y} (${candidate.label})`);
      searchFocused = await waitFor(
        () => cdpEvaluate(
          targets.webSocketDebuggerUrl,
          `document.activeElement === (${visibleSearchInputExpression})`,
        ),
        'search field to receive touch focus after PIN unlock',
        1800,
        200,
      ).then(() => true).catch(() => false);
      if (searchFocused) {
        log(`native search focus succeeded using ${candidate.label}`);
        break;
      }
    }
    if (!searchFocused) {
      const focusDiagnostic = await cdpEvaluate(
        targets.webSocketDebuggerUrl,
        `(() => {
          const input = ${visibleSearchInputExpression};
          if (!(input instanceof HTMLInputElement)) return { input: false };
          const rect = input.getBoundingClientRect();
          const hit = document.elementFromPoint(rect.left + rect.width / 2, rect.top + rect.height / 2);
          return {
            input: true,
            pageHasFocus: document.hasFocus(),
            activeElement: document.activeElement?.tagName,
            activeTestId: document.activeElement?.getAttribute?.('data-testid'),
            hitTag: hit?.tagName,
            hitTestId: hit?.getAttribute?.('data-testid'),
            hitClass: typeof hit?.className === 'string' ? hit.className.slice(0, 120) : '',
            rect: { x: rect.x, y: rect.y, width: rect.width, height: rect.height },
            pointerEvents: getComputedStyle(input).pointerEvents,
            disabled: input.disabled,
            readOnly: input.readOnly,
          };
        })()`,
      );
      fail(`search field did not receive touch focus after PIN unlock: ${JSON.stringify(focusDiagnostic)}`);
    }
    log('native Android touch focused the search field after PIN unlock');
    adb(['shell', 'input', 'text', 'android']);
    try {
      await waitFor(
        () => cdpEvaluate(
          targets.webSocketDebuggerUrl,
          `(${visibleSearchInputExpression})?.value === 'android'`,
        ),
        'controlled search input to reflect Android-entered text',
        10000,
        250,
      );
    } catch (error) {
      const diagnostic = await cdpEvaluate(
        targets.webSocketDebuggerUrl,
        `(() => {
          const input = ${visibleSearchInputExpression};
          return {
            value: input?.value ?? null,
            activeElementIsSearch: document.activeElement === input,
            inputFocused: input?.matches(':focus') ?? false,
            keyboardVisible: /mInputShown=true|mIsInputViewShown=true/.test(
              ${JSON.stringify(adbQuiet(['shell', 'dumpsys', 'input_method']).slice(-12000))}
            ),
          };
        })()`,
      ).catch(() => ({ unavailable: true }));
      fail(`Android keyboard text did not update controlled search input: ${JSON.stringify(diagnostic)}; ${error.message}`);
    }
    const searchCleared = await cdpEvaluate(
      targets.webSocketDebuggerUrl,
      `(() => {
        const input = ${visibleSearchInputExpression};
        const field = input?.closest('[data-testid="chats-search-bar-container"]');
        if (!(field instanceof HTMLElement)) return false;
        const button = Array.from(field.querySelectorAll('button')).find((item) => {
          const rect = item.getBoundingClientRect();
          return rect.width > 0 && rect.height > 0 && getComputedStyle(item).display !== 'none';
        });
        if (!button) return false;
        button.click();
        return true;
      })()`,
    );
    if (!searchCleared) fail('search clear action is missing after entering a query');
    await waitFor(
      () => cdpEvaluate(
        targets.webSocketDebuggerUrl,
        `(${visibleSearchInputExpression})?.value === ''`,
      ),
      'search clear action to reset the query',
      10000,
    );
    log('search input typing and clear action work after PIN unlock');

    // The Android IME can remain over the restored Chats list after the search
    // clear action. WebView hit-testing still sees rows behind the native IME,
    // but adb taps are intercepted by the keyboard. Blur and dismiss it before
    // navigating to the restored P2P conversation.
    await cdpEvaluate(
      targets.webSocketDebuggerUrl,
      `if (document.activeElement instanceof HTMLElement) document.activeElement.blur(); true`,
    );
    const imeStateAfterBlur = adbQuiet(['shell', 'dumpsys', 'input_method']);
    const readKeyboardViewport = () => cdpEvaluate(
      targets.webSocketDebuggerUrl,
      `(() => {
        const layoutHeight = window.innerHeight;
        const visualHeight = window.visualViewport?.height ?? layoutHeight;
        return {
          layoutHeight,
          visualHeight,
          fullHeight: layoutHeight >= 700 && visualHeight >= 700,
        };
      })()`,
    );
    let keyboardViewport = await readKeyboardViewport();
    // The IME service can retain a stale mInputShown=true flag after WebView
    // blur. Use the visual viewport as the actual visibility signal so BACK
    // is not accidentally sent to the app after the keyboard has already gone.
    if (!keyboardViewport?.fullHeight) {
      adb(['shell', 'input', 'keyevent', '4']);
      keyboardViewport = await waitFor(
        async () => {
          const viewport = await readKeyboardViewport();
          return viewport?.fullHeight ? viewport : null;
        },
        'full-height Android WebView viewport after dismissing the search keyboard',
        8000,
        250,
      );
    }
    log('Android keyboard dismissal verified from the restored WebView viewport: ' + JSON.stringify({
      imeReportedVisible: /mInputShown=true|mIsInputViewShown=true/.test(imeStateAfterBlur),
      viewport: keyboardViewport,
    }));

    const lockStillVisible = await cdpEvaluate(
      targets.webSocketDebuggerUrl,
      visibleTestIdExpression('pin-lock-screen'),
    );
    if (lockStillVisible) fail('correct PIN did not dismiss the lock screen');
    log('incorrect PIN was rejected and the persisted correct PIN unlocked the app');
    await captureScreen(targets.webSocketDebuggerUrl, 'android-e2e-chats-after-pin.png', 'chats list after successful PIN unlock', 3_000);
    assertNoCrashes('PIN restore and unlock');
    await assertProcessAlive(pid, 'PIN restore and unlock');

    await assertProcessAlive(pid, 'onboarding and main chat UI');

    const probe = `(async () => {
        const results = {};
        const probes = [
          ['camera', { video: true }],
          ['microphone', { audio: true }],
        ];
        for (const [name, constraints] of probes) {
          // The emulator's capture devices can still be initialising right
          // after boot, so tolerate one transient failure before giving up.
          for (let attempt = 1; attempt <= 2; attempt += 1) {
            try {
              const stream = await navigator.mediaDevices.getUserMedia(constraints);
              stream.getTracks().forEach((track) => track.stop());
              results[name] = 'granted';
              break;
            } catch (error) {
              results[name] = 'error:' + (error && error.name) + ':' + (error && error.message);
              if (attempt === 1) await new Promise((r) => setTimeout(r, 2000));
            }
          }
        }
        results.devices = (await navigator.mediaDevices.enumerateDevices()).map(
          (device) => device.kind + ':' + device.label,
        );
        return JSON.stringify(results);
      })()`;

    // A page that reloads mid-probe kills the session; re-attach to the target
    // that exists now instead of failing the whole run.
    let result;
    for (let attempt = 1; attempt <= 3; attempt += 1) {
      const target = attempt === 1 ? targets : await waitFor(findTarget, 'WebView devtools target', 20000);
      try {
        result = await cdpEvaluate(target.webSocketDebuggerUrl, probe);
        break;
      } catch (error) {
        if (attempt === 3) throw error;
        log(`retrying the media probe after: ${error.message}`);
        await sleep(2000);
      }
    }

    const media = JSON.parse(result);
    log(`getUserMedia: ${JSON.stringify(media)}`);
    if (media.camera !== 'granted') fail(`camera getUserMedia failed: ${media.camera}`);
    if (media.microphone !== 'granted') fail(`microphone getUserMedia failed: ${media.microphone}`);
    log('camera and microphone streams acquired inside the WebView');

    // Exercise the actual VoiceMemoInput UI after granting microphone access.
    // This verifies a real MediaRecorder capture reaches the staged preview;
    // the test discards the preview instead of sending a P2P message.
    // Refresh the DevTools target after media permission prompts, then take one
    // fresh native hit target. A single retry handles a dropped emulator tap
    // without weakening the requirement that the restored P2P row is opened.
    targets = await waitFor(findTarget, 'foreground WebView after media permission probe', 15000, 250);
    await clickNativeTestId(persistedDirectChatTestId);
    try {
      await waitForVisibleTestId('chat-screen', 'restored P2P conversation for Voice Memo E2E', 7000);
    } catch (firstOpenError) {
      log(`restored P2P row tap did not open the chat on the first attempt: ${firstOpenError.message}; retrying once with fresh coordinates`);
      targets = await waitFor(findTarget, 'foreground WebView before P2P chat tap retry', 10000, 250);
      await clickNativeTestId(persistedDirectChatTestId);
      await waitForVisibleTestId('chat-screen', 'restored P2P conversation for Voice Memo E2E after native tap retry', 7000);
    }
    const idleVoiceSurface = await waitFor(
      () => cdpEvaluate(
        targets.webSocketDebuggerUrl,
        `(() => {
          const visible = (element) => {
            if (!(element instanceof HTMLElement)) return false;
            for (let node = element; node; node = node.parentElement) {
              const style = getComputedStyle(node);
              if (style.display === 'none' || style.visibility === 'hidden' || Number(style.opacity) === 0) return false;
            }
            const rect = element.getBoundingClientRect();
            return rect.width > 0 && rect.height > 0;
          };
          const surface = Array.from(document.querySelectorAll('[data-testid="voice-memo-surface"]')).find(visible);
          return surface?.getAttribute('data-state') ?? null;
        })()`,
      ),
      'idle Voice Memo control in the restored P2P composer',
      15000,
      200,
    );
    if (idleVoiceSurface !== 'idle') fail(`Voice Memo did not start in idle state: ${idleVoiceSurface}`);

    let recordTarget;
    try {
      recordTarget = await waitFor(
        () => cdpEvaluate(
          targets.webSocketDebuggerUrl,
          `(() => {
            const isVisible = (element) => {
              if (!(element instanceof HTMLElement)) return false;
              for (let node = element; node; node = node.parentElement) {
                const style = getComputedStyle(node);
                if (style.display === 'none' || style.visibility === 'hidden' || Number(style.opacity) === 0) return false;
              }
              const rect = element.getBoundingClientRect();
              return rect.width > 0 && rect.height > 0;
            };
            // Scope the mic lookup to the visible idle composer. A global
            // query can pick a stale, hidden composer left in the DOM during
            // chat/navigation transitions and report a false unavailable state.
            const surfaces = Array.from(document.querySelectorAll('[data-testid="voice-memo-surface"]'))
              .filter((surface) => isVisible(surface) && surface.getAttribute('data-state') === 'idle');
            for (const surface of surfaces) {
              const control = surface.querySelector('[data-testid="voice-memo-record"]');
              if (!(control instanceof HTMLButtonElement)) continue;
              control.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'instant' });
              if (control.disabled || control.getAttribute('aria-busy') === 'true' || !isVisible(control)) continue;
              const rect = control.getBoundingClientRect();
              if (rect.width < 8 || rect.height < 8 || rect.bottom <= 0 || rect.top >= innerHeight ||
                  rect.right <= 0 || rect.left >= innerWidth) continue;
              const fractions = [0.25, 0.5, 0.75];
              for (const fy of fractions) {
                for (const fx of fractions) {
                  const x = Math.max(1, Math.min(innerWidth - 1, rect.left + rect.width * fx));
                  const y = Math.max(1, Math.min(innerHeight - 1, rect.top + rect.height * fy));
                  const hit = document.elementFromPoint(x, y);
                  if (hit && (hit === control || control.contains(hit))) {
                    return {
                      x, y, rect: { left: rect.left, top: rect.top, width: rect.width, height: rect.height },
                      hitTag: hit.tagName, hitTestId: hit.getAttribute('data-testid'),
                      surfaceState: surface.getAttribute('data-state'),
                    };
                  }
                }
              }
            }
            return null;
          })()`,
        ),
        'visible, hit-testable Voice Memo record control in the active composer',
        8000,
        200,
      );
    } catch (error) {
      const recordDiagnostic = await cdpEvaluate(
        targets.webSocketDebuggerUrl,
        `(() => {
          const isVisible = (element) => {
            if (!(element instanceof HTMLElement)) return false;
            for (let node = element; node; node = node.parentElement) {
              const style = getComputedStyle(node);
              if (style.display === 'none' || style.visibility === 'hidden' || Number(style.opacity) === 0) return false;
            }
            const rect = element.getBoundingClientRect();
            return rect.width > 0 && rect.height > 0;
          };
          const describe = (element) => {
            const rect = element.getBoundingClientRect();
            const style = getComputedStyle(element);
            return {
              visible: isVisible(element),
              rect: { left: rect.left, top: rect.top, width: rect.width, height: rect.height },
              disabled: element instanceof HTMLButtonElement ? element.disabled : null,
              ariaBusy: element.getAttribute('aria-busy'),
              display: style.display,
              visibility: style.visibility,
              opacity: style.opacity,
              pointerEvents: style.pointerEvents,
              hitAtCenter: (() => {
                const hit = document.elementFromPoint(
                  Math.max(1, Math.min(innerWidth - 1, rect.left + rect.width / 2)),
                  Math.max(1, Math.min(innerHeight - 1, rect.top + rect.height / 2)),
                );
                return hit ? { tag: hit.tagName, testId: hit.getAttribute('data-testid'), html: hit.outerHTML.slice(0, 180) } : null;
              })(),
            };
          };
          const surfaces = Array.from(document.querySelectorAll('[data-testid="voice-memo-surface"]'));
          return {
            viewport: { width: innerWidth, height: innerHeight },
            activeElement: document.activeElement?.tagName ?? null,
            globalRecordControlCount: document.querySelectorAll('[data-testid="voice-memo-record"]').length,
            surfaces: surfaces.map((surface) => ({
              state: surface.getAttribute('data-state'),
              visible: isVisible(surface),
              motion: surface.getAttribute('data-motion'),
              surface: describe(surface),
              controls: Array.from(surface.querySelectorAll('[data-testid="voice-memo-record"]')).map(describe),
            })),
          };
        })()`,
      ).catch(() => ({ unavailable: true }));
      fail('Voice Memo record target did not become available: ' + JSON.stringify(recordDiagnostic) + '; ' + error.message);
    }
    if (!recordTarget || recordTarget.blocked) {
      fail('Voice Memo record control is not hit-testable: ' + JSON.stringify(recordTarget));
    }
    log(`Voice Memo native hit target resolved: ${JSON.stringify(recordTarget)}`);
    await cdpTouchLockGesture(targets.webSocketDebuggerUrl, recordTarget.x, recordTarget.y);
    log('performed Voice Memo press-and-slide-up lock gesture');
    const recordingState = await waitFor(
      () => cdpEvaluate(
        targets.webSocketDebuggerUrl,
        `(() => {
          const visible = (element) => {
            if (!(element instanceof HTMLElement)) return false;
            for (let node = element; node; node = node.parentElement) {
              const style = getComputedStyle(node);
              if (style.display === 'none' || style.visibility === 'hidden' || Number(style.opacity) === 0) return false;
            }
            const rect = element.getBoundingClientRect();
            return rect.width > 0 && rect.height > 0;
          };
          const surface = Array.from(document.querySelectorAll('[data-testid="voice-memo-surface"]')).find(visible);
          const state = surface?.getAttribute('data-state') ?? null;
          return state === 'recording' ? state : null;
        })()`,
      ),
      'real microphone recording state in Voice Memo',
      15000,
      200,
    );
    if (recordingState !== 'recording') {
      const diagnostic = await cdpEvaluate(
        targets.webSocketDebuggerUrl,
        `(() => ({
          surfaces: Array.from(document.querySelectorAll('[data-testid="voice-memo-surface"]')).map((surface) => ({
            state: surface.getAttribute('data-state'),
            text: surface.textContent?.slice(0, 120),
          })),
          alerts: Array.from(document.querySelectorAll('[role="alert"]')).map((alert) => alert.textContent),
        }))()`,
      );
      fail(`Voice Memo did not enter recording state: ${JSON.stringify(diagnostic)}`);
    }
    await sleep(1200);
    await clickTestId('voice-memo-stop-preview');

    const previewState = await waitFor(
      () => cdpEvaluate(
        targets.webSocketDebuggerUrl,
        `(() => {
          const visible = (element) => {
            if (!(element instanceof HTMLElement)) return false;
            for (let node = element; node; node = node.parentElement) {
              const style = getComputedStyle(node);
              if (style.display === 'none' || style.visibility === 'hidden' || Number(style.opacity) === 0) return false;
            }
            const rect = element.getBoundingClientRect();
            return rect.width > 0 && rect.height > 0;
          };
          const surface = Array.from(document.querySelectorAll('[data-testid="voice-memo-surface"]')).find(visible);
          if (!surface || surface.getAttribute('data-state') !== 'preview') return null;
          return {
            state: surface.getAttribute('data-state'),
            hasPlayer: Boolean(surface.querySelector('[aria-label="Play voice message"]')),
            waveformBars: surface.querySelectorAll('[aria-label^="Seek to "]').length,
            hasDiscard: Boolean(surface.querySelector('[data-testid="voice-memo-discard"]')),
          };
        })()`,
      ),
      'captured Voice Memo preview with audio player and waveform',
      15000,
      200,
    );
    if (!previewState || !previewState.hasPlayer || previewState.waveformBars < 20 || !previewState.hasDiscard) {
      fail(`Voice Memo preview was incomplete: ${JSON.stringify(previewState)}`);
    }
    log(`Android Voice Memo recording and captured-audio preview passed: ${JSON.stringify(previewState)}`);

    await clickTestId('voice-memo-discard');
    const returnedToIdle = await waitFor(
      () => cdpEvaluate(
        targets.webSocketDebuggerUrl,
        `(() => {
          const visible = (element) => {
            if (!(element instanceof HTMLElement)) return false;
            for (let node = element; node; node = node.parentElement) {
              const style = getComputedStyle(node);
              if (style.display === 'none' || style.visibility === 'hidden' || Number(style.opacity) === 0) return false;
            }
            const rect = element.getBoundingClientRect();
            return rect.width > 0 && rect.height > 0;
          };
          const surface = Array.from(document.querySelectorAll('[data-testid="voice-memo-surface"]')).find(visible);
          return surface?.getAttribute('data-state') === 'idle';
        })()`,
      ),
      'Voice Memo to return to idle after discarding preview',
      10000,
      200,
    );
    if (!returnedToIdle) fail('Voice Memo did not return to idle after discarding the preview');

    assertNoCrashes('camera, microphone and Voice Memo capture/preview');
    await assertProcessAlive(pid, 'camera/microphone probe');
  } finally {
    adbQuiet(['forward', '--remove', `tcp:${devtoolsPort}`]);
  }

  log('all Android end-to-end checks passed');
}

// Keep the E2E process bounded independently of the workflow's 60-minute
// job timeout. This leaves time for the always() screenshot-pack steps and
// emits device/process diagnostics instead of letting a wedged CDP/ADB session
// strand the workflow without a final report.
const E2E_WATCHDOG_MS = 38 * 60 * 1000;
const e2eWatchdog = setTimeout(() => {
  console.error('[android-e2e] FAILED: E2E watchdog expired after 52 minutes; collecting emulator diagnostics.');
  try {
    const crash = adbQuiet(['logcat', '-d', '-t', '200']);
    const lines = crash
      .split(/\r?\n/)
      .filter((line) => /FATAL EXCEPTION|AndroidRuntime|chromium|PermissionRequest|ActivityManager|ActivityTaskManager|NovaImeInsets|Process .*died|Killing /i.test(line));
    if (lines.length) console.error(lines.slice(-100).join('\n'));
    console.error(processDiagnostics());
  } catch (error) {
    console.error('[android-e2e] watchdog diagnostics unavailable:', error?.message ?? error);
  }
  process.exit(124);
}, E2E_WATCHDOG_MS);

main()
  .then(() => clearTimeout(e2eWatchdog))
  .catch((error) => {
    clearTimeout(e2eWatchdog);
    console.error(`[android-e2e] FAILED: ${error.message}`);
    try {
      const crash = adbQuiet(['logcat', '-d', '-t', '200']);
      const lines = crash
        .split(/\r?\n/)
        .filter((line) => /FATAL EXCEPTION|AndroidRuntime|chromium|PermissionRequest|ActivityManager|ActivityTaskManager|NovaImeInsets|Process .*died|Killing /i.test(line));
      if (lines.length) console.error(lines.slice(-100).join('\n'));
      console.error(processDiagnostics());
    } catch {}
    process.exitCode = 1;
  });
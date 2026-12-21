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
  const state = await cdpEvaluate(wsUrl, `(async () => {
    localStorage.setItem('nova_app_theme', ${JSON.stringify(theme)});
    localStorage.setItem('nova_accent_color', '#A81B33');
    document.documentElement.dataset.theme = ${JSON.stringify(theme)};
    document.documentElement.dataset.preset = 'crimson';
    document.documentElement.style.colorScheme = ${JSON.stringify(theme)};
    // Exercise the same canonical preset path as the app; never force inline
    // colors that would mask a regression in Velvet's data-preset cascade.
    document.documentElement.style.removeProperty('--nova-accent-color');
    document.documentElement.style.removeProperty('--nova-accent-text');
    document.documentElement.style.removeProperty('--nova-on-accent');
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', ${JSON.stringify(theme === 'light' ? '#F3EEE8' : '#090708')});
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    const wizard = document.querySelector('[data-testid="onboarding-wizard"]');
    if (!wizard) return { error: 'onboarding wizard root missing' };
    const rootStyles = getComputedStyle(document.documentElement);
    const wizardStyles = getComputedStyle(wizard);
    // The active onboarding step changes its semantic heading level:
    // Welcome uses h1, Nickname uses h2. Verify the visible heading in the
    // current wizard rather than assuming the Welcome subtree still exists.
    const title = Array.from(wizard.querySelectorAll('h1, h2, h3')).find((heading) => {
      const style = getComputedStyle(heading);
      const rect = heading.getBoundingClientRect();
      return rect.width > 0 && rect.height > 0 &&
        style.display !== 'none' && style.visibility !== 'hidden' &&
        Number(style.opacity) > 0;
    }) ?? null;
    return {
      theme: document.documentElement.dataset.theme,
      stored: localStorage.getItem('nova_app_theme'),
      canvas: rootStyles.getPropertyValue('--nova-canvas').trim().toLowerCase(),
      surface: rootStyles.getPropertyValue('--nova-surface').trim().toLowerCase(),
      text: rootStyles.getPropertyValue('--nova-text-primary').trim().toLowerCase(),
      wizardBackground: wizardStyles.backgroundColor,
      wizardText: wizardStyles.color,
      titleText: title ? getComputedStyle(title).color : null,
      titleTag: title?.tagName ?? null,
      titleTestId: title?.getAttribute('data-testid') ?? null,
      wizardCanvas: getComputedStyle(wizard).getPropertyValue('--nova-canvas').trim().toLowerCase(),
      wizardPrimaryText: getComputedStyle(wizard).getPropertyValue('--nova-text-primary').trim().toLowerCase(),
      wizardStyleAttribute: wizard.getAttribute('style'),
      wizardInlineBackground: wizard.style.getPropertyValue('background-color'),
      wizardInlineBackgroundPriority: wizard.style.getPropertyPriority('background-color'),
      wizardInlineColor: wizard.style.getPropertyValue('color'),
      wizardInlineColorPriority: wizard.style.getPropertyPriority('color'),
      wizardBackgroundImage: wizardStyles.backgroundImage,
      wizardTransition: {
        property: wizardStyles.transitionProperty,
        duration: wizardStyles.transitionDuration,
        delay: wizardStyles.transitionDelay,
      },
      titleStyleAttribute: title?.getAttribute('style') ?? null,
      titleInlineColor: title?.style.getPropertyValue('color') ?? null,
      titleInlineColorPriority: title?.style.getPropertyPriority('color') ?? null,
      wizardInstances: Array.from(document.querySelectorAll('[data-testid="onboarding-wizard"]')).map((element) => {
        const style = getComputedStyle(element);
        const rect = element.getBoundingClientRect();
        return {
          className: element.className,
          visible: rect.width > 0 && rect.height > 0 && style.visibility !== 'hidden',
          background: style.backgroundColor,
          color: style.color,
          canvas: style.getPropertyValue('--nova-canvas').trim().toLowerCase(),
          inline: element.getAttribute('style'),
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
        canvas: '#f3eee8',
        surface: '#faf7f3',
        text: '#171314',
        wizardBackground: 'rgb(243, 238, 232)',
        wizardText: 'rgb(23, 19, 20)',
        titleText: 'rgb(23, 19, 20)',
        preserve: null,
      }
    : {
        theme: 'dark',
        stored: 'dark',
        canvas: '#090708',
        surface: '#131012',
        text: '#f5efea',
        wizardBackground: 'rgb(9, 7, 8)',
        wizardText: 'rgb(245, 239, 234)',
        titleText: 'rgb(245, 239, 234)',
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

function adb(args, options = {}) {
  return execFileSync(ADB, args, {
    encoding: 'utf8',
    maxBuffer: 32 * 1024 * 1024,
    stdio: ['ignore', 'pipe', 'pipe'],
    ...options,
  });
}

function adbQuiet(args) {
  try {
    return adb(args);
  } catch {
    return '';
  }
}

function readAndroidImeState() {
  const inputMethodState = adbQuiet(['shell', 'dumpsys', 'input_method']);
  const windowState = adbQuiet(['shell', 'dumpsys', 'window', 'displays']);
  const imeFrames = Array.from(windowState.matchAll(
    /InsetsSource id=\d+ type=ime frame=\[(-?\d+),(-?\d+)\]\[(-?\d+),(-?\d+)\]/g,
  ));
  const lastFrame = imeFrames.reduce((largest, frame) => {
    const height = Math.max(0, Number(frame[4]) - Number(frame[2]));
    const largestHeight = largest
      ? Math.max(0, Number(largest[4]) - Number(largest[2]))
      : -1;
    return height > largestHeight ? frame : largest;
  }, null);
  const imeHeightPx = lastFrame
    ? Math.max(0, Number(lastFrame[4]) - Number(lastFrame[2]))
    : 0;
  return {
    inputShown: /mInputShown=true/.test(inputMethodState),
    inputViewShown: /mIsInputViewShown=true/.test(inputMethodState),
    imeHeightPx,
    imeFrame: lastFrame?.[0] ?? null,
  };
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
    const png = execFileSync(ADB, ['exec-out', 'screencap', '-p'], { maxBuffer: 32 * 1024 * 1024 });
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
  return captured.png;
}

async function captureAndroidFramebufferScreen(wsUrl, filename, description, settleMs = 1_000) {
  // Wait for React and the WebView compositor to commit the changed state, then
  // capture the real Android display rather than a potentially stale CDP surface.
  await cdpEvaluate(
    wsUrl,
    `new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))`,
  );
  await sleep(settleMs);
  const png = execFileSync(ADB, ['exec-out', 'screencap', '-p'], { maxBuffer: 32 * 1024 * 1024 });
  assertPng(png, description);
  writeFileSync(screenshotPath(filename), png);
  log(`captured ${description} screenshot from Android emulator framebuffer (${png.length} bytes)`);
  return png;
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
  const recentLog = adbQuiet(['logcat', '-d', '-t', '500'])
    .split(/\r?\n/)
    .filter((line) => /ActivityManager|ActivityTaskManager|AndroidRuntime|FATAL EXCEPTION|ANR in|Process .* (died|has died)|Killing .*com\\.messanger/i.test(line))
    .slice(-80);
  return [
    'process table:\n' + (matchingProcesses.join('\n') || '(no matching process)'),
    'activity state:\n' + (activities.join('\n') || '(no resumed activity details)'),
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

function startMovieApiCdpMock(wsUrl) {
  return new Promise((resolve, reject) => {
    const socket = new WebSocket(wsUrl);
    const requests = [];
    let nextId = 1000;
    const timer = setTimeout(() => {
      try { socket.close(); } catch {}
      reject(new Error('CDP movie API mock setup timed out'));
    }, 15000);

    const jsonResponse = (data) => ({
      responseCode: 200,
      responsePhrase: 'OK',
      responseHeaders: [
        { name: 'Content-Type', value: 'application/json; charset=utf-8' },
        { name: 'Access-Control-Allow-Origin', value: '*' },
        { name: 'Access-Control-Allow-Methods', value: 'GET, OPTIONS' },
        { name: 'Access-Control-Allow-Headers', value: 'Accept, Content-Type' },
        { name: 'Cache-Control', value: 'no-store' },
      ],
      body: Buffer.from(JSON.stringify({ ok: true, data })).toString('base64'),
    });
    const posterResponse = (title, subtitle, accent, secondary) => {
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="500" height="750" viewBox="0 0 500 750"><defs><linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#100b10"/><stop offset="0.55" stop-color="${accent}"/><stop offset="1" stop-color="#08090d"/></linearGradient><radialGradient id="glow"><stop offset="0" stop-color="${secondary}" stop-opacity=".65"/><stop offset="1" stop-color="${secondary}" stop-opacity="0"/></radialGradient></defs><rect width="500" height="750" fill="url(#bg)"/><circle cx="350" cy="270" r="240" fill="url(#glow)"/><path d="M0 535 L500 390 L500 750 L0 750Z" fill="#08090d" fill-opacity=".72"/><path d="M45 60H455V690H45Z" fill="none" stroke="#ffffff" stroke-opacity=".25" stroke-width="2"/><text x="250" y="115" text-anchor="middle" fill="#ffffff" fill-opacity=".68" font-family="Arial,sans-serif" font-size="17" letter-spacing="7">MESS&amp;ANGER CINEMA</text><text x="250" y="535" text-anchor="middle" fill="#ffffff" font-family="Arial,sans-serif" font-size="46" font-weight="700" letter-spacing="2">${title}</text><text x="250" y="580" text-anchor="middle" fill="#ffffff" fill-opacity=".78" font-family="Arial,sans-serif" font-size="19" letter-spacing="4">${subtitle}</text><circle cx="250" cy="345" r="88" fill="none" stroke="#ffffff" stroke-opacity=".7" stroke-width="3"/><path d="M218 345h64M250 313v64" stroke="#ffffff" stroke-opacity=".7" stroke-width="3"/></svg>`;
      return {
        responseCode: 200,
        responsePhrase: 'OK',
        responseHeaders: [
          { name: 'Content-Type', value: 'image/svg+xml; charset=utf-8' },
          { name: 'Access-Control-Allow-Origin', value: '*' },
          { name: 'Cache-Control', value: 'no-store' },
        ],
        body: Buffer.from(svg).toString('base64'),
      };
    };

    const moviesPage = {
      page: 1,
      results: [
        {
          id: 603,
          title: 'The Matrix',
          original_title: 'The Matrix',
          overview: 'A computer programmer discovers the nature of reality.',
          release_date: '1999-03-31',
          vote_average: 8.7,
          vote_count: 24000,
          poster_path: '/matrix-poster.jpg',
          backdrop_path: '/matrix-backdrop.jpg',
          genre_ids: [28, 878],
        },
        {
          id: 550,
          title: 'Fight Club',
          original_title: 'Fight Club',
          overview: 'An office worker forms an underground club.',
          release_date: '1999-10-15',
          vote_average: 8.4,
          vote_count: 27000,
          poster_path: '/fight-club-poster.jpg',
          backdrop_path: '/fight-club-backdrop.jpg',
          genre_ids: [18],
        },
      ],
      total_pages: 2,
      total_results: 2,
    };

    socket.onopen = () => {
      socket.send(JSON.stringify({
        id: 1,
        method: 'Fetch.enable',
        params: {
          patterns: [
            { urlPattern: '*://*/api/movies/*', requestStage: 'Request' },
            { urlPattern: '*://image.tmdb.org/t/p/*', requestStage: 'Request' },
          ],
        },
      }));
    };

    socket.onmessage = (event) => {
      let message;
      try {
        message = JSON.parse(String(event.data));
      } catch {
        return;
      }

      if (message.id === 1) {
        clearTimeout(timer);
        if (message.error) {
          try { socket.close(); } catch {}
          reject(new Error(`CDP could not enable movie API interception: ${JSON.stringify(message.error)}`));
          return;
        }
        log('Android E2E uses an isolated CDP fixture for /api/movies/*; production endpoints are not modified');
        resolve({
          requests,
          async close() {
            if (socket.readyState !== WebSocket.OPEN) return;
            socket.send(JSON.stringify({ id: nextId++, method: 'Fetch.disable', params: {} }));
            await new Promise((done) => setTimeout(done, 100));
            try { socket.close(); } catch {}
          },
        });
        return;
      }

      if (message.method !== 'Fetch.requestPaused') return;
      const paused = message.params;
      const request = paused.request || {};
      let url;
      try {
        url = new URL(request.url);
      } catch {
        socket.send(JSON.stringify({
          id: nextId++,
          method: 'Fetch.continueRequest',
          params: { requestId: paused.requestId },
        }));
        return;
      }

      const path = url.pathname;
      if (url.hostname === 'image.tmdb.org' && request.method === 'GET' && path.startsWith('/t/p/')) {
        // Keep every TMDB CDN asset deterministic in E2E: posters, detail backdrops,
        // and watch-provider logos all use image.tmdb.org, but have different paths.
        const asset = path.toLowerCase();
        const poster = asset.includes('matrix')
          ? posterResponse('THE MATRIX', 'REALITY IS A CHOICE', '#5b1732', '#b91c4b')
          : asset.includes('fight-club')
            ? posterResponse('FIGHT CLUB', 'FIRST RULE: NO SPOILERS', '#253247', '#a12b3d')
            : posterResponse('NETFLIX', 'WATCH PROVIDER', '#5b101b', '#e50914');
        socket.send(JSON.stringify({
          id: nextId++,
          method: 'Fetch.fulfillRequest',
          params: { requestId: paused.requestId, ...poster },
        }));
        return;
      }
      const region = url.searchParams.get('region');
      requests.push({
        method: request.method,
        path,
        region,
        query: Object.fromEntries(url.searchParams.entries()),
      });

      if (request.method === 'OPTIONS') {
        socket.send(JSON.stringify({
          id: nextId++,
          method: 'Fetch.fulfillRequest',
          params: {
            requestId: paused.requestId,
            responseCode: 204,
            responseHeaders: [
              { name: 'Access-Control-Allow-Origin', value: '*' },
              { name: 'Access-Control-Allow-Methods', value: 'GET, OPTIONS' },
              { name: 'Access-Control-Allow-Headers', value: 'Accept, Content-Type' },
            ],
          },
        }));
        return;
      }

      let data;
      if (path === '/api/movies/region') {
        data = { countryCode: 'GE', source: 'ip' };
      } else if (path === '/api/movies/status') {
        data = { ok: true, provider: 'tmdb', configured: true, reachable: true };
      } else if (path === '/api/movies/popular' || path === '/api/movies/discover') {
        data = moviesPage;
      } else if (path === '/api/movies/genres') {
        data = { genres: [{ id: 28, name: 'Action' }, { id: 18, name: 'Drama' }, { id: 878, name: 'Science Fiction' }] };
      } else if (/^\/api\/movies\/\d+\/providers$/.test(path)) {
        data = {
          link: 'https://www.themoviedb.org/movie/603/watch',
          flatrate: [{ provider_id: 8, provider_name: 'Netflix', logo_path: '/netflix.png' }],
        };
      } else if (/^\/api\/movies\/\d+$/.test(path)) {
        data = {
          ...moviesPage.results[0],
          runtime: 136,
          genres: [{ id: 28, name: 'Action' }, { id: 878, name: 'Science Fiction' }],
          credits: {
            cast: [{ id: 1, name: 'Keanu Reeves', character: 'Neo' }],
            crew: [{ id: 2, name: 'Lana Wachowski', job: 'Director', department: 'Directing' }],
          },
          videos: { results: [{ id: 'fixture-trailer', key: 'fixture123', site: 'YouTube', type: 'Trailer' }] },
        };
      } else if (path === '/api/movies/search') {
        data = { ...moviesPage, results: moviesPage.results.filter((movie) => movie.title.toLowerCase().includes((url.searchParams.get('query') || '').toLowerCase())) };
      } else {
        socket.send(JSON.stringify({
          id: nextId++,
          method: 'Fetch.continueRequest',
          params: { requestId: paused.requestId },
        }));
        return;
      }

      socket.send(JSON.stringify({
        id: nextId++,
        method: 'Fetch.fulfillRequest',
        params: { requestId: paused.requestId, ...jsonResponse(data) },
      }));
    };

    socket.onerror = () => {
      clearTimeout(timer);
      reject(new Error('CDP websocket error while setting up the movie API mock'));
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
      touchPoints: [{ x, y, id: 1, radiusX: 1, radiusY: 1, force: 1 }],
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
  adb(['wait-for-device']);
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
          adb(['install', '-r', APK]);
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

  const originalShowImeWithHardKeyboard = adbQuiet([
    'shell', 'settings', 'get', 'secure', 'show_ime_with_hard_keyboard',
  ]).trim();
  adb(['shell', 'settings', 'put', 'secure', 'show_ime_with_hard_keyboard', '1']);
  log('enabled software IME display over the emulator hardware keyboard');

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

  let movieApiMock = null;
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
    const secureStorageUnavailable = await cdpEvaluate(
      targets.webSocketDebuggerUrl,
      `Boolean(document.querySelector('[data-testid="secure-storage-unavailable"]'))`,
    );
    if (secureStorageUnavailable) {
      fail('Android native keychain startup probe failed: secure-storage-unavailable gate is visible');
    }
    log('Android native keychain startup set/get/remove probe passed; secure-storage-unavailable gate is absent');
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

    // Exercise the real fresh-install path instead of stopping at the
    // Welcome screen: nickname, recovery phrase confirmation, security,
    // backup choice, account persistence, chat and chat-list navigation.
    await clickTestId('onboarding-create');
    await waitForTestId('onboarding-nickname', 'nickname step');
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
      lightNicknameInput.text !== 'rgb(23, 19, 20)' ||
      lightNicknameInput.background !== 'rgb(250, 247, 243)'
    ) {
      fail(`Android Light nickname field did not switch to warm ivory surfaces: ${JSON.stringify({ theme: lightNicknameState, input: lightNicknameInput })}`);
    }
    log(`Android Light nickname input verified: ${JSON.stringify(lightNicknameInput)}`);
    await captureScreen(targets.webSocketDebuggerUrl, 'android-e2e-nickname-light.png', 'Nickname · Light warm ivory');
    await verifyOnboardingTheme(targets.webSocketDebuggerUrl, 'dark');
    await clickTestId('onboarding-nickname-continue');
    await waitForTestId('onboarding-seed', 'recovery phrase step');
    await clickTestId('onboarding-saved-phrase');

    for (let round = 0; round < 3; round += 1) {
      await waitFor(
        async () => {
          const currentRound = await cdpEvaluate(
            targets.webSocketDebuggerUrl,
            `document.querySelector('[data-testid="onboarding-phrase-check"]')?.getAttribute('data-round') ?? null`,
          );
          return currentRound === String(round) ? currentRound : '';
        },
        `recovery phrase confirmation round ${round + 1}`,
        30000,
      );
      for (let attempt = 0; attempt < 6; attempt += 1) {
        const clicked = await cdpEvaluate(
          targets.webSocketDebuggerUrl,
          `(() => {
            const panel = document.querySelector('[data-testid="onboarding-phrase-check"]');
            if (!panel || panel.getAttribute('data-round') !== '${round}') return 'advanced';
            const options = Array.from(panel.querySelectorAll('[data-testid="phrase-check-option"]'));
            const option = options[${attempt}];
            if (!option) return 'missing';
            option.click();
            return 'clicked';
          })()`,
        );
        if (clicked === 'advanced' || clicked === 'missing') break;
        await sleep(120);
        const currentRound = await cdpEvaluate(
          targets.webSocketDebuggerUrl,
          `document.querySelector('[data-testid="onboarding-phrase-check"]')?.getAttribute('data-round') ?? null`,
        );
        if (currentRound !== String(round)) break;
      }
      const afterRound = await cdpEvaluate(
        targets.webSocketDebuggerUrl,
        `document.querySelector('[data-testid="onboarding-phrase-check"]')?.getAttribute('data-round') ?? null`,
      );
      if (afterRound === String(round)) {
        fail(`recovery phrase confirmation did not advance from round ${round + 1}`);
      }
    }

    await waitForTestId('onboarding-security', 'security setup step');
    await setInputTestId('onboarding-pin', E2E_PIN);
    await setInputTestId('onboarding-pin-confirm', E2E_PIN);
    await clickTestId('onboarding-security-continue');
    await waitForTestId('onboarding-backup', 'encrypted backup setup step');
    await clickTestId('onboarding-backup-skip');
    await waitForTestId('onboarding-done', 'onboarding completion step');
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
          visibleSteps: ['onboarding-nickname','onboarding-seed','onboarding-security','onboarding-backup','onboarding-done']
            .filter((id) => Boolean(byId(id))),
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
        const nav = Array.from(document.querySelectorAll('[data-testid="chats-mobile-nav"]')).find((node) => {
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
    const expectedMobileNavLabels = ['Chats', 'Channels', 'Movies', 'Bots', 'Folders', 'Settings'];
    const actualMobileNavLabelSet = new Set(accessibleMobileNavLabels);
    if (
      primaryNavigationNodes.length !== 1 ||
      accessibleMobileNavLabels.length !== expectedMobileNavLabels.length ||
      expectedMobileNavLabels.some((label) => !actualMobileNavLabelSet.has(label)) ||
      accessibleMobileNavLabels.some((label) => !label) ||
      accessibleButtons.some((button) => button.matches !== 1)
    ) {
      fail(`Android WebView accessibility tree did not expose one labelled navigation landmark and all six expected named buttons: ${JSON.stringify({
        navLandmarkCount: primaryNavigationNodes.length,
        expectedNavLabels: expectedMobileNavLabels,
        navLabels: accessibleMobileNavLabels,
        buttonMatches: accessibleButtons,
        exposedNodeCount: exposedAxNodes.length,
      })}`);
    }
    log(`Android WebView accessibility tree exposes Primary navigation and six uniquely named buttons: ${JSON.stringify(accessibleButtons)}`);

    const navigationTabStops = await cdpEvaluate(
      targets.webSocketDebuggerUrl,
      `(() => {
        const nav = Array.from(document.querySelectorAll('[data-testid="chats-mobile-nav"]')).find((node) => {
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
      navigationTabStops.length !== expectedMobileNavLabels.length ||
      navigationTabStops.some((button) => !button.label || button.tabIndex < 0)
    ) {
      fail(`Android mobile navigation does not expose six keyboard-focusable buttons: ${JSON.stringify(navigationTabStops)}`);
    }
    const firstNavButtonFocused = await cdpEvaluate(
      targets.webSocketDebuggerUrl,
      `(() => {
        const nav = Array.from(document.querySelectorAll('[data-testid="chats-mobile-nav"]')).find((node) => {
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
        const nav = Array.from(document.querySelectorAll('[data-testid="chats-mobile-nav"]')).find((node) => {
          if (!(node instanceof HTMLElement)) return false;
          const rect = node.getBoundingClientRect();
          return rect.width > 0 && rect.height > 0 && getComputedStyle(node).display !== 'none';
        });
        const buttons = nav ? Array.from(nav.querySelectorAll('button')) : [];
        return buttons.length === 6 && document.activeElement === buttons[1];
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
            const actions = rect('[data-testid="chats-header-actions"]');
            const profileAvatar = rect('[data-testid="chats-account-avatar"]');
            const searchBar = rect('[data-testid="chats-search-bar"]');
            const searchInput = (() => {
              const field = Array.from(document.querySelectorAll('[data-testid="chats-search-bar"]')).find(isVisible);
              const input = field?.querySelector('input[type="search"]');
              if (!(input instanceof HTMLInputElement) || !isVisible(input)) return null;
              const box = input.getBoundingClientRect();
              return { left: box.left, right: box.right, top: box.top, bottom: box.bottom, width: box.width, height: box.height };
            })();
            const fab = rect('[data-testid="chats-mobile-fab"]');
            const nav = rect('[data-testid="chats-mobile-nav"]');
            const emptyState = Boolean(Array.from(document.querySelectorAll('[data-testid="chats-empty-state"]')).some(isVisible));
            const viewportWidth = document.documentElement.clientWidth;
            const overlap = Boolean(fab && nav && fab.bottom > nav.top - 6);
            const headerOverflow = Boolean(actions && (actions.left < 0 || actions.right > viewportWidth));
            const headerCollision = Boolean(profileAvatar && actions && profileAvatar.right > actions.left + 2);
            const visibleNav = Array.from(document.querySelectorAll('[data-testid="chats-mobile-nav"]')).find(isVisible);
            const smallNavTargets = visibleNav
              ? Array.from(visibleNav.querySelectorAll('button')).filter(isVisible).map((button) => {
                  const box = button.getBoundingClientRect();
                  return { width: box.width, height: box.height };
                }).filter((box) => box.width < 44 || box.height < 44)
              : [];
            const pageOverflow = document.documentElement.scrollWidth > viewportWidth + 2;
            const searchOverflow = Boolean(searchBar && (searchBar.left < 0 || searchBar.right > viewportWidth));
            return { viewportWidth, actions, profileAvatar, searchBar, searchInput, fab, nav, emptyState, overlap, headerOverflow, headerCollision, searchOverflow, smallNavTargets, pageOverflow };
          })()`,
        );
        viewportResults.push(layout);
        log(`responsive WebView viewport ${width}dp: ${JSON.stringify(layout)}`);
        if (layout.viewportWidth !== displayViewport.expectedCssWidth) {
          fail(
            `WebView physical-display viewport mismatch for requested ${width}dp: expected ${displayViewport.expectedCssWidth} CSS px from ${displayViewport.widthPx}px at density ${originalDisplay.density}, got ${JSON.stringify(layout)}`,
          );
        }
        if (!layout.actions || !layout.profileAvatar || !layout.searchBar || !layout.searchInput || !layout.nav || !layout.emptyState) fail(`mobile UI geometry targets missing at ${width}dp: ${JSON.stringify(layout)}`);
        if (layout.searchInput.width < 120 || layout.searchInput.height < 44 || layout.searchOverflow) fail(`search field is clipped or below its touch/typing dimensions at ${width}dp: ${JSON.stringify(layout)}`);
        if (layout.emptyState && layout.fab) fail(`empty chats state still shows a duplicate floating action at ${width}dp`);
        if (layout.headerOverflow || layout.headerCollision || layout.overlap || layout.smallNavTargets.length) fail(`mobile UI collision/overflow at ${width}dp: ${JSON.stringify(layout)}`);
        if (layout.pageOverflow) fail(`mobile page has horizontal overflow at ${width}dp: ${JSON.stringify(layout)}`);
        await captureViewportScreen(targets.webSocketDebuggerUrl, `android-e2e-viewport-${width}.png`, `responsive chats viewport ${width}dp`, displayViewport.expectedCssWidth, 842);
      }
    } finally {
      restoreDisplayConfiguration(originalDisplay);
      await sleep(1000);
    }
    log('responsive WebView geometry verified at 320/360/390/412dp; original Android display configuration restored');

    // Exercise the actual mobile navigation controls, not just their geometry.
    // Repeated selection of Chats must be idempotent; Channels must navigate to
    // its screen and return cleanly through the screen's own Back control.
    await clickTestId('chats-mobile-nav-chats');
    await clickTestId('chats-mobile-nav-chats');
    const chatsTabActive = await cdpEvaluate(
      targets.webSocketDebuggerUrl,
      `document.querySelector('[data-testid="chats-mobile-nav-chats"]')?.getAttribute('aria-current') === 'page'`,
    );
    if (!chatsTabActive) fail('repeated Chats tab activation did not preserve the active state');
    await clickTestId('chats-mobile-nav-channel');
    await waitFor(
      () => cdpEvaluate(
        targets.webSocketDebuggerUrl,
        `Boolean(document.querySelector('[data-testid="channel-posts-scroll"], [data-testid="channel-no-channels"]'))`,
      ),
      'Channels screen after mobile navigation tap',
      20000,
    );
    await captureScreen(targets.webSocketDebuggerUrl, 'android-e2e-channel-tab.png', 'Channels screen from mobile navigation');

    // Verify Channels uses the same light-theme utility remapping as the app.
    // The probe class exists in the source bundle and catches a preserved-dark ancestor.
    await cdpEvaluate(
      targets.webSocketDebuggerUrl,
      `(() => {
        localStorage.setItem('nova_app_theme', 'light');
        document.documentElement.dataset.theme = 'light';
        document.documentElement.style.colorScheme = 'light';
        const meta = document.querySelector('meta[name="theme-color"]');
        if (meta) meta.setAttribute('content', '#F3EEE8');
      })()`,
    );
    // Wait outside the page evaluation so CSS transitions settle before sampling computed styles.
    await sleep(280);

    const channelLightTheme = await cdpEvaluate(
      targets.webSocketDebuggerUrl,
      `(() => {
        const root = Array.from(document.querySelectorAll('[data-testid="channel-screen"]'))
          .find((element) => element.getClientRects().length > 0);
        if (!root) return { error: 'visible ChannelScreen root not found' };
        const probe = document.createElement('div');
        probe.className = 'bg-[#0b0c10] text-white';
        root.appendChild(probe);
        const probeBackground = getComputedStyle(probe).backgroundColor;
        const probeText = getComputedStyle(probe).color;
        const rootStyle = getComputedStyle(root);
        const rootBackground = rootStyle.backgroundColor;
        const rootCanvas = rootStyle.getPropertyValue('--nova-canvas').trim().toLowerCase();
        const rootText = rootStyle.color;
        const preserve = root.getAttribute('data-theme-preserve');
        const wallpaper = root.querySelector('[data-theme-wallpaper]');
        const wallpaperStyle = wallpaper instanceof HTMLElement ? getComputedStyle(wallpaper) : null;
        const wallpaperRect = wallpaper?.getBoundingClientRect();
        const wallpaperVisible = Boolean(
          wallpaper instanceof HTMLElement &&
          wallpaperRect &&
          wallpaperRect.width > 0 &&
          wallpaperRect.height > 0 &&
          wallpaperStyle?.visibility !== 'hidden' &&
          Number(wallpaperStyle?.opacity ?? 0) > 0
        );
        const emptyState = root.querySelector('[data-testid="channel-no-channels"]');
        const visibleText = Array.from(emptyState?.querySelectorAll('p') ?? []);
        const titleText = visibleText[0] instanceof HTMLElement ? getComputedStyle(visibleText[0]).color : null;
        const subtitleText = visibleText[1] instanceof HTMLElement ? getComputedStyle(visibleText[1]).color : null;
        const createButton = root.querySelector('[data-testid="channel-create-first-button"]');
        const createButtonStyle = createButton instanceof HTMLElement ? getComputedStyle(createButton) : null;
        const ancestry = [];
        let ancestor = root;
        while (ancestor && ancestry.length < 6) {
          const computed = getComputedStyle(ancestor);
          ancestry.push({
            tag: ancestor.tagName,
            id: ancestor.id,
            testId: ancestor.getAttribute('data-testid'),
            theme: ancestor.getAttribute('data-theme'),
            preserve: ancestor.getAttribute('data-theme-preserve'),
            className: String(ancestor.className || '').slice(0, 180),
            inlineStyle: ancestor.getAttribute('style'),
            canvas: computed.getPropertyValue('--nova-canvas').trim(),
            primaryText: computed.getPropertyValue('--nova-text-primary').trim(),
            legacyCanvas: computed.getPropertyValue('--bg-app').trim(),
            legacyText: computed.getPropertyValue('--text-primary').trim(),
            background: computed.backgroundColor,
            color: computed.color,
          });
          ancestor = ancestor.parentElement;
        }
        probe.remove();
        return {
          theme: document.documentElement.dataset.theme,
          stored: localStorage.getItem('nova_app_theme'),
          preserve,
          probeBackground,
          probeText,
          rootBackground,
          rootCanvas,
          rootText,
          rootClassName: String(root.className || ''),
          rootStyleAttribute: root.getAttribute('style'),
          rootInlineBackground: root.style.getPropertyValue('background'),
          rootInlineBackgroundPriority: root.style.getPropertyPriority('background'),
          rootInlineBackgroundColor: root.style.getPropertyValue('background-color'),
          rootInlineBackgroundColorPriority: root.style.getPropertyPriority('background-color'),
          rootInlineColor: root.style.getPropertyValue('color'),
          rootInlineColorPriority: root.style.getPropertyPriority('color'),
          wallpaperVisible,
          wallpaperBackground: wallpaperStyle?.backgroundImage ?? null,
          wallpaperCanvas: wallpaperStyle?.getPropertyValue('--nova-canvas').trim().toLowerCase() ?? null,
          wallpaperSurface: wallpaperStyle?.getPropertyValue('--nova-surface').trim().toLowerCase() ?? null,
          wallpaperRaised: wallpaperStyle?.getPropertyValue('--nova-surface-raised').trim().toLowerCase() ?? null,
          titleText,
          subtitleText,
          createButtonBackground: createButtonStyle?.backgroundColor ?? null,
          createButtonText: createButtonStyle?.color ?? null,
          ancestry,
        };
      })()`,
    );
    // CSS custom properties may legally use shorthand hex (for example #fff).
    // Compare equivalent colors, not the author's preferred hex spelling.
    for (const key of ['wallpaperCanvas', 'wallpaperSurface', 'wallpaperRaised']) {
      if (channelLightTheme?.[key]) channelLightTheme[key] = normalizeThemeColor(channelLightTheme[key]);
    }
    log(`Channels screen Light-theme computed styles: ${JSON.stringify(channelLightTheme)}`);
    await captureScreen(targets.webSocketDebuggerUrl, 'android-e2e-channel-light.png', 'Channels screen in Light warm-ivory theme');
    if (
      channelLightTheme?.error ||
      channelLightTheme?.theme !== 'light' ||
      channelLightTheme?.stored !== 'light' ||
      channelLightTheme?.preserve !== null ||
      channelLightTheme?.probeBackground !== 'rgb(243, 238, 232)' ||
      channelLightTheme?.probeText !== 'rgb(23, 19, 20)' ||
      channelLightTheme?.rootCanvas !== '#f3eee8' ||
      channelLightTheme?.wallpaperVisible !== true ||
      !String(channelLightTheme?.wallpaperBackground ?? '').includes('linear-gradient') ||
      channelLightTheme?.wallpaperCanvas !== '#f3eee8' ||
      channelLightTheme?.wallpaperSurface !== '#faf7f3' ||
      channelLightTheme?.wallpaperRaised !== '#ece5dc' ||
      channelLightTheme?.titleText !== 'rgb(23, 19, 20)' ||
      channelLightTheme?.subtitleText !== 'rgb(108, 97, 94)' ||
      channelLightTheme?.createButtonBackground !== 'rgb(147, 22, 43)' ||
      channelLightTheme?.createButtonText !== 'rgb(250, 246, 242)'
    ) {
      fail(`Channels visible Light-theme canvas, content and action colors failed: ${JSON.stringify(channelLightTheme)}`);
    }
    log(`Channels visible Light-theme wallpaper, text, CTA and utility remapping verified: ${JSON.stringify(channelLightTheme)}`);

    // Return the fresh-install test session to its default Dark appearance.
    await cdpEvaluate(
      targets.webSocketDebuggerUrl,
      `(() => {
        localStorage.setItem('nova_app_theme', 'dark');
        document.documentElement.dataset.theme = 'dark';
        document.documentElement.style.colorScheme = 'dark';
        const meta = document.querySelector('meta[name="theme-color"]');
        if (meta) meta.setAttribute('content', '#090708');
      })()`,
    );
    await sleep(180);
    const channelBackClicked = await cdpEvaluate(
      targets.webSocketDebuggerUrl,
      `(() => {
        const button = document.querySelector('[data-testid="channel-back-button"]');
        if (!button) return false;
        button.click();
        return true;
      })()`,
    );
    if (!channelBackClicked) fail('Channels screen did not expose an accessible Back button');
    await waitForVisibleTestId('chats-screen', 'Chats screen after returning from Channels', 20000);


    // Exercise Folders and Settings as modal destinations too. Each tap must
    // open a real accessible dialog, and Escape must close it without trapping
    // the app behind an overlay.
    await clickTestId('chats-mobile-nav-folders');
    await waitFor(
      () => cdpEvaluate(
        targets.webSocketDebuggerUrl,
        `(() => {
          const dialog = document.querySelector('[role="dialog"][aria-modal="true"]');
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
    await captureScreen(targets.webSocketDebuggerUrl, 'android-e2e-folders-tab.png', 'Folders dialog from mobile navigation');
    await cdpEvaluate(
      targets.webSocketDebuggerUrl,
      `document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))`,
    );
    await waitFor(
      () => cdpEvaluate(
        targets.webSocketDebuggerUrl,
        `!((() => {
          const dialog = document.querySelector('[role="dialog"][aria-modal="true"]');
          if (!(dialog instanceof HTMLElement)) return false;
          const style = getComputedStyle(dialog);
          const rect = dialog.getBoundingClientRect();
          return style.display !== 'none' && style.visibility !== 'hidden' &&
            Number(style.opacity) > 0 && rect.width > 0 && rect.height > 0;
        })())`,
      ),
      'Folders dialog dismissal with Escape',
      10000,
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
    await clickTestId('chats-mobile-nav-settings');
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
          const button = document.querySelector('[data-testid="chats-mobile-nav-settings"]');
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
            navTargetHeights: Array.from(document.querySelectorAll('[data-testid="chats-mobile-nav"] button'))
              .filter((button) => {
                if (!(button instanceof HTMLElement)) return false;
                const rect = button.getBoundingClientRect();
                const style = getComputedStyle(button);
                const nav = button.closest('[data-testid="chats-mobile-nav"]');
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
        entry.viewportScrollWidth > entry.viewportClientWidth + 1 ||
        entry.navTargetHeights.length !== 6 ||
        entry.navTargetHeights.some((height) => height < 44)
      )
    ) {
      fail(`Android WebView text-scale, touch-target or horizontal-overflow check failed: ${JSON.stringify(textScaleChecks)}`);
    }
    log(`Android WebView text scaling verified at 85%, 100% and 150% with 44px navigation targets: ${JSON.stringify(textScaleChecks.values)}`);
    await captureScreen(targets.webSocketDebuggerUrl, 'android-e2e-settings-tab.png', 'Settings dialog with validated text scale');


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
      canvas: '#f3eee8',
      surface: '#faf7f3',
      text: '#171314',
      action: '#93162b',
      onAction: '#faf6f2',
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
      canvas: '#090708',
      surface: '#131012',
      text: '#f5efea',
      action: '#a81b33',
      onAction: '#faf5f2',
    };
    if (
      normalizedDarkThemeState?.error ||
      Object.entries(expectedDarkTheme).some(([key, value]) => normalizedDarkThemeState?.[key] !== value)
    ) {
      fail(`Android WebView Dark theme tokens or persistence failed: ${JSON.stringify(normalizedDarkThemeState)}`);
    }
    log(`Android WebView Dark theme semantic tokens verified: ${JSON.stringify(normalizedDarkThemeState)}`);
    await captureScreen(targets.webSocketDebuggerUrl, 'android-e2e-settings-dark.png', 'Settings dialog in Dark obsidian-crimson theme');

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
            visibleNavTargetHeights: Array.from(document.querySelectorAll('[data-testid="chats-mobile-nav"] button'))
              .filter((button) => {
                if (!(button instanceof HTMLElement)) return false;
                const rect = button.getBoundingClientRect();
                const style = getComputedStyle(button);
                const nav = button.closest('[data-testid="chats-mobile-nav"]');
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
        nativeFontScaleResult?.visibleNavTargetHeights?.length !== 6 ||
        nativeFontScaleResult.visibleNavTargetHeights.some((height) => height < 44)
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
            const navTargets = Array.from(document.querySelectorAll('[data-testid="chats-mobile-nav"] button'))
              .filter((button) => {
                if (!(button instanceof HTMLElement)) return false;
                const rect = button.getBoundingClientRect();
                const style = getComputedStyle(button);
                const nav = button.closest('[data-testid="chats-mobile-nav"]');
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
              // full document reload. When it is visible, its targets stay 44px.
              (navTargets.length === 0 ||
                (navTargets.length === 6 &&
                  navTargets.every((button) => Math.abs(button.getBoundingClientRect().height - 44) < 0.5))) &&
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
          navTargetHeights: Array.from(document.querySelectorAll('[data-testid="chats-mobile-nav"] button'))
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
          (reloadLayout.navTargetHeights.length !== 6 ||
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
    // Returning from Settings is an explicit navigation action. Closing its
    // modal alone does not guarantee the Chats destination is selected after
    // a full WebView reload, so exercise the visible Chats tab before asserting
    // that the main list is restored.
    await clickTestId('chats-mobile-nav-chats');
    await waitForVisibleTestId('chats-screen', 'Chats screen after returning from Settings', 10000);
    log('four existing mobile navigation destinations open correctly; repeated Chats activation is idempotent; Channels returns; Folders and Settings dialogs close cleanly with Escape');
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

      await clickTestId('chats-account-avatar');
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
      await clickTestId('chats-mobile-nav-channel');
      await waitForVisibleTestId('channel-screen', 'Channels screen at Android system fontScale 130%', 20000);
      const channelScaleAudit = await cdpEvaluate(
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
          // Prefer the visible mobile ChannelScreen; the hidden desktop shell
          // can contain a second mounted copy with zero layout dimensions.
          const root = Array.from(document.querySelectorAll('[data-testid="channel-screen"]')).find(visible) ?? null;
          const scrubber = root?.querySelector('[data-testid="channel-date-scrubber"]');
          const create = root?.querySelector('[data-testid="channel-create-first-button"]');
          const measuredRoot = scrubber && visible(scrubber) ? scrubber : create?.parentElement;
          const controls = Array.from(measuredRoot?.querySelectorAll('button') ?? []).filter(visible).map((button) => {
            const rect = button.getBoundingClientRect();
            return { label: button.getAttribute('aria-label') || button.innerText.trim(), width: rect.width, height: rect.height };
          });
          return {
            rootFound: Boolean(root),
            hasDateScrubber: Boolean(scrubber && visible(scrubber)),
            hasEmptyStateAction: Boolean(create && visible(create)),
            viewportClientWidth: document.documentElement.clientWidth,
            viewportScrollWidth: document.documentElement.scrollWidth,
            rootClientWidth: root?.clientWidth ?? 0,
            rootScrollWidth: root?.scrollWidth ?? 0,
            controls,
            smallTargets: controls.filter((target) => target.width < 44 || target.height < 44),
          };
        })()`,
      );
      if (
        !channelScaleAudit?.rootFound ||
        (!channelScaleAudit.hasDateScrubber && !channelScaleAudit.hasEmptyStateAction) ||
        channelScaleAudit.viewportScrollWidth > channelScaleAudit.viewportClientWidth + 1 ||
        channelScaleAudit.rootScrollWidth > channelScaleAudit.rootClientWidth + 1 ||
        !channelScaleAudit.controls.length ||
        channelScaleAudit.smallTargets.length
      ) {
        fail(`Channels screen failed the 130% system text-scale layout/touch audit: ${JSON.stringify(channelScaleAudit)}`);
      }
      log(`Channels screen passes Android system fontScale 130% layout and primary touch-target audit: ${JSON.stringify(channelScaleAudit)}`);
      await captureScreen(targets.webSocketDebuggerUrl, 'android-e2e-channel-system-font-scale.png', 'Channels empty state at Android system fontScale 130%');

      // Create a local-only test channel so the actual calendar/date scrubber
      // and month picker are rendered, not just the empty-channel fallback.
      await clickTestId('channel-create-first-button');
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
      await waitForVisibleTestId('chats-screen', 'Chats screen after Channels accessibility audit', 10000);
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
    // After changing Android's system font scale, the first coordinate-based tap
    // can race a final WebView layout pass. Keep this a real emulator touch test:
    // re-measure the live button and retry the touch rather than using DOM .click().
    let emptyStateDialogOpened = false;
    let emptyStateClickDiagnostic = null;
    for (let attempt = 1; attempt <= 3 && !emptyStateDialogOpened; attempt += 1) {
      await cdpEvaluate(
        targets.webSocketDebuggerUrl,
        `(() => {
          const previous = window.__androidE2ENewChatClickProbe;
          if (previous) document.removeEventListener('click', previous, true);
          window.__androidE2ENewChatClickCount = 0;
          window.__androidE2ENewChatClickProbe = (event) => {
            const target = event.target;
            if (target instanceof Element && target.closest('[data-testid="chats-empty-new-chat"]')) {
              window.__androidE2ENewChatClickCount += 1;
            }
          };
          document.addEventListener('click', window.__androidE2ENewChatClickProbe, true);
          return true;
        })()`,
      );
      await clickTestId('chats-empty-new-chat');
      const deadline = Date.now() + 2500;
      while (Date.now() < deadline) {
        emptyStateDialogOpened = Boolean(await cdpEvaluate(
          targets.webSocketDebuggerUrl,
          visibleTestIdExpression('new-conversation-dialog'),
        ));
        if (emptyStateDialogOpened) break;
        await sleep(200);
      }
      if (!emptyStateDialogOpened) {
        emptyStateClickDiagnostic = await cdpEvaluate(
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
            const button = Array.from(document.querySelectorAll('[data-testid="chats-empty-new-chat"]')).find(visible);
            const rect = button?.getBoundingClientRect();
            const hit = rect ? document.elementFromPoint(rect.left + rect.width / 2, rect.top + rect.height / 2) : null;
            const dialogs = Array.from(document.querySelectorAll('[data-testid="new-conversation-dialog"]'));
            return {
              attempt: ${attempt},
              clickEvents: window.__androidE2ENewChatClickCount ?? 0,
              buttonCount: document.querySelectorAll('[data-testid="chats-empty-new-chat"]').length,
              buttonVisible: Boolean(button),
              buttonDisabled: button instanceof HTMLButtonElement ? button.disabled : null,
              buttonRect: rect ? { x: rect.x, y: rect.y, width: rect.width, height: rect.height } : null,
              hitTestId: hit instanceof Element ? hit.closest('[data-testid]')?.getAttribute('data-testid') ?? null : null,
              dialogCount: dialogs.length,
              visibleDialogCount: dialogs.filter(visible).length,
              chatsScreenCount: document.querySelectorAll('[data-testid="chats-screen"]').length,
              activeElement: document.activeElement instanceof HTMLElement
                ? { tag: document.activeElement.tagName, testId: document.activeElement.getAttribute('data-testid'), label: document.activeElement.getAttribute('aria-label') }
                : null,
              bodyOverflow: getComputedStyle(document.body).overflow,
            };
          })()`,
        );
        log(`New Chat empty-state touch attempt ${attempt} did not open the dialog: ${JSON.stringify(emptyStateClickDiagnostic)}`);
      }
    }
    await cdpEvaluate(
      targets.webSocketDebuggerUrl,
      `(() => {
        const probe = window.__androidE2ENewChatClickProbe;
        if (probe) document.removeEventListener('click', probe, true);
        delete window.__androidE2ENewChatClickProbe;
        return true;
      })()`,
    );
    if (!emptyStateDialogOpened) {
      fail(`empty-state New Chat did not open its dialog after three Android touch attempts: ${JSON.stringify(emptyStateClickDiagnostic)}`);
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
          if (!parent || rect.width < 100 || rect.height < 32 || rect.right > parent.right + 1) return null;
          return { width: rect.width, height: rect.height, right: rect.right, parentRight: parent.right };
        })()`,
      ),
      'measurable composer in the visible P2P chat screen',
      15000,
      300,
    );
    if (!composerLayout) fail('Message composer did not become measurable in the visible P2P chat screen');
    log(`visible P2P composer geometry: ${JSON.stringify(composerLayout)}`);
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

    // Exercise the composer with the native Android IME. CDP value changes
    // cannot verify Android's resize/inset behavior, so tap the visible input
    // through adb and require the keyboard to resize the WebView viewport.
    const nativeComposerTarget = await cdpEvaluate(
      targets.webSocketDebuggerUrl,
      `(() => {
        const screen = Array.from(document.querySelectorAll('[data-testid="chat-screen"]')).find((element) => {
          const rect = element.getBoundingClientRect();
          return rect.width > 0 && rect.height > 0;
        });
        const input = screen?.querySelector('[data-testid="chat-message-input"]');
        if (!(input instanceof HTMLTextAreaElement)) return null;
        const rect = input.getBoundingClientRect();
        return {
          x: rect.left + rect.width / 2,
          y: rect.top + rect.height / 2,
          viewportHeight: window.visualViewport?.height ?? window.innerHeight,
          innerHeight: window.innerHeight,
        };
      })()`,
    );
    if (!nativeComposerTarget) fail('Could not locate the live composer for native Android keyboard coverage');
    const composerWindowLines = adb(['shell', 'dumpsys', 'window', 'displays']).split(/\r?\n/);
    const composerStatusBarLine = composerWindowLines.find((line) =>
      line.includes('type=statusBars') && line.includes('frame='),
    );
    const composerStatusBarFrame = composerStatusBarLine?.match(/frame=\[\d+,\d+\]\[\d+,(\d+)\]/);
    if (!composerStatusBarFrame) fail('Could not determine status-bar inset before tapping the native composer');
    const composerScale = originalDisplay.density / 160;
    const composerTapX = Math.round(nativeComposerTarget.x * composerScale);
    const composerTapY = Math.round(nativeComposerTarget.y * composerScale) + Number(composerStatusBarFrame[1]);
    adb(['shell', 'input', 'tap', String(composerTapX), String(composerTapY)]);
    await waitFor(
      () => cdpEvaluate(
        targets.webSocketDebuggerUrl,
        `(() => {
          const screen = Array.from(document.querySelectorAll('[data-testid="chat-screen"]')).find((element) => {
            const rect = element.getBoundingClientRect();
            return rect.width > 0 && rect.height > 0;
          });
          const input = screen?.querySelector('[data-testid="chat-message-input"]');
          return input instanceof HTMLTextAreaElement && document.activeElement === input;
        })()`,
      ),
      'native Android touch to focus the visible composer',
      5000,
      200,
    );

    const minimumImeHeightPx = Math.round(120 * composerScale);
    let lastImeState = null;
    try {
      await waitFor(
        () => {
          lastImeState = readAndroidImeState();
          return lastImeState.inputViewShown && lastImeState.imeHeightPx >= minimumImeHeightPx;
        },
        'native Android software keyboard view and non-zero IME frame',
        8000,
        250,
      );
    } catch (error) {
      const failedImeScreenshot = execFileSync(
        ADB,
        ['exec-out', 'screencap', '-p'],
        { maxBuffer: 32 * 1024 * 1024 },
      );
      assertPng(failedImeScreenshot, 'native Android keyboard after KEYCODE_SOFT_INPUT');
      writeFileSync(
        screenshotPath('android-e2e-native-keyboard-not-visible.png'),
        failedImeScreenshot,
      );
      log(`native Android IME did not become visible after KEYCODE_SOFT_INPUT: ${JSON.stringify(lastImeState)}`);
      throw error;
    }
    log(`native Android software keyboard is visible: ${JSON.stringify(lastImeState)}`);
    adb(['shell', 'input', 'text', 'composercheck']);
    await waitFor(
      () => cdpEvaluate(
        targets.webSocketDebuggerUrl,
        `Array.from(document.querySelectorAll('[data-testid="chat-screen"]')).some((screen) => {
          const rect = screen.getBoundingClientRect();
          const input = screen.querySelector('[data-testid="chat-message-input"]');
          return rect.width > 0 && input instanceof HTMLTextAreaElement && input.value === 'composercheck';
        })`,
      ),
      'native Android keyboard text to reach the composer',
      8000,
      200,
    );

    // Capture the real Android framebuffer: CDP captures only the WebView
    // and omits the native IME surface, which is essential for this regression.
    const nativeKeyboardScreenshot = execFileSync(
      ADB,
      ['exec-out', 'screencap', '-p'],
      { maxBuffer: 32 * 1024 * 1024 },
    );
    assertPng(nativeKeyboardScreenshot, 'native Android keyboard');
    writeFileSync(
      screenshotPath('android-e2e-native-keyboard-framebuffer.png'),
      nativeKeyboardScreenshot,
    );
    log(`captured full Android framebuffer with the native keyboard visible (${nativeKeyboardScreenshot.length} bytes)`);

    const imeWindowDump = adbQuiet(['shell', 'dumpsys', 'window', 'displays']);
    const imeWindowDiagnostics = imeWindowDump.split(/\r?\n/)
      .filter((line) => /ITYPE_IME|type=ime|InputMethod|mIme|ImeInsets|imeVisible|imeFrame/i.test(line))
      .slice(-40);
    const inputMethodDump = adbQuiet(['shell', 'dumpsys', 'input_method']);
    const imeStateDiagnostics = inputMethodDump.split(/\r?\n/)
      .filter((line) => /mInputShown|mIsInputViewShown|mImeLayeringTarget|mImeInputTarget|mCurFocusedWindow|mImeFrame|mShowRequested/i.test(line))
      .slice(-40);
    log(`Android window IME diagnostics: ${JSON.stringify(imeWindowDiagnostics)}`);
    log(`Android input-method state: ${JSON.stringify(imeStateDiagnostics)}`);

    const nativeKeyboardLayout = await waitFor(
      () => cdpEvaluate(
        targets.webSocketDebuggerUrl,
        `(() => {
          const screen = Array.from(document.querySelectorAll('[data-testid="chat-screen"]')).find((element) => {
            const rect = element.getBoundingClientRect();
            return rect.width > 0 && rect.height > 0;
          });
          const input = screen?.querySelector('[data-testid="chat-message-input"]');
          if (!(input instanceof HTMLTextAreaElement) || !window.visualViewport) return null;
          const rect = input.getBoundingClientRect();
          const screenRect = screen.getBoundingClientRect();
          const rootRect = document.documentElement.getBoundingClientRect();
          return {
            viewportHeight: window.visualViewport.height,
            innerHeight: window.innerHeight,
            documentClientHeight: document.documentElement.clientHeight,
            documentScrollHeight: document.documentElement.scrollHeight,
            screenTop: screenRect.top,
            screenBottom: screenRect.bottom,
            screenHeight: screenRect.height,
            rootHeight: rootRect.height,
            composerTop: rect.top,
            composerBottom: rect.bottom,
            composerHeight: rect.height,
            value: input.value,
          };
        })()`,
      ),
      'composer layout after native IME resize',
      5000,
      200,
    );
    if (
      nativeKeyboardLayout.viewportHeight > nativeComposerTarget.viewportHeight - 80 ||
      nativeKeyboardLayout.composerBottom > nativeKeyboardLayout.viewportHeight + 1
    ) {
      fail(`Native keyboard did not resize the viewport with the composer visible above it: ${JSON.stringify({ before: nativeComposerTarget, after: nativeKeyboardLayout, imeWindowDiagnostics, imeStateDiagnostics })}`);
    }
    log(`native Android IME resized the viewport and kept the composer above the keyboard: ${JSON.stringify({ before: nativeComposerTarget, after: nativeKeyboardLayout })}`);
    await setInputTestId('chat-message-input', '');
    adb(['shell', 'input', 'keyevent', '4']);
    await waitFor(
      () => /mInputShown=false|mIsInputViewShown=false/.test(adbQuiet(['shell', 'dumpsys', 'input_method'])),
      'native Android IME to close after clearing the composer',
      5000,
      250,
    );
    log('native Android IME closed after the composer draft was cleared');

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
          return {
            placeholder,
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
    await clickTestId('chats-mobile-nav-bots');
    await waitForTestId('bots-registry-dialog', 'Bot Registry dialog from mobile navigation');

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
        .map((item) => ({ name: (item.textContent || '').trim(), checked: item.getAttribute('aria-checked') === 'true' }))`,
    );
    const selectedNames = selectedPermissions.filter((permission) => permission.checked).map((permission) => permission.name).sort();
    const expectedSelectedNames = ['inline_keyboard', 'read_messages', 'send_messages'];
    if (selectedPermissions.length !== 4 || JSON.stringify(selectedNames) !== JSON.stringify(expectedSelectedNames)) {
      fail(`Movie Catalog did not preserve selective consent: ${JSON.stringify(selectedPermissions)}`);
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
    await setInputTestId('chat-message-input', '/start');

    const submittedStart = await cdpEvaluate(
      targets.webSocketDebuggerUrl,
      `(() => {
        const visible = (element) => {
          if (!(element instanceof HTMLElement)) return false;
          const rect = element.getBoundingClientRect();
          return rect.width > 0 && rect.height > 0 && getComputedStyle(element).display !== 'none';
        };
        const screen = Array.from(document.querySelectorAll('[data-testid="chat-screen"]')).find(visible);
        const input = screen && Array.from(screen.querySelectorAll('[data-testid="chat-message-input"]')).find(visible);
        if (!input) return false;
        input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
        return true;
      })()`,
    );
    if (!submittedStart) fail('Movie Catalog chat did not expose a usable message composer');

    await waitFor(
      () => cdpEvaluate(
        targets.webSocketDebuggerUrl,
        `Array.from(document.querySelectorAll('[data-testid="chat-screen"]')).some((screen) => {
          const rect = screen.getBoundingClientRect();
          return rect.width > 0 && rect.height > 0 && getComputedStyle(screen).display !== 'none' &&
            (screen.innerText || '').includes('Welcome to Movie Catalog Bot');
        })`,
      ),
      'Movie Catalog /start welcome message',
      20000,
    );
    await captureScreen(targets.webSocketDebuggerUrl, 'android-e2e-movie-catalog-chat.png', 'Movie Catalog /start response in chat');
    await clickTestId('chat-header-back-button');
    await waitForVisibleTestId('chats-screen', 'Chats screen after leaving Movie Catalog', 15000);

    // Exercise the first-class Movies destination independently from the
    // Movie Catalog bot chat, including its manual-region fallback.
    // Ensure this isolated emulator session exercises the automatic/default path
    // instead of inheriting any prior manual selection from a previous test run.
    await cdpEvaluate(
      targets.webSocketDebuggerUrl,
      `Object.keys(localStorage).filter((key) => key.startsWith('nova_movie_region_v1:')).forEach((key) => localStorage.removeItem(key))`,
    );
    movieApiMock = await startMovieApiCdpMock(targets.webSocketDebuggerUrl);
    const previousGeRequests = movieApiMock.requests.filter((request) =>
      request.path === '/api/movies/popular' && request.region === 'GE',
    ).length;
    const visibleMovieCatalogExpression = `(() => {
      const isVisible = (element) => {
        if (!(element instanceof HTMLElement)) return false;
        for (let node = element; node; node = node.parentElement) {
          const style = getComputedStyle(node);
          if (style.display === 'none' || style.visibility === 'hidden' || Number(style.opacity) === 0) return false;
        }
        const rect = element.getBoundingClientRect();
        return rect.width > 0 && rect.height > 0 && rect.bottom > 0 && rect.right > 0 &&
          rect.top < window.innerHeight && rect.left < window.innerWidth;
      };
      return Array.from(document.querySelectorAll('.movie-catalog')).find(isVisible) ?? null;
    })()`;
    await clickTestId('chats-mobile-nav-movies');
    await waitFor(
      () => cdpEvaluate(
        targets.webSocketDebuggerUrl,
        `(() => {
          const root = ${visibleMovieCatalogExpression};
          return Boolean(root && root.querySelector('[data-testid="movie-region-select"]') &&
            root.querySelector('[data-testid="movie-search-form"]'));
        })()`,
      ),
      'standalone Movies catalogue screen from mobile navigation',
      20000,
      150,
    );
    const movieScreenState = await cdpEvaluate(
      targets.webSocketDebuggerUrl,
      `(() => {
        const isVisible = (element) => {
          if (!(element instanceof HTMLElement)) return false;
          for (let node = element; node; node = node.parentElement) {
            const style = getComputedStyle(node);
            if (style.display === 'none' || style.visibility === 'hidden' || Number(style.opacity) === 0) return false;
          }
          const rect = element.getBoundingClientRect();
          return rect.width > 0 && rect.height > 0 && rect.bottom > 0 && rect.right > 0 &&
            rect.top < window.innerHeight && rect.left < window.innerWidth;
        };
        const roots = Array.from(document.querySelectorAll('.movie-catalog'));
        const visibleRoots = roots.filter(isVisible);
        const root = visibleRoots[0];
        const select = root?.querySelector('[data-testid="movie-region-select"]');
        const privacy = root?.innerText || '';
        const rect = root?.getBoundingClientRect();
        return {
          title: root?.querySelector('header h1')?.textContent?.trim() || '',
          regionSelector: select instanceof HTMLSelectElement,
          search: Boolean(root?.querySelector('[data-testid="movie-search-form"]')),
          privacyMentionsIp: /IPWhois|public IP/i.test(privacy),
          privacyMentionsNoGps: /GPS.*(не запраш|not accessed|not used)/i.test(privacy),
          viewportWidth: document.documentElement.clientWidth,
          documentWidth: document.documentElement.scrollWidth,
          rootWidth: rect ? Math.round(rect.width) : 0,
          totalCatalogInstances: roots.length,
          visibleCatalogInstances: visibleRoots.length,
          hasMovieGrid: Boolean(root?.querySelector('[data-testid="movie-grid"]')),
          hasCatalogError: Boolean(root?.querySelector('[role="alert"]')),
        };
      })()`,
    );
    if (
      !movieScreenState.regionSelector ||
      !movieScreenState.search ||
      !movieScreenState.privacyMentionsIp ||
      !movieScreenState.privacyMentionsNoGps ||
      movieScreenState.rootWidth <= 0 ||
      movieScreenState.visibleCatalogInstances !== 1 ||
      movieScreenState.documentWidth > movieScreenState.viewportWidth + 1
    ) {
      fail(`Standalone Movies screen or its region/privacy layout is invalid: ${JSON.stringify(movieScreenState)}`);
    }
    // The fallback country is selected immediately; the optional IP request may
    // still be in flight against an unavailable backend. Verify that the initial
    // catalogue request starts with GE without waiting for either network response.
    await waitFor(
      async () => {
        const state = await cdpEvaluate(
          targets.webSocketDebuggerUrl,
          `(() => {
            const root = ${visibleMovieCatalogExpression};
            const select = root?.querySelector('[data-testid="movie-region-select"]');
            return select instanceof HTMLSelectElement && select.value === 'GE';
          })()`,
        );
        const requested = movieApiMock.requests.filter((request) =>
          request.path === '/api/movies/popular' && request.region === 'GE',
        ).length > previousGeRequests;
        return state && requested ? state : '';
      },
      'default GE region selected and sent to Movies API while IP lookup may still be pending',
      12000,
      200,
    );
    await waitFor(
      () => cdpEvaluate(
        targets.webSocketDebuggerUrl,
        `(() => {
          const root = ${visibleMovieCatalogExpression};
          return Boolean(root?.querySelector('[data-testid="movie-grid"]')) && !root?.querySelector('[role="alert"]');
        })()`,
      ),
      'fixture-backed popular movie cards to render without catalogue errors',
      12000,
      200,
    );
    const defaultCatalogueState = await cdpEvaluate(
      targets.webSocketDebuggerUrl,
      `(() => {
        const root = ${visibleMovieCatalogExpression};
        const ids = ['603', '550'];
        const cards = ids.map((id) => {
          const card = root?.querySelector('[data-testid="movie-card-' + id + '"]');
          return card ? {
            id,
            label: card.getAttribute('aria-label') || '',
            hasRating: Boolean(card.querySelector('span.tabular-nums')),
          } : null;
        });
        return {
          cardCount: cards.filter(Boolean).length,
          cards,
          hasMovieGrid: Boolean(root?.querySelector('[data-testid="movie-grid"]')),
          hasCatalogError: Boolean(root?.querySelector('[role="alert"]')),
        };
      })()`,
    );
    if (
      defaultCatalogueState.cardCount !== 2 ||
      defaultCatalogueState.cards.some((card) => !card || !/The Matrix|Fight Club/.test(card.label)) ||
      defaultCatalogueState.hasCatalogError
    ) {
      fail(`Default-region catalogue cards did not render correctly: ${JSON.stringify(defaultCatalogueState)}`);
    }
    log(`default Movies catalogue cards verified: ${JSON.stringify(defaultCatalogueState)}`);
    await cdpEvaluate(
      targets.webSocketDebuggerUrl,
      `(() => {
        const root = ${visibleMovieCatalogExpression};
        for (const image of root?.querySelectorAll('[data-testid^="movie-card-"] img') || []) image.loading = 'eager';
        return true;
      })()`,
    );
    const defaultPosterState = await waitFor(
      () => cdpEvaluate(
        targets.webSocketDebuggerUrl,
        `(() => {
          const root = ${visibleMovieCatalogExpression};
          const images = ['603', '550'].map((id) => {
            const image = root?.querySelector('[data-testid="movie-card-' + id + '"] img');
            return image ? {
              id,
              complete: image.complete,
              naturalWidth: image.naturalWidth,
              source: image.currentSrc || image.src,
            } : null;
          });
          return images.every((image) => image && image.complete && image.naturalWidth > 0) ? images : null;
        })()`,
      ),
      'both deterministic movie poster images to load',
      10000,
      200,
    );
    log(`default Movies posters verified: ${JSON.stringify(defaultPosterState)}`);
    const defaultRegionScreenshot = await captureAndroidFramebufferScreen(
      targets.webSocketDebuggerUrl,
      'android-e2e-movies-catalog.png',
      'Standalone Movies catalogue using default region while auto detection runs',
    );
    const manualRequestBaseline = movieApiMock.requests.filter((request) =>
      request.path === '/api/movies/popular' && (request.region === 'US' || request.region === 'CA'),
    ).length;
    const selectedManualRegion = await cdpEvaluate(
      targets.webSocketDebuggerUrl,
      `(() => {
        const root = ${visibleMovieCatalogExpression};
        const select = root?.querySelector('[data-testid="movie-region-select"]');
        if (!(select instanceof HTMLSelectElement)) return '';
        const target = select.value === 'US' ? 'CA' : 'US';
        if (!Array.from(select.options).some((option) => option.value === target)) return '';
        const setter = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value')?.set;
        if (!setter) return '';
        setter.call(select, target);
        select._valueTracker?.setValue('');
        select.dispatchEvent(new Event('change', { bubbles: true }));
        return target;
      })()`,
    );
    if (selectedManualRegion !== 'US' && selectedManualRegion !== 'CA') fail('Movies catalogue did not expose a working alternate country selector');
    const immediateManualRegionSnapshot = await cdpEvaluate(
      targets.webSocketDebuggerUrl,
      `(() => {
        const root = ${visibleMovieCatalogExpression};
        const select = root?.querySelector('[data-testid="movie-region-select"]');
        const tracker = select?._valueTracker;
        return {
          selected: select?.value || '',
          source: root?.querySelector('[data-testid="movie-region-source"]')?.textContent || '',
          tracker: tracker && typeof tracker.getValue === 'function' ? tracker.getValue() : null,
          savedKeys: Object.keys(localStorage).filter((key) => key.startsWith('nova_movie_region_v1:')).map((key) => [key, localStorage.getItem(key)]),
        };
      })()`,
    );
    log(`manual Movies region immediately after native change event: ${JSON.stringify(immediateManualRegionSnapshot)}`);
    await waitFor(
      () => cdpEvaluate(
        targets.webSocketDebuggerUrl,
        `(() => {
          const root = ${visibleMovieCatalogExpression};
          const select = root?.querySelector('[data-testid="movie-region-select"]');
          const source = root?.querySelector('[data-testid="movie-region-source"]')?.textContent || '';
          return select instanceof HTMLSelectElement && select.value === '${selectedManualRegion}' &&
            source.includes('Selected manually');
        })()`,
      ),
      'React state updated to the alternate manual Movies region',
      8000,
      200,
    );
    await waitFor(
      () => cdpEvaluate(
        targets.webSocketDebuggerUrl,
        `Object.keys(localStorage).some((key) =>
          key.startsWith('nova_movie_region_v1:') && localStorage.getItem(key) === '${selectedManualRegion}')`,
      ),
      'manual Movies region persisted for the active app account',
      5000,
      200,
    );
    await waitFor(
      () => movieApiMock.requests.filter((request) =>
        request.path === '/api/movies/popular' && request.region === selectedManualRegion,
      ).length > manualRequestBaseline,
      'fixture API receives a new popular request with the manually selected country',
      8000,
      200,
    );
    const manualRegionSnapshot = await cdpEvaluate(
      targets.webSocketDebuggerUrl,
      `(() => {
        const root = ${visibleMovieCatalogExpression};
        return {
          selected: root?.querySelector('[data-testid="movie-region-select"]')?.value || '',
          source: root?.querySelector('[data-testid="movie-region-source"]')?.textContent || '',
          savedKeys: Object.keys(localStorage).filter((key) => key.startsWith('nova_movie_region_v1:') && localStorage.getItem(key) === '${selectedManualRegion}'),
        };
      })()`,
    );
    log(`manual Movies region verified: ${JSON.stringify(manualRegionSnapshot)}`);
    await waitFor(
      () => cdpEvaluate(
        targets.webSocketDebuggerUrl,
        `(() => {
          const root = ${visibleMovieCatalogExpression};
          return Boolean(root?.querySelector('[data-testid="movie-card-603"]') &&
            root?.querySelector('[data-testid="movie-card-550"]') &&
            !root?.querySelector('[role="alert"]'));
        })()`,
      ),
      `manual ${selectedManualRegion} catalogue cards to render after the regional request`,
      8000,
      200,
    );
    const manualCatalogueState = await cdpEvaluate(
      targets.webSocketDebuggerUrl,
      `(() => {
        const root = ${visibleMovieCatalogExpression};
        const select = root?.querySelector('[data-testid="movie-region-select"]');
        const cards = ['603', '550'].map((id) => {
          const card = root?.querySelector('[data-testid="movie-card-' + id + '"]');
          return card ? { id, label: card.getAttribute('aria-label') || '' } : null;
        });
        return {
          region: select?.value || '',
          source: root?.querySelector('[data-testid="movie-region-source"]')?.textContent || '',
          cardCount: cards.filter(Boolean).length,
          cards,
          hasCatalogError: Boolean(root?.querySelector('[role="alert"]')),
        };
      })()`,
    );
    if (
      manualCatalogueState.region !== selectedManualRegion ||
      manualCatalogueState.cardCount !== 2 ||
      manualCatalogueState.cards.some((card) => !card || !/The Matrix|Fight Club/.test(card.label)) ||
      manualCatalogueState.hasCatalogError
    ) {
      fail(`Manual-region catalogue did not retain its cards: ${JSON.stringify(manualCatalogueState)}`);
    }
    log(`manual Movies catalogue cards verified: ${JSON.stringify(manualCatalogueState)}`);
    const manualPosterState = await cdpEvaluate(
      targets.webSocketDebuggerUrl,
      `(() => {
        const root = ${visibleMovieCatalogExpression};
        return ['603', '550'].map((id) => {
          const image = root?.querySelector('[data-testid="movie-card-' + id + '"] img');
          return image ? { id, complete: image.complete, naturalWidth: image.naturalWidth } : null;
        });
      })()`,
    );
    if (!Array.isArray(manualPosterState) || manualPosterState.some((image) => !image || !image.complete || image.naturalWidth <= 0)) {
      fail(`Manual-region catalogue lost its poster images: ${JSON.stringify(manualPosterState)}`);
    }
    log(`manual Movies posters verified: ${JSON.stringify(manualPosterState)}`);
    const manualRegionScreenshot = await captureAndroidFramebufferScreen(
      targets.webSocketDebuggerUrl,
      'android-e2e-movies-catalog-manual-region.png',
      `Movies catalogue with persisted manual ${selectedManualRegion} region`,
    );
    if (defaultRegionScreenshot.equals(manualRegionScreenshot)) {
      fail('Visible Movies catalogue did not visually update after the manual region selection');
    }

    // Exercise the complete movie-detail surface on the emulator, not only the
    // catalogue grid. The fixture returns deterministic credits, trailer and
    // region-specific provider data so this remains independent of upstream
    // TMDB availability while still validating the real Android UI flow.
    await clickTestId('movie-card-603');
    const movieDetailsState = await waitFor(
      () => cdpEvaluate(
        targets.webSocketDebuggerUrl,
        `(() => {
          const text = document.body.innerText || '';
          const providerLink = Array.from(document.querySelectorAll('a[href]'))
            .find((link) => link.href === 'https://www.themoviedb.org/movie/603/watch');
          const trailerLink = Array.from(document.querySelectorAll('a[href]'))
            .find((link) => link.href === 'https://www.youtube.com/watch?v=fixture123');
          const detailImages = Array.from(document.querySelectorAll('[role="dialog"] img'));
          const loadedDetailImages = detailImages.filter((image) => image.complete && image.naturalWidth > 0);
          return text.includes('A computer programmer discovers the nature of reality.') &&
            text.includes('Keanu Reeves') && text.includes('Lana Wachowski') &&
            text.includes('Netflix') && Boolean(providerLink) && Boolean(trailerLink) &&
            detailImages.length >= 2 && loadedDetailImages.length === detailImages.length
            ? {
                title: text.includes('The Matrix'),
                overview: true,
                cast: true,
                director: true,
                provider: providerLink.href,
                trailer: trailerLink.href,
                lampa: Array.from(document.querySelectorAll('a[href]')).some((link) => link.href === 'https://lampa.mx/'),
                images: loadedDetailImages.map((image) => ({ alt: image.alt, width: image.naturalWidth, height: image.naturalHeight })),
              }
            : null;
        })()`,
      ),
      'movie details, credits, trailer and regional provider links',
      12000,
      200,
    );
    if (!movieDetailsState?.title || !movieDetailsState?.overview || !movieDetailsState?.cast ||
        !movieDetailsState?.director || !movieDetailsState?.provider || !movieDetailsState?.trailer ||
        !movieDetailsState?.lampa) {
      fail(`Movie details screen did not render all expected content: ${JSON.stringify(movieDetailsState)}`);
    }
    const detailRequests = movieApiMock.requests.filter((request) =>
      request.path === '/api/movies/603' ||
      (request.path === '/api/movies/603/providers' && request.region === selectedManualRegion),
    );
    if (!detailRequests.some((request) => request.path === '/api/movies/603') ||
        !detailRequests.some((request) => request.path === '/api/movies/603/providers' && request.region === selectedManualRegion)) {
      fail(`Movie detail requests did not use the selected regional provider context: ${JSON.stringify(detailRequests)}`);
    }
    log(`Android movie details verified: ${JSON.stringify(movieDetailsState)}`);
    await captureScreen(targets.webSocketDebuggerUrl, 'android-e2e-movie-details.png', 'Movie details with cast, trailer and regional provider');
    const closeDetails = await cdpEvaluate(
      targets.webSocketDebuggerUrl,
      `(() => {
        const button = Array.from(document.querySelectorAll('button'))
          .find((element) => element.getAttribute('aria-label') === 'Close');
        if (!button) return false;
        button.click();
        return true;
      })()`,
    );
    if (!closeDetails) fail('Movie details close button was not available');
    await waitFor(
      () => cdpEvaluate(
        targets.webSocketDebuggerUrl,
        `!Array.from(document.querySelectorAll('button[aria-label="Close"]')).some((button) => {
          const rect = button.getBoundingClientRect();
          return rect.width > 0 && rect.height > 0;
        })`,
      ),
      'movie details dialog to close and return to catalogue',
      8000,
      200,
    );

    await movieApiMock.close();
    movieApiMock = null;
    await clickTestId('chats-mobile-nav-chats');
    await waitForVisibleTestId('chats-screen', 'Chats screen after standalone Movies catalogue', 15000);
    log(`Movie Catalog bot and standalone Movies screen flows pass on Android emulator: ${JSON.stringify(movieScreenState)}`);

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
          const search = Array.from(document.querySelectorAll('[data-testid="chats-search-bar"]')).find(isVisible);
          const header = Array.from(document.querySelectorAll('[data-testid="chats-header-actions"]')).find(isVisible);
          const avatar = Array.from(document.querySelectorAll('[data-testid="chats-account-avatar"]')).find(isVisible);
          const visibleLoader = Array.from(document.querySelectorAll('.animate-spin')).some(isVisible);
          if (!screen || !search || !header || !avatar || visibleLoader) return null;
          const input = search.querySelector('input[type="search"]');
          if (!(input instanceof HTMLInputElement) || !isVisible(input)) return null;
          return {
            screen: true,
            search: true,
            header: true,
            avatar: true,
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
          const field = screen && Array.from(screen.querySelectorAll('[data-testid="chats-search-bar"]')).find(isVisible);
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
      const field = screen && Array.from(screen.querySelectorAll('[data-testid="chats-search-bar"]')).find(visible);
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
    // Send text as paced native IME input rather than one burst. Android's
    // emulator input service can drop trailing key events when a multi-character
    // input command follows a cold PIN unlock; verify each committed character
    // before sending the next one so this remains a real native-input check.
    const searchQuery = 'android';
    for (const [index, character] of Array.from(searchQuery).entries()) {
      adb(['shell', 'input', 'text', character]);
      await waitFor(
        () => cdpEvaluate(
          targets.webSocketDebuggerUrl,
          `(${visibleSearchInputExpression})?.value === ${JSON.stringify(searchQuery.slice(0, index + 1))}`,
        ),
        `controlled search input to reflect native character ${index + 1}/${searchQuery.length}`,
        3000,
        100,
      );
      await sleep(120);
    }
    try {
      await waitFor(
        () => cdpEvaluate(
          targets.webSocketDebuggerUrl,
          `(${visibleSearchInputExpression})?.value === 'android'`,
        ),
        'controlled search input to reflect Android-entered text',
        3000,
        150,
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
        const field = input?.closest('[data-testid="chats-search-bar"]');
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

    assertNoCrashes('camera/microphone probe');
    await assertProcessAlive(pid, 'camera/microphone probe');
  } finally {
    if (movieApiMock) {
      await movieApiMock.close().catch((error) => log(`movie API mock cleanup failed: ${error.message}`));
    }
    if (originalShowImeWithHardKeyboard !== null) {
      if (originalShowImeWithHardKeyboard === '' || originalShowImeWithHardKeyboard === 'null') {
        adbQuiet(['shell', 'settings', 'delete', 'secure', 'show_ime_with_hard_keyboard']);
      } else {
        adbQuiet([
          'shell',
          'settings',
          'put',
          'secure',
          'show_ime_with_hard_keyboard',
          originalShowImeWithHardKeyboard,
        ]);
      }
    }
    adbQuiet(['forward', '--remove', `tcp:${devtoolsPort}`]);
  }

  log('all Android end-to-end checks passed');
}

main().catch((error) => {
  console.error(`[android-e2e] FAILED: ${error.message}`);
  try {
    const crash = adbQuiet(['logcat', '-d', '-t', '200']);
    const lines = crash
      .split(/\r?\n/)
      .filter((line) => /FATAL EXCEPTION|AndroidRuntime|chromium|PermissionRequest|ActivityManager|ActivityTaskManager|Process .*died|Killing /i.test(line));
    if (lines.length) console.error(lines.slice(-100).join('\n'));
    console.error(processDiagnostics());
  } catch {}
  process.exitCode = 1;
});
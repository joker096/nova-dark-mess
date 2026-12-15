#!/usr/bin/env node
/**
 * Validate the one-source icon pipeline across Android, iOS, Tauri desktop and PWA.
 * Android adaptive foregrounds must remain within the platform's 66/108dp safe zone.
 */
import sharp from 'sharp';
import { readFile } from 'node:fs/promises';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const RES = path.join(ROOT, 'src-tauri/gen/android/app/src/main/res');
const ICONS = path.join(ROOT, 'src-tauri/icons');
const PUBLIC = path.join(ROOT, 'public');
const IOS_ICONSET = path.join(ROOT, 'src-tauri/gen/apple/Assets.xcassets/AppIcon.appiconset');
const MANIFEST = path.join(ROOT, 'src-tauri/gen/android/app/src/main/AndroidManifest.xml');
const DENSITIES = { mdpi: 1, hdpi: 1.5, xhdpi: 2, xxhdpi: 3, xxxhdpi: 4 };
const SAFE_ZONE_DP = 66;
const ADAPTIVE_DP = 108;
const LEGACY_DP = 48;
const DARK = [11, 12, 16];
const CENTER_TOLERANCE = 2;
const errors = [];
const check = (condition, message) => { if (!condition) errors.push(message); };

async function pixels(file) {
  const { data, info } = await sharp(file).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  return { data, info };
}
function alphaAt(image, x, y) {
  return image.data[(y * image.info.width + x) * 4 + 3];
}
function alphaBounds(image) {
  let left = image.info.width, top = image.info.height, right = -1, bottom = -1;
  for (let y = 0; y < image.info.height; y += 1) {
    for (let x = 0; x < image.info.width; x += 1) {
      if (alphaAt(image, x, y) > 8) {
        left = Math.min(left, x); top = Math.min(top, y);
        right = Math.max(right, x); bottom = Math.max(bottom, y);
      }
    }
  }
  return right < 0 ? null : { left, top, width: right - left + 1, height: bottom - top + 1 };
}
function artworkBounds(image) {
  let left = image.info.width, top = image.info.height, right = -1, bottom = -1;
  for (let y = 0; y < image.info.height; y += 1) {
    for (let x = 0; x < image.info.width; x += 1) {
      const offset = (y * image.info.width + x) * 4;
      const [r, g, b, a] = image.data.subarray(offset, offset + 4);
      if (a > 8 && (Math.abs(r - DARK[0]) > 30 || Math.abs(g - DARK[1]) > 30 || Math.abs(b - DARK[2]) > 30)) {
        left = Math.min(left, x); top = Math.min(top, y);
        right = Math.max(right, x); bottom = Math.max(bottom, y);
      }
    }
  }
  return right < 0 ? null : { left, top, width: right - left + 1, height: bottom - top + 1 };
}
function checkCentered(box, size, label) {
  check(Math.abs(box.left + box.width / 2 - size / 2) <= CENTER_TOLERANCE, `${label}: artwork is horizontally off-centre`);
  check(Math.abs(box.top + box.height / 2 - size / 2) <= CENTER_TOLERANCE, `${label}: artwork is vertically off-centre`);
}
async function checkSize(file, expected, label) {
  const image = await pixels(file);
  check(image.info.width === expected && image.info.height === expected,
    `${label}: expected ${expected}×${expected}, got ${image.info.width}×${image.info.height}`);
  return image;
}
async function checkDensity(density, factor) {
  const dir = path.join(RES, `mipmap-${density}`);
  const legacySize = Math.round(LEGACY_DP * factor);
  const adaptiveSize = Math.round(ADAPTIVE_DP * factor);
  const safePx = Math.ceil(SAFE_ZONE_DP * factor) + 1;

  const foreground = await checkSize(path.join(dir, 'ic_launcher_foreground.png'), adaptiveSize, `mipmap-${density}/foreground`);
  const fgBox = alphaBounds(foreground);
  check(Boolean(fgBox), `mipmap-${density}/foreground: no visible pixels`);
  if (fgBox) {
    check(Math.max(fgBox.width, fgBox.height) <= safePx,
      `mipmap-${density}/foreground: artwork exceeds the ${safePx}px safe zone`);
    checkCentered(fgBox, adaptiveSize, `mipmap-${density}/foreground`);
  }

  const monochrome = await checkSize(path.join(dir, 'ic_launcher_monochrome.png'), adaptiveSize, `mipmap-${density}/monochrome`);
  const monoBox = alphaBounds(monochrome);
  check(Boolean(monoBox), `mipmap-${density}/monochrome: no visible pixels`);
  if (monoBox) {
    check(Math.max(monoBox.width, monoBox.height) <= safePx,
      `mipmap-${density}/monochrome: artwork exceeds the ${safePx}px safe zone`);
    checkCentered(monoBox, adaptiveSize, `mipmap-${density}/monochrome`);
    for (let i = 0; i < monochrome.data.length; i += 4) {
      if (monochrome.data[i + 3] > 8) {
        check(monochrome.data[i] === 255 && monochrome.data[i + 1] === 255 && monochrome.data[i + 2] === 255,
          `mipmap-${density}/monochrome: non-white pixel in the themed layer`);
        break;
      }
    }
  }

  const square = await checkSize(path.join(dir, 'ic_launcher.png'), legacySize, `mipmap-${density}/legacy`);
  check([0, legacySize - 1].every((x) => [0, legacySize - 1].every((y) => alphaAt(square, x, y) === 255)),
    `mipmap-${density}/legacy: square background must be fully opaque`);
  const squareBox = artworkBounds(square);
  check(Boolean(squareBox), `mipmap-${density}/legacy: no visible artwork`);
  if (squareBox) {
    check(Math.max(squareBox.width, squareBox.height) <= Math.round(0.84 * legacySize),
      `mipmap-${density}/legacy: logo too large for its canvas`);
    checkCentered(squareBox, legacySize, `mipmap-${density}/legacy`);
  }

  const round = await checkSize(path.join(dir, 'ic_launcher_round.png'), legacySize, `mipmap-${density}/round`);
  check([[0,0],[legacySize-1,0],[0,legacySize-1],[legacySize-1,legacySize-1]]
    .every(([x,y]) => alphaAt(round, x, y) === 0),
    `mipmap-${density}/round: corners must be transparent outside the circular background`);
  check(alphaAt(round, Math.floor(legacySize/2), Math.floor(legacySize/2)) > 250,
    `mipmap-${density}/round: center must be opaque`);
  const roundBox = artworkBounds(round);
  check(Boolean(roundBox), `mipmap-${density}/round: no visible artwork`);
  if (roundBox) {
    check(Math.max(roundBox.width, roundBox.height) <= Math.round(0.66 * legacySize),
      `mipmap-${density}/round: logo exceeds the circular safe area`);
    checkCentered(roundBox, legacySize, `mipmap-${density}/round`);
  }
}

const sourceSvg = await readFile(path.join(PUBLIC, 'icons/icon-dark.svg'), 'utf8');
check(sourceSvg.includes('Mess&amp;Anger') && sourceSvg.includes('viewBox="-2 -19 213 213"'),
  'Master SVG must carry the Mess&Anger name and square viewBox');
check(sourceSvg.includes('fill="#FFFFFF"') && sourceSvg.includes('fill="#E11D48"'),
  'Master SVG must use the white/rose brand palette');

const manifest = await readFile(MANIFEST, 'utf8');
check(manifest.includes('android:roundIcon="@mipmap/ic_launcher_round"'),
  'Android manifest does not reference the round launcher icon');
for (const file of ['ic_launcher.xml', 'ic_launcher_round.xml']) {
  const xml = await readFile(path.join(RES, 'mipmap-anydpi-v26', file), 'utf8');
  for (const layer of ['foreground', 'background', 'monochrome']) {
    check(xml.includes(`<${layer}`) , `mipmap-anydpi-v26/${file}: missing ${layer} layer`);
  }
  check(xml.includes('@mipmap/ic_launcher_monochrome'),
    `mipmap-anydpi-v26/${file}: monochrome must use the generated bitmap layer`);
}
const background = await readFile(path.join(RES, 'values/ic_launcher_background.xml'), 'utf8');
check(background.includes('#0B0C10'), 'Android adaptive background must be #0B0C10');

for (const [density, factor] of Object.entries(DENSITIES)) await checkDensity(density, factor);

// Tauri desktop formats.
for (const [file, size] of [['32x32.png',32],['128x128.png',128],['128x128@2x.png',256],['icon.png',512],['app-icon.png',1024]]) {
  await checkSize(path.join(ICONS, file), size, `Tauri ${file}`);
}
const ico = await readFile(path.join(ICONS, 'icon.ico'));
check(ico.readUInt16LE(0) === 0 && ico.readUInt16LE(2) === 1, 'Tauri ICO header is invalid');
const icns = await readFile(path.join(ICONS, 'icon.icns'));
check(icns.toString('ascii', 0, 4) === 'icns', 'Tauri ICNS header is invalid');
check(icns.readUInt32BE(4) === icns.length, 'Tauri ICNS length header is invalid');

// Browser/PWA formats and Apple touch icon.
await checkSize(path.join(PUBLIC, 'icon-192.png'), 192, 'PWA 192px icon');
await checkSize(path.join(PUBLIC, 'icon-512.png'), 512, 'PWA 512px icon');
await checkSize(path.join(PUBLIC, 'apple-touch-icon.png'), 180, 'Apple touch icon');
const favicon = await readFile(path.join(PUBLIC, 'favicon.ico'));
check(favicon.readUInt16LE(0) === 0 && favicon.readUInt16LE(2) === 1, 'Browser favicon ICO header is invalid');

// iOS App Store asset catalogue.
const iosContents = JSON.parse(await readFile(path.join(IOS_ICONSET, 'Contents.json'), 'utf8'));
check(Array.isArray(iosContents.images) && iosContents.images.length >= 18, 'iOS AppIcon set is incomplete');
const filenames = new Set();
for (const item of iosContents.images ?? []) {
  check(Boolean(item.filename) && !filenames.has(item.filename), `iOS AppIcon has a missing or duplicate filename: ${item.filename}`);
  filenames.add(item.filename);
  if (item.filename) {
    const file = path.join(IOS_ICONSET, item.filename);
    try {
      const metadata = await sharp(file).metadata();
      const expected = item.idiom === 'ios-marketing' ? 1024 :
        Math.round(parseFloat(item.size.split('x')[0]) * Number(item.scale.replace('x','')));
      check(metadata.width === expected && metadata.height === expected,
        `iOS AppIcon ${item.filename}: expected ${expected}×${expected}`);
    } catch {
      check(false, `iOS AppIcon image is missing or unreadable: ${item.filename}`);
    }
  }
}
check(iosContents.images?.some((item) => item.idiom === 'ios-marketing' && item.size === '1024x1024'),
  'iOS App Store 1024px icon is missing');

if (errors.length) {
  console.error(`Icon audit failed (${errors.length}):`);
  for (const error of errors) console.error(`  ✗ ${error}`);
  process.exit(1);
}
console.log('Icon audit passed: Android 5 densities + adaptive/round/monochrome, iOS 18 sizes, Tauri ICO/ICNS/PNG, PWA and browser icons.');

#!/usr/bin/env node
/**
 * Generate every shipped app icon from the single branded SVG source.
 * Android adaptive foregrounds stay inside the 66dp safe zone on a 108dp
 * canvas. iOS, PWA, Windows and macOS assets share the same mark and palette.
 */
import sharp from 'sharp';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const SOURCE = path.join(ROOT, 'public/icons/icon-dark.svg');
const ANDROID_RES = path.join(ROOT, 'src-tauri/gen/android/app/src/main/res');
const IOS_ICONSET = path.join(ROOT, 'src-tauri/gen/apple/Assets.xcassets/AppIcon.appiconset');
const DARK = { r: 11, g: 12, b: 16, alpha: 1 };
const TRANSPARENT = { r: 0, g: 0, b: 0, alpha: 0 };
const DENSITIES = { mdpi: 1, hdpi: 1.5, xhdpi: 2, xxhdpi: 3, xxxhdpi: 4 };

async function ensureDir(dir) {
  await mkdir(dir, { recursive: true });
}

async function alphaBounds(buffer) {
  const { data, info } = await sharp(buffer).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  let left = info.width, top = info.height, right = -1, bottom = -1;
  for (let y = 0; y < info.height; y += 1) {
    for (let x = 0; x < info.width; x += 1) {
      if (data[(y * info.width + x) * 4 + 3] > 8) {
        left = Math.min(left, x); top = Math.min(top, y);
        right = Math.max(right, x); bottom = Math.max(bottom, y);
      }
    }
  }
  if (right < 0) throw new Error('The master SVG contains no visible artwork.');
  return { left, top, width: right - left + 1, height: bottom - top + 1 };
}

function backgroundSvg(size, shape) {
  const fill = `#${DARK.r.toString(16).padStart(2,'0')}${DARK.g.toString(16).padStart(2,'0')}${DARK.b.toString(16).padStart(2,'0')}`;
  const geometry = shape === 'round'
    ? `<circle cx="${size / 2}" cy="${size / 2}" r="${size / 2}" fill="${fill}"/>`
    : `<rect width="${size}" height="${size}" fill="${fill}"/>`;
  return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">${geometry}</svg>`);
}

async function renderIcon(size, ratio = 0.72, shape = 'square', logo) {
  const maxDim = Math.max(1, Math.round(size * ratio));
  const scale = Math.min(maxDim / logo.width, maxDim / logo.height);
  const width = Math.max(1, Math.round(logo.width * scale));
  const height = Math.max(1, Math.round(logo.height * scale));
  const resized = await sharp(logo.buffer).resize(width, height, { fit: 'fill' }).png().toBuffer();
  const base = shape === 'transparent'
    ? sharp({ create: { width: size, height: size, channels: 4, background: TRANSPARENT } })
    : sharp(backgroundSvg(size, shape));
  return base
    .composite([{ input: resized, left: Math.floor((size - width) / 2), top: Math.floor((size - height) / 2) }])
    .png()
    .toBuffer();
}

async function renderMonochrome(size, logo) {
  const png = await renderIcon(size, 0.56, 'transparent', logo);
  const { data, info } = await sharp(png).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] > 0) data[i] = data[i + 1] = data[i + 2] = 255;
  }
  return sharp(data, { raw: info }).png().toBuffer();
}

function makeIco(entries) {
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(entries.length, 4);
  const directory = [];
  let offset = 6 + entries.length * 16;
  for (const { size, png } of entries) {
    const row = Buffer.alloc(16);
    row.writeUInt8(size === 256 ? 0 : size, 0);
    row.writeUInt8(size === 256 ? 0 : size, 1);
    row.writeUInt8(0, 2);
    row.writeUInt8(0, 3);
    row.writeUInt16LE(1, 4);
    row.writeUInt16LE(32, 6);
    row.writeUInt32LE(png.length, 8);
    row.writeUInt32LE(offset, 12);
    directory.push(row);
    offset += png.length;
  }
  return Buffer.concat([header, ...directory, ...entries.map((entry) => entry.png)]);
}

function makeIcns(entries) {
  const chunks = entries.map(({ type, png }) => {
    const header = Buffer.alloc(8);
    header.write(type, 0, 4, 'ascii');
    header.writeUInt32BE(png.length + 8, 4);
    return Buffer.concat([header, png]);
  });
  const body = Buffer.concat(chunks);
  const header = Buffer.alloc(8);
  header.write('icns', 0, 4, 'ascii');
  header.writeUInt32BE(body.length + 8, 4);
  return Buffer.concat([header, body]);
}

const svg = await sharp(SOURCE).png().toBuffer();
const bounds = await alphaBounds(svg);
const logo = {
  width: bounds.width,
  height: bounds.height,
  buffer: await sharp(svg).extract(bounds).png().toBuffer(),
};
console.log(`Master icon: ${path.relative(ROOT, SOURCE)} (${bounds.width}×${bounds.height} visible artwork)`);

// Android launcher assets: density-specific legacy, round, adaptive and themed layers.
for (const [density, factor] of Object.entries(DENSITIES)) {
  const dir = path.join(ANDROID_RES, `mipmap-${density}`);
  await ensureDir(dir);
  const legacy = Math.round(48 * factor);
  const adaptive = Math.round(108 * factor);
  await writeFile(path.join(dir, 'ic_launcher.png'), await renderIcon(legacy, 0.76, 'square', logo));
  await writeFile(path.join(dir, 'ic_launcher_round.png'), await renderIcon(legacy, 0.58, 'round', logo));
  await writeFile(path.join(dir, 'ic_launcher_foreground.png'), await renderIcon(adaptive, 0.56, 'transparent', logo));
  await writeFile(path.join(dir, 'ic_launcher_monochrome.png'), await renderMonochrome(adaptive, logo));
  console.log(`Android ${density}: ${legacy}px legacy / ${adaptive}px adaptive + monochrome`);
}

await ensureDir(path.join(ANDROID_RES, 'mipmap-anydpi-v26'));
const adaptiveXml = `<?xml version="1.0" encoding="utf-8"?>
<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
  <foreground android:drawable="@mipmap/ic_launcher_foreground"/>
  <background android:drawable="@color/ic_launcher_background"/>
  <monochrome android:drawable="@mipmap/ic_launcher_monochrome"/>
</adaptive-icon>
`;
await writeFile(path.join(ANDROID_RES, 'mipmap-anydpi-v26/ic_launcher.xml'), adaptiveXml);
await writeFile(path.join(ANDROID_RES, 'mipmap-anydpi-v26/ic_launcher_round.xml'), adaptiveXml);
await ensureDir(path.join(ANDROID_RES, 'values'));
await writeFile(path.join(ANDROID_RES, 'values/ic_launcher_background.xml'),
  '<?xml version="1.0" encoding="utf-8"?>\n<resources>\n  <color name="ic_launcher_background">#0B0C10</color>\n</resources>\n');

// Tauri desktop/master icons. All raster sizes are rendered from the same vector.
const tauriDir = path.join(ROOT, 'src-tauri/icons');
await ensureDir(tauriDir);
const tauriSizes = [16, 32, 48, 64, 128, 256, 512, 1024];
const tauriPngs = new Map();
for (const size of tauriSizes) tauriPngs.set(size, await renderIcon(size, 0.72, 'square', logo));
await writeFile(path.join(tauriDir, '32x32.png'), tauriPngs.get(32));
await writeFile(path.join(tauriDir, '128x128.png'), tauriPngs.get(128));
await writeFile(path.join(tauriDir, '128x128@2x.png'), tauriPngs.get(256));
await writeFile(path.join(tauriDir, 'icon.png'), tauriPngs.get(512));
await writeFile(path.join(tauriDir, 'app-icon.png'), tauriPngs.get(1024));
await writeFile(path.join(tauriDir, 'icon.ico'),
  makeIco([16, 32, 48, 64, 128, 256].map((size) => ({ size, png: tauriPngs.get(size) }))));
await writeFile(path.join(tauriDir, 'icon.icns'), makeIcns([
  { type: 'ic07', png: tauriPngs.get(128) },
  { type: 'ic08', png: tauriPngs.get(256) },
  { type: 'ic09', png: tauriPngs.get(512) },
  { type: 'ic10', png: tauriPngs.get(1024) },
]));

// PWA and browser icons.
const publicIcons = path.join(ROOT, 'public');
await writeFile(path.join(publicIcons, 'icon-192.png'), await renderIcon(192, 0.72, 'square', logo));
await writeFile(path.join(publicIcons, 'icon-512.png'), await renderIcon(512, 0.72, 'square', logo));
await writeFile(path.join(publicIcons, 'apple-touch-icon.png'), await renderIcon(180, 0.72, 'square', logo));
const faviconEntries = await Promise.all([16, 32, 48].map(async (size) => ({
  size, png: await renderIcon(size, 0.78, 'square', logo),
})));
await writeFile(path.join(publicIcons, 'favicon.ico'), makeIco(faviconEntries));
await writeFile(path.join(publicIcons, 'favicon.png'), await renderIcon(32, 0.78, 'square', logo));

// iOS App Store asset catalogue. Tauri's iOS project consumes this app-icon set.
await ensureDir(IOS_ICONSET);
const iosDefinitions = [
  ['iphone','20x20','2x',40], ['iphone','20x20','3x',60],
  ['iphone','29x29','2x',58], ['iphone','29x29','3x',87],
  ['iphone','40x40','2x',80], ['iphone','40x40','3x',120],
  ['iphone','60x60','2x',120], ['iphone','60x60','3x',180],
  ['ipad','20x20','1x',20], ['ipad','20x20','2x',40],
  ['ipad','29x29','1x',29], ['ipad','29x29','2x',58],
  ['ipad','40x40','1x',40], ['ipad','40x40','2x',80],
  ['ipad','76x76','1x',76], ['ipad','76x76','2x',152],
  ['ipad','83.5x83.5','2x',167],
  ['ios-marketing','1024x1024','1x',1024],
];
const iosImages = [];
for (const [idiom, size, scale, pixels] of iosDefinitions) {
  const filename = `AppIcon-${idiom}-${size.replace(/[^0-9]/g, '')}-${scale}.png`;
  await writeFile(path.join(IOS_ICONSET, filename), await renderIcon(pixels, 0.72, 'square', logo));
  iosImages.push({ idiom, size, scale, filename });
}
await writeFile(path.join(IOS_ICONSET, 'Contents.json'), JSON.stringify({
  images: iosImages,
  info: { author: 'xcode', version: 1 },
}, null, 2) + '\n');

console.log('Generated Android, iOS, Tauri desktop, browser and PWA icons from one master SVG.');

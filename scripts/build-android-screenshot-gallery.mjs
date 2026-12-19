import { access, mkdir } from 'node:fs/promises';
import { join } from 'node:path';

const SCREENSHOT_DIR = 'artifacts/android-ui-review';
await mkdir(SCREENSHOT_DIR, { recursive: true });

const captures = [
  ['android-e2e-welcome.png', 'Welcome · Dark obsidian'],
  ['android-e2e-welcome-light.png', 'Welcome · Light warm ivory'],
  ['android-e2e-nickname.png', 'Nickname · Dark obsidian'],
  ['android-e2e-nickname-light.png', 'Nickname · Light warm ivory'],
  ['android-e2e-chats.png', 'Chats · default viewport'],
  ['android-e2e-channel-tab.png', 'Channels'],
  ['android-e2e-folders-tab.png', 'Folders'],
  ['android-e2e-settings-tab.png', 'Settings'],
  ['android-e2e-settings-light.png', 'Settings · Light warm-ivory theme'],
  ['android-e2e-settings-dark.png', 'Settings · Dark obsidian-crimson theme'],
  ['android-e2e-viewport-320.png', 'Chats · 320 px'],
  ['android-e2e-viewport-360.png', 'Chats · 360 px'],
  ['android-e2e-viewport-390.png', 'Chats · 390 px'],
  ['android-e2e-viewport-412.png', 'Chats · 412 px'],
  ['android-e2e-new-conversation.png', 'New conversation'],
  ['android-e2e-pin-lock.png', 'PIN lock'],
  ['android-e2e-chats-after-pin.png', 'Chats · after unlock'],
];

const available = [];
for (const [file, label] of captures) {
  try {
    await access(join(SCREENSHOT_DIR, file));
    available.push({ file, label });
  } catch {
    // Keep partial evidence useful when an earlier E2E step fails.
  }
}

if (available.length === 0) {
  console.log('[android-gallery] no screenshots were produced; skipping contact sheet');
  process.exit(0);
}

// Load the optional image processor only when there is evidence to compose.
// This also lets the always-run cleanup step exit cleanly after an early cancellation
// that prevented npm ci from installing development dependencies.
const { default: sharp } = await import('sharp');

const columns = 3;
const tileWidth = 420;
const tileHeight = 900;
const gap = 16;
const rows = Math.ceil(available.length / columns);
const width = columns * tileWidth + (columns + 1) * gap;
const height = rows * tileHeight + (rows + 1) * gap;
const layers = [];

for (let index = 0; index < available.length; index += 1) {
  const item = available[index];
  const column = index % columns;
  const row = Math.floor(index / columns);
  const left = gap + column * (tileWidth + gap);
  const top = gap + row * (tileHeight + gap);
  const title = item.label.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
  const labelSvg = Buffer.from(
    `<svg width="${tileWidth}" height="48" xmlns="http://www.w3.org/2000/svg"><text x="16" y="31" fill="#f4f5f7" font-family="Arial, sans-serif" font-size="20" font-weight="600">${title}</text></svg>`,
  );
  const image = await sharp(join(SCREENSHOT_DIR, item.file))
    .rotate()
    .resize(388, 820, { fit: 'contain', background: '#11141b' })
    .png()
    .toBuffer();

  layers.push({ input: labelSvg, left, top: top + 8 });
  layers.push({ input: image, left: left + 16, top: top + 60 });
}

await sharp({
  create: {
    width,
    height,
    channels: 4,
    background: '#0c0d11',
  },
})
  .composite(layers)
  .png({ compressionLevel: 9 })
  .toFile(join(SCREENSHOT_DIR, 'android-e2e-contact-sheet.png'));

console.log(`[android-gallery] created one contact sheet from ${available.length} screenshots`);

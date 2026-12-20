import { copyFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(root, 'dist');
const widgetAssets = path.join(dist, 'widget');

await mkdir(widgetAssets, { recursive: true });
await copyFile(path.join(root, 'chat.html'), path.join(dist, 'chat.html'));
await copyFile(path.join(root, 'chat.css'), path.join(widgetAssets, 'chat.css'));
await copyFile(path.join(dist, 'widget.mjs'), path.join(widgetAssets, 'chat.js'));

console.log('✓ Widget iframe page, stylesheet and bundled chat module copied to dist.');

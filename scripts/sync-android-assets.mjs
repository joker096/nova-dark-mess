import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const source = path.join(root, 'dist');
const destination = path.join(
  root,
  'src-tauri',
  'gen',
  'android',
  'app',
  'src',
  'main',
  'assets',
);

const sourceIndex = path.join(source, 'index.html');
if (!fs.existsSync(sourceIndex)) {
  console.error('Android asset sync refused: dist/index.html is missing. Run npm run build first.');
  process.exit(1);
}

const sourceHtml = fs.readFileSync(sourceIndex, 'utf8');
const fontHosts = /fonts\.(?:googleapis|gstatic)\.com/i;
if (fontHosts.test(sourceHtml)) {
  console.error('Android asset sync refused: built HTML still references an external font host.');
  process.exit(1);
}

fs.rmSync(destination, { recursive: true, force: true });
fs.mkdirSync(destination, { recursive: true });
let skippedPrecompressed = 0;
fs.cpSync(source, destination, {
  recursive: true,
  force: true,
  filter: (sourcePath) => {
    if (/\\.(?:gz|br)$/i.test(sourcePath)) {
      skippedPrecompressed += 1;
      return false;
    }
    return true;
  },
});

const copiedIndex = path.join(destination, 'index.html');
if (!fs.existsSync(copiedIndex) || !fs.readFileSync(copiedIndex, 'utf8').includes('<div id="root"></div>')) {
  console.error('Android asset sync failed: copied index.html is missing or incomplete.');
  process.exit(1);
}

const copiedHtml = fs.readFileSync(copiedIndex, 'utf8');
if (fontHosts.test(copiedHtml)) {
  console.error('Android asset sync failed: copied HTML contains an external font host.');
  process.exit(1);
}

const referencedAssets = [...copiedHtml.matchAll(/(?:src|href)="\/assets\/([^"]+)"/g)]
  .map((match) => match[1]);
for (const asset of referencedAssets) {
  if (!fs.existsSync(path.join(destination, 'assets', asset))) {
    console.error('Android asset sync failed: referenced asset is missing: ' + asset);
    process.exit(1);
  }
}

console.log('Synced ' + referencedAssets.length + ' referenced frontend assets into the Android WebView bundle.');
console.log('Skipped ' + skippedPrecompressed + ' web-only precompressed copies to avoid bloating the APK.');
console.log('Android HTML and assets are built from the current dist/ output; external font hosts are absent.');

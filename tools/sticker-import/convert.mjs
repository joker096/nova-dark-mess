import sharp from 'sharp';
import { mkdir, readFile, readdir, writeFile, copyFile, stat } from 'fs/promises';
import { join, basename, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = fileURLToPath(new URL('.', import.meta.url));
const RAW_DIR = join(__dirname, 'raw');
const OUT_DIR = join(__dirname, '..', '..', 'public', 'stickers');
const FULL_SIZE = 512;
const THUMB_SIZE = 128;

async function processSticker(rawPath, packId, id, animated) {
  const dir = join(OUT_DIR, packId, id);
  await mkdir(dir, { recursive: true });

  const base = basename(rawPath, '.' + basename(rawPath).split('.').pop());

  if (animated) {
    await copyFile(rawPath, join(dir, 'full.webp'));
    console.log(`  ${packId}/${id}/full.webp (copied)`);
    return;
  }

  const meta = await sharp(rawPath).metadata();

  if (meta.format === 'svg') {
    await sharp(rawPath, { density: 300 })
      .resize(FULL_SIZE, FULL_SIZE, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
      .webp({ quality: 90 })
      .toFile(join(dir, 'full.webp'));

    await sharp(rawPath, { density: 300 })
      .resize(THUMB_SIZE, THUMB_SIZE, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
      .webp({ quality: 80 })
      .toFile(join(dir, 'thumb.webp'));

    console.log(`  ${packId}/${id}/full.webp + thumb.webp`);
  } else {
    await sharp(rawPath)
      .resize(FULL_SIZE, FULL_SIZE, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
      .webp({ quality: 90 })
      .toFile(join(dir, 'full.webp'));

    await sharp(rawPath)
      .resize(THUMB_SIZE, THUMB_SIZE, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
      .webp({ quality: 80 })
      .toFile(join(dir, 'thumb.webp'));

    console.log(`  ${packId}/${id}/full.webp + thumb.webp`);
  }
}

async function main() {
  await mkdir(OUT_DIR, { recursive: true });
  const packs = await readdir(RAW_DIR);

  for (const packId of packs) {
    const packPath = join(RAW_DIR, packId);
    const st = await stat(packPath);
    if (!st.isDirectory()) continue;

    const files = await readdir(packPath);
    for (const file of files) {
      if (!file.endsWith('.svg') && !file.endsWith('.png') && !file.endsWith('.webp') && !file.endsWith('.apng')) continue;
      const id = file.split('.')[0];
      await processSticker(join(packPath, file), packId, id, file.endsWith('.apng') || file.endsWith('.webp'));
    }
  }

  console.log(`\nAll stickers in: ${OUT_DIR}`);
}

main().catch(console.error);

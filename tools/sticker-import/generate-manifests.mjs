import { mkdir, writeFile, readdir, readFile } from 'fs/promises';
import { join } from 'path';
import { fileURLToPath } from 'url';

const __dirname = fileURLToPath(new URL('.', import.meta.url));
const TS_DIR = join(__dirname, '..', '..', 'src', 'data', 'stickerPacks');
const OUT_DIR = join(__dirname, '..', '..', 'public', 'stickers', 'manifests');

function parsePack(content) {
  const packMatch = content.match(/export const \w+_PACK: StickerPack = (\{[\s\S]*?\});/);
  if (!packMatch) return null;

  const packStr = packMatch[1];

  // Extract pack-level fields (first occurrence)
  const idMatch = packStr.match(/id:\s*'([^']+)'/);
  const nameMatch = packStr.match(/name:\s*'([^']+)'/);
  const iconMatch = packStr.match(/icon:\s*'([^']+)'/);
  const descMatch = packStr.match(/description:\s*'([^']+)'/);
  const catMatch = packStr.match(/category:\s*'([^']+)'/);
  const orderMatch = packStr.match(/sortOrder:\s*(\d+)/);
  const licenseMatch = packStr.match(/license:\s*'([^']+)'/);

  const packId = idMatch?.[1] ?? '';

  // Extract stickers - match each sticker object individually
  const stickers = [];
  // Match sticker objects inside the stickers array
  const stickerBlockMatch = packStr.match(/stickers:\s*\[([\s\S]*?)\]/);
  if (stickerBlockMatch) {
    const stickerBlock = stickerBlockMatch[1];
    const stickerRegex = /\{\s*id:\s*'([^']+)'[\s\S]*?name:\s*'([^']+)'[\s\S]*?emoji:\s*'([^']+)'/g;
    let match;
    while ((match = stickerRegex.exec(stickerBlock)) !== null) {
      // Skip if id matches pack id (false positive from pack-level fields)
      if (match[1] !== packId) {
        stickers.push({ id: match[1], name: match[2], emoji: match[3] });
      }
    }
  }

  return {
    id: packId,
    name: nameMatch?.[1] ?? '',
    icon: iconMatch?.[1] ?? '',
    description: descMatch?.[1] ?? '',
    category: catMatch?.[1] ?? '',
    sortOrder: parseInt(orderMatch?.[1] ?? '0', 10),
    license: licenseMatch?.[1] ?? '',
    stickers,
  };
}

async function main() {
  await mkdir(OUT_DIR, { recursive: true });
  const files = (await readdir(TS_DIR)).filter(f => f.endsWith('.ts') && f !== 'index.ts');

  for (const file of files) {
    const content = await readFile(join(TS_DIR, file), 'utf-8');
    const pack = parsePack(content);

    if (!pack || !pack.id) {
      console.warn(`Failed to parse ${file}`);
      continue;
    }

    const stickers = pack.stickers.map(s => ({
      id: s.id,
      name: s.name,
      emoji: s.emoji,
      imageUrl: `/stickers/${pack.id}/${s.id}/full.webp`,
      thumbUrl: `/stickers/${pack.id}/${s.id}/thumb.webp`,
    }));

    const manifest = { ...pack, stickers };

    await writeFile(join(OUT_DIR, `${pack.id}.json`), JSON.stringify(manifest, null, 2));
    console.log(`Generated ${pack.id}.json (${stickers.length} stickers)`);
  }
}

main().catch(console.error);
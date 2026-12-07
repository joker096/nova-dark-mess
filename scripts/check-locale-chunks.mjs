import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';

const assetsDir = join(process.cwd(), 'dist', 'assets');
const localeChunks = readdirSync(assetsDir)
  .filter((name) => /^locale-[a-z]{2}-.*\\.js$/i.test(name));

if (localeChunks.length < 19) {
  console.error(`Expected at least 19 separately split locale chunks; found ${localeChunks.length}.`);
  console.error('A combined locale chunk would make users download languages they did not select.');
  process.exit(1);
}

const maxGzipBytes = 80 * 1024;
const measured = localeChunks.map((name) => ({
  name,
  gzipBytes: gzipSync(readFileSync(join(assetsDir, name))).byteLength,
}));
const oversized = measured.filter((chunk) => chunk.gzipBytes > maxGzipBytes);

if (oversized.length) {
  for (const chunk of oversized) {
    console.error(`Locale chunk exceeds 80 KiB gzip: ${chunk.name} (${(chunk.gzipBytes / 1024).toFixed(1)} KiB)`);
  }
  process.exit(1);
}

const largest = measured.reduce((a, b) => a.gzipBytes > b.gzipBytes ? a : b);
console.log(`Locale bundle budget passed: ${measured.length} independent chunks; largest ${largest.name} = ${(largest.gzipBytes / 1024).toFixed(1)} KiB gzip.`);

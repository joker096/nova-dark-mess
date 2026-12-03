import fs from 'node:fs';
import path from 'node:path';

const DIST = 'dist';
const ASSETS = path.join(DIST, 'assets');
const FONTS = path.join(DIST, 'fonts');

// Budgets in KiB (raw, uncompressed). Raise deliberately with a measured reason.
const BUDGETS = [
  { name: 'shared src chunk (src-*.js)', glob: /^src-.*\.js$/, dir: ASSETS, maxKiB: 470 },
  { name: 'entry chunk (main-*.js)', glob: /^main-.*\.js$/, dir: ASSETS, maxKiB: 265 },
  { name: 'shared css (src-*.css)', glob: /^src-.*\.css$/, dir: ASSETS, maxKiB: 275 },
  { name: 'ChatScreen chunk (lazy)', glob: /^ChatScreen-.*\.js$/, dir: ASSETS, maxKiB: 560 },
  { name: 'useSecurity chunk', glob: /^useSecurity-.*\.js$/, dir: ASSETS, maxKiB: 80 },
  { name: 'OpenMono weights total', glob: /^OpenMono-.*\.woff2$/, dir: FONTS, maxKiB: 380, aggregate: true },
  { name: 'all fonts (dist/fonts/*.woff2)', glob: /\.woff2$/, dir: FONTS, maxKiB: 440, aggregate: true },
];

let failed = false;
console.log('Startup resource budget check');
console.log('----------------------------');
for (const b of BUDGETS) {
  if (!fs.existsSync(b.dir)) {
    console.log(`SKIP  ${b.name}: directory ${b.dir} missing`);
    continue;
  }
  const files = fs.readdirSync(b.dir).filter((f) => b.glob.test(f));
  if (files.length === 0) {
    console.log(`SKIP  ${b.name}: no matching files`);
    continue;
  }
  const sizes = files.map((f) => ({ f, size: fs.statSync(path.join(b.dir, f)).size }));
  const total = sizes.reduce((s, x) => s + x.size, 0);
  const measured = b.aggregate ? total : Math.max(...sizes.map((x) => x.size));
  const measuredKiB = measured / 1024;
  const ok = measuredKiB <= b.maxKiB;
  if (!ok) failed = true;
  const tag = ok ? 'OK  ' : 'FAIL';
  const detail = b.aggregate
    ? `${files.length} files, ${measuredKiB.toFixed(1)} KiB`
    : `${sizes.map((x) => x.f).join(', ')} = ${measuredKiB.toFixed(1)} KiB`;
  console.log(`${tag}  ${b.name}: ${measuredKiB.toFixed(1)} / ${b.maxKiB} KiB  (${detail})`);
}

// Also guard the overall startup transfer (js+css+fonts that ship in dist root index).
const startupJs = fs.readdirSync(ASSETS).filter((f) => /\.(js)$/.test(f) && /^(main|src|useSecurity|ui|state|ed25519)-/.test(f));
const startupCss = fs.readdirSync(ASSETS).filter((f) => /^src-.*\.css$/.test(f));
const startupFonts = fs.existsSync(FONTS) ? fs.readdirSync(FONTS).filter((f) => /\.woff2$/.test(f)) : [];
const transferKiB = (
  startupJs.reduce((s, f) => s + fs.statSync(path.join(ASSETS, f)).size, 0) +
  startupCss.reduce((s, f) => s + fs.statSync(path.join(ASSETS, f)).size, 0) +
  startupFonts.reduce((s, f) => s + fs.statSync(path.join(FONTS, f)).size, 0)
) / 1024;
console.log(`INFO  approx startup transfer (main+src+useSecurity+ui+state+ed25519 js, src css, all fonts): ${transferKiB.toFixed(1)} KiB`);

if (failed) {
  console.error('\nStartup budget exceeded. Update budgets only with a measured reason.');
  process.exit(1);
}
console.log('\nAll startup budgets OK.');
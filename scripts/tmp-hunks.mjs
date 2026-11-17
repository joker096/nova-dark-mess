import fs from 'node:fs';

const target = process.argv[2];
const maxLines = Number(process.argv[3] ?? 6);
const lines = fs.readFileSync('.git/all.diff', 'utf8').split('\n');

let file = null;
let hunk = null;
let index = 0;
const hunks = [];

for (const line of lines) {
  if (line.startsWith('diff --git ')) {
    file = line.split(' b/')[1];
    hunk = null;
    index = 0;
    continue;
  }
  if (file !== target) continue;
  if (line.startsWith('@@')) {
    hunk = { n: index++, header: line, body: [] };
    hunks.push(hunk);
    continue;
  }
  if (!hunk) continue;
  if (line.startsWith('---')) continue;
  hunk.body.push(line);
}

for (const h of hunks) {
  const changed = h.body.filter((l) => l.startsWith('+') || l.startsWith('-'));
  const shown = changed.slice(0, maxLines).map((l) => l.slice(0, 150));
  console.log(`\n#${h.n} ${h.header}  (+${h.body.filter((l) => l.startsWith('+')).length}/-${h.body.filter((l) => l.startsWith('-')).length}, ${changed.length} changed)`);
  shown.forEach((l) => console.log('   ' + l));
  if (changed.length > maxLines) console.log(`   ... +${changed.length - maxLines} more`);
}

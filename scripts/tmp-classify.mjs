import fs from 'node:fs';

const lines = fs.readFileSync('.git/all.diff', 'utf8').split('\n');
const files = [];
let file = null;
let hunk = null;

for (const line of lines) {
  if (line.startsWith('diff --git ')) {
    file = { path: line.split(' b/')[1], hunks: [] };
    files.push(file);
    hunk = null;
    continue;
  }
  if (line.startsWith('@@')) {
    hunk = { header: line, added: [], removed: [] };
    file?.hunks.push(hunk);
    continue;
  }
  if (!hunk) continue;
  if (line.startsWith('+')) hunk.added.push(line.slice(1));
  else if (line.startsWith('-')) hunk.removed.push(line.slice(1));
}

const rules = {
  gift: /gift|Gift|GIFT|КОД|подар/i,
  peerkey: /peerKey|PeerKey|keyJournal|key change|fingerprint|отпечат|ключ.*(смен|измен)/i,
  theme: /theme|Theme|appearance|colorScheme|light|Light|accent|palette|тёмн|светл|тему|тему/i,
};

for (const f of files) {
  const counts = { gift: 0, peerkey: 0, theme: 0, other: 0 };
  const details = [];
  for (const h of f.hunks) {
    const text = [...h.added, ...h.removed].join('\n');
    const hits = Object.entries(rules).filter(([, re]) => re.test(text)).map(([k]) => k);
    const label = hits.length ? hits.join('+') : 'other';
    if (hits.length === 0) counts.other++;
    else hits.forEach((k) => counts[k]++);
    details.push(`${h.header.replace(/^@@[^@]*@@/, '').trim().slice(0, 50).padEnd(50)} | ${label.padEnd(16)} | +${h.added.length}/-${h.removed.length}`);
  }
  console.log(`\n### ${f.path}  hunks=${f.hunks.length}  gift=${counts.gift} peerkey=${counts.peerkey} theme=${counts.theme} other=${counts.other}`);
  if (process.argv[2] === 'v' || f.hunks.length <= 4) details.forEach((d) => console.log('   ' + d));
}

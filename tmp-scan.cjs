const fs = require('fs');
const file = process.argv[2];
const lines = fs.readFileSync(file, 'utf8').split(/\r?\n/);
const seen = new Map();
lines.forEach((l, i) => {
  if (/^\s*(\/\/|\*|\/\*)/.test(l)) return;
  let m;
  const re = />([^<>{}]*[A-Za-z][^<>{}]*)</g;
  while ((m = re.exec(l))) {
    const s = m[1].trim();
    if (s && /[A-Za-z]/.test(s) && s.length > 2) seen.set(s, i + 1);
  }
  const re2 = /'([^']*)'/g;
  while ((m = re2.exec(l))) {
    const s = m[1];
    if (
      /[A-Za-z]/.test(s) &&
      /\s/.test(s) &&
      s.length > 2 &&
      !/^[a-z-]+$/.test(s) &&
      !/var\(|px|rem|flex|rounded|text-|bg-|border|shadow|grid|translate|scale|hover|active|group|animate|\.json|^[a-z]+\.[a-z]/i.test(s)
    )
      seen.set('LIT: ' + s, i + 1);
  }
});
console.log([...seen].map(([s, n]) => n + ': ' + s).join('\n'));

const fs = require('fs');
const lines = fs.readFileSync('src/locales/en.json', 'utf8').split('\n');
for (let i = 0; i < lines.length; i++) {
  if (lines[i].includes('"chat":')) console.log(i+1, lines[i]);
}
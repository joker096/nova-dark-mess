// One-off: ChatScreen.test.tsx mocks useLanguage as t(key) => key, so the
// localized control labels are now identifiers ('a11y.mediaViewer').
import { readFileSync, writeFileSync } from 'fs';

const file = 'src/components/ChatScreen.test.tsx';
let src = readFileSync(file, 'utf-8');
let count = 0;

src = src.replace(/name: '(Media viewer|Next media|Close media viewer)'/g, (_m, value) => {
  count++;
  return `name: 'a11y.${value[0].toLowerCase()}${value.slice(1).replace(/ /g, '')}'`;
});

src = src.replace(/getByTitle\('(Reply to message|Forward message)'\)/g, (_m, value) => {
  count++;
  return `getByTitle('a11y.${value[0].toLowerCase()}${value.slice(1).replace(/ /g, '')}')`;
});

writeFileSync(file, src, 'utf-8');
console.log('replaced', count);

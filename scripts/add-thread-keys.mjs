// One-off: keys used by ThreadSidebar and the shared-media / chat-list polish.
import { readFileSync, writeFileSync } from 'fs';
import { join } from 'path';

const path = join('src', 'locales', 'en.json');
const en = JSON.parse(readFileSync(path, 'utf-8'));

en.common.unknown = en.common.unknown ?? 'Unknown';

en.chat.replyingToName = en.chat.replyingToName ?? 'Replying to {{name}}';
en.chat.you = en.chat.you ?? 'You';

en.a11y.threadMessageFrom = en.a11y.threadMessageFrom ?? 'Thread message from {{name}}';

writeFileSync(path, `${JSON.stringify(en, null, 2)}\n`, 'utf-8');
console.log('thread keys ensured:', {
  unknown: en.common.unknown,
  you: en.chat.you,
  replyingToName: en.chat.replyingToName,
  threadMessageFrom: en.a11y.threadMessageFrom,
});

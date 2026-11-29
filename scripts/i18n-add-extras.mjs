/**
 * Adds locale-only keys (used via single-arg `t()` or plural resolution) that
 * exist in some locale bundles but are missing from the English source, plus
 * plural-suffix variants, so every locale has exact key parity with en.
 *
 * Usage: node scripts/i18n-add-extras.mjs
 */
import { readFileSync, writeFileSync } from 'fs';
import { join } from 'path';

const LOCALES_DIR = join(process.cwd(), 'src', 'locales');
const en = JSON.parse(readFileSync(join(LOCALES_DIR, 'en.json'), 'utf-8'));

const ADDITIONS = [
  // Single-arg t() keys used in components but missing from en.
  ['a11y.call.connecting', 'Connecting...'],
  ['a11y.call.noVideoShort', 'No video'],
  ['a11y.call.turnCameraOff', 'Turn camera off'],
  ['a11y.call.turnCameraOn', 'Turn camera on'],
  // Plural-suffix variants used via `t(key, { count })`.
  ['channel.postsCount_one', '{{count}} post'],
  ['channel.postsCount_other', '{{count}} posts'],
  ['channel.postsCount_few', '{{count}} posts'],
  ['channel.postsCount_many', '{{count}} posts'],
  ['channel.postsCount_zero', '{{count}} posts'],
  ['channel.postsCount_two', '{{count}} posts'],
  ['channel.subscribersCompact_one', '{{value}} subscriber'],
  ['channel.subscribersCompact_other', '{{value}} subscribers'],
  ['channel.subscribersCompact_few', '{{value}} subscribers'],
  ['channel.subscribersCompact_many', '{{value}} subscribers'],
  ['channel.subscribersCompact_zero', '{{value}} subscribers'],
  ['channel.subscribersCompact_two', '{{value}} subscribers'],
  ['channel.paid.grant.awaiting_one', '{{count}} awaiting key'],
  ['channel.paid.grant.awaiting_other', '{{count}} awaiting keys'],
  ['channel.paid.grant.granted_one', '{{count}} granted'],
  ['channel.paid.grant.granted_other', '{{count}} granted'],
  ['poll.votesCount_one', '{{count}} vote'],
  ['poll.votesCount_other', '{{count}} votes'],
  ['poll.votesCount_few', '{{count}} votes'],
  ['poll.votesCount_many', '{{count}} votes'],
];

function setPath(root, dotted, value) {
  const parts = dotted.split('.');
  let node = root;
  for (let i = 0; i < parts.length - 1; i++) {
    const part = parts[i];
    if (typeof node[part] !== 'object' || node[part] === null || Array.isArray(node[part])) {
      node[part] = {};
    }
    node = node[part];
  }
  const last = parts[parts.length - 1];
  if (typeof node[last] !== 'string' || node[last].trim() === '') {
    node[last] = value;
    return true;
  }
  return false;
}

let added = 0;
for (const [key, value] of ADDITIONS) {
  if (setPath(en, key, value)) added += 1;
}

writeFileSync(join(LOCALES_DIR, 'en.json'), `${JSON.stringify(en, null, 2)}\n`, 'utf-8');
console.log(`i18n-add-extras: added ${added} keys to en.json`);

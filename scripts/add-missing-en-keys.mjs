// One-off: add the literal t() keys that components already use but that were
// never declared in en.json (so every locale rendered the raw key).
import { readFileSync, writeFileSync } from 'fs';
import { join } from 'path';

const path = join('src', 'locales', 'en.json');
const en = JSON.parse(readFileSync(path, 'utf-8'));

Object.assign(en.common, {
  dismiss: 'Dismiss',
});

Object.assign(en.channel, {
  notificationsEnabled: 'Notifications enabled',
  notificationsDisabled: 'Notifications disabled',
  postsCount: '{{count}} posts',
  openDiscussionGroup: 'Open discussion group',
  manageAdmins: 'Manage admins',
  editDiscussionGroup: 'Edit discussion group',
  addDiscussionGroup: 'Add discussion group',
  pinPost: 'Pin post',
  unpinPost: 'Unpin post',
  adminsDesc: 'Add or remove channel administrators.',
  adminRole: 'Administrator',
  demote: 'Demote',
  addAdmin: 'Add',
  addAdminPlaceholder: 'User ID or @username',
});

Object.assign(en.contact, {
  name: 'Contact',
});

Object.assign(en.settings, {
  removeTurnServer: 'Remove TURN server',
});

writeFileSync(path, `${JSON.stringify(en, null, 2)}\n`, 'utf-8');
console.log('en.json updated');

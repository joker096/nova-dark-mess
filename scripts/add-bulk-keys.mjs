// One-off: localize the chat-list bulk-selection and shared-media labels.
import { readFileSync, writeFileSync } from 'fs';
import { join } from 'path';

const locales = join('src', 'locales', 'en.json');
const en = JSON.parse(readFileSync(locales, 'utf-8'));

en.a11y.selectChats = en.a11y.selectChats ?? 'Select chats';
en.a11y.pinSelected = en.a11y.pinSelected ?? 'Pin selected';
en.a11y.muteSelected = en.a11y.muteSelected ?? 'Mute selected';
en.a11y.archiveSelected = en.a11y.archiveSelected ?? 'Archive selected';
en.a11y.deleteSelected = en.a11y.deleteSelected ?? 'Delete selected';
en.a11y.clearSelection = en.a11y.clearSelection ?? 'Clear selection';
en.a11y.exitSelectMode = en.a11y.exitSelectMode ?? 'Exit select mode';
en.a11y.selectedCount = en.a11y.selectedCount ?? '{{count}} selected';
en.a11y.returnToChat = en.a11y.returnToChat ?? 'Return to chat';
en.a11y.copyMediaUrl = en.a11y.copyMediaUrl ?? 'Copy media URL';
en.a11y.closeLightbox = en.a11y.closeLightbox ?? 'Close lightbox';
en.a11y.previousMediaArrow = en.a11y.previousMediaArrow ?? 'Previous media (Left Arrow)';
en.a11y.nextMediaArrow = en.a11y.nextMediaArrow ?? 'Next media (Right Arrow)';

writeFileSync(locales, `${JSON.stringify(en, null, 2)}\n`, 'utf-8');
console.log('bulk-selection keys added');

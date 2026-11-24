// One-off polish: replace hardcoded English control labels with t('a11y.*').
// Only touches `title="..."` / `aria-label="..."` / `label="..."` attributes
// that are literal strings; text nodes are left alone.
import { readFileSync, writeFileSync } from 'fs';

const MAP = {
  'Click to seek': 'a11y.clickToSeek',
  'Playback speed': 'a11y.playbackSpeed',
  'Previous media': 'a11y.previousMedia',
  'Next media': 'a11y.nextMedia',
  'Zoom out': 'a11y.zoomOut',
  'Zoom in': 'a11y.zoomIn',
  'Reset zoom': 'a11y.resetZoom',
  'Close statistics': 'a11y.closeStatistics',
  'Close admins panel': 'a11y.closeAdmins',
  'Back to chats': 'a11y.backToChats',
  'Clear sticker search': 'a11y.clearStickerSearch',
  'Clear GIF search': 'a11y.clearGifSearch',
  'Release to cancel': 'a11y.releaseToCancel',
  'Forward message': 'a11y.forwardMessage',
  'Reply to message': 'a11y.replyToMessage',
  'Download document': 'a11y.downloadDocument',
  'Scroll to latest messages': 'a11y.scrollToLatest',
  'Close emoji picker': 'a11y.closeEmojiPicker',
  'Remove attachment': 'a11y.removeAttachment',
  'Forward to': 'a11y.forwardTo',
  'Close forward dialog': 'a11y.closeForward',
  'Close thread': 'a11y.closeThread',
  'Media viewer': 'a11y.mediaViewer',
  'Close media viewer': 'a11y.closeMediaViewer',
  'Select chat': 'a11y.selectChat',
  'Link previews': 'a11y.linkPreviews',
  'Add an optional message or caption...': 'a11y.addCaption',
  'Amplitude': 'a11y.amplitude',
  'No Video': 'a11y.call.noVideo',
  'End call': 'a11y.call.endCall',
  'Camera off': 'a11y.call.cameraOff',
  'Waiting for participants...': 'a11y.call.waiting',
  'Flip camera': 'a11y.call.flipCamera',
  'Switch front/rear camera': 'a11y.call.switchCamera',
  'Connection failed': 'a11y.call.connectionFailed',
  'Requesting media...': 'a11y.call.requestingMedia',
  'Screen sharing': 'a11y.call.screenSharing',
  'Sharing screen': 'a11y.call.sharingScreen',
  'Call Settings': 'a11y.call.settings',
  'Close call settings': 'a11y.call.closeSettings',
  'Close participant list': 'a11y.call.closeParticipants',
  'Close expanded participant': 'a11y.call.closeExpanded',
  'Mirror my video': 'a11y.call.mirrorVideo',
  'Hardware acceleration': 'a11y.call.hardwareAcceleration',
  'Noise suppression': 'a11y.call.noiseSuppression',
  'Echo cancellation': 'a11y.call.echoCancellation',
  'High-fidelity audio': 'a11y.call.highFidelityAudio',
  'Close group settings': 'a11y.group.close',
};

const FILES = process.argv.slice(2);
if (FILES.length === 0) {
  console.error('usage: node scripts/polish-hardcoded-strings.mjs <file...>');
  process.exit(1);
}

for (const file of FILES) {
  let src = readFileSync(file, 'utf-8');
  let count = 0;
  for (const [value, key] of Object.entries(MAP)) {
    const escaped = value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    // label|title|aria-label|placeholder="Value"
    const attr = new RegExp(`\\b(label|title|aria-label|placeholder)="${escaped}"`, 'g');
    src = src.replace(attr, (_m, name) => {
      count++;
      return `${name}={t('${key}')}`;
    });
  }
  writeFileSync(file, src, 'utf-8');
  console.log(`${file}: ${count} labels localized`);
}

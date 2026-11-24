// One-off: introduce the `a11y` namespace so control labels (title / aria-label)
// are translated instead of hardcoded English.
import { readFileSync, writeFileSync } from 'fs';
import { join } from 'path';

const path = join('src', 'locales', 'en.json');
const en = JSON.parse(readFileSync(path, 'utf-8'));

en.a11y = {
  ...(en.a11y ?? {}),
  clickToSeek: 'Click to seek',
  playbackSpeed: 'Playback speed',
  previousMedia: 'Previous media',
  nextMedia: 'Next media',
  zoomOut: 'Zoom out',
  zoomIn: 'Zoom in',
  resetZoom: 'Reset zoom',
  closeStatistics: 'Close statistics',
  closeAdmins: 'Close admins panel',
  backToChats: 'Back to chats',
  clearStickerSearch: 'Clear sticker search',
  clearGifSearch: 'Clear GIF search',
  offlineNotice: 'You appear to be offline — messages will send when reconnected',
  suggested: 'Suggested:',
  noWordsFound: 'No words found in this chat',
  releaseToCancel: 'Release to cancel',
  forwardMessage: 'Forward message',
  addReaction: 'Add reaction',
  replyToMessage: 'Reply to message',
  downloadDocument: 'Download document',
  linkPreviews: 'Link previews',
  scrollToLatest: 'Scroll to latest messages',
  speech: {
    typing: '{{name}} is typing',
    recording: '{{name}} is recording audio',
  },
  voiceMemo: 'Voice memo',
  insert: 'Insert:',
  closeEmojiPicker: 'Close emoji picker',
  readyToSend: 'Ready to send with your message',
  removeAttachment: 'Remove attachment',
  forwardTo: 'Forward to',
  closeForward: 'Close forward dialog',
  closeThread: 'Close thread',
  mediaViewer: 'Media viewer',
  closeMediaViewer: 'Close media viewer',
  selectChat: 'Select chat',
  startChatWith: 'Start conversation with {{name}}',
  browseDevice: 'Browse device',
  addCaption: 'Add an optional message or caption',
  noFilesSelected: 'No files selected',
  attachMediaTitle: 'Attach Media or Document',
  attachMediaSubtitle: 'Select files to share in chat',
  group: {
    close: 'Close group settings',
    namePlaceholder: 'Group name',
  },
  call: {
    noVideo: 'No Video',
    endCall: 'End call',
    cameraOff: 'Camera off',
    waiting: 'Waiting for participants...',
    flipCamera: 'Flip camera',
    switchCamera: 'Switch front/rear camera',
    connectionFailed: 'Connection failed',
    requestingMedia: 'Requesting media...',
    screenSharing: 'Screen sharing',
    sharingScreen: 'Sharing screen',
    settings: 'Call settings',
    closeSettings: 'Close call settings',
    closeParticipants: 'Close participant list',
    closeExpanded: 'Close expanded participant',
    mirrorVideo: 'Mirror my video',
    hardwareAcceleration: 'Hardware acceleration',
    noiseSuppression: 'Noise suppression',
    echoCancellation: 'Echo cancellation',
    highFidelityAudio: 'High-fidelity audio',
  },
};

writeFileSync(path, `${JSON.stringify(en, null, 2)}\n`, 'utf-8');
console.log('a11y namespace added to en.json');

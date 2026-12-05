/**
 * Shared media utilities to avoid duplicate definitions across components
 * and HMR issues with exports from large components like ChatScreen.
 */

export const isVideoMediaUrl = (url: string): boolean => {
  return /^data:video\//i.test(url) || /\.(mp4|webm|mov|m4v|ogv|mkv|3gp)(?:$|[?#])/i.test(url);
};

export const isImageMediaUrl = (url: string): boolean => {
  return /^data:image\//i.test(url) || /\.(jpg|jpeg|png|gif|webp|svg|bmp|ico|avif)(?:$|[?#])/i.test(url);
};

export const isAudioMediaUrl = (url: string): boolean => {
  return /^data:audio\//i.test(url) || /\.(mp3|wav|ogg|m4a|aac|flac|opus)(?:$|[?#])/i.test(url);
};

export const getMediaType = (url: string): 'video' | 'image' | 'audio' | 'unknown' => {
  if (isVideoMediaUrl(url)) return 'video';
  if (isImageMediaUrl(url)) return 'image';
  if (isAudioMediaUrl(url)) return 'audio';
  return 'unknown';
};
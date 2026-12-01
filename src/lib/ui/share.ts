/**
 * Platform-agnostic sharing utilities.
 *
 * On native (Tauri v3): uses tauri-plugin-share via invoke
 * On web: uses Web Share API (navigator.share) with fallbacks
 */

import { isTauri } from '../utils/platform';
import { invoke } from '@tauri-apps/api/core';

export interface ShareData {
  title?: string;
  text?: string;
  url?: string;
}

export interface ShareFileData {
  files: File[];
  title?: string;
  text?: string;
}

function isAbortError(error: unknown): boolean {
  return Boolean(
    error &&
      typeof error === 'object' &&
      (error as { name?: string }).name === 'AbortError'
  );
}

export async function canShare(): Promise<boolean> {
  if (isTauri()) {
    try {
      return await invoke<boolean>('plugin:share|can_share');
    } catch {
      return false;
    }
  }
  return (
    typeof navigator !== 'undefined' &&
    typeof navigator.share === 'function'
  );
}

export async function canShareFiles(): Promise<boolean> {
  if (isTauri()) {
    try {
      return await invoke<boolean>('plugin:share|can_share_files');
    } catch {
      return false;
    }
  }
  return (
    typeof navigator !== 'undefined' &&
    typeof navigator.canShare === 'function' &&
    typeof File !== 'undefined'
  );
}

/**
 * Share text and/or URL.
 * Uses native share sheet on mobile, Web Share API on web.
 */
export async function share(data: ShareData): Promise<boolean> {
  if (isTauri()) {
    try {
      await invoke('plugin:share|share', data as Record<string, unknown>);
      return true;
    } catch (error) {
      if (isAbortError(error)) return false;
      console.error('[Share] Native share failed:', error);
      return false;
    }
  }

  // Web: Web Share API
  if (typeof navigator === 'undefined' || typeof navigator.share !== 'function') {
    console.warn('[Share] Web Share API not available');
    return false;
  }

  try {
    const shareData: ShareData = {};
    if (data.title) shareData.title = data.title;
    if (data.text) shareData.text = data.text;
    if (data.url) shareData.url = data.url;

    await navigator.share(shareData);
    return true;
  } catch (error) {
    if (isAbortError(error)) return false;
    console.error('[Share] Web share failed:', error);
    return false;
  }
}

/**
 * Share files (images, documents, etc.).
 * Uses native share sheet on mobile, Web Share API on web.
 */
export async function shareFiles(data: ShareFileData): Promise<boolean> {
  if (isTauri()) {
    try {
      // Convert files to base64 for native
      const files = await Promise.all(
        data.files.map(async (file) => ({
          name: file.name,
          type: file.type,
          data: await fileToBase64(file),
        }))
      );
      await invoke('plugin:share|share_files', {
        files,
        title: data.title,
        text: data.text,
      });
      return true;
    } catch (error) {
      if (isAbortError(error)) return false;
      console.error('[Share] Native file share failed:', error);
      return false;
    }
  }

  // Web: Web Share API with files
  if (
    typeof navigator === 'undefined' ||
    typeof navigator.share !== 'function' ||
    typeof navigator.canShare !== 'function'
  ) {
    console.warn('[Share] Web Share API with files not available');
    return false;
  }

  try {
    const shareData = { files: data.files };
    if (data.title) (shareData as Record<string, unknown>).title = data.title;
    if (data.text) (shareData as Record<string, unknown>).text = data.text;

    if (!navigator.canShare(shareData)) {
      console.warn('[Share] Files cannot be shared');
      return false;
    }

    await navigator.share(shareData);
    return true;
  } catch (error) {
    if (isAbortError(error)) return false;
    console.error('[Share] Web file share failed:', error);
    return false;
  }
}

/**
 * Copy text to clipboard.
 * Uses native clipboard on mobile, Clipboard API on web.
 */
export async function copyToClipboard(text: string): Promise<boolean> {
  if (isTauri()) {
    try {
      await invoke('plugin:clipboard|write_text', { text });
      return true;
    } catch (error) {
      console.error('[Share] Native clipboard failed:', error);
      return false;
    }
  }

  // Web: Clipboard API
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fall through to legacy
  }

  // Legacy fallback
  try {
    const area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.top = '0';
    area.style.left = '0';
    area.style.opacity = '0';
    document.body.appendChild(area);
    area.select();
    area.setSelectionRange(0, text.length);
    const copied =
      typeof document.execCommand === 'function' && document.execCommand('copy');
    document.body.removeChild(area);
    return copied;
  } catch {
    return false;
  }
}

/**
 * Read text from clipboard.
 * Uses native clipboard on mobile, Clipboard API on web.
 */
export async function readFromClipboard(): Promise<string | null> {
  if (isTauri()) {
    try {
      return await invoke<string>('plugin:clipboard|read_text');
    } catch (error) {
      console.error('[Share] Native clipboard read failed:', error);
      return null;
    }
  }

  // Web: Clipboard API
  try {
    if (navigator.clipboard?.readText) {
      return await navigator.clipboard.readText();
    }
  } catch {
    return null;
  }
  return null;
}

async function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result as string;
      // Remove data URL prefix
      const base64 = result.split(',')[1] || result;
      resolve(base64);
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

/**
 * Share a chat invite link.
 */
export async function shareChatInvite(chatName: string, inviteUrl: string): Promise<boolean> {
  return share({
    title: `Join ${chatName}`,
    text: `Join me on Nova Messenger: ${inviteUrl}`,
    url: inviteUrl,
  });
}

/**
 * Share a channel invite link.
 */
export async function shareChannelInvite(channelName: string, inviteUrl: string): Promise<boolean> {
  return share({
    title: `Join ${channelName}`,
    text: `Follow this channel on Nova Messenger: ${inviteUrl}`,
    url: inviteUrl,
  });
}

/**
 * Share a contact/profile.
 */
export async function shareContact(name: string, profileUrl: string): Promise<boolean> {
  return share({
    title: name,
    text: `Check out ${name} on Nova Messenger`,
    url: profileUrl,
  });
}

/**
 * Share a message/media (fallback to text share with URL).
 */
export async function shareMessage(
  content: string,
  url?: string
): Promise<boolean> {
  return share({
    text: content,
    url,
  });
}
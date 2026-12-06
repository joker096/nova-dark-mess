/**
 * Cloud Media Sync Engine
 * Incremental sync, conflict resolution, quota management
 */

import { 
  CloudProvider, 
  SyncState, 
  SyncProgress,
  SyncResult,
  SyncError,
  EncryptedData,
  base64urlEncode,
  base64urlDecode,
  encryptFileForCloud,
  decryptFileFromCloud,
  unwrapFileKey,
} from './crypto';

import { createProvider } from './providers';
import { 
  loadSyncState, 
  saveSyncState, 
  removePendingUpload,
  loadCloudTokens,
} from './keyManager';
import { getChannelKeys } from './keyManager';
import { useCloudSyncStore } from '@/hooks/useCloudSyncStore';

const SYNC_INTERVAL = 5 * 60 * 1000; // 5 minutes
const MAX_RETRIES = 3;
const FILE_META_PREFIX = 'nova_cloud_file_meta_';

/** Wire format for encrypted blobs: nonce | ciphertext | tag. */
function packEncrypted(data: EncryptedData): Uint8Array {
  const packed = new Uint8Array(data.nonce.length + data.ciphertext.length + data.tag.length);
  packed.set(data.nonce, 0);
  packed.set(data.ciphertext, data.nonce.length);
  packed.set(data.tag, data.nonce.length + data.ciphertext.length);
  return packed;
}

function unpackEncrypted(packed: Uint8Array): EncryptedData {
  if (packed.length < 12 + 16) throw new Error('Encrypted payload is too short');
  return {
    nonce: packed.slice(0, 12),
    ciphertext: packed.slice(12, -16),
    tag: packed.slice(-16),
  };
}

function serializeWrappedKey(wrappedKey: EncryptedData): string {
  return base64urlEncode(packEncrypted(wrappedKey));
}

function deserializeWrappedKey(encoded: string): EncryptedData {
  return unpackEncrypted(base64urlDecode(encoded));
}

export interface SyncOptions {
  channelId: string;
  provider: CloudProvider;
  direction: 'upload' | 'download' | 'both';
  forceFullSync?: boolean;
  onProgress?: (progress: SyncProgress) => void;
  onFileComplete?: (file: any, direction: 'upload' | 'download') => void;
  onError?: (error: Error, fileId?: string) => void;
}

export interface UploadQueueItem {
  id: string;
  channelId: string;
  provider: CloudProvider;
  fileData: Uint8Array;
  fileName: string;
  mimeType: string;
  fileKey: any;
  wrappedKey: any;
  priority: number;
  retries: number;
  maxRetries: number;
  onProgress?: (progress: number) => void;
  onComplete?: (result: any) => void;
  onError?: (error: Error) => void;
}

class SyncEngine {
  private providers: Map<CloudProvider, any> = new Map();
  private uploadQueue: UploadQueueItem[] = [];
  private downloadQueue: Map<string, UploadQueueItem[]> = new Map();
  private activeUploads = 0;
  private activeDownloads = 0;
  private syncInterval: number | null = null;
  private isRunning = false;
  private currentSync: AbortController | null = null;
  private progressCallbacks: Map<string, (progress: any) => void> = new Map();

  constructor() {
    this.initializeProviders();
    // Initialize cloud sync store
    this.ensureStoreInitialized();
  }

  private ensureStoreInitialized(): void {
    // The store is initialized via the hook; this is a compatibility layer
    // The actual store is managed by React components via useCloudSyncStore
  }

  private initializeProviders(): void {
    // Providers will be initialized on demand with tokens
  }

  async getProvider(provider: CloudProvider, _channelId: string): Promise<any> {
    const tokens = await loadCloudTokens(provider);
    if (!tokens) throw new Error(`No tokens for provider ${provider}`);

    const providerInstance = createProvider(provider);
    providerInstance.setTokens(tokens);
    this.providers.set(provider, providerInstance);
    return providerInstance;
  }

  /**
   * Start periodic sync for a channel
   */
  async startPeriodicSync(channelId: string, provider: CloudProvider, interval = SYNC_INTERVAL): Promise<void> {
    if (this.syncInterval) {
      clearInterval(this.syncInterval);
    }

    // Initial sync
    await this.syncChannel({ channelId, provider, direction: 'both' });

    // Set up interval
    this.syncInterval = window.setInterval(() => {
      this.syncChannel({ channelId, provider, direction: 'both' }).catch(console.error);
    }, interval);
  }

  async stopPeriodicSync(): Promise<void> {
    if (this.syncInterval) {
      clearInterval(this.syncInterval);
      this.syncInterval = null;
    }
  }

  /**
   * Main sync function for a channel
   */
  async syncChannel(options: SyncOptions): Promise<SyncResult> {
    const startTime = Date.now();
    const errors: SyncError[] = [];
    let uploaded = 0, downloaded = 0, deleted = 0, bytesTransferred = 0;

    try {
      const provider = await this.getProvider(options.provider, options.channelId);
      const channelKeys = await getChannelKeys(options.channelId);
      if (!channelKeys) throw new Error('Channel keys not found');

      // Get sync state
      let syncState = await loadSyncState(options.channelId, options.provider);
      if (!syncState || options.forceFullSync) {
        syncState = {
          channelId: options.channelId,
          provider: options.provider,
          lastSyncAt: 0,
          pendingUploads: [],
          pendingDeletes: [],
        };
      }

      this.currentSync = new AbortController();
      const progress = this.createProgressTracker(options.onProgress);

      // Phase 1: List remote files
      progress({ phase: 'listing', totalFiles: 0, completedFiles: 0, bytesTransferred: 0, totalBytes: 0, percentage: 0 });
      const remoteFiles = await this.listRemoteFiles(provider, syncState);

      // Phase 2: Process pending uploads
      if (options.direction === 'upload' || options.direction === 'both') {
        progress({ ...progress.getState(), phase: 'uploading' });
        const uploadResult = await this.processUploads(
          provider, syncState, channelKeys, progress
        );
        uploaded += uploadResult.count;
        bytesTransferred += uploadResult.bytesTransferred;
        errors.push(...uploadResult.errors);
      }

      // Phase 3: Process downloads
      if (options.direction === 'download' || options.direction === 'both') {
        progress({ ...progress.getState(), phase: 'downloading' });
        const downloadResult = await this.processDownloads(
          provider, remoteFiles, channelKeys, syncState, progress
        );
        downloaded += downloadResult.count;
        bytesTransferred += downloadResult.bytesTransferred;
        errors.push(...downloadResult.errors);
      }

      // Phase 4: Process deletions
      if (syncState.pendingDeletes.length > 0) {
        const deleteResult = await this.processDeletions(provider, syncState);
        deleted += deleteResult.count;
        errors.push(...deleteResult.errors);
      }

      // Update sync state
      syncState.lastSyncAt = Date.now();
      await saveSyncState(syncState);

      progress({ 
        ...progress.getState(), 
        phase: 'completed', 
        percentage: 100 
      });

      return {
        success: errors.length === 0,
        uploaded,
        downloaded,
        deleted,
        errors,
        duration: Date.now() - startTime,
        bytesTransferred,
      };
    } catch (error) {
      errors.push({
        fileId: '',
        error: error instanceof Error ? error.message : String(error),
        recoverable: false,
        timestamp: Date.now(),
      });
      return {
        success: false,
        uploaded,
        downloaded,
        deleted,
        errors,
        duration: Date.now() - startTime,
        bytesTransferred,
      };
    } finally {
      this.currentSync = null;
    }
  }

  private createProgressTracker(onProgress?: (progress: SyncProgress) => void): {
    (updates: Partial<SyncProgress>): void;
    getState: () => SyncProgress;
  } {
    let state: SyncProgress = {
      phase: 'initializing',
      totalFiles: 0,
      completedFiles: 0,
      bytesTransferred: 0,
      totalBytes: 0,
      percentage: 0,
    };

    const tracker = ((updates: Partial<SyncProgress>) => {
      state = { ...state, ...updates };
      onProgress?.(state);
    }) as {
      (updates: Partial<SyncProgress>): void;
      getState: () => SyncProgress;
    };

    tracker.getState = () => state;
    return tracker;
  }

  private async listRemoteFiles(provider: any, syncState: SyncState): Promise<any[]> {
    // Use provider's listFiles with pagination
    const files: any[] = [];
    let pageToken: string | undefined;
    
    do {
      const result = await provider.listFiles({
        pageSize: 1000,
        pageToken: syncState.cursor,
      });
      files.push(...result.files);
      pageToken = result.nextPageToken;
    } while (pageToken);

    return files;
  }

  private async processUploads(
    provider: any,
    syncState: SyncState,
    channelKeys: any,
    _progress: any
  ): Promise<{ count: number; bytesTransferred: number; errors: SyncError[] }> {
    const errors: SyncError[] = [];
    let count = 0;
    let bytesTransferred = 0;

    for (const upload of syncState.pendingUploads) {
      if (this.currentSync?.signal.aborted) break;

      try {
        // Load file data (from IndexedDB or cache)
        const fileData = await this.loadLocalFile(upload.path);
        if (!fileData) throw new Error('Local file not found');

        // Wrap a fresh file key with the channel key, then encrypt the bytes.
        const { createWrappedFileKey } = await import('./crypto');
        const { fileKey, wrappedKey } = await createWrappedFileKey(channelKeys.encryptionKey);
        const encryptedData = await encryptFileForCloud(fileData, fileKey);
        const payload = packEncrypted(encryptedData);

        const result = await provider.uploadFileResumable(payload, {
          name: upload.path.split('/').pop() || 'file',
          mimeType: 'application/octet-stream',
        }, () => {
          // Update progress
        });

        const cloudRef = {
          provider: syncState.provider,
          fileId: result.fileId,
          etag: result.etag,
          size: result.size,
          mimeType: upload.mimeType,
          uploadedAt: Date.now(),
        };

        // Keep only the wrapped key and metadata locally: the ciphertext lives
        // in the provider, and the file key never leaves the device unwrapped.
        await this.saveFileMetadata(upload.localId, {
          cloudRef,
          wrappedKey: serializeWrappedKey(wrappedKey),
          mimeType: upload.mimeType,
          size: fileData.length,
          createdAt: Date.now(),
        });

        await removePendingUpload(syncState.channelId, syncState.provider, upload.localId);
        count++;
        bytesTransferred += fileData.length;
      } catch (error) {
        upload.retries++;
        if (upload.retries >= MAX_RETRIES) {
          errors.push({
            fileId: upload.localId,
            error: error instanceof Error ? error.message : String(error),
            recoverable: false,
            timestamp: Date.now(),
          });
          await removePendingUpload(syncState.channelId, syncState.provider, upload.localId);
        }
      }
    }

    return { count, bytesTransferred, errors };
  }

  private async processDownloads(
    provider: any,
    remoteFiles: any[],
    channelKeys: any,
    syncState: SyncState,
    _progress: any
  ): Promise<{ count: number; bytesTransferred: number; errors: SyncError[] }> {
    const errors: SyncError[] = [];
    let count = 0;
    let bytesTransferred = 0;

    for (const remote of remoteFiles) {
      if (this.currentSync?.signal.aborted) break;
      const fileId = remote.id ?? remote.fileId;
      if (!fileId) continue;

      // Without a local wrapped key we cannot open this file; it belongs to
      // another client or was uploaded before sync metadata was recorded.
      const metadata = await this.loadFileMetadata(fileId);
      if (!metadata?.wrappedKey) continue;

      try {
        const payload = await provider.downloadFile(fileId);
        const encrypted = unpackEncrypted(payload);
        const fileKey = await unwrapFileKey(
          deserializeWrappedKey(metadata.wrappedKey),
          channelKeys.encryptionKey,
        );
        const plaintext = await decryptFileFromCloud(encrypted, fileKey);
        count++;
        bytesTransferred += plaintext.length;
      } catch (error) {
        errors.push({
          fileId,
          error: error instanceof Error ? error.message : String(error),
          recoverable: true,
          timestamp: Date.now(),
        });
      }
    }

    // A full pass means every remote file we can read was processed.
    syncState.lastSyncAt = Date.now();
    return { count, bytesTransferred, errors };
  }

  private async processDeletions(
    provider: any,
    syncState: SyncState
  ): Promise<{ count: number; errors: SyncError[] }> {
    const errors: SyncError[] = [];
    let count = 0;

    for (const fileId of syncState.pendingDeletes) {
      try {
        await provider.deleteFile(fileId);
        count++;
      } catch (error) {
        errors.push({
          fileId,
          error: error instanceof Error ? error.message : String(error),
          recoverable: true,
          timestamp: Date.now(),
        });
      }
    }

    syncState.pendingDeletes = [];
    return { count, errors };
  }

  private async loadLocalFile(path: string): Promise<Uint8Array | null> {
    // Blob/object URLs and remote URLs are readable directly; small cached
    // files are stored as base64url in localStorage under a namespaced key.
    try {
      if (/^(blob:|https?:)/i.test(path)) {
        const response = await fetch(path);
        return new Uint8Array(await response.arrayBuffer());
      }
      const cached = localStorage.getItem(`nova_cloud_file_${path}`);
      return cached ? base64urlDecode(cached) : null;
    } catch {
      return null;
    }
  }

  private async saveFileMetadata(localId: string, metadata: any): Promise<void> {
    try {
      const serialized = JSON.stringify(metadata);
      localStorage.setItem(`${FILE_META_PREFIX}${localId}`, serialized);
      const cloudId = metadata?.cloudRef?.fileId;
      if (cloudId) localStorage.setItem(`${FILE_META_PREFIX}cloud_${cloudId}`, serialized);
    } catch {
      // Metadata is a cache; losing it only costs a re-download.
    }
  }

  async loadFileMetadata(fileId: string): Promise<any | null> {
    try {
      const raw =
        localStorage.getItem(`${FILE_META_PREFIX}cloud_${fileId}`) ??
        localStorage.getItem(`${FILE_META_PREFIX}${fileId}`);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }

  async addToUploadQueue(item: any): Promise<void> {
    this.uploadQueue.push(item);
    this.processUploadQueue();
  }

  private async processUploadQueue(): Promise<void> {
    while (this.uploadQueue.length > 0 && this.activeUploads < 3) {
      const item = this.uploadQueue.shift()!;
      this.activeUploads++;
      
      try {
        await this.processUploadItem(item);
      } catch (error) {
        item.onError?.(error instanceof Error ? error : new Error(String(error)));
        if (item.retries < item.maxRetries) {
          item.retries++;
          this.uploadQueue.unshift(item);
        }
      } finally {
        this.activeUploads--;
        this.processUploadQueue();
      }
    }
  }

  private async processUploadItem(item: any): Promise<void> {
    if (!item.fileKey) throw new Error('File key is required for upload');

    // Encrypt before the bytes leave the device, then upload the packed blob.
    const encryptedData = await encryptFileForCloud(item.fileData, item.fileKey);
    const payload = packEncrypted(encryptedData);

    const provider = await this.getProvider(item.provider, item.channelId);
    const result = await provider.uploadFileResumable(payload, {
      name: item.fileName,
      mimeType: 'application/octet-stream',
    }, item.onProgress);

    const wrappedKey = item.wrappedKey
      ? serializeWrappedKey(item.wrappedKey)
      : null;
    await this.saveFileMetadata(item.fileName, {
      cloudRef: {
        provider: item.provider,
        fileId: result.fileId,
        etag: result.etag,
        size: result.size,
        mimeType: item.mimeType,
        uploadedAt: Date.now(),
      },
      wrappedKey,
      mimeType: item.mimeType,
      size: item.fileData.length,
      createdAt: Date.now(),
    });

    item.onComplete?.({
      fileId: result.fileId,
      wrappedKey,
      cloudRef: {
        provider: item.provider,
        fileId: result.fileId,
        etag: result.etag,
        size: result.size,
        mimeType: item.mimeType,
        uploadedAt: Date.now(),
      },
    });
  }

  async addToDownloadQueue(channelId: string, item: any): Promise<void> {
    const queue = this.downloadQueue.get(channelId) || [];
    queue.push(item);
    this.downloadQueue.set(channelId, queue);
    this.processDownloadQueue(channelId);
  }

  private async processDownloadQueue(channelId: string): Promise<void> {
    const queue = this.downloadQueue.get(channelId);
    if (!queue || queue.length === 0) return;

    while (queue.length > 0 && this.activeDownloads < 3) {
      const item = queue.shift()!;
      this.activeDownloads++;

      try {
        await this.processDownloadItem(item);
      } catch (error) {
        item.onError?.(error instanceof Error ? error : new Error(String(error)));
      } finally {
        this.activeDownloads--;
        this.processDownloadQueue(channelId);
      }
    }
  }

  private async processDownloadItem(item: any): Promise<void> {
    const provider = await this.getProvider(item.provider, item.channelId);
    const fileId = item.fileId ?? item.fileName;
    const payload = await provider.downloadFile(fileId);

    // Decrypt in memory; the plaintext is handed to the caller and never
    // written back to the provider.
    if (item.wrappedKey && item.channelKey) {
      const encrypted = unpackEncrypted(payload);
      const fileKey = await unwrapFileKey(item.wrappedKey, item.channelKey);
      const plaintext = await decryptFileFromCloud(encrypted, fileKey);
      item.onComplete?.(plaintext);
      return;
    }

    const metadata = await this.loadFileMetadata(fileId);
    if (metadata?.wrappedKey && item.channelKey) {
      const encrypted = unpackEncrypted(payload);
      const fileKey = await unwrapFileKey(
        deserializeWrappedKey(metadata.wrappedKey),
        item.channelKey,
      );
      const plaintext = await decryptFileFromCloud(encrypted, fileKey);
      item.onComplete?.(plaintext);
      return;
    }

    throw new Error('Wrapped key is required to decrypt a download');
  }

  async getQuotaInfo(provider: CloudProvider): Promise<{ used: number; total: number; available: number; percentage: number; warning: boolean; critical: boolean }> {
    const providerInstance = await this.getProvider(provider, '');
    const quota = await providerInstance.getQuota();
    
    return {
      used: quota.used,
      total: quota.total,
      available: quota.total - quota.used,
      percentage: (quota.used / quota.total) * 100,
      warning: quota.used / quota.total > 0.8,
      critical: quota.used / quota.total > 0.95,
    };
  }

  async cancelCurrentSync(): Promise<void> {
    this.currentSync?.abort();
  }

  isSyncRunning(): boolean {
    return this.currentSync !== null;
  }
}

// Singleton instance
export const syncEngine = new SyncEngine();

/**
 * High-level sync functions for UI components
 */
export async function syncChannelMedia(
  channelId: string,
  provider: CloudProvider,
  onProgress?: (progress: any) => void
): Promise<{ success: boolean; uploaded: number; downloaded: number; deleted: number; errors: any[]; duration: number; bytesTransferred: number }> {
  return syncEngine.syncChannel({ channelId, provider, direction: 'both', onProgress });
}

export async function uploadChannelMedia(
  channelId: string,
  provider: CloudProvider,
  files: File[],
  onProgress?: (progress: any) => void
): Promise<{ success: boolean; uploaded: number; downloaded: number; deleted: number; errors: any[]; duration: number; bytesTransferred: number }> {
  const channelKeys = await getChannelKeys(channelId);
  if (!channelKeys) throw new Error('Channel keys not found');

  // Add files to upload queue
  for (const file of files) {
    const { fileKey, wrappedKey } = await (await import('./crypto')).createWrappedFileKey(
      channelKeys.encryptionKey,
    );

    await syncEngine.addToUploadQueue({
      id: crypto.randomUUID(),
      channelId,
      provider,
      fileData: new Uint8Array(await file.arrayBuffer()),
      fileName: file.name,
      mimeType: file.type,
      channelKey: channelKeys.encryptionKey,
      fileKey,
      wrappedKey,
      priority: 0,
      retries: 0,
      maxRetries: 3,
      onProgress: (p: number) => onProgress?.({ phase: 'uploading', totalFiles: files.length, completedFiles: 0, bytesTransferred: 0, totalBytes: file.size, percentage: p }),
    });
  }

  return { success: true, uploaded: files.length, downloaded: 0, deleted: 0, errors: [], duration: 0, bytesTransferred: 0 };
}

export async function downloadChannelMedia(
  channelId: string,
  provider: CloudProvider,
  fileIds: string[],
  onProgress?: (progress: any) => void
): Promise<{ success: boolean; uploaded: number; downloaded: number; deleted: number; errors: any[]; duration: number; bytesTransferred: number }> {
  const startedAt = Date.now();
  const channelKeys = await getChannelKeys(channelId);
  if (!channelKeys) {
    return {
      success: false,
      uploaded: 0,
      downloaded: 0,
      deleted: 0,
      errors: [{ fileId: '', error: 'Channel keys not found', recoverable: false, timestamp: Date.now() }],
      duration: 0,
      bytesTransferred: 0,
    };
  }

  const errors: any[] = [];
  let downloaded = 0;
  let bytesTransferred = 0;
  const providerInstance = await syncEngine.getProvider(provider, channelId);

  for (const [index, fileId] of fileIds.entries()) {
    try {
      const metadata = await syncEngine.loadFileMetadata(fileId);
      if (!metadata?.wrappedKey) throw new Error('Wrapped key not found');
      const payload = await providerInstance.downloadFile(fileId);
      const encrypted = unpackEncrypted(payload);
      const fileKey = await unwrapFileKey(
        deserializeWrappedKey(metadata.wrappedKey),
        channelKeys.encryptionKey,
      );
      const plaintext = await decryptFileFromCloud(encrypted, fileKey);
      downloaded++;
      bytesTransferred += plaintext.length;
      onProgress?.({
        phase: 'downloading',
        totalFiles: fileIds.length,
        completedFiles: index + 1,
        bytesTransferred,
        totalBytes: bytesTransferred,
        percentage: Math.round(((index + 1) / fileIds.length) * 100),
      });
    } catch (error) {
      errors.push({
        fileId,
        error: error instanceof Error ? error.message : String(error),
        recoverable: true,
        timestamp: Date.now(),
      });
    }
  }

  return {
    success: errors.length === 0,
    uploaded: 0,
    downloaded,
    deleted: 0,
    errors,
    duration: Date.now() - startedAt,
    bytesTransferred,
  };
}

export async function deleteChannelMedia(
  _channelId: string,
  provider: CloudProvider,
  fileIds: string[]
): Promise<{ success: boolean; uploaded: number; downloaded: number; deleted: number; errors: any[]; duration: number; bytesTransferred: number }> {
  const providerInstance = createProvider(provider);
  const tokens = await (await import('./keyManager')).loadCloudTokens(provider);
  if (!tokens) throw new Error('Not authenticated');
  
  providerInstance.setTokens(tokens);
  
  const errors: any[] = [];
  let deleted = 0;

  for (const fileId of fileIds) {
    try {
      await providerInstance.deleteFile(fileId);
      deleted++;
    } catch (error) {
      errors.push({ fileId, error: String(error), recoverable: true, timestamp: Date.now() });
    }
  }

  return { success: errors.length === 0, uploaded: 0, downloaded: 0, deleted, errors, duration: 0, bytesTransferred: 0 };
}

export { SyncEngine };

export async function getQuotaInfo(provider: CloudProvider): Promise<{ used: number; total: number; available: number; percentage: number; warning: boolean; critical: boolean }> {
  return syncEngine.getQuotaInfo(provider);
}
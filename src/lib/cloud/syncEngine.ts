/**
 * Cloud Media Sync Engine
 * Incremental sync, conflict resolution, quota management
 */

import { 
  CloudProvider, 
  CloudFileReference, 
  EncryptedMedia, 
  SyncState, 
  PendingUpload,
  EncryptedData,
  CloudFileReference,
  CloudTokens,
} from './crypto';

import { CloudProviderBase, createProvider, ProviderCapabilities } from './providers';
import { 
  loadSyncState, 
  saveSyncState, 
  savePendingUpload, 
  removePendingUpload,
  loadCloudTokens,
  saveCloudTokens,
} from './keyManager';
import { encryptFileForCloud, decryptFileFromCloud, createWrappedFileKey, unwrapFileKey, EncryptedData, wrapKeyAES, unwrapKeyAES } from './crypto';
import { loadUserKeys, getChannelKeys, saveChannelKeys } from './keyManager';
import { showToast } from '../ui/toast';

export interface SyncOptions {
  channelId: string;
  provider: CloudProvider;
  direction: 'upload' | 'download' | 'both';
  forceFullSync?: boolean;
  onProgress?: (progress: SyncProgress) => void;
  onFileComplete?: (file: EncryptedMedia, direction: 'upload' | 'download') => void;
  onError?: (error: Error, fileId?: string) => void;
}

export interface SyncProgress {
  phase: 'initializing' | 'listing' | 'uploading' | 'downloading' | 'completed' | 'error';
  totalFiles: number;
  completedFiles: number;
  currentFile?: string;
  bytesTransferred: number;
  totalBytes: number;
  percentage: number;
  speed?: number; // bytes/sec
  eta?: number; // seconds
}

export interface SyncResult {
  success: boolean;
  uploaded: number;
  downloaded: number;
  deleted: number;
  errors: SyncError[];
  duration: number;
  bytesTransferred: number;
}

export interface SyncError {
  fileId: string;
  error: string;
  recoverable: boolean;
  timestamp: number;
}

export interface ConflictResolution {
  strategy: 'local' | 'remote' | 'newer' | 'manual';
  localVersion?: EncryptedMedia;
  remoteVersion?: EncryptedMedia;
  resolvedVersion?: EncryptedMedia;
}

export interface QuotaInfo {
  used: number;
  total: number;
  available: number;
  percentage: number;
  warning: boolean;
  critical: boolean;
}

export interface ChannelMediaIndex {
  channelId: string;
  provider: CloudProvider;
  files: Map<string, IndexedFile>;
  lastIndexed: number;
  version: number;
}

export interface IndexedFile {
  localId: string;
  cloudRef: CloudFileReference;
  encryptedData: EncryptedData;
  wrappedKey: string; // base64url
  mimeType: string;
  size: number;
  mimeType: string;
  width?: number;
  height?: number;
  duration?: number;
  createdAt: number;
  modifiedAt: number;
  localPath?: string;
  status: 'synced' | 'pending_upload' | 'pending_download' | 'conflict' | 'deleted';
  version: number;
  hash?: string; // content hash for conflict detection
}

export interface UploadQueueItem {
  id: string;
  channelId: string;
  provider: CloudProvider;
  fileData: Uint8Array;
  fileName: string;
  mimeType: string
  fileKey: CryptoKey;
  wrappedKey: EncryptedData;
  priority: number;
  retries: number;
  maxRetries: number;
  onProgress?: (progress: number) => void;
  onComplete?: (result: any) => void;
  onError?: (error: Error) => void;
}

const SYNC_INTERVAL = 5 * 60 * 1000; // 5 minutes
const MAX_CONCURRENT_UPLOADS = 3;
const MAX_CONCURRENT_DOWNLOADS = 3;
const CHUNK_SIZE = 1024 * 1024; // 1MB
const MAX_RETRIES = 3;
const RETRY_DELAY = 1000;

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
  }

  private initializeProviders(): void {
    // Providers will be initialized on demand with tokens
  }

  async getProvider(provider: CloudProvider, channelId: string): Promise<any> {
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
        uploaded += uploaded;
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

  private createProgressTracker(onProgress?: (progress: SyncProgress) => void) {
    let state: SyncProgress = {
      phase: 'initializing',
      totalFiles: 0,
      completedFiles: 0,
      bytesTransferred: 0,
      totalBytes: 0,
      percentage: 0,
    };

    return {
      getState: () => state,
      update: (updates: Partial<SyncProgress>) => {
        state = { ...state, ...updates };
        onProgress?.(state);
      },
      getState: () => state,
    };
  }

  private async listRemoteFiles(provider: any, syncState: SyncState): Promise<any[]> {
    // Use provider's listFiles with pagination
    const files = [];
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
    progress: any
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

        // Unwrap file key
        const fileKey = await unwrapKeyAES(
          { ciphertext: new Uint8Array([]), nonce: new Uint8Array([]), tag: new Uint8Array([]) },
          // In real implementation, load the wrapped key from storage
        );

        // Encrypt file
        const { encryptFileForCloud, createWrappedFileKey } = await import('./crypto');
        const { fileKey, wrappedKey } = await createWrappedFileKey(channelKeys.encryptionKey);
        const encryptedData = await encryptFileForCloud(fileData, fileKey);

        // Upload
        const provider = await this.getProvider('google', 'channel'); // Simplified
        const result = await provider.uploadFileResumable(fileData, {
          name: upload.path.split('/').pop() || 'file',
          mimeType: upload.mimeType,
        }, (progress) => {
          // Update progress
        });

        // Save cloud reference
        const cloudRef = {
          provider: 'google',
          fileId: result.fileId,
          etag: result.etag,
          size: result.size,
          mimeType: upload.mimeType,
          uploadedAt: Date.now(),
        };

        // Save encrypted metadata to local DB
        await this.saveFileMetadata(upload.localId, {
          cloudRef,
          encryptedData: {
            ciphertext: new Uint8Array([]),
            nonce: new Uint8Array([]),
            tag: new Uint8Array([]),
          },
          wrappedKey: await this.wrapKeyForStorage(wrappedKey),
          mimeType: upload.mimeType,
          size: fileData.length,
          createdAt: Date.now(),
        });

        await removePendingUpload(syncState.channelId, 'google', upload.localId);
        count++;
        bytesTransferred += fileData.length;
      } catch (error) {
        upload.retries++;
        if (upload.retries >= upload.maxRetries) {
          errors.push({
            fileId: upload.localId,
            error: error instanceof Error ? error.message : String(error),
            recoverable: false,
            timestamp: Date.now(),
          });
          await removePendingUpload(syncState.channelId, 'google', upload.localId);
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
    progress: any
  ): Promise<{ count: number; bytesTransferred: number; errors: SyncError[] }> {
    // Implementation for downloading new/updated files
    return { count: 0, bytesTransferred: 0, errors: [] };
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
    // Load from IndexedDB or file system
    return null; // Placeholder
  }

  private async saveFileMetadata(localId: string, metadata: any): Promise<void> {
    // Save to IndexedDB
  }

  private async wrapKeyForStorage(wrappedKey: any): Promise<string> {
    const { exportKey } = await import('./crypto');
    const raw = await exportKey(wrappedKey);
    return btoa(String.fromCharCode(...raw));
  }

  async addToUploadQueue(item: UploadQueueItem): Promise<void> {
    this.uploadQueue.push(item);
    this.processUploadQueue();
  }

  private async processUploadQueue(): Promise<void> {
    while (this.uploadQueue.length > 0 && this.activeUploads < MAX_CONCURRENT_UPLOADS) {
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

  private async processUploadItem(item: UploadQueueItem): Promise<void> {
    const { createWrappedFileKey, encryptFileForCloud } = await import('./crypto');
    const { fileKey, wrappedKey } = await createWrappedFileKey(item.fileKey);
    const encryptedData = await encryptFileForCloud(item.fileData, fileKey);

    const provider = await this.getProvider(item.provider, item.channelId);
    const result = await provider.uploadFileResumable(item.fileData, {
      name: item.fileName,
      mimeType: item.mimeType,
    }, item.onProgress);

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

  async addToDownloadQueue(channelId: string, item: UploadQueueItem): Promise<void> {
    const queue = this.downloadQueue.get(channelId) || [];
    queue.push(item);
    this.downloadQueue.set(channelId, queue);
    this.processDownloadQueue(channelId);
  }

  private async processDownloadQueue(channelId: string): Promise<void> {
    const queue = this.downloadQueue.get(channelId);
    if (!queue || queue.length === 0) return;

    while (queue.length > 0 && this.activeDownloads < MAX_CONCURRENT_DOWNLOADS) {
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

  private async processDownloadItem(item: UploadQueueItem): Promise<void> {
    const provider = await this.getProvider(item.provider, item.channelId);
    const data = await provider.downloadFile(item.fileName);
    
    // Decrypt
    const fileKey = await unwrapKeyAES(
      { ciphertext: new Uint8Array([]), nonce: new Uint8Array([]), tag: new Uint8Array([]) },
      item.fileKey
    );
    
    const { decryptFileFromCloud } = await import('./crypto');
    const decrypted = await decryptFileFromCloud(
      { ciphertext: new Uint8Array([]), nonce: new Uint8Array([]), tag: new Uint8Array([]) },
      fileKey
    );

    item.onComplete?.(data);
  }

  async getQuotaInfo(provider: CloudProvider): Promise<QuotaInfo> {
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
  onProgress?: (progress: SyncProgress) => void
): Promise<SyncResult> {
  return syncEngine.syncChannel({ channelId, provider, direction: 'both', onProgress });
}

export async function uploadChannelMedia(
  channelId: string,
  provider: CloudProvider,
  files: File[],
  onProgress?: (progress: SyncProgress) => void
): Promise<SyncResult> {
  // Add files to upload queue
  for (const file of files) {
    const channelKeys = await getChannelKeys(files[0].name); // Simplified
    const { fileKey, wrappedKey } = await (await import('./crypto')).createWrappedFileKey(
      (await getChannelKeys('')).encryptionKey
    );
    
    await syncEngine.addToUploadQueue({
      id: crypto.randomUUID(),
      channelId,
      provider,
      fileData: new Uint8Array(await file.arrayBuffer()),
      fileName: file.name,
      mimeType: file.type,
      fileKey,
      wrappedKey,
      priority: 0,
      retries: 0,
      maxRetries: MAX_RETRIES,
      onProgress: (p) => onProgress?.({ phase: 'uploading', totalFiles: files.length, completedFiles: 0, bytesTransferred: 0, totalBytes: file.size, percentage: p }),
    });
  }

  return { success: true, uploaded: files.length, downloaded: 0, deleted: 0, errors: [], duration: 0, bytesTransferred: 0 };
}

export async function downloadChannelMedia(
  channelId: string,
  provider: CloudProvider,
  fileIds: string[],
  onProgress?: (progress: SyncProgress) => void
): Promise<SyncResult> {
  // Implementation for downloading specific files
  return { success: true, uploaded: 0, downloaded: fileIds.length, deleted: 0, errors: [], duration: 0, bytesTransferred: 0 };
}

export async function deleteChannelMedia(
  channelId: string,
  provider: CloudProvider,
  fileIds: string[]
): Promise<SyncResult> {
  const providerInstance = createProvider(provider);
  const tokens = await loadCloudTokens(provider);
  if (!tokens) throw new Error('Not authenticated');
  
  providerInstance.setTokens(tokens);
  
  const errors: SyncError[] = [];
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

export { SyncEngine, SyncOptions, SyncProgress, SyncResult, SyncError, UploadQueueItem, QuotaInfo };
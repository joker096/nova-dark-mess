/**
 * Cloud Provider Abstraction
 * Unified interface for cloud storage providers
 */

import { CloudProvider, CloudTokens } from './crypto';

export interface UploadProgress {
  loaded: number;
  total: number;
  percentage: number;
}

export interface UploadResult {
  fileId: string;
  etag: string;
  size: number;
  mimeType: string;
  webViewLink?: string;
  downloadLink?: string;
}

export interface FileMetadata {
  id: string;
  name: string;
  mimeType: string;
  size: number;
  etag: string;
  createdAt: string;
  modifiedAt: string;
  parentId?: string;
  webViewLink?: string;
  downloadLink?: string;
  thumbnailLink?: string;
}

export interface ListFilesOptions {
  folderId?: string;
  pageSize?: number;
  pageToken?: string;
  query?: string;
  orderBy?: string;
}

export interface ListFilesResult {
  files: FileMetadata[];
  nextPageToken?: string;
  incompleteSearch?: boolean;
}

export interface CloudProviderConfig {
  clientId: string;
  clientSecret: string;
  redirectUri: string;
  scopes: string[];
  authUrl: string;
  tokenUrl: string;
}

export interface ProviderCapabilities {
  maxFileSize: number;
  supportedMimeTypes: string[];
  supportsResumableUpload: boolean;
  supportsThumbnails: boolean;
  supportsFolders: boolean;
  supportsSharedDrives: boolean;
  maxBatchSize: number;
}

export abstract class CloudProviderBase {
  protected config: CloudProviderConfig;
  protected tokens: CloudTokens | null = null;
  protected readonly providerName: CloudProvider;

  constructor(config: CloudProviderConfig, providerName: CloudProvider) {
    this.config = config;
    this.providerName = providerName;
  }

  abstract getAuthUrl(state: string, codeChallenge?: string): string;
  abstract exchangeCodeForTokens(code: string, codeVerifier?: string): Promise<CloudTokens>;
  abstract refreshAccessToken(refreshToken: string): Promise<CloudTokens>;
  abstract revokeToken(accessToken: string): Promise<void>;

  abstract uploadFile(
    data: Uint8Array,
    metadata: { name: string; mimeType: string; parentId?: string },
    onProgress?: (progress: UploadProgress) => void
  ): Promise<UploadResult>;

  abstract uploadFileResumable(
    data: Uint8Array,
    metadata: { name: string; mimeType: string; parentId?: string },
    onProgress?: (progress: UploadProgress) => void
  ): Promise<UploadResult>;

  abstract downloadFile(fileId: string): Promise<Uint8Array>;
  abstract getFileMetadata(fileId: string): Promise<FileMetadata>;
  abstract deleteFile(fileId: string): Promise<void>;
  abstract createFolder(name: string, parentId?: string): Promise<FileMetadata>;
  abstract listFiles(options?: ListFilesOptions): Promise<ListFilesResult>;
  abstract getQuota(): Promise<{ used: number; total: number }>;
  abstract searchFiles(query: string, pageSize?: number): Promise<FileMetadata[]>;
  abstract getCapabilities(): ProviderCapabilities;

  setTokens(tokens: CloudTokens): void {
    this.tokens = tokens;
  }

  getTokens(): CloudTokens | null {
    return this.tokens;
  }

  isAuthenticated(): boolean {
    return this.tokens !== null && this.tokens.expiresAt > Date.now();
  }

  protected async makeRequest<T = unknown>(
    url: string,
    options: RequestInit = {}
  ): Promise<T> {
    if (!this.tokens || !this.isAuthenticated()) {
      throw new Error('Not authenticated');
    }

    const headers = new Headers(options.headers);
    headers.set('Authorization', `Bearer ${this.tokens.accessToken}`);
    if (!headers.has('Content-Type') && !(options.body instanceof FormData)) {
      headers.set('Content-Type', 'application/json');
    }

    const response = await fetch(url, { ...options, headers });

    if (response.status === 401 && this.tokens.refreshToken) {
      await this.refreshTokens();
      return this.makeRequest<T>(url, options);
    }

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`API error: ${response.status} ${errorText}`);
    }

    if (response.status === 204) return {} as T;
    return response.json() as Promise<T>;
  }

  protected async refreshTokens(): Promise<void> {
    if (!this.tokens?.refreshToken) throw new Error('No refresh token');
    this.tokens = await this.refreshAccessToken(this.tokens.refreshToken);
    await this.saveTokens();
  }

  abstract saveTokens(): Promise<void>;
}

/**
 * Google Drive Provider
 */
export class GoogleDriveProvider extends CloudProviderBase {
  static readonly CONFIG: CloudProviderConfig = {
    clientId: import.meta.env.VITE_GOOGLE_CLIENT_ID || '',
    clientSecret: import.meta.env.VITE_GOOGLE_CLIENT_SECRET || '',
    redirectUri: `${window.location.origin}/oauth/callback`,
    scopes: [
      'https://www.googleapis.com/auth/drive.file',
      'https://www.googleapis.com/auth/drive.appfolder',
    ],
    authUrl: 'https://accounts.google.com/o/oauth2/v2/auth',
    tokenUrl: 'https://oauth2.googleapis.com/token',
  };

  private baseUrl = 'https://www.googleapis.com/upload/drive/v3';
  private apiUrl = 'https://www.googleapis.com/drive/v3';

  constructor() {
    super(GoogleDriveProvider.CONFIG, 'google');
  }

  getAuthUrl(state: string, codeChallenge?: string): string {
    const params = new URLSearchParams({
      client_id: this.config.clientId,
      redirect_uri: this.config.redirectUri,
      response_type: 'code',
      scope: this.config.scopes.join(' '),
      state,
      access_type: 'offline',
      prompt: 'consent',
    });

    if (codeChallenge) {
      params.set('code_challenge', codeChallenge);
      params.set('code_challenge_method', 'S256');
    }

    return `${this.config.authUrl}?${params.toString()}`;
  }

  async exchangeCodeForTokens(code: string, codeVerifier?: string): Promise<CloudTokens> {
    const params = new URLSearchParams({
      client_id: this.config.clientId,
      client_secret: this.config.clientSecret,
      code,
      grant_type: 'authorization_code',
      redirect_uri: this.config.redirectUri,
    });

    if (codeVerifier) {
      params.set('code_verifier', codeVerifier);
    }

    const response = await fetch(this.config.tokenUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: params.toString(),
    });

    if (!response.ok) {
      const error = await response.text();
      throw new Error(`Token exchange failed: ${error}`);
    }

    const data = await response.json();
    return this.createTokens(data);
  }

  async refreshAccessToken(refreshToken: string): Promise<CloudTokens> {
    const params = new URLSearchParams({
      client_id: this.config.clientId,
      client_secret: this.config.clientSecret,
      refresh_token: refreshToken,
      grant_type: 'refresh_token',
    });

    const response = await fetch(this.config.tokenUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: params.toString(),
    });

    if (!response.ok) {
      const error = await response.text();
      throw new Error(`Token refresh failed: ${error}`);
    }

    const data = await response.json();
    return this.createTokens({ ...data, refresh_token: refreshToken });
  }

  async revokeToken(accessToken: string): Promise<void> {
    await fetch('https://oauth2.googleapis.com/revoke', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ token: accessToken }),
    });
  }

  private createTokens(data: any): CloudTokens {
    return {
      provider: 'google',
      accessToken: data.access_token,
      refreshToken: data.refresh_token,
      expiresAt: Date.now() + (data.expires_in || 3600) * 1000,
      scope: data.scope,
      accountId: data.user_id || '',
      accountEmail: data.email || '',
    };
  }

  async saveTokens(): Promise<void> {
    if (this.tokens) {
      const { saveCloudTokens } = await import('./keyManager');
      await saveCloudTokens(this.tokens);
    }
  }

  async uploadFile(
    data: Uint8Array,
    metadata: { name: string; mimeType: string; parentId?: string },
    _onProgress?: (progress: { loaded: number; total: number; percentage: number }) => void
  ): Promise<{ fileId: string; etag: string; size: number; mimeType: string; webViewLink?: string; downloadLink?: string }> {
    if (!this.tokens) throw new Error('Not authenticated');

    const metadataBody = {
      name: metadata.name,
      mimeType: metadata.mimeType,
      parents: metadata.parentId ? [metadata.parentId] : undefined,
    };

    const formData = new FormData();
    formData.append('metadata', new Blob([JSON.stringify(metadataBody)], { type: 'application/json' }));
    const fileBytes = data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength) as ArrayBuffer;
    formData.append('file', new Blob([fileBytes], { type: metadata.mimeType }), metadata.name);

    const response = await fetch(`${this.baseUrl}/files?uploadType=multipart&fields=id,size,md5Checksum,mimeType,webViewLink,webContentLink`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${this.tokens!.accessToken}` },
      body: formData,
    });

    if (!response.ok) {
      const error = await response.text();
      throw new Error(`Upload failed: ${error}`);
    }

    const result = await response.json();
    return {
      fileId: result.id,
      etag: result.md5Checksum || '',
      size: parseInt(result.size || '0'),
      mimeType: result.mimeType,
      webViewLink: result.webViewLink,
      downloadLink: result.webContentLink,
    };
  }

  async uploadFileResumable(
    data: Uint8Array,
    metadata: { name: string; mimeType: string; parentId?: string },
    onProgress?: (progress: { loaded: number; total: number; percentage: number }) => void
  ): Promise<{ fileId: string; etag: string; size: number; mimeType: string; webViewLink?: string; downloadLink?: string }> {
    if (!this.tokens) throw new Error('Not authenticated');

    // Step 1: Initiate resumable upload
    const metadataBody = {
      name: metadata.name,
      mimeType: metadata.mimeType,
      parents: metadata.parentId ? [metadata.parentId] : undefined,
    };

    const initiateResponse = await fetch(`${this.baseUrl}/files?uploadType=resumable&fields=id`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${this.tokens!.accessToken}`,
        'Content-Type': 'application/json',
        'X-Upload-Content-Type': metadata.mimeType,
        'X-Upload-Content-Length': data.length.toString(),
      },
      body: JSON.stringify(metadataBody),
    });

    if (!initiateResponse.ok) {
      const error = await initiateResponse.text();
      throw new Error(`Resumable upload initiation failed: ${error}`);
    }

    const uploadUrl = initiateResponse.headers.get('Location');
    if (!uploadUrl) throw new Error('No upload URL received');

    // Step 2: Upload data in chunks
    const chunkSize = 1024 * 1024; // 1MB chunks
    let uploaded = 0;

    while (uploaded < data.length) {
      const chunk = data.slice(uploaded, uploaded + chunkSize);
      const isLast = uploaded + chunk.length >= data.length;
      
      const chunkHeaders = new Headers({
        Authorization: `Bearer ${this.tokens!.accessToken}`,
        'Content-Range': `bytes ${uploaded}-${uploaded + chunk.length - 1}/${data.length}`,
        'Content-Length': chunk.length.toString(),
      });

      if (isLast) {
        // Final chunk - complete upload
        const response = await fetch(uploadUrl, {
          method: 'PUT',
          headers: chunkHeaders,
          body: chunk,
        });

        if (!response.ok) {
          const error = await response.text();
          throw new Error(`Resumable upload failed: ${error}`);
        }

        const result = await response.json();
        return {
          fileId: result.id,
          etag: result.md5Checksum || '',
          size: parseInt(result.size || '0'),
          mimeType: result.mimeType,
          webViewLink: result.webViewLink,
          downloadLink: result.webContentLink,
        };
      } else {
        // Intermediate chunk
        const response = await fetch(uploadUrl, {
          method: 'PUT',
          headers: chunkHeaders,
          body: chunk,
        });

        if (response.status !== 308 && response.status !== 200) {
          const error = await response.text();
          throw new Error(`Chunk upload failed: ${error}`);
        }

        uploaded += chunk.length;
        if (onProgress) {
          onProgress({ loaded: uploaded, total: data.length, percentage: (uploaded / data.length) * 100 });
        }
      }
    }

    throw new Error('Upload completed without result');
  }

  async downloadFile(fileId: string): Promise<Uint8Array> {
    if (!this.tokens || !this.isAuthenticated()) throw new Error('Not authenticated');
    const response = await fetch(`${this.apiUrl}/files/${fileId}?alt=media`, {
      headers: { Authorization: `Bearer ${this.tokens.accessToken}` },
    });
    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`API error: ${response.status} ${errorText}`);
    }
    return new Uint8Array(await response.arrayBuffer());
  }

  async getFileMetadata(fileId: string): Promise<FileMetadata> {
    return this.makeRequest(`${this.apiUrl}/files/${fileId}?fields=id,name,mimeType,size,md5Checksum,createdTime,modifiedTime,parents,webViewLink,webContentLink,thumbnailLink`);
  }

  async deleteFile(fileId: string): Promise<void> {
    await this.makeRequest(`${this.apiUrl}/files/${fileId}`, { method: 'DELETE' });
  }

  async createFolder(name: string, parentId?: string): Promise<FileMetadata> {
    return this.makeRequest(`${this.apiUrl}/files`, {
      method: 'POST',
      body: JSON.stringify({
        name,
        mimeType: 'application/vnd.google-apps.folder',
        parents: parentId ? [parentId] : undefined,
      }),
    });
  }

  async listFiles(options: { folderId?: string; pageSize?: number; pageToken?: string; query?: string; orderBy?: string } = {}): Promise<{ files: FileMetadata[]; nextPageToken?: string }> {
    const params = new URLSearchParams();
    params.set('pageSize', (options.pageSize || 100).toString());
    params.set('fields', 'files(id,name,mimeType,size,md5Checksum,createdTime,modifiedTime,parents,webViewLink,webContentLink,thumbnailLink),nextPageToken');
    
    if (options.folderId) params.set('q', `'${options.folderId}' in parents and trashed=false`);
    if (options.query) params.set('q', options.query);
    if (options.pageToken) params.set('pageToken', options.pageToken);
    if (options.orderBy) params.set('orderBy', options.orderBy);

    return this.makeRequest(`${this.apiUrl}/files?${params.toString()}`);
  }

  async getQuota(): Promise<{ used: number; total: number }> {
    const data = await this.makeRequest<{ storageQuota?: { usage?: string; limit?: string } }>(`${this.apiUrl}/about?fields=storageQuota`);
    return {
      used: parseInt(data.storageQuota?.usage || '0'),
      total: parseInt(data.storageQuota?.limit || '0') || 15 * 1024 * 1024 * 1024, // 15GB default
    };
  }

  async searchFiles(query: string, pageSize = 100): Promise<FileMetadata[]> {
    const params = new URLSearchParams({
      q: query,
      pageSize: pageSize.toString(),
      fields: 'files(id,name,mimeType,size,md5Checksum,createdTime,modifiedTime,parents,webViewLink,webContentLink,thumbnailLink)',
    });
    const data = await this.makeRequest<{ files?: FileMetadata[] }>(`${this.apiUrl}/files?${params.toString()}`);
    return data.files || [];
  }

  // Capabilities
  getCapabilities(): ProviderCapabilities {
    return {
      maxFileSize: 5 * 1024 * 1024 * 1024, // 5TB
      supportedMimeTypes: ['*/*'],
      supportsResumableUpload: true,
      supportsThumbnails: true,
      supportsFolders: true,
      supportsSharedDrives: true,
      maxBatchSize: 100,
    };
  }
}

/**
 * OneDrive (Microsoft Graph) Provider
 */
export class OneDriveProvider extends CloudProviderBase {
  static readonly CONFIG: CloudProviderConfig = {
    clientId: import.meta.env.VITE_MS_CLIENT_ID || '',
    clientSecret: import.meta.env.VITE_MS_CLIENT_SECRET || '',
    redirectUri: `${window.location.origin}/oauth/callback`,
    scopes: ['Files.ReadWrite.AppFolder', 'offline_access'],
    authUrl: 'https://login.microsoftonline.com/common/oauth2/v2.0/authorize',
    tokenUrl: 'https://login.microsoftonline.com/common/oauth2/v2.0/token',
  };

  private baseUrl = 'https://graph.microsoft.com/v1.0/me/drive';

  constructor() {
    super(OneDriveProvider.CONFIG, 'onedrive');
  }

  getAuthUrl(state: string, codeChallenge?: string): string {
    const params = new URLSearchParams({
      client_id: this.config.clientId,
      redirect_uri: this.config.redirectUri,
      response_type: 'code',
      scope: this.config.scopes.join(' '),
      state,
      response_mode: 'query',
    });

    if (codeChallenge) {
      params.set('code_challenge', codeChallenge);
      params.set('code_challenge_method', 'S256');
    }

    return `${this.config.authUrl}?${params.toString()}`;
  }

  async exchangeCodeForTokens(code: string, codeVerifier?: string): Promise<CloudTokens> {
    const params = new URLSearchParams({
      client_id: this.config.clientId,
      client_secret: this.config.clientSecret,
      code,
      grant_type: 'authorization_code',
      redirect_uri: this.config.redirectUri,
    });

    if (codeVerifier) params.set('code_verifier', codeVerifier);

    const response = await fetch(this.config.tokenUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: params.toString(),
    });

    if (!response.ok) {
      const error = await response.text();
      throw new Error(`Token exchange failed: ${error}`);
    }

    const data = await response.json();
    return this.createTokens(data);
  }

  async refreshAccessToken(refreshToken: string): Promise<CloudTokens> {
    const params = new URLSearchParams({
      client_id: this.config.clientId,
      client_secret: this.config.clientSecret,
      refresh_token: refreshToken,
      grant_type: 'refresh_token',
    });

    const response = await fetch(this.config.tokenUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: params.toString(),
    });

    if (!response.ok) {
      const error = await response.text();
      throw new Error(`Token refresh failed: ${error}`);
    }

    const data = await response.json();
    return this.createTokens({ ...data, refresh_token: refreshToken });
  }

  async revokeToken(accessToken: string): Promise<void> {
    await fetch('https://login.microsoftonline.com/common/oauth2/v2.0/logout', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ token: accessToken }),
    });
  }

  private createTokens(data: any): CloudTokens {
    return {
      provider: 'onedrive',
      accessToken: data.access_token,
      refreshToken: data.refresh_token,
      expiresAt: Date.now() + (data.expires_in || 3600) * 1000,
      scope: data.scope,
      accountId: data.user_id || '',
      accountEmail: data.email || '',
    };
  }

  async saveTokens(): Promise<void> {
    if (this.tokens) {
      const { saveCloudTokens } = await import('./keyManager');
      await saveCloudTokens(this.tokens);
    }
  }

  async uploadFile(
    data: Uint8Array,
    metadata: { name: string; mimeType: string; parentId?: string },
    onProgress?: (progress: { loaded: number; total: number; percentage: number }) => void
  ): Promise<{ fileId: string; etag: string; size: number; mimeType: string; webViewLink?: string; downloadLink?: string }> {
    if (!this.tokens) throw new Error('Not authenticated');

    // For files < 4MB, use simple upload
    if (data.length < 4 * 1024 * 1024) {
      const uploadUrl = metadata.parentId 
        ? `${this.baseUrl}/items/${metadata.parentId}:/${encodeURIComponent(metadata.name)}:/content`
        : `${this.baseUrl}/root:/${encodeURIComponent(metadata.name)}:/content`;

      const response = await fetch(uploadUrl, {
        method: 'PUT',
        headers: {
          Authorization: `Bearer ${this.tokens!.accessToken}`,
          'Content-Type': metadata.mimeType,
        },
        body: data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength) as ArrayBuffer,
      });

      if (!response.ok) {
        const error = await response.text();
        throw new Error(`Upload failed: ${error}`);
      }

      const result = await response.json();
      return this.mapToUploadResult(result);
    }

    // For larger files, use upload session (simplified)
    return this.uploadFileResumable(data, metadata, onProgress);
  }

  async uploadFileResumable(
    data: Uint8Array,
    metadata: { name: string; mimeType: string; parentId?: string },
    onProgress?: (progress: { loaded: number; total: number; percentage: number }) => void
  ): Promise<{ fileId: string; etag: string; size: number; mimeType: string; webViewLink?: string; downloadLink?: string }> {
    if (!this.tokens) throw new Error('Not authenticated');

    // Create upload session
    const sessionUrl = metadata.parentId
      ? `${this.baseUrl}/items/${metadata.parentId}:/${encodeURIComponent(metadata.name)}:/createUploadSession`
      : `${this.baseUrl}/root:/${encodeURIComponent(metadata.name)}:/createUploadSession`;

    const sessionResponse = await fetch(sessionUrl, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${this.tokens!.accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        item: {
          '@microsoft.graph.conflictBehavior': 'replace',
          name: metadata.name,
        },
      }),
    });

    if (!sessionResponse.ok) {
      const error = await sessionResponse.text();
      throw new Error(`Session creation failed: ${error}`);
    }

    const session = await sessionResponse.json();
    const uploadUrl = session.uploadUrl;
    const chunkSize = 320 * 1024; // 320KB chunks (required by OneDrive)
    const totalSize = data.length;
    let uploaded = 0;

    while (uploaded < totalSize) {
      const chunk = data.slice(uploaded, Math.min(uploaded + chunkSize, totalSize));
      
      const rangeStart = uploaded;
      const rangeEnd = Math.min(uploaded + chunkSize, totalSize) - 1;
      
      const response = await fetch(uploadUrl, {
        method: 'PUT',
        headers: {
          Authorization: `Bearer ${this.tokens!.accessToken}`,
          'Content-Length': chunk.length.toString(),
          'Content-Range': `bytes ${rangeStart}-${rangeEnd}/${totalSize}`,
        },
        body: chunk,
      });

      if (!response.ok && response.status !== 200 && response.status !== 201) {
        const error = await response.text();
        throw new Error(`Chunk upload failed: ${error}`);
      }

      uploaded += chunk.length;
      if (onProgress) {
        onProgress({ loaded: uploaded, total: totalSize, percentage: (uploaded / totalSize) * 100 });
      }

      if (response.status === 200 || response.status === 201) {
        const result = await response.json();
        return this.mapToUploadResult(result);
      }
    }

    throw new Error('Upload completed without result');
  }

  private mapToUploadResult(result: any): { fileId: string; etag: string; size: number; mimeType: string; webViewLink?: string; downloadLink?: string } {
    return {
      fileId: result.id,
      etag: result.file?.hashes?.quickXorHash || result['@microsoft.graph.downloadUrl'] || '',
      size: result.size,
      mimeType: result.file?.mimeType || '',
      webViewLink: result.webUrl,
      downloadLink: result['@microsoft.graph.downloadUrl'],
    };
  }

  async downloadFile(fileId: string): Promise<Uint8Array> {
    const response = await fetch(`${this.baseUrl}/items/${fileId}/content`, {
      headers: { Authorization: `Bearer ${this.tokens!.accessToken}` },
    });
    return new Uint8Array(await response.arrayBuffer());
  }

  async getFileMetadata(fileId: string): Promise<FileMetadata> {
    const response = await fetch(`${this.baseUrl}/items/${fileId}?$select=id,name,size,file,folder,createdDateTime,lastModifiedDateTime,parentReference,webUrl,thumbnails`, {
      headers: { Authorization: `Bearer ${this.tokens!.accessToken}` },
    });
    return response.json();
  }

  async deleteFile(fileId: string): Promise<void> {
    await fetch(`${this.baseUrl}/items/${fileId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${this.tokens!.accessToken}` },
    });
  }

  async createFolder(name: string, parentId?: string): Promise<FileMetadata> {
    const response = await fetch(`${this.baseUrl}/${parentId || 'root'}:/${encodeURIComponent(name)}:`, {
      method: 'PUT',
      headers: {
        Authorization: `Bearer ${this.tokens!.accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ folder: {}, name }),
    });
    return response.json();
  }

  async listFiles(options: { folderId?: string; pageSize?: number; pageToken?: string; query?: string; orderBy?: string } = {}): Promise<{ files: FileMetadata[]; nextPageToken?: string }> {
    const url = options.folderId 
      ? `${this.baseUrl}/items/${options.folderId}/children`
      : `${this.baseUrl}/root/children`;
    
    const params = new URLSearchParams();
    params.set('$top', (options.pageSize || 100).toString());
    params.set('$select', 'id,name,size,file,folder,createdDateTime,lastModifiedDateTime,parentReference,webUrl,thumbnails');
    if (options.pageToken) params.set('$skiptoken', options.pageToken);

    const response = await fetch(`${url}?${params.toString()}`, {
      headers: { Authorization: `Bearer ${this.tokens!.accessToken}` },
    });
    const data = await response.json();
    return { files: data.value || [], nextPageToken: data['@odata.nextLink'] };
  }

  async getQuota(): Promise<{ used: number; total: number }> {
    const response = await fetch(`${this.baseUrl}/quota`, {
      headers: { Authorization: `Bearer ${this.tokens!.accessToken}` },
    });
    const data = await response.json();
    return { used: data.used || 0, total: data.total || 5 * 1024 * 1024 * 1024 };
  }

  async searchFiles(query: string, pageSize = 100): Promise<FileMetadata[]> {
    const response = await fetch(`${this.baseUrl}/root/search(q='${encodeURIComponent(query)}')?$top=${pageSize}`, {
      headers: { Authorization: `Bearer ${this.tokens!.accessToken}` },
    });
    const data = await response.json();
    return data.value || [];
  }

  getCapabilities(): ProviderCapabilities {
    return {
      maxFileSize: 250 * 1024 * 1024, // 250MB per file
      supportedMimeTypes: ['*/*'],
      supportsResumableUpload: true,
      supportsThumbnails: true,
      supportsFolders: true,
      supportsSharedDrives: false,
      maxBatchSize: 20,
    };
  }
}

/**
 * Provider Factory
 */
export function createProvider(provider: CloudProvider, _config?: Partial<CloudProviderConfig>): CloudProviderBase {
  switch (provider) {
    case 'google':
      return new GoogleDriveProvider();
    case 'onedrive':
      return new OneDriveProvider();
    case 'dropbox':
      throw new Error('Dropbox provider not yet implemented');
    case 'webdav':
      throw new Error('WebDAV provider not yet implemented');
    case 's3':
      throw new Error('S3 provider not yet implemented');
    default:
      throw new Error(`Unknown provider: ${provider}`);
  }
}

export function getProviderCapabilities(provider: CloudProvider): ProviderCapabilities {
  const providerInstance = createProvider(provider);
  return providerInstance.getCapabilities();
}
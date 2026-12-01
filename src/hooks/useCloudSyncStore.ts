import { useStateStoreWithApi, createCloudSyncStore } from '@/lib/state';
import { useCallback } from 'react';

const cloudSyncStore = createCloudSyncStore();

interface UseCloudSyncStoreReturn {
  getCachedFile: (path: string) => string | null;
  setCachedFile: (path: string, base64: string) => void;
  getFileMetadata: (fileId: string) => any | null;
  setFileMetadata: (localId: string, metadata: any) => void;
  setCloudFileMetadata: (cloudId: string, metadata: any) => void;
  addPendingUpload: (localId: string) => void;
  removePendingUpload: (localId: string) => void;
  addPendingDelete: (cloudId: string) => void;
  removePendingDelete: (cloudId: string) => void;
  getPendingUploads: () => string[];
  getPendingDeletes: () => string[];
}

export function useCloudSyncStore(): UseCloudSyncStoreReturn {
  const [state, storeApi] = useStateStoreWithApi(cloudSyncStore, (s) => s);

  const getCachedFile = useCallback((path: string) => {
    return state.files[`nova_cloud_file_${path}`]?.sha256 ?? null;
  }, [state.files]);

  const setCachedFile = useCallback((path: string, base64: string) => {
    storeApi.setState((prev) => ({
      ...prev,
      files: {
        ...prev.files,
        [`nova_cloud_file_${path}`]: {
          localId: path,
          path,
          size: 0,
          mimeType: '',
          uploadedAt: Date.now(),
          updatedAt: Date.now(),
          sha256: base64,
        },
      },
    }));
  }, []);

  const getFileMetadata = useCallback((fileId: string) => {
    return state.files[`cloud_${fileId}`] || state.files[fileId] || null;
  }, [state.files]);

  const setFileMetadata = useCallback((localId: string, metadata: any) => {
    storeApi.setState((prev) => ({
      ...prev,
      files: {
        ...prev.files,
        [localId]: {
          ...metadata,
          localId,
          updatedAt: Date.now(),
        },
      },
    }));
    if (metadata?.cloudRef?.fileId) {
      storeApi.setState((prev) => ({
        ...prev,
        files: {
          ...prev.files,
          [`cloud_${metadata.cloudRef.fileId}`]: {
            ...metadata,
            localId,
            updatedAt: Date.now(),
          },
        },
      }));
    }
  }, []);

  const setCloudFileMetadata = useCallback((cloudId: string, metadata: any) => {
    storeApi.setState((prev) => ({
      ...prev,
      files: {
        ...prev.files,
        [`cloud_${cloudId}`]: {
          ...metadata,
          localId: cloudId,
          updatedAt: Date.now(),
        },
      },
    }));
  }, []);

  const addPendingUpload = useCallback((localId: string) => {
    storeApi.setState((prev) => ({
      ...prev,
      pendingUploads: [...new Set([...prev.pendingUploads, localId])],
    }));
  }, []);

  const removePendingUpload = useCallback((localId: string) => {
    storeApi.setState((prev) => ({
      ...prev,
      pendingUploads: prev.pendingUploads.filter((id) => id !== localId),
    }));
  }, []);

  const addPendingDelete = useCallback((cloudId: string) => {
    storeApi.setState((prev) => ({
      ...prev,
      pendingDeletes: [...new Set([...prev.pendingDeletes, cloudId])],
    }));
  }, []);

  const removePendingDelete = useCallback((cloudId: string) => {
    storeApi.setState((prev) => ({
      ...prev,
      pendingDeletes: prev.pendingDeletes.filter((id) => id !== cloudId),
    }));
  }, []);

  const getPendingUploads = useCallback(() => state.pendingUploads, [state.pendingUploads]);
  const getPendingDeletes = useCallback(() => state.pendingDeletes, [state.pendingDeletes]);

  return {
    getCachedFile,
    setCachedFile,
    getFileMetadata,
    setFileMetadata,
    setCloudFileMetadata,
    addPendingUpload,
    removePendingUpload,
    addPendingDelete,
    removePendingDelete,
    getPendingUploads,
    getPendingDeletes,
  };
}
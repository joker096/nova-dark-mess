import { useStateStoreWithApi, createChatFoldersStore } from '@/lib/state';
import { useCallback } from 'react';
import type { ChatFolder } from '@/types/messenger';
import { FOLDER_SELECTED_EVENT } from '@/lib/chat/folders';

export const chatFoldersStore = createChatFoldersStore();

interface UseChatFoldersStoreReturn {
  state: {
    folders: ChatFolder[];
    activeFolderId: string;
  };
  saveFolder: (folder: ChatFolder) => void;
  deleteFolder: (folderId: string) => void;
  selectFolder: (id: string) => void;
  notifyFoldersChanged: () => void;
}

export function useChatFoldersStore(): UseChatFoldersStoreReturn {
  const [state, storeApi] = useStateStoreWithApi(chatFoldersStore, (s) => s);

  const saveFolder = useCallback((folderToSave: ChatFolder) => {
    storeApi.setState((prev) => {
      const exists = prev.folders.some((f) => f.id === folderToSave.id);
      const updated = exists
        ? prev.folders.map((f) => (f.id === folderToSave.id ? folderToSave : f))
        : [...prev.folders, folderToSave];
      return { ...prev, folders: updated };
    });
  }, []);

  const deleteFolder = useCallback((folderId: string) => {
    storeApi.setState((prev) => {
      const updated = prev.folders.filter((f) => f.id !== folderId);
      return { ...prev, folders: updated };
    });
  }, []);

  const selectFolder = useCallback((id: string) => {
    storeApi.setState((prev) => ({ ...prev, activeFolderId: id }));
    window.dispatchEvent(new CustomEvent<string>(FOLDER_SELECTED_EVENT, { detail: id }));
  }, []);

  const notifyFoldersChanged = useCallback(() => {
    // The store's subscription system handles notifications
    // This is a no-op since React components using the store will re-render automatically
  }, []);

  return {
    state: {
      folders: state.folders,
      activeFolderId: state.activeFolderId,
    },
    saveFolder,
    deleteFolder,
    selectFolder,
    notifyFoldersChanged,
  };
}
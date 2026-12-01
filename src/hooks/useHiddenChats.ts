import { useCallback, useContext, useState } from 'react';
import { useStateStoreWithApi } from '../lib/state';
import { createChatHistoryStore } from '../lib/state';
import { useBiometricAuth } from './useBiometricAuth';
import { SecurityContext } from '../context/SecurityContext';

const chatHistoryStore = createChatHistoryStore();

export function useHiddenChats() {
  const [chatHistory, chatHistoryApi] = useStateStoreWithApi(chatHistoryStore);
  const { authenticate, isAuthenticating, isAvailable, checkAvailability } = useBiometricAuth();
  const security = useContext(SecurityContext);
  const [hiddenChatsUnlocked, setHiddenChatsUnlocked] = useState(false);

  const hiddenChatIds = chatHistory.hiddenChatIds || new Set();
  const pinEnabled = security?.pinEnabled ?? false;

  const isChatHidden = useCallback((chatId: string): boolean => {
    return hiddenChatIds.has(chatId);
  }, [hiddenChatIds]);

  const hideChat = useCallback(async (chatId: string): Promise<boolean> => {
    const newHiddenIds = new Set(hiddenChatIds);
    newHiddenIds.add(chatId);
    chatHistoryApi.setState((prev) => ({ ...prev, hiddenChatIds: newHiddenIds }));
    return true;
  }, [hiddenChatIds, chatHistoryApi]);

  const unhideChat = useCallback(async (chatId: string): Promise<boolean> => {
    const newHiddenIds = new Set(hiddenChatIds);
    newHiddenIds.delete(chatId);
    chatHistoryApi.setState((prev) => ({ ...prev, hiddenChatIds: newHiddenIds }));
    return true;
  }, [hiddenChatIds, chatHistoryApi]);

  /**
   * Try the platform authenticator first. When biometrics is unavailable or
   * the user cancels, the caller should fall back to `unlockHiddenChatsWithPin`.
   */
  const unlockHiddenChats = useCallback(async (): Promise<boolean> => {
    if (hiddenChatsUnlocked) return true;

    const available = await checkAvailability();
    if (!available) return false;

    const result = await authenticate('Unlock hidden chats');
    if (result.success) {
      setHiddenChatsUnlocked(true);
      return true;
    }
    return false;
  }, [hiddenChatsUnlocked, checkAvailability, authenticate]);

  /** Unlock with the app passcode when biometric auth is not available. */
  const unlockHiddenChatsWithPin = useCallback(async (pin: string): Promise<boolean> => {
    if (hiddenChatsUnlocked) return true;
    if (!security?.verifyPin || !pin) return false;

    const ok = await security.verifyPin(pin);
    if (ok) {
      setHiddenChatsUnlocked(true);
      return true;
    }
    return false;
  }, [hiddenChatsUnlocked, security]);

  const lockHiddenChats = useCallback(() => {
    setHiddenChatsUnlocked(false);
  }, []);

  const getVisibleChats = useCallback((chatIds: string[]): string[] => {
    if (hiddenChatsUnlocked) return chatIds;
    return chatIds.filter((id) => !hiddenChatIds.has(id));
  }, [hiddenChatsUnlocked, hiddenChatIds]);

  return {
    hiddenChatIds,
    hasHiddenChats: hiddenChatIds.size > 0,
    pinEnabled,
    isChatHidden,
    hideChat,
    unhideChat,
    unlockHiddenChats,
    unlockHiddenChatsWithPin,
    lockHiddenChats,
    hiddenChatsUnlocked,
    isAuthenticating,
    isBiometricAvailable: isAvailable,
    getVisibleChats,
  };
}

export default useHiddenChats;

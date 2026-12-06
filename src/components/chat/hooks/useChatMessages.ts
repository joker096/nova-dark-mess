import { useState, useCallback, useMemo, useEffect, startTransition, useRef, useOptimistic } from 'react';
import type { ChatMessage, VoiceNoteData, VideoNoteData, DocumentAttachment, PollData, StickerData, LocationData, GiftData, GiftPlanId, CollectibleGiftData } from '../../../types/messenger';
import { CONVERSATION_HISTORIES, appendConversationHistory } from '../../../data/mockMessengerData';
import { markMessageViewed } from '../../../lib/messaging/messageLifecycle';
import { decodeGiftMessage, markGiftMessage, decodeGiftClaimed, decodeCollectibleGiftMessage } from '../../../lib/gifts';
import { playSound, vibrate } from '../../../lib/notifications/sounds';
import { secureWipeMessage } from '../../../lib/security/secureWipe';
import { getDraft, setDraft, clearDraft } from '../../../lib/messaging/drafts';
import { dbInstance } from '../../../lib/storage/db';
import { notifyUnreadCountChanged } from '../../../hooks/useTauriTray';
import type { ReceiptManager } from '../../../lib/p2p/receipts';
import type { TFunction } from 'i18next';

interface UseChatMessagesProps {
  chatId: string;
  chatItem: { type?: string; name?: string } | undefined;
  botId: string | undefined;
  getBotSession: (() => any) | undefined;
  identity: any;
  isDemoPeer: (chatId: string) => boolean;
  p2pManager: any;
  receiptManager: ReceiptManager | null;
  isChatActive: boolean;
  isWindowFocused: boolean;
  notifyNewMessage: (senderName: string, preview: string, chatName?: string) => void;
  announce: (message: string, priority: 'polite' | 'assertive') => void;
  t: TFunction<'translation', undefined>;
}

export const useChatMessages = ({
  chatId,
  chatItem,
  botId,
  getBotSession,
  identity,
  isDemoPeer,
  p2pManager,
  receiptManager,
  isChatActive,
  isWindowFocused,
  notifyNewMessage,
  announce,
  t,
}: UseChatMessagesProps) => {
  const [messages, setMessages] = useState<ChatMessage[]>(() => {
    const initialMessages = CONVERSATION_HISTORIES[chatId] || CONVERSATION_HISTORIES['katie'];
    return initialMessages.map((msg, idx) => {
      if (idx === 1) {
        return {
          ...msg,
          reactions: [
            { emoji: '🔥', count: 2, fromMe: false },
            { emoji: '❤️', count: 1, fromMe: true },
          ],
        };
      }
      return msg;
    });
  });

  const [optimisticMessages, addOptimisticMessage] = useOptimistic(
    messages,
    (currentMessages: ChatMessage[], action: { type: 'add'; message: ChatMessage } | { type: 'confirm'; messageId: string } | { type: 'error'; messageId: string; error: Error } | { type: 'markAsRead'; messageIds: string[] } | { type: 'remove'; messageIds: string[] }) => {
      if (action.type === 'add') {
        return [...currentMessages, { ...action.message, deliveryStatus: 'queued' as const }];
      }
      if (action.type === 'confirm') {
        return currentMessages.map((m) =>
          m.id === action.messageId ? { ...m, deliveryStatus: 'sent' as const } : m
        );
      }
      if (action.type === 'error') {
        return currentMessages.map((m) =>
          m.id === action.messageId ? { ...m, deliveryStatus: 'error' as const, error: action.error.message } : m
        );
      }
      if (action.type === 'markAsRead') {
        const idSet = new Set(action.messageIds);
        return currentMessages.map((m) =>
          idSet.has(m.id) ? { ...m, isRead: true } : m
        );
      }
      if (action.type === 'remove') {
        const idSet = new Set(action.messageIds);
        return currentMessages.filter((m) => !idSet.has(m.id));
      }
      return currentMessages;
    }
  );

  const confirmOptimisticMessage = useCallback((messageId: string) => {
    addOptimisticMessage({ type: 'confirm', messageId });
  }, [addOptimisticMessage]);

  const errorOptimisticMessage = useCallback((messageId: string, error?: Error) => {
    addOptimisticMessage({ type: 'error', messageId, error: error ?? new Error('Send failed') });
  }, [addOptimisticMessage]);

  const handleMarkViewed = useCallback((messageId: string) => {
    setMessages((prev) => markMessageViewed(prev, messageId));
  }, []);

  const baseMergedMessages = useMemo(() => optimisticMessages, [optimisticMessages]);

  const mergedMessages = useMemo(() => {
    const base = [...messages];
    const withOptimistic = base.map((msg) => {
      const opt = optimisticMessages.find((m) => m.id === msg.id);
      return opt ?? msg;
    }).concat(
      optimisticMessages.filter(
        (opt) => !messages.some((m) => m.id === opt.id)
      )
    );
    return withOptimistic;
  }, [messages, optimisticMessages]);

  const firstUnreadId = useMemo(() => {
    const unread = baseMergedMessages.find((m) => m.senderId === 'other' && !m.isRead);
    return unread ? unread.id : null;
  }, [messages]);

  const unreadCount = useMemo(
    () => baseMergedMessages.filter((m) => m.senderId === 'other' && !m.isRead).length,
    [messages]
  );

  // Load messages when chat changes
  useEffect(() => {
    const initialMessages = CONVERSATION_HISTORIES[chatId] || CONVERSATION_HISTORIES['katie'];
    setMessages(initialMessages.map((msg, idx) => {
      if (idx === 1) {
        return {
          ...msg,
          reactions: [
            { emoji: '🔥', count: 2, fromMe: false },
            { emoji: '❤️', count: 1, fromMe: true },
          ],
        };
      }
      return msg;
    }));
  }, [chatId]);

  // Mark as read effect
  useEffect(() => {
    const unreadIds = baseMergedMessages
      .filter((message) => message.senderId === 'other' && !message.isRead)
      .map((message) => message.id);
    if (unreadIds.length === 0) return;

    const { markChatRead } = require('../../../lib/messaging/unread');
    markChatRead(chatId);
    setMessages((current) =>
      current.map((message) =>
        unreadIds.includes(message.id) ? { ...message, isRead: true } : message,
      ),
    );
    startTransition(() => {
      addOptimisticMessage({ type: 'markAsRead', messageIds: unreadIds });
    });
    const { updateChatUnreadCount } = require('../../../hooks/useAppState');
    updateChatUnreadCount(chatId, 0);
    notifyUnreadCountChanged();
  }, [chatId, baseMergedMessages]);

  // Expiry cleanup
  useEffect(() => {
    const messagesRef = { current: messages };
    messagesRef.current = messages;
    
    const timer = setInterval(() => {
      const now = Date.now();
      const expired = messagesRef.current.filter(
        (message) => message.expiresAt !== undefined && message.expiresAt <= now,
      );
      if (expired.length === 0) return;

      const expiredIds = new Set(expired.map((message) => message.id));
      expired.forEach((message) => {
        secureWipeMessage(message);
        if (dbInstance.isReady()) {
          dbInstance.deleteEncryptedMessage(message.id).catch(console.error);
        }
      });
      const { CONVERSATION_HISTORIES: HISTORIES } = require('../../../data/mockMessengerData');
      HISTORIES[chatId] = (HISTORIES[chatId] ?? []).filter(
        (message: { id: string }) => !expiredIds.has(message.id),
      );
      setMessages((current) => current.filter((message) => !expiredIds.has(message.id)));
      startTransition(() => {
        addOptimisticMessage({ type: 'remove', messageIds: Array.from(expiredIds) });
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [chatId]);

  // Incoming P2P messages
  useEffect(() => {
    if (!identity || chatItem?.type !== 'direct') return;

    const onMessage = (event: CustomEvent<{ chatId: string; fromFingerprint: string; text: string }>) => {
      if (event.detail.chatId !== chatId) return;
      const { text } = event.detail;

      const giftPayload = decodeGiftMessage(text);
      if (giftPayload) {
        const time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        const giftMessage: ChatMessage = {
          id: giftPayload.messageId,
          senderId: 'other',
          gift: {
            code: giftPayload.code,
            plan: giftPayload.plan,
            days: giftPayload.days,
            note: giftPayload.note,
            status: 'unclaimed',
          },
          time,
          createdAt: Date.now(),
          isRead: false,
        };
        playSound('incoming');
        vibrate();
        setMessages((prev) =>
          prev.some((message) => message.id === giftMessage.id) ? prev : [...prev, giftMessage],
        );
        appendConversationHistory(chatId, [giftMessage]);
        const senderName = chatItem?.name ?? t('common.unknownContact');
        announce(`${senderName}: ${t('chat.giftReceived', '🎁 Gift received')}`, 'polite');
        if (!isChatActive || !isWindowFocused) {
          notifyNewMessage(senderName, t('chat.giftReceived', '🎁 Gift received'), chatItem?.name);
        }
        return;
      }

      const collectibleGiftPayload = decodeCollectibleGiftMessage(text);
      if (collectibleGiftPayload) {
        const time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        const collectibleGiftMessage: ChatMessage = {
          id: collectibleGiftPayload.messageId,
          senderId: 'other',
          collectibleGift: {
            code: collectibleGiftPayload.code,
            seriesId: collectibleGiftPayload.seriesId,
            seriesName: collectibleGiftPayload.seriesName,
            serialNumber: collectibleGiftPayload.serialNumber,
            rarity: collectibleGiftPayload.rarity,
            occasion: collectibleGiftPayload.occasion,
            plan: collectibleGiftPayload.plan,
            note: collectibleGiftPayload.note,
            status: 'unclaimed',
          },
          time,
          createdAt: Date.now(),
          isRead: false,
        };
        playSound('incoming');
        vibrate();
        setMessages((prev) =>
          prev.some((message) => message.id === collectibleGiftMessage.id) ? prev : [...prev, collectibleGiftMessage],
        );
        appendConversationHistory(chatId, [collectibleGiftMessage]);
        const senderName = chatItem?.name ?? t('common.unknownContact');
        announce(`${senderName}: ${t('chat.collectibleGiftReceived', '🎁 Collectible gift received')}`, 'polite');
        if (!isChatActive || !isWindowFocused) {
          notifyNewMessage(senderName, t('chat.collectibleGiftReceived', '🎁 Collectible gift received'), chatItem?.name);
        }
        return;
      }

      const claimedGiftId = decodeGiftClaimed(text);
      if (claimedGiftId) {
        const { markGiftClaimed } = require('../../../lib/gifts');
        markGiftClaimed(claimedGiftId);
        return;
      }

      const messageId = 'p2p-' + Date.now();
      playSound('incoming');
      vibrate();
      setMessages((prev) => [
        ...prev,
        {
          id: messageId,
          senderId: 'other',
          text,
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          createdAt: Date.now(),
          isRead: false,
        },
      ]);
      appendConversationHistory(chatId, [
        {
          id: messageId,
          senderId: 'other',
          text,
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          createdAt: Date.now(),
          isRead: false,
        },
      ]);
      
      const senderName = chatItem?.name ?? t('common.unknownContact');
      announce(`${senderName}: ${text.length > 100 ? text.slice(0, 100) + '…' : text}`, 'polite');
      notifyUnreadCountChanged();
      
      if (!isChatActive || !isWindowFocused) {
        const senderName = chatItem?.name ?? 'Unknown';
        const preview = text.length > 50 ? text.slice(0, 50) + '...' : text;
        notifyNewMessage(senderName, preview, chatItem?.name);
      }

      if (botId && getBotSession) {
        void getBotSession().deliverMessage(botId, {
          type: 'message',
          payload: {
            messageId,
            chat: { id: chatId, kind: 'direct' },
            text,
            isCommand: text.startsWith('/'),
            command: text.startsWith('/') ? text.slice(1).split(' ')[0] : undefined,
            mentionsBot: false,
            from: 'other',
            timestamp: Date.now(),
          },
        });
      }
    };

    const onReceipt = (event: CustomEvent<{ signal: any }>) => {
      void receiptManager?.handleIncoming(event.detail.signal);
    };

    window.addEventListener('nova:p2p:message', onMessage as EventListener);
    window.addEventListener('nova:p2p:receipt', onReceipt as EventListener);

    return () => {
      window.removeEventListener('nova:p2p:message', onMessage as EventListener);
      window.removeEventListener('nova:p2p:receipt', onReceipt as EventListener);
    };
  }, [chatId, chatItem?.type, identity, botId, getBotSession, receiptManager, isChatActive, isWindowFocused]);

  return {
    messages,
    setMessages,
    optimisticMessages,
    mergedMessages,
    baseMergedMessages,
    firstUnreadId,
    unreadCount,
    confirmOptimisticMessage,
    errorOptimisticMessage,
    handleMarkViewed,
    addOptimisticMessage,
  };
};
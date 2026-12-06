import { useState, useCallback, useRef, useEffect, startTransition } from 'react';
import { getDraft, setDraft, clearDraft } from '../../../lib/messaging/drafts';
import type { ChatMessage, VoiceNoteData, VideoNoteData, DocumentAttachment, PollData, StickerData, LocationData, GiftData, GiftPlanId, CollectibleGiftData, RepeatFrequency, ScheduledMessageItem } from '../../../types/messenger';
import { CONVERSATION_HISTORIES, appendConversationHistory } from '../../../data/mockMessengerData';
import { playSound, vibrate } from '../../../lib/notifications/sounds';
import { suggestSmartReplies } from '../../../lib/chat/smartReplies';
import { getSavedMessages, saveMessage, unsaveMessage, isSaved } from '../../../lib/messaging/savedMessages';
import { markMessageViewed } from '../../../lib/messaging/messageLifecycle';
import { translateText, getUserPreferredLanguage } from '../../../lib/translation/translate';
import { haptics } from '../../../lib/ui/haptics';
import { dbInstance } from '../../../lib/storage/db';
import { secureWipeMessage } from '../../../lib/security/secureWipe';
import { editMessage } from '../../../lib/messaging/messageLifecycle';
import { markChatRead } from '../../../lib/messaging/unread';
import { notifyUnreadCountChanged } from '../../../hooks/useTauriTray';
import { useSecurity } from '../../../hooks/useSecurity';
import { useChatMessages } from './useChatMessages';
import type { TFunction } from 'i18next';

interface UseChatComposerProps {
  chatId: string;
  messages: ChatMessage[];
  setMessages: React.Dispatch<React.SetStateAction<ChatMessage[]>>;
  replyingTo: ChatMessage | null;
  setReplyingTo: (msg: ChatMessage | null) => void;
  stagedAttachment: { images?: string[]; document?: DocumentAttachment } | null;
  setStagedAttachment: (attachment: { images?: string[]; document?: DocumentAttachment } | null) => void;
  recordedVoiceNote: VoiceNoteData | null;
  setRecordedVoiceNote: (note: VoiceNoteData | null) => void;
  recordedVideoNote: VideoNoteData | null;
  setRecordedVideoNote: (note: VideoNoteData | null) => void;
  isGroupChat: boolean;
  botId: string | undefined;
  getBotSession: (() => any) | undefined;
  profile: { name: string; avatar?: string };
  chatItem: { type?: string } | undefined;
  identity: any;
  p2pManager: any;
  receiptManager: any;
  disappearAfter: number;
  viewOnceMode: boolean;
  sendSilently: boolean;
  groupManager: any;
  triggerPinnedToast: (text: string) => void;
  announce: (message: string, priority: 'polite' | 'assertive') => void;
  updateChatUnreadCount: (chatId: string, count: number) => void;
  t: TFunction<'translation', undefined>;
  setBotTyping: (value: boolean) => void;
  markGiftClaimed: (messageId: string) => void;
  refreshPremium: () => void;
  setOccasionEffect: (effect: { occasion: string; messageId: string } | null) => void;
  setIsEmojiPickerOpen: (value: boolean) => void;
  setIsStickerDrawerOpen: (value: boolean) => void;
  mainInputRef: React.RefObject<any>;
  setShowVideoMemo: (value: boolean) => void;
}

export const useChatComposer = ({
  chatId,
  messages,
  setMessages,
  replyingTo,
  setReplyingTo,
  stagedAttachment,
  setStagedAttachment,
  recordedVoiceNote,
  setRecordedVoiceNote,
  recordedVideoNote,
  setRecordedVideoNote,
  isGroupChat,
  botId,
  getBotSession,
  profile,
  chatItem,
  identity,
  p2pManager,
  receiptManager,
  disappearAfter,
  viewOnceMode,
  sendSilently,
  groupManager,
  triggerPinnedToast,
  announce,
  updateChatUnreadCount,
  t,
  setBotTyping,
  markGiftClaimed,
  refreshPremium,
  setOccasionEffect,
  setIsEmojiPickerOpen,
  setIsStickerDrawerOpen,
  mainInputRef,
  setShowVideoMemo,
}: UseChatComposerProps) => {
  const { encryptAndSendMessage } = useSecurity();
  const { addOptimisticMessage, confirmOptimisticMessage, errorOptimisticMessage } = useChatMessages({} as any);
  
  const inputTextRef = useRef(getDraft(chatId));
  const [hasInputText, setHasInputText] = useState(() => getDraft(chatId).trim().length > 0);
  const typingReceiptAtRef = useRef(0);

  const [isForwardSelecting, setIsForwardSelecting] = useState(false);
  const [forwardSelectedIds, setForwardSelectedIds] = useState<Set<string>>(new Set());
  const [isForwardModalOpen, setIsForwardModalOpen] = useState(false);
  const [scheduledMessages, setScheduledMessages] = useState<Array<{
    id: string;
    text?: string;
    voiceNote?: VoiceNoteData;
    targetTimestamp: number;
    formattedTime: string;
    repeat?: RepeatFrequency;
  }>>([]);
  const [isScheduleModalOpen, setIsScheduleModalOpen] = useState(false);
  const [isGiftPickerOpen, setIsGiftPickerOpen] = useState(false);
  const [isGiftSending, setIsGiftSending] = useState(false);
  const [giftPurchaseError, setGiftPurchaseError] = useState<string | null>(null);
  const [openingGiftId, setOpeningGiftId] = useState<string | null>(null);
  const [isCollectibleGiftPickerOpen, setIsCollectibleGiftPickerOpen] = useState(false);
  const [claimedCollectibleGifts, setClaimedCollectibleGifts] = useState<CollectibleGiftData[]>([]);
  const [isReportBotOpen, setIsReportBotOpen] = useState(false);
  const [isBlockBotConfirm, setIsBlockBotConfirm] = useState(false);
  const [botBlocked, setBotBlocked] = useState(false);

  useEffect(() => {
    if (!getBotSession || !botId) {
      setBotBlocked(false);
      return;
    }
    setBotBlocked(getBotSession().isBlocked(botId));
  }, [getBotSession, botId]);

  const setInputText = useCallback((value: string | ((prev: string) => string)) => {
    const next = typeof value === 'function' ? value(inputTextRef.current) : value;
    inputTextRef.current = next;
    setHasInputText(next.trim().length > 0);
  }, []);

  const handleComposerTextChange = useCallback(
    (text: string) => {
      inputTextRef.current = text;
      setDraft(chatId, text);
      if (!text.trim()) {
        typingReceiptAtRef.current = 0;
        void receiptManager.sendReceipt(chatId, chatId, 'typing_stop');
        return;
      }
      const now = Date.now();
      if (now - typingReceiptAtRef.current > 2500) {
        typingReceiptAtRef.current = now;
        void receiptManager.sendReceipt(chatId, chatId, 'typing');
      }
    },
    [chatId],
  );

  useEffect(() => {
    const draft = getDraft(chatId);
    inputTextRef.current = draft;
    setHasInputText(draft.trim().length > 0);
    typingReceiptAtRef.current = 0;
  }, [chatId]);

  const handleSendVoiceNote = useCallback((customNote?: VoiceNoteData) => {
    const noteToSend = customNote || recordedVoiceNote;
    if (!noteToSend) return;

    const messageId = 'm-' + Date.now();
    const newMessage: ChatMessage = {
      id: messageId,
      senderId: 'me',
      voiceNote: noteToSend,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      isRead: false,
      deliveryStatus: 'queued',
      expiresAt: disappearAfter ? Date.now() + disappearAfter * 1000 : viewOnceMode ? Date.now() + 5000 : undefined,
      viewOnce: viewOnceMode || undefined,
      replyTo: replyingTo
        ? {
            id: replyingTo.id,
            text: replyingTo.text || (replyingTo.voiceNote ? t('chat.voiceMessage') : t('chat.photoAttachment')),
            senderName: replyingTo.senderId === 'me' ? t('common.you') : profile.name,
          }
        : undefined,
    };

    setRecordedVoiceNote(null);
    setReplyingTo(null);

    startTransition(() => {
      addOptimisticMessage({ type: 'add', message: newMessage });
    });

    setTimeout(() => {
      confirmOptimisticMessage(messageId);
    }, 600);
  }, [recordedVoiceNote, replyingTo, profile, t, disappearAfter, viewOnceMode]);

  const handleSendVideoNote = useCallback((customNote?: VideoNoteData) => {
    const noteToSend = customNote || recordedVideoNote;
    if (!noteToSend) return;

    const messageId = 'm-' + Date.now();
    const newMessage: ChatMessage = {
      id: messageId,
      senderId: 'me',
      videoNote: noteToSend,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      isRead: false,
      deliveryStatus: 'queued',
      expiresAt: disappearAfter ? Date.now() + disappearAfter * 1000 : viewOnceMode ? Date.now() + 5000 : undefined,
      viewOnce: viewOnceMode || undefined,
      replyTo: replyingTo
        ? {
            id: replyingTo.id,
            text: replyingTo.text || (replyingTo.videoNote ? t('chat.videoMessage') : t('chat.photoAttachment')),
            senderName: replyingTo.senderId === 'me' ? t('common.you') : profile.name,
          }
        : undefined,
    };

    setRecordedVideoNote(null);
    setShowVideoMemo(false);
    setReplyingTo(null);

    startTransition(() => {
      addOptimisticMessage({ type: 'add', message: newMessage });
    });

    setTimeout(() => {
      confirmOptimisticMessage(messageId);
    }, 600);
  }, [recordedVideoNote, replyingTo, profile, t, disappearAfter, viewOnceMode]);

  const handleSendVideoMessage = useCallback((videoMessage: { url: string; thumbnail?: string; duration: string; durationSeconds: number; width?: number; height?: number }) => {
    const messageId = 'm-' + Date.now();
    const newMessage: ChatMessage = {
      id: messageId,
      senderId: 'me',
      videoMessage: {
        url: videoMessage.url,
        thumbnail: videoMessage.thumbnail,
        duration: videoMessage.duration,
        durationSeconds: videoMessage.durationSeconds,
        width: videoMessage.width,
        height: videoMessage.height,
        reactions: [],
      },
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      isRead: false,
      deliveryStatus: 'queued',
      expiresAt: disappearAfter ? Date.now() + disappearAfter * 1000 : viewOnceMode ? Date.now() + 5000 : undefined,
      viewOnce: viewOnceMode || undefined,
      replyTo: replyingTo
        ? {
            id: replyingTo.id,
            text: replyingTo.text || t('chat.videoMessage'),
            senderName: replyingTo.senderId === 'me' ? t('common.you') : profile.name,
          }
        : undefined,
    };

    setReplyingTo(null);

    startTransition(() => {
      addOptimisticMessage({ type: 'add', message: newMessage });
    });

    setTimeout(() => {
      confirmOptimisticMessage(messageId);
    }, 600);
  }, [replyingTo, profile, t, disappearAfter, viewOnceMode]);

  const handleSendSticker = useCallback((sticker: StickerData) => {
    setIsEmojiPickerOpen(false);
    const messageId = 'm-' + Date.now();
    const newMsg: ChatMessage = {
      id: messageId,
      senderId: 'me',
      text: `${sticker.emoji} ${sticker.name}`,
      sticker,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      isRead: false,
      deliveryStatus: 'queued',
      expiresAt: disappearAfter ? Date.now() + disappearAfter * 1000 : viewOnceMode ? Date.now() + 5000 : undefined,
      viewOnce: viewOnceMode || undefined,
      replyTo: replyingTo
        ? {
            id: replyingTo.id,
            text: replyingTo.text || (replyingTo.voiceNote ? t('chat.voiceMessage') : t('chat.photoAttachment')),
            senderName: replyingTo.senderId === 'me' ? t('common.you') : profile.name,
          }
        : undefined,
    };
    startTransition(() => {
      addOptimisticMessage({ type: 'add', message: newMsg });
    });
    setReplyingTo(null);

    if (isGroupChat) {
      setTimeout(() => {
        confirmOptimisticMessage(messageId);
      }, 600);
      appendConversationHistory(chatId, [newMsg]);
      return;
    }

    setTimeout(() => {
      confirmOptimisticMessage(messageId);
    }, 600);
  }, [isGroupChat, replyingTo, profile, t, disappearAfter, viewOnceMode]);

  const handleSendGif = useCallback((gifUrl: string, title?: string) => {
    setIsEmojiPickerOpen(false);
    const messageId = 'm-' + Date.now();
    const newMsg: ChatMessage = {
      id: messageId,
      senderId: 'me',
      images: [gifUrl],
      text: title || 'GIF',
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      isRead: false,
      deliveryStatus: 'queued',
      expiresAt: disappearAfter ? Date.now() + disappearAfter * 1000 : viewOnceMode ? Date.now() + 5000 : undefined,
      viewOnce: viewOnceMode || undefined,
      replyTo: replyingTo
        ? {
            id: replyingTo.id,
            text: replyingTo.text || (replyingTo.voiceNote ? t('chat.voiceMessage') : t('chat.photoAttachment')),
            senderName: replyingTo.senderId === 'me' ? t('common.you') : profile.name,
          }
        : undefined,
    };
    startTransition(() => {
      addOptimisticMessage({ type: 'add', message: newMsg });
    });
    setReplyingTo(null);

    setTimeout(() => {
      confirmOptimisticMessage(messageId);
    }, 600);
  }, [replyingTo, profile, t, disappearAfter, viewOnceMode]);

  const handleSendLocation = useCallback((location: LocationData) => {
    const messageId = 'm-' + Date.now();
    const newMsg: ChatMessage = {
      id: messageId,
      senderId: 'me',
      text: `📍 ${location.title}`,
      location,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      isRead: false,
      deliveryStatus: 'queued',
      expiresAt: disappearAfter ? Date.now() + disappearAfter * 1000 : viewOnceMode ? Date.now() + 5000 : undefined,
      viewOnce: viewOnceMode || undefined,
      replyTo: replyingTo
        ? {
            id: replyingTo.id,
            text: replyingTo.text || (replyingTo.voiceNote ? t('chat.voiceMessage') : t('chat.photoAttachment')),
            senderName: replyingTo.senderId === 'me' ? t('common.you') : profile.name,
          }
        : undefined,
    };
    startTransition(() => {
      addOptimisticMessage({ type: 'add', message: newMsg });
    });
    setReplyingTo(null);
    triggerPinnedToast(location.isLive ? 'Live location shared' : 'Location sent');

    if (isGroupChat) {
      setTimeout(() => {
        confirmOptimisticMessage(messageId);
      }, 600);
      appendConversationHistory(chatId, [newMsg]);
      return;
    }

    setTimeout(() => {
      confirmOptimisticMessage(messageId);
    }, 600);
  }, [isGroupChat, replyingTo, profile, t, disappearAfter, viewOnceMode]);

  const handleSendAttachmentFromModal = useCallback((payload: {
    text?: string;
    images?: string[];
    document?: DocumentAttachment;
  }) => {
    if (payload.document) {
      const { startLocalFileTransfer } = require('./useFileTransfer');
      startLocalFileTransfer(
        payload.document.name,
        new TextEncoder().encode(`P2P File Transfer Payload for ${payload.document.name}`),
      );
    }
    const messageId = 'm-' + Date.now();
    const newMessage: ChatMessage = {
      id: messageId,
      senderId: 'me',
      text: payload.text,
      images: payload.images,
      document: payload.document,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      isRead: false,
      deliveryStatus: 'queued',
      expiresAt: disappearAfter ? Date.now() + disappearAfter * 1000 : viewOnceMode ? Date.now() + 5000 : undefined,
      viewOnce: viewOnceMode || undefined,
      replyTo: replyingTo
        ? {
            id: replyingTo.id,
            text: replyingTo.text || (replyingTo.voiceNote ? t('chat.voiceMessage') : t('chat.photoAttachment')),
            senderName: replyingTo.senderId === 'me' ? t('common.you') : profile.name,
          }
        : undefined,
    };
    startTransition(() => {
      addOptimisticMessage({ type: 'add', message: newMessage });
    });
    setReplyingTo(null);
    setStagedAttachment(null);
    triggerPinnedToast(
      payload.images
        ? `Sent ${payload.images.length} photo(s)`
        : payload.document
        ? `Sent ${payload.document.name}`
        : 'Attachment sent'
    );

    if (isGroupChat) {
      setTimeout(() => {
        confirmOptimisticMessage(messageId);
      }, 500);
      appendConversationHistory(chatId, [newMessage]);
      return;
    }

    setTimeout(() => {
      confirmOptimisticMessage(messageId);
    }, 500);
  }, [isGroupChat, replyingTo, profile, t, disappearAfter, viewOnceMode]);

  const handleCreatePoll = useCallback((poll: PollData) => {
    const messageId = 'm-' + Date.now();
    const newMsg: ChatMessage = {
      id: messageId,
      senderId: 'me',
      text: `📊 ${poll.question}`,
      poll,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      isRead: false,
      expiresAt: disappearAfter ? Date.now() + disappearAfter * 1000 : viewOnceMode ? Date.now() + 5000 : undefined,
      viewOnce: viewOnceMode || undefined,
      replyTo: replyingTo
        ? {
            id: replyingTo.id,
            text: replyingTo.text || (replyingTo.voiceNote ? t('chat.voiceMessage') : t('chat.photoAttachment')),
            senderName: replyingTo.senderId === 'me' ? t('common.you') : profile.name,
          }
        : undefined,
    };

    setMessages((prev) => [...prev, newMsg]);
    setReplyingTo(null);
    triggerPinnedToast(t('poll.pollCreated', 'Poll created!'));

    if (isGroupChat) {
      setTimeout(() => {
        setMessages((prev) =>
          prev.map((m) => (m.id === messageId ? { ...m, isRead: true } : m))
        );
      }, 600);
      appendConversationHistory(chatId, [newMsg]);
      return;
    }

    setTimeout(() => {
      setMessages((prev) =>
        prev.map((m) => (m.id === messageId ? { ...m, isRead: true } : m))
      );
    }, 600);
  }, [isGroupChat, replyingTo, profile, t, disappearAfter, viewOnceMode]);

  const handleVotePoll = useCallback((pollId: string, optionId: string) => {
    setMessages((prev) =>
      prev.map((m) => {
        if (!m.poll || m.poll.id !== pollId) return m;
        const curPoll = m.poll;
        const updatedOptions = curPoll.options.map((opt) => {
          if (opt.id === optionId) {
            const nowVoted = !opt.votedByMe;
            return {
              ...opt,
              votedByMe: nowVoted,
              votes: nowVoted ? opt.votes + 1 : Math.max(0, opt.votes - 1),
            };
          }
          if (!curPoll.allowsMultiple && opt.votedByMe) {
            return {
              ...opt,
              votedByMe: false,
              votes: Math.max(0, opt.votes - 1),
            };
          }
          return opt;
        });
        const total = updatedOptions.reduce((s, o) => s + o.votes, 0);
        return {
          ...m,
          poll: {
            ...curPoll,
            options: updatedOptions,
            totalVotes: total,
          },
        };
      })
    );
  }, []);

  const handleRetractVote = useCallback((pollId: string) => {
    setMessages((prev) =>
      prev.map((m) => {
        if (!m.poll || m.poll.id !== pollId) return m;
        const updatedOptions = m.poll.options.map((opt) => ({
          ...opt,
          votedByMe: false,
          votes: opt.votedByMe ? Math.max(0, opt.votes - 1) : opt.votes,
        }));
        const total = updatedOptions.reduce((s, o) => s + o.votes, 0);
        return {
          ...m,
          poll: {
            ...m.poll,
            options: updatedOptions,
            totalVotes: total,
          },
        };
      })
    );
  }, []);

  const handleInsertStickerText = useCallback((sticker: StickerData) => {
    const snippet = `${sticker.emoji} ${sticker.name}`;
    setInputText((prev) => (prev.trim() ? `${prev} ${snippet}` : snippet));
    setIsStickerDrawerOpen(false);
    setIsEmojiPickerOpen(false);
    mainInputRef.current?.focus();
  }, []);

  const handleScheduleMessage = useCallback((targetDate: Date, formattedTime: string, repeat?: RepeatFrequency) => {
    const text = inputTextRef.current.trim();
    if (!text && !recordedVoiceNote) return;

    const newItem: ScheduledMessageItem = {
      id: 'sched-' + Date.now(),
      text: text || undefined,
      voiceNote: recordedVoiceNote || undefined,
      targetTimestamp: targetDate.getTime(),
      formattedTime,
      repeat: repeat || 'none',
    };

    setScheduledMessages((prev) => [...prev, newItem]);
    setInputText('');
    setRecordedVoiceNote(null);
    triggerPinnedToast(`Message scheduled (${formattedTime})${repeat && repeat !== 'none' ? `, repeats ${repeat}` : ''}`);
  }, [recordedVoiceNote]);

  const handleSendSmartReply = useCallback((reply: string) => {
    handleSendMessage(reply);
  }, []);

  const handleSendMessage = useCallback((customText?: string, forcedReplyTo?: ChatMessage | null) => {
    const text = (customText ?? inputTextRef.current).trim();

    const messageId = 'm-' + Date.now();
    const activeReply = forcedReplyTo !== undefined ? forcedReplyTo : replyingTo;
    const currentAttachment = stagedAttachment;
    const newMessage: ChatMessage = {
      id: messageId,
      senderId: 'me',
      text: text || undefined,
      images: currentAttachment?.images,
      document: currentAttachment?.document,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      createdAt: Date.now(),
      isRead: false,
      deliveryStatus: 'queued',
      expiresAt: disappearAfter ? Date.now() + disappearAfter * 1000 : viewOnceMode ? Date.now() + 5000 : undefined,
      viewOnce: viewOnceMode || undefined,
      replyTo: activeReply
        ? {
            id: activeReply.id,
            text: activeReply.text || (activeReply.voiceNote ? t('chat.voiceMessage') : t('chat.photoAttachment')),
            senderName: activeReply.senderId === 'me' ? t('common.you') : profile.name,
          }
        : undefined,
    };

    startTransition(() => {
      addOptimisticMessage({ type: 'add', message: newMessage });
    });
    if (text) {
      announce(`${t('common.you')}: ${text}`, 'assertive');
    }
    playSound('outgoing');
    if (botId && text && getBotSession) {
      setBotTyping(true);
      void getBotSession().deliverMessage(botId, {
        type: 'message',
        payload: {
          messageId: newMessage.id,
          chat: { id: chatId, kind: 'direct' },
          text,
          isCommand: text.startsWith('/'),
          command: text.startsWith('/') ? text.slice(1).split(' ')[0] : undefined,
          mentionsBot: false,
          from: 'me',
          timestamp: Date.now(),
        },
      });
    }
    if (text) {
      const promise = isGroupChat
        ? groupManager.sendText(text)
        : encryptAndSendMessage(chatId, text, {
            messageId,
            expiresAt: newMessage.expiresAt,
          });
      void promise.then(() => {
        confirmOptimisticMessage(messageId);
      }).catch((err: unknown) => {
        console.warn('Message send failed:', err);
        errorOptimisticMessage(messageId, err instanceof Error ? err : new Error(String(err)));
      });
    }
    if (currentAttachment?.document) {
      const { startLocalFileTransfer } = require('./useFileTransfer');
      startLocalFileTransfer(
        currentAttachment.document.name,
        new TextEncoder().encode(`P2P File Transfer Payload for ${currentAttachment.document.name}`),
      );
    }
    if (botId) {
      setBotTyping(true);
      setTimeout(() => setBotTyping(false), 1800);
    }
    void receiptManager.sendReceipt(chatId, chatId, 'typing_stop');
    clearDraft(chatId);
    if (!customText) {
      setInputText('');
    }
    setReplyingTo(null);
    setStagedAttachment(null);

    if (sendSilently) {
      appendConversationHistory(chatId, [newMessage]);
      return;
    }
  }, [stagedAttachment, replyingTo, profile, t, isGroupChat, botId, getBotSession, groupManager, encryptAndSendMessage, disappearAfter, viewOnceMode, sendSilently]);

  const handleSendGift = useCallback(async (planId: GiftPlanId, occasion: 'birthday' | 'holiday' | 'anniversary' | 'congrats' | 'just-because' = 'just-because') => {
    if (isGiftSending) return;
    const { getGiftPlan, purchasePremiumGiftCode, encodeGiftMessage, markGiftMessage } = require('../../../lib/gifts');
    const plan = getGiftPlan(planId);
    if (!plan) return;

    setIsGiftSending(true);
    setGiftPurchaseError(null);
    try {
      const purchase = await purchasePremiumGiftCode(chatId, { plan: plan.id });
      if (!purchase.ok || !purchase.giftCode) {
        setGiftPurchaseError(t('gift.purchaseFailed'));
        return;
      }

      const messageId = `gift-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const message: ChatMessage = {
        id: messageId,
        senderId: 'me',
        gift: {
          code: purchase.giftCode,
          plan: plan.id,
          days: plan.days,
          occasion,
          status: 'unclaimed',
        },
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        createdAt: Date.now(),
        isRead: false,
        deliveryStatus: 'queued',
      };
      setMessages((prev) => [...prev, message]);
      appendConversationHistory(chatId, [message]);
      setIsGiftPickerOpen(false);
      setIsGiftSending(false);
      playSound('outgoing');

      const encoded = encodeGiftMessage({
        messageId,
        code: purchase.giftCode,
        plan: plan.id,
        days: plan.days,
        occasion,
      });
      void encryptAndSendMessage(chatId, encoded, { messageId })
        .then(() => {
          setMessages((prev) =>
            prev.map((entry) =>
              entry.id === messageId ? { ...entry, deliveryStatus: 'sent' as const } : entry,
            ),
          );
        })
        .catch(() => {
          setMessages((prev) =>
            prev.map((entry) =>
              entry.id === messageId ? { ...entry, deliveryStatus: 'error' as const } : entry,
            ),
          );
          triggerPinnedToast(t('gift.deliveryFailed'));
        });
    } catch {
      setGiftPurchaseError(t('gift.purchaseFailed'));
    } finally {
      setIsGiftSending(false);
    }
  }, [t, triggerPinnedToast]);

  const handleSendCollectibleGift = useCallback(async (collectibleGift: CollectibleGiftData) => {
    const messageId = `collectible-gift-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const message: ChatMessage = {
      id: messageId,
      senderId: 'me',
      collectibleGift: {
        ...collectibleGift,
        code: collectibleGift.code,
        status: 'unclaimed',
      },
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      createdAt: Date.now(),
      isRead: false,
      deliveryStatus: 'queued',
    };
    setMessages((prev) => [...prev, message]);
    appendConversationHistory(chatId, [message]);
    setIsCollectibleGiftPickerOpen(false);
    playSound('outgoing');

    const encoded = `nova-collectible-gift:v1:${JSON.stringify({
      v: 1,
      id: messageId,
      code: collectibleGift.code,
      seriesId: collectibleGift.seriesId,
      seriesName: collectibleGift.seriesName,
      serialNumber: collectibleGift.serialNumber,
      rarity: collectibleGift.rarity,
      occasion: collectibleGift.occasion,
      plan: collectibleGift.plan,
      note: collectibleGift.note,
    })}`;

    void encryptAndSendMessage(chatId, encoded, { messageId })
      .then(() => {
        setMessages((prev) =>
          prev.map((entry) =>
            entry.id === messageId ? { ...entry, deliveryStatus: 'sent' as const } : entry,
          ),
        );
      })
      .catch(() => {
        setMessages((prev) =>
          prev.map((entry) =>
            entry.id === messageId ? { ...entry, deliveryStatus: 'error' as const } : entry,
          ),
        );
        triggerPinnedToast(t('gift.deliveryFailed'));
      });
  }, [t, triggerPinnedToast]);

  const handleOpenGift = useCallback(async (message: ChatMessage) => {
    const { activatePremiumLicense, markGiftMessage } = require('../../../lib/gifts');
    const code = message.gift?.code;
    if (!code || openingGiftId) return;

    setOpeningGiftId(message.id);
    try {
      const result = await activatePremiumLicense(code);
      if (!result.ok) {
        const reason = String(result.error || '');
        triggerPinnedToast(
          reason.includes('expired')
            ? t('gift.expired')
            : reason.includes('already')
              ? t('gift.already')
              : reason.includes('device')
                ? t('gift.deviceMismatch')
                : t('gift.activationFailed'),
        );
        return;
      }

      markGiftClaimed(message.id);
      void refreshPremium?.();
      triggerPinnedToast(t('gift.activatedToast'));
      void encryptAndSendMessage(chatId, markGiftMessage(message.id), {
        messageId: `gift-claim-${message.id}`,
      }).catch(() => undefined);
    } catch {
      triggerPinnedToast(t('gift.activationFailed'));
    } finally {
      setOpeningGiftId(null);
    }
  }, [t, triggerPinnedToast]);

  const handleOpenCollectibleGift = useCallback(async (message: ChatMessage) => {
    const collectibleGift = message.collectibleGift;
    if (!collectibleGift?.code || openingGiftId) return;

    setOpeningGiftId(message.id);
    try {
      const { claimCollectibleGiftOnServer } = await import('../../../lib/collectibleApi');
      const claimedGift = await claimCollectibleGiftOnServer(
        collectibleGift.seriesId,
        collectibleGift.code,
        identity?.fingerprint || 'local'
      );

      setMessages((prev) =>
        prev.map((entry) =>
          entry.id === message.id
            ? {
                ...entry,
                collectibleGift: {
                  ...entry.collectibleGift!,
                  status: 'claimed',
                  claimedAt: Date.now(),
                  code: undefined,
                },
              }
            : entry,
        ),
      );

      setClaimedCollectibleGifts((prev) => [
        ...prev.filter(g => g.code !== collectibleGift.code),
        {
          ...collectibleGift,
          status: 'claimed',
          claimedAt: Date.now(),
          code: undefined,
        },
      ]);

      triggerPinnedToast(t('collectibleGift.claimed', { defaultValue: 'Collectible gift claimed!' }));

      if (collectibleGift.occasion) {
        setOccasionEffect({ occasion: collectibleGift.occasion, messageId: message.id });
      }
    } catch (err) {
      console.error('[ChatScreen] Failed to claim collectible gift', err);
      triggerPinnedToast(t('collectibleGift.claimFailed', { defaultValue: 'Failed to claim collectible gift' }));
    } finally {
      setOpeningGiftId(null);
    }
  }, [t, triggerPinnedToast, identity]);

  return {
    inputTextRef,
    hasInputText,
    setInputText,
    handleComposerTextChange,
    isForwardSelecting,
    setIsForwardSelecting,
    forwardSelectedIds,
    setForwardSelectedIds,
    isForwardModalOpen,
    setIsForwardModalOpen,
    scheduledMessages,
    setScheduledMessages,
    isScheduleModalOpen,
    setIsScheduleModalOpen,
    isGiftPickerOpen,
    setIsGiftPickerOpen,
    isGiftSending,
    setIsGiftSending,
    giftPurchaseError,
    setGiftPurchaseError,
    openingGiftId,
    setOpeningGiftId,
    isCollectibleGiftPickerOpen,
    setIsCollectibleGiftPickerOpen,
    claimedCollectibleGifts,
    setClaimedCollectibleGifts,
    isReportBotOpen,
    setIsReportBotOpen,
    isBlockBotConfirm,
    setIsBlockBotConfirm,
    botBlocked,
    setBotBlocked,
    handleSendVoiceNote,
    handleSendVideoNote,
    handleSendVideoMessage,
    handleSendSticker,
    handleSendGif,
    handleSendLocation,
    handleSendAttachmentFromModal,
    handleCreatePoll,
    handleVotePoll,
    handleRetractVote,
    handleInsertStickerText,
    handleScheduleMessage,
    handleSendSmartReply,
    handleSendMessage,
    handleSendGift,
    handleSendCollectibleGift,
    handleOpenGift,
    handleOpenCollectibleGift,
  };
};
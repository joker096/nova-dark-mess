import { useEffect, useRef } from 'react';
import type { Dispatch, SetStateAction } from 'react';
import type { ChatMessage } from '../../types/messenger';
import type { BotMessageEdit, BotOutgoingMessage } from '../../lib/bots/types';
import type { BotSession } from '../../lib/bots/session';
import type { MessageSink } from '../../lib/bots/runtime';
import { HttpMessageSink } from '../../lib/bots/httpSink';
import { playSound, vibrate } from '../../lib/notifications/sounds';

const BOT_UI_EVENTS = {
  message: 'nova:bot:message',
  edit: 'nova:bot:edit',
  delete: 'nova:bot:delete',
  typing: 'nova:bot:typing',
} as const;

interface UseBotChatBridgeOptions {
  chatId: string;
  botId?: string;
  getBotSession?: () => BotSession;
  setMessages: Dispatch<SetStateAction<ChatMessage[]>>;
  setBotTyping: Dispatch<SetStateAction<boolean>>;
}

/**
 * Connects the bot runtime to a single mounted chat instance.
 * Gateway bots use HTTP; local bots communicate through scoped window events.
 */
export function useBotChatBridge({
  chatId,
  botId,
  getBotSession,
  setMessages,
  setBotTyping,
}: UseBotChatBridgeOptions): void {
  const typingTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (!getBotSession || !botId) return;
    const session = getBotSession();
    const bot = session.listBots().find((candidate) => candidate.manifest.id === botId);
    const gatewayUrl = bot?.manifest.gatewayUrl;
    const sink: MessageSink = gatewayUrl
      ? new HttpMessageSink({ gatewayUrl })
      : {
          send: async (message) => {
            window.dispatchEvent(new CustomEvent(BOT_UI_EVENTS.message, { detail: message }));
          },
          sendTyping: async (targetChatId, isTyping) => {
            window.dispatchEvent(
              new CustomEvent(BOT_UI_EVENTS.typing, { detail: { chatId: targetChatId, isTyping } }),
            );
          },
          edit: async (edit) => {
            window.dispatchEvent(new CustomEvent(BOT_UI_EVENTS.edit, { detail: edit }));
            return true;
          },
          del: async (targetChatId, messageId) => {
            window.dispatchEvent(
              new CustomEvent(BOT_UI_EVENTS.delete, { detail: { chatId: targetChatId, messageId } }),
            );
            return true;
          },
          answerCallback: async () => {},
        };
    session.setMessageSink(sink);
  }, [getBotSession, chatId, botId]);

  useEffect(() => {
    const onMessage = (event: Event) => {
      const message = (event as CustomEvent<BotOutgoingMessage>).detail;
      if (message.chat.id !== chatId) return;
      setMessages((previous) => [
        ...previous,
        {
          id: message.messageId,
          senderId: 'other',
          text: message.text,
          time: new Date(message.timestamp).toLocaleTimeString([], {
            hour: '2-digit',
            minute: '2-digit',
          }),
          createdAt: message.timestamp,
          isRead: true,
          botId,
          botKeyboard: message.keyboard,
          system: false,
        } as ChatMessage,
      ]);
      playSound('incoming');
      vibrate();
      if (typingTimerRef.current) clearTimeout(typingTimerRef.current);
      typingTimerRef.current = setTimeout(() => {
        typingTimerRef.current = null;
        setBotTyping(false);
      }, 800);
    };
    const onEdit = (event: Event) => {
      const edit = (event as CustomEvent<BotMessageEdit>).detail;
      if (edit.chat.id !== chatId) return;
      setMessages((previous) =>
        previous.map((message) =>
          message.id === edit.messageId && message.botId === botId
            ? { ...message, text: edit.text, editedAt: Date.now() }
            : message,
        ),
      );
    };
    const onDelete = (event: Event) => {
      const detail = (event as CustomEvent<{ chatId: string; messageId: string }>).detail;
      if (detail.chatId !== chatId) return;
      setMessages((previous) =>
        previous.map((message) =>
          message.id === detail.messageId && message.botId === botId
            ? { ...message, deleted: true, deletedForEveryone: true }
            : message,
        ),
      );
    };
    const onTyping = (event: Event) => {
      const detail = (event as CustomEvent<{ chatId: string; isTyping: boolean }>).detail;
      if (detail.chatId === chatId) setBotTyping(detail.isTyping);
    };

    window.addEventListener(BOT_UI_EVENTS.message, onMessage);
    window.addEventListener(BOT_UI_EVENTS.edit, onEdit);
    window.addEventListener(BOT_UI_EVENTS.delete, onDelete);
    window.addEventListener(BOT_UI_EVENTS.typing, onTyping);
    return () => {
      window.removeEventListener(BOT_UI_EVENTS.message, onMessage);
      window.removeEventListener(BOT_UI_EVENTS.edit, onEdit);
      window.removeEventListener(BOT_UI_EVENTS.delete, onDelete);
      window.removeEventListener(BOT_UI_EVENTS.typing, onTyping);
      if (typingTimerRef.current) {
        clearTimeout(typingTimerRef.current);
        typingTimerRef.current = null;
      }
    };
  }, [chatId, botId, setMessages, setBotTyping]);

  useEffect(() => () => {
    if (typingTimerRef.current) clearTimeout(typingTimerRef.current);
  }, []);
}

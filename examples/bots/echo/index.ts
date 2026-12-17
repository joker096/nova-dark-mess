/**
 * Echo bot — the reference L1 bot (docs/bots-roadmap.md, Phase B1).
 *
 * An L1 bot is a plain JS/TS module with a default export of `init(ctx)`.
 * It receives a permission-gated BotContext and has no network access.
 */
import type { BotContext, BotModule } from '../../../src/lib/bots/runtime';
import { echoBotManifest } from './manifest';
import { getEchoCallbackLabel, getEchoCopy } from './translations';

export const manifest = echoBotManifest;

const echoBot: BotModule = {
  init(ctx: BotContext): void {
    ctx.onUpdate((update) => {
      // Capture the locale before any asynchronous work so simultaneous
      // updates for different chats cannot change this reply's language.
      const language = ctx.language || 'en';

      if (update.type === 'message' && update.payload.isCommand) {
        if (update.payload.command === 'start') {
          void ctx.sendMessage(update.payload.chat.id, getEchoCopy('welcome', language), {
            keyboard: [
              [{ text: getEchoCopy('ping', language), callback_data: 'echo:ping' }],
              [{ text: getEchoCopy('docs', language), url: 'https://mess.cvr.name/' }],
            ],
          });
        } else {
          void ctx.sendMessage(update.payload.chat.id, getEchoCopy('help', language));
        }
        return;
      }
      if (update.type === 'message') {
        // Echoed user text is content, not bot UI, so it stays unchanged.
        void ctx.sendMessage(update.payload.chat.id, update.payload.text);
        return;
      }
      if (update.type === 'callback_query') {
        const value = getEchoCallbackLabel(update.payload.data, language);
        void ctx.answerCallbackQuery(update.payload.id, {
          text: getEchoCopy('pressed', language, { value }),
        });
        void ctx.editMessage(
          update.payload.chat.id,
          update.payload.messageId,
          getEchoCopy('lastPressed', language, { value }),
          { keyboard: [[{ text: getEchoCopy('ping', language), callback_data: 'echo:ping' }]] },
        );
      }
    });
  },
};

export default echoBot;

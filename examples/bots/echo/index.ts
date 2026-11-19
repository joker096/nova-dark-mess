/**
 * Echo bot — the reference L1 bot (docs/bots-roadmap.md, Phase B1).
 *
 * An L1 bot is a plain JS/TS module with a default export of `init(ctx)`.
 * It receives a permission-gated BotContext and has no network access.
 * Run it through the test fixture in src/lib/bots/runtime.test.ts or install
 * it from a manifest file at runtime (Phase B3 UI).
 */
import type { BotContext, BotModule } from '../../../src/lib/bots/runtime';

export const manifest = {
  id: 'echo',
  name: 'Echo Bot',
  username: 'echo_bot',
  description: 'Echoes every message back. /start shows the keyboard.',
  version: '1.0.0',
  commands: [
    { command: 'start', description: 'Show the echo keyboard' },
    { command: 'help', description: 'What can this bot do?' },
  ],
  requestedPermissions: ['read_messages', 'send_messages', 'inline_keyboard'],
  entryPoint: '/examples/bots/echo/index.js',
} as const;

const echoBot: BotModule = {
  init(ctx: BotContext): void {
    ctx.onUpdate((update) => {
      if (update.type === 'message' && update.payload.isCommand) {
        if (update.payload.command === 'start') {
          void ctx.sendMessage(update.payload.chat.id, 'Press a button — I will echo it back.', {
            keyboard: [
              [{ text: 'Ping', callback_data: 'echo:ping' }],
              [{ text: 'Nova docs', url: 'https://mess.cvr.name/' }],
            ],
          });
        } else {
          void ctx.sendMessage(update.payload.chat.id, 'I echo messages and answer buttons. Try /start.');
        }
        return;
      }
      if (update.type === 'message') {
        void ctx.sendMessage(update.payload.chat.id, update.payload.text);
        return;
      }
      if (update.type === 'callback_query') {
        void ctx.answerCallbackQuery(update.payload.id, { text: `You pressed: ${update.payload.data}` });
        void ctx.editMessage(
          update.payload.chat.id,
          update.payload.messageId,
          `Last pressed: ${update.payload.data}`,
          { keyboard: [[{ text: 'Ping', callback_data: 'echo:ping' }]] },
        );
      }
    });
  },
};

export default echoBot;

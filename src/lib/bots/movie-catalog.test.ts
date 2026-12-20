import { describe, expect, it, vi } from 'vitest';
import { movieCatalogBotManifest } from '../../../examples/bots/movie-catalog/manifest';
import { BotRuntime, InMemoryBotStorage, type InstalledBot, type MessageSink } from './runtime';
import type { BotOutgoingMessage, BotUpdate } from './types';

function makeSink(): MessageSink & { sent: BotOutgoingMessage[] } {
  return {
    sent: [],
    async send(message) { this.sent.push(message); },
    async edit() { return false; },
    async del() { return false; },
    async answerCallback() {},
    async sendTyping() {},
  };
}
function command(name: string): BotUpdate {
  return {
    type: 'message',
    payload: {
      messageId: `m_${name}`, chat: { id: 'chat_movies', kind: 'direct' },
      text: `/${name}`, command: name, isCommand: true, mentionsBot: true,
      from: 'fp_movie_fan', timestamp: Date.now(), language: 'ru',
    },
  };
}
function setup() {
  const sink = makeSink();
  const installed: InstalledBot = {
    manifest: movieCatalogBotManifest, grantedPermissions: [...movieCatalogBotManifest.requestedPermissions],
    installedAt: Date.now(), enabled: true,
  };
  return { sink, runtime: new BotRuntime(installed, sink, new InMemoryBotStorage()) };
}
describe('Cinema bot launcher', () => {
  it('opens the native cinema catalogue from /start', async () => {
    const { sink, runtime } = setup();
    await runtime.loadModule();
    expect(await runtime.deliverUpdate(command('start'))).toBe(true);
    await vi.waitFor(() => expect(sink.sent.length).toBe(1));
    expect(sink.sent[0].text).toContain('Кино');
    expect(sink.sent[0].keyboard?.[0]?.[0]).toEqual({ text: '🎬 Открыть каталог', callback_data: 'open_catalog' });
  });
  it('routes legacy movie commands to the same native catalogue launcher', async () => {
    const { sink, runtime } = setup();
    await runtime.loadModule();
    expect(await runtime.deliverUpdate(command('help'))).toBe(true);
    await vi.waitFor(() => expect(sink.sent.length).toBe(1));
    expect(sink.sent[0].keyboard?.[0]?.[0].callback_data).toBe('open_catalog');
  });
  it('only requests the permissions needed by the launcher', () => {
    expect(movieCatalogBotManifest.requestedPermissions).toEqual(['read_messages', 'send_messages', 'inline_keyboard']);
    expect(movieCatalogBotManifest.commands.map((item) => item.command)).toEqual(['start', 'help']);
  });
});

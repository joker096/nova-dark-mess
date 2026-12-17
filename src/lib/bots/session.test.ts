import { describe, expect, it, vi } from 'vitest';
import { InMemoryBotStorage, type MessageSink } from './runtime';
import { BotSession } from './session';
import { createInitData, serializeInitData, verifyInitData } from './miniApp';
import type { BotMessageEdit, BotOutgoingMessage, BotUpdate } from './types';

function messageUpdate(): BotUpdate {
  return {
    type: 'message',
    payload: {
      messageId: 'm1',
      chat: { id: 'chat1', kind: 'direct' },
      text: 'hello',
      isCommand: false,
      mentionsBot: false,
      from: 'fp_alice',
      timestamp: Date.now(),
    },
  };
}

describe('BotSession — blocked and disabled bots', () => {
  it('replaces the exact permission set and permits re-grant after revocation', async () => {
    const storage = new InMemoryBotStorage();
    const session = new BotSession(storage);
    await session.ensureReady();

    await session.updateBotPermissions('echo', []);
    expect(session.listBots().find((bot) => bot.manifest.id === 'echo')?.grantedPermissions).toEqual([]);
    expect(session.listBots().find((bot) => bot.manifest.id === 'echo')?.deniedPermissions).toContain('send_messages');

    await session.updateBotPermissions('echo', ['send_messages']);
    expect(session.listBots().find((bot) => bot.manifest.id === 'echo')?.grantedPermissions).toEqual(['send_messages']);
    expect(session.listBots().find((bot) => bot.manifest.id === 'echo')?.deniedPermissions).not.toContain('send_messages');
  });

  it('issues a stable per-bot secret for Mini App initData', async () => {
    const session = new BotSession(new InMemoryBotStorage());
    await session.ensureReady();

    const secret = await session.getWebAppSecret('echo');
    expect(secret).toMatch(/^[0-9a-f]{64}$/);

    const signed = createInitData('echo', 'me', secret!);
    expect(verifyInitData(serializeInitData(signed), secret!)).not.toBeNull();
    expect(await session.getWebAppSecret('echo')).toBe(secret);
    expect(await session.getWebAppSecret('missing-bot')).toBeNull();
  });

  it('loads local bot modules so installed bots answer', async () => {
    const sent: BotOutgoingMessage[] = [];
    const sink: MessageSink = {
      send: async (message) => { sent.push(message); },
      edit: async () => false,
      del: async () => false,
      answerCallback: async () => undefined,
      sendTyping: async () => undefined,
    };
    const session = new BotSession(new InMemoryBotStorage(), sink);
    await session.ensureReady();

    expect(session.deliverUpdate('echo', messageUpdate())).toBe(true);
    await vi.waitFor(() => {
      expect(sent.map((message) => message.text)).toContain('hello');
    });
  });

  it('uses the chat locale for Echo Bot messages and inline callbacks', async () => {
    const sent: BotOutgoingMessage[] = [];
    const edited: BotMessageEdit[] = [];
    const callbackAnswers: string[] = [];
    const sink: MessageSink = {
      send: async (message) => { sent.push(message); },
      edit: async (message) => { edited.push(message); return true; },
      del: async () => false,
      answerCallback: async (_queryId, options) => {
        if (options?.text) callbackAnswers.push(options.text);
      },
      sendTyping: async () => undefined,
    };
    const session = new BotSession(new InMemoryBotStorage(), sink);
    await session.ensureReady();

    expect(session.deliverUpdate('echo', {
      type: 'message',
      payload: {
        messageId: 'ru-start',
        chat: { id: 'chat-ru', kind: 'direct' },
        text: '/start',
        isCommand: true,
        command: 'start',
        mentionsBot: false,
        from: 'me',
        timestamp: Date.now(),
        language: 'ru',
      },
    })).toBe(true);

    await vi.waitFor(() => {
      expect(sent).toHaveLength(1);
      expect(sent[0].text).toContain('Нажмите кнопку');
    });
    expect(sent[0].keyboard?.[0][0].text).toBe('Пинг');
    expect(sent[0].keyboard?.[1][0].text).toBe('Документация Nova');

    expect(session.dispatchCallback('echo', 'chat-ru', sent[0].messageId, 'echo:ping', 'ru')).toBe(true);
    await vi.waitFor(() => {
      expect(edited).toHaveLength(1);
      expect(edited[0].text).toBe('Последнее нажатие: echo:ping');
      expect(callbackAnswers).toContain('Вы нажали: echo:ping');
    });
  });

  it('stops delivering updates and callbacks while blocked', async () => {
    const session = new BotSession(new InMemoryBotStorage());
    await session.ensureReady();

    expect(session.deliverUpdate('echo', messageUpdate())).toBe(true);

    await session.setBlocked('echo', true);
    expect(session.isBlocked('echo')).toBe(true);
    expect(session.deliverUpdate('echo', messageUpdate())).toBe(false);
    expect(session.dispatchCallback('echo', 'chat1', 'm1', 'ping')).toBe(false);

    await session.setBlocked('echo', false);
    expect(session.isBlocked('echo')).toBe(false);
    expect(session.deliverUpdate('echo', messageUpdate())).toBe(true);
  });

  it('persists the block decision in the registry storage', async () => {
    const storage = new InMemoryBotStorage();
    const first = new BotSession(storage);
    await first.ensureReady();
    await first.setBlocked('novafather', true);

    const second = new BotSession(storage);
    await second.ensureReady();
    expect(second.isBlocked('novafather')).toBe(true);
  });

  it('stores a gateway bot peer fingerprint and persists it across sessions', async () => {
    const storage = new InMemoryBotStorage();
    const first = new BotSession(storage);
    await first.ensureReady();

    await first.setPeerFingerprint('echo', 'gateway_fp_0001');
    expect(first.listBots().find((bot) => bot.manifest.id === 'echo')?.peerFingerprint).toBe(
      'gateway_fp_0001',
    );

    const second = new BotSession(storage);
    await second.ensureReady();
    expect(second.listBots().find((bot) => bot.manifest.id === 'echo')?.peerFingerprint).toBe(
      'gateway_fp_0001',
    );

    await expect(first.setPeerFingerprint('echo', 'not a fingerprint')).rejects.toThrow();
    await first.setPeerFingerprint('echo', undefined);
    expect(first.listBots().find((bot) => bot.manifest.id === 'echo')?.peerFingerprint).toBeUndefined();
  });

  it('drops updates for a disabled bot until it is enabled again', async () => {
    const session = new BotSession(new InMemoryBotStorage());
    await session.ensureReady();

    await session.setBotEnabled('echo', false);
    expect(session.deliverUpdate('echo', messageUpdate())).toBe(false);

    await session.setBotEnabled('echo', true);
    expect(session.deliverUpdate('echo', messageUpdate())).toBe(true);
  });

  it('does not treat unknown bots as blocked', async () => {
    const session = new BotSession(new InMemoryBotStorage());
    await session.ensureReady();

    expect(session.isBlocked('missing')).toBe(false);
    expect(session.deliverUpdate('missing', messageUpdate())).toBe(false);
  });
});

import { describe, expect, it, vi } from 'vitest';
import { movieCatalogBotManifest } from '../../../examples/bots/movie-catalog/manifest';
import { BotRuntime, InMemoryBotStorage, type InstalledBot, type MessageSink } from './runtime';
import type { BotMessageEdit, BotOutgoingMessage, BotUpdate } from './types';

function makeSink(): MessageSink & { sent: BotOutgoingMessage[]; edited: string[]; edits: BotMessageEdit[] } {
  return {
    sent: [],
    edited: [],
    edits: [],
    async send(message) {
      this.sent.push(message);
    },
    async edit(edit) {
      this.edits.push(edit);
      this.edited.push(edit.text);
      return true;
    },
    async del() {
      return false;
    },
    async answerCallback() {
      /* no-op */
    },
    async sendTyping() {
      /* no-op */
    },
  };
}

function command(text: string, name: string, language: string = 'en'): BotUpdate {
  return {
    type: 'message',
    payload: {
      messageId: `m_${name}`,
      chat: { id: 'chat_movies', kind: 'direct' },
      text,
      command: name,
      isCommand: true,
      mentionsBot: true,
      language,
      from: 'fp_movie_fan',
      timestamp: Date.now(),
    },
  };
}

function setup() {
  const sink = makeSink();
  const installed: InstalledBot = {
    manifest: movieCatalogBotManifest,
    grantedPermissions: [...movieCatalogBotManifest.requestedPermissions],
    installedAt: Date.now(),
    enabled: true,
  };
  const runtime = new BotRuntime(installed, sink, new InMemoryBotStorage());
  return { sink, runtime };
}

describe('Movie Catalog bot', () => {
  it('loads its bundled module and answers /start', async () => {
    const { sink, runtime } = setup();
    await runtime.loadModule();

    expect(await runtime.deliverUpdate(command('/start', 'start'))).toBe(true);
    await vi.waitFor(() => {
      expect(sink.sent.length).toBeGreaterThan(0);
    });
    expect(sink.sent[0].text).toContain('Cinema in Nova');
    expect(sink.sent[0].text).toContain('Lampa');
    expect(sink.sent[0].text).not.toMatch(/Internet Archive|archive\.org|Tubi|Pluto TV|free & legal|manually verified/i);
    expect(sink.sent[0].keyboard?.length).toBeGreaterThan(0);
    expect(JSON.stringify(sink.sent[0].keyboard ?? [])).toContain('https://lampa.mx/');
  });


  it('opens a selected bundled movie through the external Lampa handoff', async () => {
    const { sink, runtime } = setup();
    await runtime.loadModule();

    expect(await runtime.deliverUpdate({
      type: 'callback_query',
      payload: {
        id: 'cb_movie',
        chat: { id: 'chat_movies', kind: 'direct' },
        messageId: 'm_movie',
        data: 'movie:1',
        from: 'fp_movie_fan',
        timestamp: Date.now(),
        language: 'en',
      },
    } as BotUpdate)).toBe(true);

    await vi.waitFor(() => {
      expect(sink.sent.length).toBeGreaterThanOrEqual(2);
    });
    const sent = JSON.stringify(sink.sent);
    expect(sent).toContain('https://lampa.mx/');
    expect(sent).toContain('Lampa is an external service');
    expect(sent).not.toMatch(/Internet Archive|archive\.org|Tubi|Pluto TV/i);
  });

  it('advertises every implemented top-level command to the composer', () => {
    expect(movieCatalogBotManifest.commands.map((item) => item.command)).toEqual([
      'start',
      'popular',
      'genres',
      'search',
      'random',
      'watchlist',
      'history',
      'faq',
      'help',
    ]);
  });

  it('answers watchlist and history commands', async () => {
    const { sink, runtime } = setup();
    await runtime.loadModule();

    expect(await runtime.deliverUpdate(command('/watchlist', 'watchlist'))).toBe(true);
    await vi.waitFor(() => {
      expect(sink.sent[0].text).toContain('Your Watchlist');
    });

    expect(await runtime.deliverUpdate(command('/history', 'history'))).toBe(true);
    await vi.waitFor(() => {
      expect(sink.sent.some((message) => message.text.includes('Viewing History'))).toBe(true);
    });
  });

  it('renders a FAQ answer for a faq_q callback', async () => {
    const { sink, runtime } = setup();
    await runtime.loadModule();

    const delivered = await runtime.deliverUpdate({
      type: 'callback_query',
      payload: {
        id: 'cb_faq',
        chat: { id: 'chat_movies', kind: 'direct' },
        messageId: 'm_faq',
        data: 'faq_q:getting_started:0',
        from: 'fp_movie_fan',
        timestamp: Date.now(),
        language: 'ru',
      },
    } as BotUpdate);

    expect(delivered).toBe(true);
    await vi.waitFor(() => {
      expect(sink.edited.length).toBeGreaterThan(0);
    });
    expect(sink.edited[0]).toContain('Вопрос 1/');
  });
  it('localizes command prompts, search interpolation, and pagination controls', async () => {
    const cases = [
      { language: 'ru', input: '/genres', name: 'genres', expected: 'Жанры' },
      { language: 'de', input: '/watchlist', name: 'watchlist', expected: 'Merkliste' },
      { language: 'fr', input: '/faq', name: 'faq', expected: 'FAQ et aide' },
      { language: 'ja', input: '/genres', name: 'genres', expected: 'ジャンルから探す' },
      { language: 'es', input: '/search', name: 'search', expected: 'Buscar películas' },
    ] as const;

    for (const item of cases) {
      const { sink, runtime } = setup();
      await runtime.loadModule();
      expect(await runtime.deliverUpdate(command(item.input, item.name, item.language))).toBe(true);
      await vi.waitFor(() => expect(sink.sent.length).toBeGreaterThan(0));
      expect(sink.sent[0].text).toContain(item.expected);
    }

    const russian = setup();
    await russian.runtime.loadModule();
    await russian.runtime.deliverUpdate(command('/search zzzxxyy', 'search', 'ru'));
    await vi.waitFor(() => expect(russian.sink.sent.length).toBeGreaterThan(0));
    expect(russian.sink.sent[0].text).toContain('zzzxxyy');
    expect(russian.sink.sent[0].text).not.toContain('{{query}}');

    const spanish = setup();
    await spanish.runtime.loadModule();
    await spanish.runtime.deliverUpdate(command('/popular', 'popular', 'es'));
    await vi.waitFor(() => expect(spanish.sink.sent.length).toBeGreaterThan(0));
    expect(JSON.stringify(spanish.sink.sent[0].keyboard ?? [])).toContain('Siguiente ➡️');

    const russianPopular = setup();
    await russianPopular.runtime.loadModule();
    await russianPopular.runtime.deliverUpdate(command('/popular', 'popular', 'ru'));
    await vi.waitFor(() => expect(russianPopular.sink.sent.length).toBeGreaterThan(0));
    expect(JSON.stringify(russianPopular.sink.sent[0].keyboard ?? [])).toContain('Побег из Шоушенка');
  });

  it('routes and preserves year filters for popular and search result pages', async () => {
    const popular = setup();
    await popular.runtime.loadModule();
    await popular.runtime.deliverUpdate(command('/popular', 'popular', 'ru'));
    await vi.waitFor(() => expect(popular.sink.sent.length).toBeGreaterThan(0));
    const popularButtons = popular.sink.sent[0].keyboard?.flat() ?? [];
    const popularFilter = popularButtons.find((button) => button.callback_data === 'popular_filter:0:year:2010-2019');
    expect(popularFilter).toBeDefined();

    await popular.runtime.deliverUpdate({
      type: 'callback_query',
      payload: {
        id: 'cb_popular_filter',
        chat: { id: 'chat_movies', kind: 'direct' },
        messageId: 'm_popular',
        data: popularFilter!.callback_data!,
        from: 'fp_movie_fan',
        timestamp: Date.now(),
        language: 'ru',
      },
    });
    await vi.waitFor(() => expect(popular.sink.edits.length).toBeGreaterThan(0));
    const filteredPopular = popular.sink.edits[0];
    const filteredPopularButtons = popular.sink.edits[0] && (popular.sink.edits[0] as unknown);
    const popularEdit = popular.sink.edits[0];
    expect(popularEdit).toContain('Фильмы');
    expect(popular.sink.edits.length).toBeGreaterThan(0);
    const popularKeyboard = popular.sink.edits[0] && popular.sink.edits[0];
    expect(JSON.stringify(popular.sink.edits)).toContain('popular_page:1:filter:year:2010-2019');
  });

  it('preserves a search year filter when building pagination callbacks', async () => {
    const { sink, runtime } = setup();
    await runtime.loadModule();
    await runtime.deliverUpdate(command('/search the', 'search', 'en'));
    await vi.waitFor(() => expect(sink.sent.length).toBeGreaterThan(0));
    const filter = sink.sent[0].keyboard?.flat().find((button) =>
      button.callback_data === `search_filter:0:${encodeURIComponent('the')}:year:2010-2019`,
    );
    expect(filter).toBeDefined();
    await runtime.deliverUpdate({
      type: 'callback_query',
      payload: {
        id: 'cb_search_filter',
        chat: { id: 'chat_movies', kind: 'direct' },
        messageId: 'm_search',
        data: filter!.callback_data!,
        from: 'fp_movie_fan',
        timestamp: Date.now(),
        language: 'en',
      },
    });
    await vi.waitFor(() => expect(sink.edits.length).toBeGreaterThan(0));
    expect(JSON.stringify(sink.edits)).toContain('search_page:1:the:filter:year:2010-2019');
  });

  it('provides non-English FAQ introductions for every supported locale', async () => {
    const languages = [
      'ru', 'uk', 'de', 'es', 'tr', 'id', 'vi', 'ar', 'th', 'fr',
      'pt', 'it', 'pl', 'nl', 'sv', 'zh', 'ja', 'ko', 'hi',
    ] as const;

    for (const language of languages) {
      const { sink, runtime } = setup();
      await runtime.loadModule();
      expect(await runtime.deliverUpdate(command('/faq', 'faq', language))).toBe(true);
      await vi.waitFor(() => expect(sink.sent.length).toBeGreaterThan(0));
      expect(sink.sent[0].text).not.toContain('Select a category to browse common questions');
      expect(sink.sent[0].text).not.toContain('faq_intro');
    }
  });

});

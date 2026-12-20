import { describe, expect, it, vi } from 'vitest';
import { movieCatalogBotManifest } from '../../../examples/bots/movie-catalog/manifest';
import { BotRuntime, InMemoryBotStorage, type InstalledBot, type MessageSink } from './runtime';
import type { BotOutgoingMessage, BotUpdate } from './types';

function makeSink(): MessageSink & { sent: BotOutgoingMessage[]; edited: string[] } {
  return {
    sent: [],
    edited: [],
    async send(message) {
      this.sent.push(message);
    },
    async edit(edit) {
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

function command(text: string, name: string): BotUpdate {
  return {
    type: 'message',
    payload: {
      messageId: `m_${name}`,
      chat: { id: 'chat_movies', kind: 'direct' },
      text,
      command: name,
      isCommand: true,
      mentionsBot: true,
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
    expect(sink.sent[0].text).toContain('Movie');
    expect(sink.sent[0].keyboard?.length).toBeGreaterThan(0);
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
      'about',
    ]);
  });

  it('uses live TMDB results and shows regional providers without Archive links', async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes('/api/movies/region')) {
        return new Response(JSON.stringify({
          ok: true,
          data: { countryCode: 'US', source: 'ip' },
        }), { status: 200, headers: { 'Content-Type': 'application/json' } });
      }
      if (url.includes('/api/movies/search?')) {
        const requestUrl = new URL(url, 'https://movie-catalog.test');
        const page = Number(requestUrl.searchParams.get('page') || '1');
        return new Response(JSON.stringify({
          ok: true,
          data: {
            page,
            results: [{
              id: 807,
              title: 'Long Query Result',
              original_title: 'Long Query Result',
              overview: 'A test result for long search pagination.',
              release_date: '2024-01-01',
              vote_average: 7.5,
              vote_count: 120,
              poster_path: '/long-query.jpg',
              genre_ids: [18],
            }],
            total_pages: 2,
            total_results: 2,
          },
        }), { status: 200, headers: { 'Content-Type': 'application/json' } });
      }
      if (url.includes('/popular?')) {
        return new Response(JSON.stringify({
          ok: true,
          data: {
            page: 1,
            results: [{
              id: 550,
              title: 'Fight Club',
              original_title: 'Fight Club',
              overview: 'An office worker forms an underground club.',
              release_date: '1999-10-15',
              vote_average: 8.4,
              vote_count: 27000,
              poster_path: '/poster.jpg',
              genre_ids: [18],
            }],
            total_pages: 1,
            total_results: 1,
          },
        }), { status: 200, headers: { 'Content-Type': 'application/json' } });
      }
      if (url.includes('/genres?')) {
        return new Response(JSON.stringify({
          ok: true,
          data: { genres: [{ id: 18, name: 'Drama' }] },
        }), { status: 200, headers: { 'Content-Type': 'application/json' } });
      }
      if (url.includes('/api/movies/550?')) {
        return new Response(JSON.stringify({
          ok: true,
          data: {
            id: 550,
            title: 'Fight Club',
            original_title: 'Fight Club',
            overview: 'An office worker forms an underground club.',
            release_date: '1999-10-15',
            vote_average: 8.4,
            vote_count: 27000,
            poster_path: '/poster.jpg',
            genres: [{ id: 18, name: 'Drama' }],
            credits: {
              crew: [{ id: 1, name: 'David Fincher', job: 'Director', department: 'Directing' }],
              cast: [{ id: 2, name: 'Edward Norton', character: 'The Narrator' }],
            },
          },
        }), { status: 200, headers: { 'Content-Type': 'application/json' } });
      }
      if (url.includes('/api/movies/550/providers?region=US')) {
        return new Response(JSON.stringify({
          ok: true,
          data: {
            link: 'https://www.themoviedb.org/movie/550/watch',
            flatrate: [{ provider_id: 8, provider_name: 'Netflix', logo_path: '/netflix.png' }],
          },
        }), { status: 200, headers: { 'Content-Type': 'application/json' } });
      }
      throw new Error(`Unexpected movie API request: ${url}`);
    });
    vi.stubGlobal('fetch', fetchMock);

    try {
      const { sink, runtime } = setup();
      await runtime.loadModule();

      expect(await runtime.deliverUpdate(command('/popular', 'popular'))).toBe(true);
      await vi.waitFor(() => expect(sink.sent.length).toBeGreaterThan(0));
      expect(sink.sent[0].text).toContain('Popular movies from TMDB');
      expect(sink.sent[0].keyboard?.[0]?.[0]?.callback_data).toBe('movie:tmdb_550');

      expect(await runtime.deliverUpdate({
        type: 'callback_query',
        payload: {
          id: 'cb_movie_tmdb',
          chat: { id: 'chat_movies', kind: 'direct' },
          messageId: 'm_movie_tmdb',
          data: 'movie:tmdb_550',
          from: 'fp_movie_fan',
          timestamp: Date.now(),
        },
      } as BotUpdate)).toBe(true);

      await vi.waitFor(() => {
        expect(sink.sent.some((message) => message.text.includes('Edward Norton'))).toBe(true);
      });
      const detailMessage = sink.sent.find((message) => message.text.includes('Edward Norton'));
      expect(detailMessage?.text).toContain('8.4/10');
      expect(detailMessage?.text).toContain('Netflix');
      expect(detailMessage?.text).toContain('This product uses the TMDB API');
      const viewingMessage = sink.sent[sink.sent.length - 1];
      const buttonLabels = viewingMessage.keyboard?.flat().map((button) => button.text) || [];
      expect(buttonLabels.some((label) => label.includes('Lampa.mx'))).toBe(true);
      expect(buttonLabels.some((label) => label.includes('Where to watch'))).toBe(true);
      expect(buttonLabels.some((label) => label.includes('TMDB'))).toBe(true);
      expect(buttonLabels.some((label) => label.includes('Archive'))).toBe(false);
      expect(fetchMock.mock.calls.some(([input]) => String(input).includes('/api/movies/550/providers?region=US'))).toBe(true);

      const longQuery = `A long movie title ${'x'.repeat(90)}`;
      await runtime.deliverUpdate(command(`/search ${longQuery}`, 'search'));
      const searchMessage = sink.sent[sink.sent.length - 1];
      const nextPageAction = searchMessage.keyboard?.flat()
        .find((button) => button.callback_data?.startsWith('tmdb_search_page:'))
        ?.callback_data;
      expect(nextPageAction).toBeTruthy();
      expect(new TextEncoder().encode(nextPageAction || '').length).toBeLessThanOrEqual(64);

      await runtime.deliverUpdate({
        type: 'callback_query',
        payload: {
          id: 'cb_tmdb_search_page',
          chat: { id: 'chat_movies', kind: 'direct' },
          messageId: 'm_tmdb_search_page',
          data: nextPageAction!,
          from: 'fp_movie_fan',
          timestamp: Date.now(),
        },
      } as BotUpdate);
      const secondPageRequest = fetchMock.mock.calls
        .map(([input]) => new URL(String(input), 'https://movie-catalog.test'))
        .find((requestUrl) =>
          requestUrl.pathname === '/api/movies/search' &&
          requestUrl.searchParams.get('page') === '2',
        );
      expect(secondPageRequest?.searchParams.get('query')).toBe(longQuery);
    } finally {
      vi.unstubAllGlobals();
    }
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

  it('shows TMDB attribution and the official logo in About', async () => {
    const { sink, runtime } = setup();
    await runtime.loadModule();

    expect(await runtime.deliverUpdate(command('/about', 'about'))).toBe(true);
    await vi.waitFor(() => expect(sink.sent.length).toBeGreaterThan(0));

    expect(sink.sent[0].text).toContain('This product uses the TMDB API but is not endorsed or certified by TMDB.');
    expect(sink.sent[0].text).toContain('www.themoviedb.org');
    expect(sink.sent[0].photo).toContain('/assets/v4/logos/v2/blue_long_2-');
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
    expect(sink.edited[0]).toContain('Question 1/');
  });
});

/// <reference types="vitest/globals" />

import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import type { MovieCatalogApi, TmdbMovie, TmdbPage } from '../../lib/bots/movieCatalogApi';
import { MoviesCatalogScreen } from './MoviesCatalogScreen';
import enLocale from '../../locales/en.json';
import ruLocale from '../../locales/ru.json';
import ukLocale from '../../locales/uk.json';
import deLocale from '../../locales/de.json';
import esLocale from '../../locales/es.json';
import trLocale from '../../locales/tr.json';
import idLocale from '../../locales/id.json';
import viLocale from '../../locales/vi.json';
import arLocale from '../../locales/ar.json';
import thLocale from '../../locales/th.json';
import frLocale from '../../locales/fr.json';
import ptLocale from '../../locales/pt.json';
import itLocale from '../../locales/it.json';
import plLocale from '../../locales/pl.json';
import nlLocale from '../../locales/nl.json';
import svLocale from '../../locales/sv.json';
import zhLocale from '../../locales/zh.json';
import jaLocale from '../../locales/ja.json';
import koLocale from '../../locales/ko.json';
import hiLocale from '../../locales/hi.json';

const languageState = vi.hoisted(() => ({ language: 'en' }));

vi.mock('../../context/LanguageContext', () => ({
  useLanguage: () => ({
    language: languageState.language,
    t: (key: string) => key,
    changeLanguage: vi.fn(),
    languages: [],
  }),
}));

vi.mock('react-i18next', async () => {
  const { default: englishLocale } = await import('../../locales/en.json');
  return {
    useTranslation: () => ({
      t: (key: string) => {
        const catalogKey = (key.startsWith('movieCatalog.') ? key.slice('movieCatalog.'.length) : key) as keyof typeof englishLocale.movieCatalog;
        return englishLocale.movieCatalog[catalogKey] ?? key;
      },
    }),
  };
});

const accountState = vi.hoisted(() => ({ id: 'movie-test-user' }));

vi.mock('../../hooks/useAccount', () => ({
  useAccount: () => ({ account: { id: accountState.id } }),
}));

const matrix: TmdbMovie = {
  id: 603,
  title: 'The Matrix',
  overview: 'A computer programmer discovers the nature of reality.',
  release_date: '1999-03-31',
  vote_average: 8.2,
  poster_path: '/matrix.jpg',
  backdrop_path: '/matrix-backdrop.jpg',
  genre_ids: [28],
};

const page = (results: TmdbMovie[]): TmdbPage<TmdbMovie> => ({
  page: 1,
  results,
  total_pages: 1,
  total_results: results.length,
});

const createApi = () => ({
  status: vi.fn(async () => ({ ok: true, provider: 'tmdb' as const, configured: true, reachable: true })),
  detectRegion: vi.fn(async () => ({ countryCode: 'GE', source: 'ip' as const })),
  popular: vi.fn(async () => page([matrix])),
  search: vi.fn(async () => page([matrix])),
  genres: vi.fn(async () => ({ genres: [{ id: 28, name: 'Action' }] })),
  discover: vi.fn(async () => page([matrix])),
  details: vi.fn(async () => ({
    ...matrix,
    runtime: 136,
    genres: [{ id: 28, name: 'Action' }],
    credits: {
      cast: [{ id: 1, name: 'Keanu Reeves', character: 'Neo' }],
      crew: [{ id: 2, name: 'Lana Wachowski', job: 'Director' }],
    },
    videos: { results: [{ id: 'trailer-1', key: 'abc123', site: 'YouTube', type: 'Trailer' }] },
  })),
  providers: vi.fn(async () => ({
    link: 'https://www.themoviedb.org/movie/603/watch',
    flatrate: [{ provider_id: 8, provider_name: 'Netflix', logo_path: '/netflix.png' }],
  })),
});

describe('MoviesCatalogScreen', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    accountState.id = 'movie-test-user';
    languageState.language = 'en';
    localStorage.removeItem('nova_movie_region_v1:movie-test-user');
    localStorage.removeItem('nova_movie_region_v1:movie-test-account-b');
  });

  it('loads the TMDB popular catalogue for the configured region', async () => {
    const api = createApi();
    render(<MoviesCatalogScreen onBack={vi.fn()} api={api as unknown as MovieCatalogApi} region="GE" />);

    expect(await screen.findByTestId('movie-card-603')).toBeInTheDocument();
    expect(api.popular).toHaveBeenCalledWith({ page: 1, language: 'en-US', region: 'GE' });
    expect(screen.getByText('MESS&ANGER CINEMA')).toBeInTheDocument();
    expect(screen.getByText('TMDB · GE')).toBeInTheDocument();
    expect(screen.getByTestId('movie-featured-title')).toHaveTextContent('The Matrix');
    expect(screen.getByTestId('movie-featured-details')).toBeInTheDocument();
    expect(screen.getByTestId('movie-featured-poster')).toBeInTheDocument();
    expect(screen.getByRole('searchbox', { name: 'Search movies' })).toHaveAttribute('placeholder', 'Movie or actor');
  });

  it('shows a localized recent-release rail from popular titles only', async () => {
    const now = Date.now();
    const dateFromDaysAgo = (days: number) => new Date(now - days * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
    const recentOlder: TmdbMovie = { ...matrix, id: 701, title: 'Recent older', release_date: dateFromDaysAgo(300) };
    const recentNewer: TmdbMovie = { ...matrix, id: 702, title: 'Recent newer', release_date: dateFromDaysAgo(20) };
    const futureRelease: TmdbMovie = { ...matrix, id: 703, title: 'Future release', release_date: dateFromDaysAgo(-10) };
    const oldRelease: TmdbMovie = { ...matrix, id: 704, title: 'Old release', release_date: '2010-01-01' };
    const api = createApi();
    api.popular.mockResolvedValueOnce(page([recentOlder, futureRelease, oldRelease, recentNewer]));
    const { container } = render(<MoviesCatalogScreen onBack={vi.fn()} api={api as unknown as MovieCatalogApi} region="GE" />);

    const rail = await screen.findByTestId('movie-recent-rail');
    const recentCards = within(rail).getAllByTestId(/^movie-recent-card-/);
    expect(recentCards.map((card) => card.getAttribute('data-testid'))).toEqual([
      'movie-recent-card-702',
      'movie-recent-card-701',
    ]);
    expect(within(rail).queryByText('Future release')).not.toBeInTheDocument();
    expect(within(rail).queryByText('Old release')).not.toBeInTheDocument();

    fireEvent.click(await screen.findByTestId('movie-genre-28'));
    expect(container.querySelector('[data-testid="movie-recent-rail"]')).not.toBeInTheDocument();
  });

  it('places search above the featured movie and genre collections below it', async () => {
    const api = createApi();
    render(<MoviesCatalogScreen onBack={vi.fn()} api={api as unknown as MovieCatalogApi} region="GE" />);

    await screen.findByTestId('movie-card-603');
    const searchPanel = screen.getByTestId('movie-search-panel');
    const hero = screen.getByTestId('movie-featured-hero');
    await screen.findByTestId('movie-genre-filter');
    const genres = screen.getByTestId('movie-genre-filter');
    const catalogMark = screen.getByTestId('movie-catalog-mark');
    const featuredEyebrow = screen.getByTestId('movie-featured-eyebrow');
    const allMovies = screen.getByRole('button', { name: 'All movies' });
    expect(catalogMark.className).toContain('bg-[var(--nova-surface-raised)]');
    expect(catalogMark.className).not.toContain('bg-[color-mix(in_srgb,var(--nova-accent-color)');
    expect(featuredEyebrow.className).toContain('bg-[var(--nova-surface-raised)]');
    expect(allMovies.className).toContain('bg-[var(--nova-surface-raised)]');
    expect(allMovies.className).not.toContain('bg-[var(--nova-accent-color)]/14');

    const heroGlow = screen.getByTestId('movie-featured-hero-glow');
    expect(hero.className).toContain('var(--nova-text-primary)_4%');
    expect(hero.className).not.toContain('var(--nova-accent-color)_10%');
    expect(heroGlow.className).toContain('var(--nova-text-primary)_5%');
    expect(heroGlow.className).not.toContain('var(--nova-accent-color)');
    expect(searchPanel.compareDocumentPosition(hero) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(hero.compareDocumentPosition(genres) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it('preserves white poster-overlay labels in the light theme', async () => {
    const api = createApi();
    render(<MoviesCatalogScreen onBack={vi.fn()} api={api as unknown as MovieCatalogApi} region="GE" />);

    const card = await screen.findByTestId('movie-card-603');
    const posterSurface = card.querySelector('[data-theme-preserve="dark"]');

    expect(posterSurface).toBeInTheDocument();
    expect(posterSurface?.querySelector('[class~="!text-white"]')).toBeInTheDocument();
  });

  it('does not request region or movie data from the hidden responsive screen', async () => {
    const api = createApi();
    const { rerender } = render(<MoviesCatalogScreen onBack={vi.fn()} api={api as unknown as MovieCatalogApi} active={false} />);

    expect(api.detectRegion).not.toHaveBeenCalled();
    expect(api.popular).not.toHaveBeenCalled();

    rerender(<MoviesCatalogScreen onBack={vi.fn()} api={api as unknown as MovieCatalogApi} active />);
    expect(await screen.findByTestId('movie-card-603')).toBeInTheDocument();
    expect(api.detectRegion).toHaveBeenCalledTimes(1);
  });

  it('detects the visitor country automatically and uses it for regional popular titles', async () => {
    const api = createApi();
    render(<MoviesCatalogScreen onBack={vi.fn()} api={api as unknown as MovieCatalogApi} />);

    expect(await screen.findByTestId('movie-card-603')).toBeInTheDocument();
    expect(api.detectRegion).toHaveBeenCalledTimes(1);
    expect(api.popular).toHaveBeenCalledWith({ page: 1, language: 'en-US', region: 'GE' });
    expect(screen.getByTestId('movie-region-select')).toHaveValue('GE');
    expect(screen.getByTestId('movie-region-source')).toHaveTextContent('Detected automatically by IP');
  });

  it('saves a manual country per account and uses it for the catalogue and providers', async () => {
    const api = createApi();
    render(<MoviesCatalogScreen onBack={vi.fn()} api={api as unknown as MovieCatalogApi} />);

    await screen.findByTestId('movie-card-603');
    fireEvent.change(screen.getByTestId('movie-region-select'), { target: { value: 'IT' } });

    await waitFor(() => {
      expect(api.popular).toHaveBeenCalledWith({ page: 1, language: 'en-US', region: 'IT' });
    });
    expect(localStorage.getItem('nova_movie_region_v1:movie-test-user')).toBe('IT');
    expect(screen.getByTestId('movie-region-source')).toHaveTextContent('Selected manually');

    fireEvent.click(await screen.findByTestId('movie-card-603'));
    await waitFor(() => expect(api.providers).toHaveBeenCalledWith(603, 'IT'));
  });

  it('lets the user return to automatic country detection after a manual override', async () => {
    const api = createApi();
    render(<MoviesCatalogScreen onBack={vi.fn()} api={api as unknown as MovieCatalogApi} />);

    await screen.findByTestId('movie-card-603');
    fireEvent.change(screen.getByTestId('movie-region-select'), { target: { value: 'IT' } });
    await waitFor(() => expect(screen.getByTestId('movie-region-select')).toHaveValue('IT'));

    fireEvent.click(screen.getByRole('button', { name: 'Use automatic detection' }));
    await waitFor(() => expect(screen.getByTestId('movie-region-select')).toHaveValue('GE'));
    expect(localStorage.getItem('nova_movie_region_v1:movie-test-user')).toBeNull();
    expect(api.detectRegion).toHaveBeenCalledTimes(2);
  });

  it('keeps the catalogue available with the default region when automatic detection is unavailable', async () => {
    const api = createApi();
    api.detectRegion.mockRejectedValueOnce(new Error('geolocation provider unavailable'));
    render(<MoviesCatalogScreen onBack={vi.fn()} api={api as unknown as MovieCatalogApi} />);

    expect(await screen.findByTestId('movie-card-603')).toBeInTheDocument();
    await waitFor(() => {
      expect(screen.getByTestId('movie-region-select')).toHaveValue('GE');
      expect(screen.getByTestId('movie-region-source')).toHaveTextContent(
        'IP detection unavailable · using default catalogue country',
      );
    });
    expect(api.popular).toHaveBeenCalledWith({ page: 1, language: 'en-US', region: 'GE' });

    fireEvent.change(screen.getByTestId('movie-region-select'), { target: { value: 'UA' } });
    await waitFor(() => {
      expect(api.popular).toHaveBeenCalledWith({ page: 1, language: 'en-US', region: 'UA' });
    });
    expect(localStorage.getItem('nova_movie_region_v1:movie-test-user')).toBe('UA');
  });

  it('does not leak a saved country when the active app account changes', async () => {
    localStorage.setItem('nova_movie_region_v1:movie-test-user', 'IT');
    const api = createApi();
    const { rerender } = render(<MoviesCatalogScreen onBack={vi.fn()} api={api as unknown as MovieCatalogApi} />);

    await waitFor(() => expect(screen.getByTestId('movie-region-select')).toHaveValue('IT'));
    expect(api.popular).toHaveBeenCalledWith({ page: 1, language: 'en-US', region: 'IT' });

    accountState.id = 'movie-test-account-b';
    rerender(<MoviesCatalogScreen onBack={vi.fn()} api={api as unknown as MovieCatalogApi} />);
    await waitFor(() => expect(screen.getByTestId('movie-region-select')).toHaveValue('GE'));
    expect(screen.getByTestId('movie-region-source')).toHaveTextContent('Detected automatically by IP');
    const callsBeforeSwitchResult = api.popular.mock.calls as unknown as Array<[{ page: number; language: string; region: string }] >;
    expect(callsBeforeSwitchResult.at(-1)?.[0]).toEqual({ page: 1, language: 'en-US', region: 'GE' });

    accountState.id = 'movie-test-user';
    rerender(<MoviesCatalogScreen onBack={vi.fn()} api={api as unknown as MovieCatalogApi} />);
    await waitFor(() => expect(screen.getByTestId('movie-region-select')).toHaveValue('IT'));
    expect(screen.getByTestId('movie-region-source')).toHaveTextContent('Selected manually');
  });

  it('refreshes the saved manual country when the other responsive screen becomes active', async () => {
    const api = createApi();
    const renderResponsiveTree = (desktopActive: boolean) => (
      <>
        <div data-testid="desktop-screen-tree" style={{ display: desktopActive ? 'block' : 'none' }}>
          <MoviesCatalogScreen onBack={vi.fn()} api={api as unknown as MovieCatalogApi} active={desktopActive} />
        </div>
        <div data-testid="mobile-screen-tree" style={{ display: desktopActive ? 'none' : 'block' }}>
          <MoviesCatalogScreen onBack={vi.fn()} api={api as unknown as MovieCatalogApi} active={!desktopActive} />
        </div>
      </>
    );

    const { rerender } = render(renderResponsiveTree(false));
    const mobileTree = screen.getByTestId('mobile-screen-tree');
    await waitFor(() => expect(within(mobileTree).getByTestId('movie-region-select')).toHaveValue('GE'));

    fireEvent.change(within(mobileTree).getByTestId('movie-region-select'), { target: { value: 'IT' } });
    await waitFor(() => {
      expect(within(mobileTree).getByTestId('movie-region-select')).toHaveValue('IT');
      expect(localStorage.getItem('nova_movie_region_v1:movie-test-user')).toBe('IT');
    });

    const callsBeforeResponsiveSwitch = api.popular.mock.calls.length;
    rerender(renderResponsiveTree(true));
    const desktopTree = screen.getByTestId('desktop-screen-tree');
    await waitFor(() => {
      expect(within(desktopTree).getByTestId('movie-region-select')).toHaveValue('IT');
      expect(within(desktopTree).getByTestId('movie-region-source')).toHaveTextContent('Selected manually');
    });
    const requests = (api.popular.mock.calls as unknown as Array<[{ page: number; language: string; region: string }]>).slice(callsBeforeResponsiveSwitch);
    expect(requests.some(([options]) => options.region === 'IT')).toBe(true);
  });

  it('does not reuse an IP-detected country after switching app accounts', async () => {
    const api = createApi();
    api.detectRegion.mockResolvedValueOnce({ countryCode: 'IT', source: 'ip' });
    const { rerender } = render(<MoviesCatalogScreen onBack={vi.fn()} api={api as unknown as MovieCatalogApi} />);

    await waitFor(() => {
      expect(screen.getByTestId('movie-region-select')).toHaveValue('IT');
      expect(api.popular).toHaveBeenCalledWith({ page: 1, language: 'en-US', region: 'IT' });
    });
    // Wait for the region-triggered catalogue request to settle before taking
    // the baseline; otherwise its deferred React effect can be misattributed
    // to the next account after the test switches accounts.
    await waitFor(() => {
      expect(api.popular).toHaveBeenLastCalledWith({ page: 1, language: 'en-US', region: 'IT' });
    });
    const callsBeforeSwitch = api.popular.mock.calls.length;

    accountState.id = 'movie-test-account-b';
    rerender(<MoviesCatalogScreen onBack={vi.fn()} api={api as unknown as MovieCatalogApi} />);
    await waitFor(() => expect(screen.getByTestId('movie-region-select')).toHaveValue('GE'));

    const callsAfterSwitch = (api.popular.mock.calls as unknown as Array<[{ page: number; language: string; region: string }] >).slice(callsBeforeSwitch);
    expect(callsAfterSwitch.some(([options]) => options.region === 'IT')).toBe(false);
    expect(callsAfterSwitch.some(([options]) => options.region === 'GE')).toBe(true);
  });

  it('submits search without losing the current screen', async () => {
    const api = createApi();
    render(<MoviesCatalogScreen onBack={vi.fn()} api={api as unknown as MovieCatalogApi} region="GE" />);

    await screen.findByTestId('movie-card-603');
    fireEvent.change(screen.getByRole('searchbox', { name: 'Search movies' }), { target: { value: 'Dune' } });
    fireEvent.submit(screen.getByTestId('movie-search-form'));

    await waitFor(() => expect(api.search).toHaveBeenCalledWith('Dune', { page: 1, language: 'en-US' }));
    expect(screen.getByTestId('movie-grid')).toBeInTheDocument();
  });

  it('opens rich movie details with cast, rating, regional providers and external catalogue link', async () => {
    const api = createApi();
    render(<MoviesCatalogScreen onBack={vi.fn()} api={api as unknown as MovieCatalogApi} region="GE" />);

    fireEvent.click(await screen.findByTestId('movie-card-603'));

    expect(await screen.findByRole('dialog', { name: 'Movie details' })).toBeInTheDocument();
    expect(await screen.findByText('Lana Wachowski')).toBeInTheDocument();
    expect(screen.getByText('Keanu Reeves')).toBeInTheDocument();
    expect(screen.getByText('Netflix')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Open watch options/i })).toHaveAttribute(
      'href',
      'https://www.themoviedb.org/movie/603/watch',
    );
    const lampaLinks = screen.getAllByRole('link', { name: /Open Lampa.mx/i });
    expect(lampaLinks.length).toBeGreaterThan(0);
    expect(lampaLinks[0]).toHaveAttribute('href', 'https://lampa.mx/');
  });

  it('requests localized TMDB results for all 20 supported app languages', async () => {
    const languageTags: Record<string, string> = {
      en: 'en-US', ru: 'ru-RU', uk: 'uk-UA', de: 'de-DE', es: 'es-ES',
      tr: 'tr-TR', id: 'id-ID', vi: 'vi-VN', ar: 'ar-SA', th: 'th-TH',
      fr: 'fr-FR', pt: 'pt-BR', it: 'it-IT', pl: 'pl-PL', nl: 'nl-NL',
      sv: 'sv-SE', zh: 'zh-CN', ja: 'ja-JP', ko: 'ko-KR', hi: 'hi-IN',
    };

    for (const [language, expectedTag] of Object.entries(languageTags)) {
      languageState.language = language;
      const api = createApi();
      const view = render(
        <MoviesCatalogScreen onBack={vi.fn()} api={api as unknown as MovieCatalogApi} region="GE" />,
      );

      await waitFor(() => {
        expect(api.popular).toHaveBeenCalledWith({ page: 1, language: expectedTag, region: 'GE' });
      });
      view.unmount();
    }
  });

  it('loads a genre collection through discover', async () => {
    const api = createApi();
    render(<MoviesCatalogScreen onBack={vi.fn()} api={api as unknown as MovieCatalogApi} region="GE" />);

    fireEvent.click(await screen.findByTestId('movie-genre-28'));
    await waitFor(() => {
      expect(api.discover).toHaveBeenCalledWith({
        page: 1,
        language: 'en-US',
        region: 'GE',
        genreId: 28,
      });
    });
  });

  it('provides the same complete Movie Catalog translation keys in all 20 locales', () => {
    const locales = ["en","ru","uk","de","es","tr","id","vi","ar","th","fr","pt","it","pl","nl","sv","zh","ja","ko","hi"].map((language) => ({
      language,
      copy: ({en: enLocale, ru: ruLocale, uk: ukLocale, de: deLocale, es: esLocale, tr: trLocale, id: idLocale, vi: viLocale, ar: arLocale, th: thLocale, fr: frLocale, pt: ptLocale, it: itLocale, pl: plLocale, nl: nlLocale, sv: svLocale, zh: zhLocale, ja: jaLocale, ko: koLocale, hi: hiLocale} as const)[language as 'en' | 'ru' | 'uk' | 'de' | 'es' | 'tr' | 'id' | 'vi' | 'ar' | 'th' | 'fr' | 'pt' | 'it' | 'pl' | 'nl' | 'sv' | 'zh' | 'ja' | 'ko' | 'hi'].movieCatalog,
    }));
    const expectedKeys = [
      'title', 'eyebrow', 'headline', 'subtitle', 'search', 'searchCompact', 'searchLabel',
      'searchAction', 'popular', 'allGenres', 'loading', 'loadingMore', 'loadMore', 'empty',
      'emptyHint', 'error', 'retry', 'rating', 'details', 'overview', 'noOverview', 'cast',
      'director', 'runtime', 'minutes', 'release', 'providers', 'providersMissing', 'watchOptions',
      'trailer', 'lampa', 'lampaHint', 'close', 'tmdbNote', 'featured', 'movies', 'searchResults',
      'genreResults', 'region', 'regionDetected', 'regionManual', 'regionConfigured', 'regionFallback',
      'regionLoading', 'regionSelect', 'regionUnavailable', 'useAutomatic', 'regionPrivacy',
      'recentPopularEyebrow', 'recentPopular', 'recentPopularHint',
    ].sort();

    for (const { language, copy } of locales) {
      expect(Object.keys(copy).sort(), language).toEqual(expectedKeys);
      for (const [key, value] of Object.entries(copy)) {
        expect(typeof value, `${language}.${key}`).toBe('string');
        expect(value.trim(), `${language}.${key}`).not.toBe('');
      }
    }
  });
  it('uses logical alignment and positioning in RTL layouts', async () => {
    languageState.language = 'ar';
    document.documentElement.dir = 'rtl';
    const api = createApi();
    render(<MoviesCatalogScreen onBack={vi.fn()} api={api as unknown as MovieCatalogApi} region="GE" />);

    const card = await screen.findByTestId('movie-card-603');
    expect(card).toHaveClass('text-start');
    expect(screen.getByTestId('movie-catalog-back-button').querySelector('svg')).toHaveClass('rtl:rotate-180');
    expect(screen.getByTestId('movie-search-form').querySelector('svg')).toHaveClass('ms-2');
    expect(card.querySelector('[data-theme-preserve="dark"] span.absolute')).toHaveClass('end-2');

    fireEvent.click(card);
    const dialog = await screen.findByRole('dialog', { name: 'Movie details' });
    expect(within(dialog).getByRole('button', { name: 'Close' })).toHaveClass('end-3');
  });


});

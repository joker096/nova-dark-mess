import React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { MovieCatalogApi, TmdbMovie, TmdbMovieDetails } from '../lib/bots/movieCatalogApi';

const mockAccountState = vi.hoisted(() => ({ id: 'movie-test-user' }));
const mockLanguageState = vi.hoisted(() => ({ language: 'ru' }));

vi.mock('../context/LanguageContext', () => ({
  useLanguage: () => ({
    language: mockLanguageState.language,
    t: (key: string, options?: { defaultValue?: string }) => options?.defaultValue ?? key,
  }),
}));

vi.mock('../hooks/useAccount', () => ({
  useAccount: () => ({ activeAccount: { id: mockAccountState.id } }),
}));

import { MoviesScreen } from './MoviesScreen';

describe('MoviesScreen', () => {
  beforeEach(() => {
    mockAccountState.id = 'movie-test-user';
    mockLanguageState.language = 'ru';
    localStorage.clear();
    localStorage.removeItem('nova_movie_region_v1:movie-test-user');
  });

  it('does not let stale genre responses overwrite the cache after a language change', async () => {
    const genreResolvers: Array<(value: { genres: Array<{ id: number; name: string }> }) => void> = [];
    const film: TmdbMovie = {
      id: 603, title: 'Матрица', release_date: '1999-03-31', vote_average: 8.2, genre_ids: [28],
    };
    const api = {
      detectRegion: vi.fn(async () => ({ countryCode: 'GE', source: 'ip' as const })),
      genres: vi.fn(() => new Promise<{ genres: Array<{ id: number; name: string }> }>((resolve) => genreResolvers.push(resolve))),
      popular: vi.fn(async () => ({ page: 1, results: [film], total_pages: 1, total_results: 1 })),
      search: vi.fn(async () => ({ page: 1, results: [film], total_pages: 1, total_results: 1 })),
      discover: vi.fn(async () => ({ page: 1, results: [film], total_pages: 1, total_results: 1 })),
      details: vi.fn(async () => ({ ...film, genres: [], credits: { cast: [], crew: [] }, videos: { results: [] } })),
      providers: vi.fn(async () => null),
      status: vi.fn(async () => ({ ok: true, provider: 'tmdb' as const, configured: true, reachable: true })),
    };

    const view = render(<MoviesScreen api={api as unknown as MovieCatalogApi} />);
    await waitFor(() => expect(genreResolvers).toHaveLength(1));

    mockLanguageState.language = 'en';
    view.rerender(<MoviesScreen api={api as unknown as MovieCatalogApi} />);
    await waitFor(() => expect(genreResolvers).toHaveLength(2));

    await act(async () => {
      genreResolvers[1]({ genres: [{ id: 28, name: 'Action (English)' }] });
    });
    await act(async () => {
      genreResolvers[0]({ genres: [{ id: 28, name: 'Боевик (устаревший)' }] });
    });

    mockLanguageState.language = 'de';
    view.rerender(<MoviesScreen api={api as unknown as MovieCatalogApi} />);
    await waitFor(() => expect(genreResolvers).toHaveLength(3));
  });

  it('renders the poster-led cinema layout and accessible genre navigation', () => {
    render(<MoviesScreen api={null} />);
    expect(screen.getByTestId('movie-hero-poster')).toBeTruthy();
    expect(screen.getByTestId('movies-catalog-section')).toBeTruthy();
    expect(screen.getByTestId('movies-genre-all')).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByTestId('movies-genre-Thriller')).toHaveAttribute('aria-pressed', 'false');
  });

  it('centers the selected genre in its horizontal rail and respects reduced motion', () => {
    render(<MoviesScreen api={null} />);
    const rail = screen.getByTestId('movies-genre-list') as HTMLDivElement;
    expect(rail).toHaveClass('no-scrollbar', 'overscroll-x-contain');
    const thriller = screen.getByTestId('movies-genre-Thriller') as HTMLButtonElement;
    const drama = screen.getByTestId('movies-genre-Drama') as HTMLButtonElement;
    const scrollTo = vi.fn();
    const matchMedia = vi.fn().mockReturnValue({ matches: false });
    const previousMatchMedia = Object.getOwnPropertyDescriptor(window, 'matchMedia');
    const rect = (left: number, width: number): DOMRect => ({
      x: left, y: 0, left, top: 0, width, height: 44, right: left + width, bottom: 44,
      toJSON: () => ({}),
    });

    Object.defineProperty(window, 'matchMedia', { configurable: true, value: matchMedia });
    Object.defineProperty(rail, 'scrollLeft', { configurable: true, writable: true, value: 40 });
    Object.defineProperty(rail, 'clientWidth', { configurable: true, value: 300 });
    Object.defineProperty(rail, 'scrollTo', { configurable: true, value: scrollTo });
    vi.spyOn(rail, 'getBoundingClientRect').mockReturnValue(rect(100, 300));
    vi.spyOn(thriller, 'getBoundingClientRect').mockReturnValue(rect(320, 80));
    vi.spyOn(drama, 'getBoundingClientRect').mockReturnValue(rect(400, 60));

    try {
      fireEvent.click(thriller);
      expect(scrollTo).toHaveBeenLastCalledWith({ left: 150, behavior: 'smooth' });

      Object.defineProperty(rail, 'scrollLeft', { configurable: true, writable: true, value: 150 });
      matchMedia.mockReturnValue({ matches: true });
      fireEvent.click(drama);
      expect(scrollTo).toHaveBeenLastCalledWith({ left: 330, behavior: 'auto' });
    } finally {
      if (previousMatchMedia) Object.defineProperty(window, 'matchMedia', previousMatchMedia);
      else delete (window as unknown as { matchMedia?: typeof window.matchMedia }).matchMedia;
    }
  });

  it('renders translated controls and privacy copy outside English and Russian', () => {
    mockLanguageState.language = 'de';
    render(<MoviesScreen api={null} />);

    expect(screen.getByRole('heading', { name: 'Kino' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Favoriten' })).toBeTruthy();
    expect(screen.getByPlaceholderText('Titel, Genre oder Jahr')).toBeTruthy();
    expect(screen.getByTestId('movies-region-privacy-note').textContent).toContain('GPS');
    expect(screen.getByTestId('movies-tmdb-credits').textContent).toContain('Dieses Produkt verwendet die TMDB-API');
    expect(screen.getByTestId('movies-region-select').getAttribute('aria-label')).toBe('Land für Wiedergabeoptionen');
  });

  it('keeps the viewing region selector as one compact themed control over its native picker', () => {
    render(<MoviesScreen api={null} />);
    const regionSelect = screen.getByTestId('movies-region-select');

    expect(regionSelect).toHaveValue('AUTO');
    expect(regionSelect).toHaveClass('absolute', 'inset-0', 'h-full', 'w-full', 'opacity-0');
    expect(screen.getByTestId('movies-region-value')).toHaveTextContent('Автоопределение');
    expect(screen.getByTestId('movies-region-chevron')).toHaveAttribute('aria-hidden', 'true');
  });

  it('shows the compact Continue watching shelf when progress exists', () => {
    localStorage.setItem('nova.movies.progress.v1:movie-test-user', JSON.stringify({ aurora: 18 }));
    render(<MoviesScreen api={null} />);
    expect(screen.getByTestId('movies-continue-section')).toBeTruthy();
    expect(screen.getByTestId('movies-continue-section').textContent).toContain('Дрейф Авроры');
  });

  it('uses gentle proximity snapping for Continue watching and history shelves', () => {
    localStorage.setItem('nova.movies.progress.v1:movie-test-user', JSON.stringify({ aurora: 18 }));
    localStorage.setItem('nova.movies.history.v1:movie-test-user', JSON.stringify(['aurora']));

    render(<MoviesScreen api={null} />);

    const continueRail = screen.getByTestId('movies-continue-rail');
    expect(continueRail).toHaveClass('snap-x', 'snap-proximity', 'no-scrollbar', 'overscroll-x-contain');
    expect(continueRail.querySelector('button')).toHaveClass('snap-start');

    fireEvent.click(screen.getByTestId('movie-open-aurora'));
    const historyRail = screen.getByTestId('movies-history-rail');
    expect(historyRail).toHaveClass('snap-x', 'snap-proximity', 'no-scrollbar', 'overscroll-x-contain');
    expect(historyRail.querySelector('button')).toHaveClass('snap-start');
  });

  it('renders the catalog hero and filters movies by search', () => {
    render(<MoviesScreen api={null} />);
    expect(screen.getByTestId('movies-screen')).toBeTruthy();
    expect(screen.getByTestId('movie-hero-poster')).toBeTruthy();
    expect(screen.getByTestId('movie-card-glass-city')).toBeTruthy();

    fireEvent.change(screen.getByTestId('movies-search'), { target: { value: 'стеклянный' } });
    expect(screen.getByTestId('movie-hero-glass-city')).toBeTruthy();
    expect(screen.queryByTestId('movie-card-glass-city')).toBeNull();
  });

  it('filters by genre and supports favorites filter', () => {
    render(<MoviesScreen api={null} />);
    fireEvent.click(screen.getByTestId('movies-genre-Thriller'));
    expect(screen.getByTestId('movie-card-velvet-noise')).toBeTruthy();
    expect(screen.queryByTestId('movie-card-solstice')).toBeNull();

    fireEvent.click(screen.getByTestId('movies-favorites-toggle'));
    expect(screen.queryByTestId('movie-card-velvet-noise')).toBeNull();
  });

  it('opens a movie card with a lightweight animated sheet and confirms watch-later state', () => {
    render(<MoviesScreen api={null} />);
    fireEvent.click(screen.getByTestId('movie-open-aurora'));

    const detail = screen.getByTestId('movie-detail');
    expect(detail).toHaveClass('movie-detail-sheet');
    expect(screen.getByTestId('movie-detail-backdrop')).toHaveClass('movie-detail-backdrop');

    const continueButton = screen.getByTestId('movie-detail-continue');
    expect(continueButton).toHaveAttribute('aria-pressed', 'false');
    expect(screen.getByTestId('movie-detail-watch-icon')).toHaveAttribute('data-state', 'idle');

    fireEvent.click(continueButton);
    expect(JSON.parse(localStorage.getItem('nova.movies.progress.v1:movie-test-user') || '{}').aurora).toBeGreaterThan(0);
    expect(continueButton.textContent).toContain('Продолжить позже');
    expect(continueButton).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByTestId('movie-detail-watch-icon')).toHaveAttribute('data-state', 'saved');
    expect(screen.getByTestId('movie-detail-watch-icon')).toHaveClass('movie-action-icon-enter');
  });

  it('traps keyboard focus in movie details and restores focus to the movie card on Escape', () => {
    render(<MoviesScreen api={null} />);
    const opener = screen.getByTestId('movie-open-aurora');
    opener.focus();
    fireEvent.click(opener);

    const dialog = screen.getByTestId('movie-detail');
    const closeButton = screen.getByRole('button', { name: 'common.close' });
    const sendButton = screen.getByTestId('movie-detail-send');
    expect(dialog).toHaveAttribute('aria-modal', 'true');
    expect(document.activeElement).toBe(closeButton);
    expect(document.body.style.overflow).toBe('hidden');

    // JSDOM has no layout, so mark the dialog actions visible for the shared focus trap.
    dialog.querySelectorAll<HTMLElement>('button:not([disabled])').forEach((element) => {
      Object.defineProperty(element, 'offsetParent', {
        configurable: true,
        get: () => document.body,
      });
    });

    fireEvent.keyDown(document, { key: 'Tab', shiftKey: true });
    expect(document.activeElement).toBe(sendButton);
    fireEvent.keyDown(document, { key: 'Tab' });
    expect(document.activeElement).toBe(closeButton);

    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByTestId('movie-detail')).toBeNull();
    expect(opener).toHaveFocus();
    expect(document.body.style.overflow).toBe('');
  });

  it('announces the correct add or remove action for favorite buttons', () => {
    render(<MoviesScreen api={null} />);

    const heroFavorite = screen.getByTestId('movie-favorite-aurora');
    const cardFavorite = screen.getByTestId('movie-favorite-glass-city');
    expect(heroFavorite).toHaveAttribute('aria-label', 'В избранное');
    expect(cardFavorite).toHaveAttribute('aria-label', 'В избранное');

    fireEvent.click(heroFavorite);
    fireEvent.click(cardFavorite);
    expect(heroFavorite).toHaveAttribute('aria-pressed', 'true');
    expect(cardFavorite).toHaveAttribute('aria-pressed', 'true');
    expect(heroFavorite).toHaveAttribute('aria-label', 'Убрать из избранного');
    expect(cardFavorite).toHaveAttribute('aria-label', 'Убрать из избранного');

    fireEvent.click(screen.getByTestId('movie-open-aurora'));
    const detailFavorite = screen.getByTestId('movie-detail-favorite');
    expect(detailFavorite).toHaveAttribute('aria-pressed', 'true');
    expect(detailFavorite).toHaveAttribute('aria-label', 'Убрать из избранного');
  });

  it('migrates legacy movie data and keeps each account separate', async () => {
    localStorage.setItem('nova.movies.favorites.v1', JSON.stringify(['aurora']));
    localStorage.setItem('nova.movies.history.v1', JSON.stringify(['aurora']));
    localStorage.setItem('nova.movies.progress.v1', JSON.stringify({ aurora: 18 }));

    const view = render(<MoviesScreen api={null} />);
    await waitFor(() => expect(screen.getByTestId('movie-favorite-aurora')).toHaveAttribute('aria-pressed', 'true'));
    expect(localStorage.getItem('nova.movies.favorites.v1:movie-test-user')).toBe(JSON.stringify(['aurora']));
    expect(localStorage.getItem('nova.movies.history.v1:movie-test-user')).toBe(JSON.stringify(['aurora']));
    expect(localStorage.getItem('nova.movies.progress.v1:movie-test-user')).toBe(JSON.stringify({ aurora: 18 }));
    expect(localStorage.getItem('nova.movies.favorites.v1')).toBeNull();
    expect(screen.getByTestId('movies-continue-section')).toBeTruthy();

    mockAccountState.id = 'second-movie-user';
    view.rerender(<MoviesScreen api={null} />);
    await waitFor(() => expect(screen.getByTestId('movie-favorite-aurora')).toHaveAttribute('aria-pressed', 'false'));
    expect(screen.queryByTestId('movies-continue-section')).toBeNull();
    expect(localStorage.getItem('nova.movies.favorites.v1:second-movie-user')).toBeNull();

    mockAccountState.id = 'movie-test-user';
    view.rerender(<MoviesScreen api={null} />);
    await waitFor(() => expect(screen.getByTestId('movie-favorite-aurora')).toHaveAttribute('aria-pressed', 'true'));
    expect(screen.getByTestId('movies-continue-section')).toBeTruthy();
  });

  it('keeps saved TMDB movies visible after search replaces the current catalogue page', async () => {
    const savedFilm: TmdbMovie = {
      id: 603,
      title: 'Saved Matrix',
      overview: 'A film kept in this account.',
      release_date: '1999-03-31',
      vote_average: 8.2,
      poster_path: '/matrix.jpg',
      genre_ids: [28],
    };
    const currentFilm: TmdbMovie = {
      id: 604,
      title: 'Current Search Result',
      overview: 'A different search result.',
      release_date: '2003-05-15',
      vote_average: 7.2,
      poster_path: '/current.jpg',
      genre_ids: [28],
    };
    let popularCalls = 0;
    const api = {
      detectRegion: vi.fn(async () => ({ countryCode: 'GE', source: 'ip' as const })),
      genres: vi.fn(async () => ({ genres: [{ id: 28, name: 'Action' }] })),
      popular: vi.fn(async () => {
        popularCalls += 1;
        const results = popularCalls === 1 ? [savedFilm] : [currentFilm];
        return { page: 1, results, total_pages: 1, total_results: results.length };
      }),
      search: vi.fn(async () => ({
        page: 1, results: [currentFilm], total_pages: 1, total_results: 1,
      })),
      discover: vi.fn(async () => ({
        page: 1, results: [currentFilm], total_pages: 1, total_results: 1,
      })),
      details: vi.fn(async () => ({
        ...savedFilm,
        runtime: 136,
        genres: [{ id: 28, name: 'Action' }],
        credits: { cast: [], crew: [] },
        videos: { results: [] },
      })),
      providers: vi.fn(async () => null),
      status: vi.fn(async () => ({
        ok: true, provider: 'tmdb' as const, configured: true, reachable: true,
      })),
    };

    render(<MoviesScreen api={api as unknown as MovieCatalogApi} />);
    expect(await screen.findByTestId('movie-hero-tmdb-603')).toBeTruthy();

    fireEvent.click(screen.getByTestId('movie-favorite-tmdb-603'));
    fireEvent.click(screen.getByTestId('movie-open-tmdb-603'));
    expect(await screen.findByTestId('movie-detail')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'common.close' }));

    fireEvent.change(screen.getByTestId('movies-search'), { target: { value: 'Current' } });
    expect(await screen.findByTestId('movie-hero-tmdb-604')).toBeTruthy();
    expect(screen.getByLabelText('История просмотра').textContent).toContain('Saved Matrix');
    await waitFor(() => expect(api.search).toHaveBeenCalledWith('Current', {
      page: 1, language: 'ru-RU', region: 'GE',
    }));

    fireEvent.change(screen.getByTestId('movies-region-select'), { target: { value: 'US' } });
    await waitFor(() => expect(api.search).toHaveBeenCalledWith('Current', {
      page: 1, language: 'ru-RU', region: 'US',
    }));

    fireEvent.change(screen.getByTestId('movies-search'), { target: { value: '' } });
    await waitFor(() => expect(api.popular).toHaveBeenCalledTimes(2));
    expect(await screen.findByTestId('movie-hero-tmdb-604')).toBeTruthy();

    fireEvent.click(screen.getByTestId('movies-favorites-toggle'));
    expect(await screen.findByTestId('movie-hero-tmdb-603')).toBeTruthy();

    const snapshots = JSON.parse(localStorage.getItem('nova.movies.saved.v1:movie-test-user') || '{}');
    expect(snapshots['tmdb-603'].title).toBe('Saved Matrix');
  });

  it('does not refresh one account movie using saved state from the previous account', async () => {
    const firstAccountMovie = {
      id: 'tmdb-603',
      tmdbId: 603,
      localizedLanguage: 'ru',
      title: 'Матрица первого аккаунта',
      titleRu: 'Матрица первого аккаунта',
      year: 1999,
      genres: ['Фантастика'],
      genresRu: ['Фантастика'],
      rating: 8.2,
      duration: '2h 16m',
      description: 'Первый аккаунт',
      descriptionRu: 'Первый аккаунт',
      palette: ['#111111', '#222222', '#333333'],
      glyph: '✦',
    };
    const secondAccountMovie = {
      ...firstAccountMovie,
      title: 'Матрица второго аккаунта',
      titleRu: 'Матрица второго аккаунта',
      description: 'Второй аккаунт',
      descriptionRu: 'Второй аккаунт',
    };
    const currentFilm: TmdbMovie = {
      id: 699,
      title: 'Current catalogue film',
      release_date: '2000-01-01',
      vote_average: 7.1,
      genre_ids: [28],
    };
    const resolvers: Array<(details: TmdbMovieDetails) => void> = [];
    const api = {
      detectRegion: vi.fn(async () => ({ countryCode: 'GE', source: 'ip' as const })),
      genres: vi.fn(async () => ({ genres: [{ id: 28, name: 'Action' }] })),
      popular: vi.fn(async () => ({ page: 1, results: [currentFilm], total_pages: 1, total_results: 1 })),
      search: vi.fn(async () => ({ page: 1, results: [currentFilm], total_pages: 1, total_results: 1 })),
      discover: vi.fn(async () => ({ page: 1, results: [currentFilm], total_pages: 1, total_results: 1 })),
      details: vi.fn(() => new Promise<TmdbMovieDetails>((resolve) => resolvers.push(resolve))),
      providers: vi.fn(async () => null),
      status: vi.fn(async () => ({ ok: true, provider: 'tmdb' as const, configured: true, reachable: true })),
    };

    mockLanguageState.language = 'en';
    localStorage.setItem('nova.movies.favorites.v1:movie-test-user', JSON.stringify(['tmdb-603']));
    localStorage.setItem('nova.movies.saved.v1:movie-test-user', JSON.stringify({ 'tmdb-603': firstAccountMovie }));
    localStorage.setItem('nova.movies.favorites.v1:second-movie-user', JSON.stringify(['tmdb-603']));
    localStorage.setItem('nova.movies.saved.v1:second-movie-user', JSON.stringify({ 'tmdb-603': secondAccountMovie }));

    const view = render(<MoviesScreen api={api as unknown as MovieCatalogApi} />);
    expect(await screen.findByTestId('movie-hero-tmdb-699')).toBeTruthy();
    fireEvent.click(screen.getByTestId('movies-favorites-toggle'));
    await waitFor(() => expect(api.details).toHaveBeenCalledTimes(1));

    mockAccountState.id = 'second-movie-user';
    view.rerender(<MoviesScreen api={api as unknown as MovieCatalogApi} />);

    // Account changes intentionally reset the favorites-only filter. Wait for
    // the new account's catalogue state, then enable its own favorites shelf.
    await waitFor(() => expect(screen.getByTestId('movie-hero-tmdb-699')).toBeTruthy());
    fireEvent.click(screen.getByTestId('movies-favorites-toggle'));
    await waitFor(() => expect(screen.getByTestId('movie-hero-tmdb-603')).toHaveTextContent('Матрица второго аккаунта'));
    await waitFor(() => expect(api.details).toHaveBeenCalledTimes(2));

    await act(async () => {
      resolvers[0]({
        id: 603,
        title: 'Stale first-account response',
        overview: 'Must not be written to account two',
        genres: [{ id: 28, name: 'Stale genre' }],
        credits: { cast: [], crew: [] },
        videos: { results: [] },
      });
    });
    await act(async () => {
      resolvers[1]({
        id: 603,
        title: 'Second account localized title',
        overview: 'Second account localized overview',
        genres: [{ id: 28, name: 'Science Fiction' }],
        credits: { cast: [], crew: [] },
        videos: { results: [] },
      });
    });

    await waitFor(() => {
      const stored = JSON.parse(localStorage.getItem('nova.movies.saved.v1:second-movie-user') || '{}');
      expect(stored['tmdb-603']?.title).toBe('Second account localized title');
    });
    const firstStored = JSON.parse(localStorage.getItem('nova.movies.saved.v1:movie-test-user') || '{}');
    const secondStored = JSON.parse(localStorage.getItem('nova.movies.saved.v1:second-movie-user') || '{}');
    expect(firstStored['tmdb-603'].title).toBe('Матрица первого аккаунта');
    expect(secondStored['tmdb-603'].title).not.toBe('Stale first-account response');
    expect(secondStored['tmdb-603'].description).toBe('Second account localized overview');
  });

  it('refreshes a visible saved TMDB favorite when the app language changes', async () => {
    const savedMovie = {
      id: 'tmdb-603',
      tmdbId: 603,
      localizedLanguage: 'ru',
      title: 'Матрица',
      titleRu: 'Матрица',
      year: 1999,
      genres: ['Фантастика'],
      genresRu: ['Фантастика'],
      rating: 8.2,
      duration: '2h 16m',
      description: 'Русское описание',
      descriptionRu: 'Русское описание',
      palette: ['#111111', '#222222', '#333333'],
      glyph: '✦',
    };
    const currentFilm: TmdbMovie = {
      id: 604,
      title: 'Current catalogue film',
      release_date: '2003-05-15',
      vote_average: 7.2,
      genre_ids: [28],
    };
    let resolveDetails!: (details: TmdbMovieDetails) => void;
    const api = {
      detectRegion: vi.fn(async () => ({ countryCode: 'GE', source: 'ip' as const })),
      genres: vi.fn(async () => ({ genres: [{ id: 28, name: 'Action' }] })),
      popular: vi.fn(async () => ({ page: 1, results: [currentFilm], total_pages: 1, total_results: 1 })),
      search: vi.fn(async () => ({ page: 1, results: [currentFilm], total_pages: 1, total_results: 1 })),
      discover: vi.fn(async () => ({ page: 1, results: [currentFilm], total_pages: 1, total_results: 1 })),
      details: vi.fn(() => new Promise<TmdbMovieDetails>((resolve) => { resolveDetails = resolve; })),
      providers: vi.fn(async () => null),
      status: vi.fn(async () => ({ ok: true, provider: 'tmdb' as const, configured: true, reachable: true })),
    };

    localStorage.setItem('nova.movies.favorites.v1:movie-test-user', JSON.stringify(['tmdb-603']));
    localStorage.setItem('nova.movies.saved.v1:movie-test-user', JSON.stringify({ 'tmdb-603': savedMovie }));
    const view = render(<MoviesScreen api={api as unknown as MovieCatalogApi} />);
    expect(await screen.findByTestId('movie-hero-tmdb-604')).toBeTruthy();
    fireEvent.click(screen.getByTestId('movies-favorites-toggle'));
    expect(screen.getByTestId('movie-hero-tmdb-603')).toHaveTextContent('Матрица');

    mockLanguageState.language = 'en';
    view.rerender(<MoviesScreen api={api as unknown as MovieCatalogApi} />);
    await waitFor(() => expect(api.details).toHaveBeenCalledWith(603, 'en-US'));
    await act(async () => {
      resolveDetails({
        id: 603,
        title: 'The Matrix',
        overview: 'A localized English synopsis.',
        release_date: '1999-03-31',
        vote_average: 8.2,
        runtime: 136,
        genres: [{ id: 28, name: 'Science Fiction' }],
        credits: { cast: [], crew: [] },
        videos: { results: [] },
      });
    });

    expect(await screen.findByTestId('movie-hero-tmdb-603')).toHaveTextContent('The Matrix');
    const stored = JSON.parse(localStorage.getItem('nova.movies.saved.v1:movie-test-user') || '{}');
    expect(stored['tmdb-603'].localizedLanguage).toBe('en');
    expect(stored['tmdb-603'].title).toBe('The Matrix');
    expect(stored['tmdb-603'].titleRu).toBe('Матрица');
    expect(stored['tmdb-603'].descriptionRu).toBe('Русское описание');
  });

  it('updates a saved movie from the current-language catalogue page without another details request', async () => {
    const savedMovie = {
      id: 'tmdb-603',
      tmdbId: 603,
      localizedLanguage: 'ru',
      title: 'Матрица',
      titleRu: 'Матрица',
      year: 1999,
      genres: ['Фантастика'],
      genresRu: ['Фантастика'],
      rating: 8.2,
      duration: '2h 16m',
      description: 'Русское описание',
      descriptionRu: 'Русское описание',
      palette: ['#111111', '#222222', '#333333'],
      glyph: '✦',
    };
    const currentFilm: TmdbMovie = {
      id: 604,
      title: 'Current catalogue film',
      release_date: '2003-05-15',
      vote_average: 7.2,
      genre_ids: [28],
    };
    const englishSavedFilm: TmdbMovie = {
      id: 603,
      title: 'The Matrix',
      overview: 'English overview',
      release_date: '1999-03-31',
      vote_average: 8.2,
      poster_path: '/matrix.jpg',
      genre_ids: [28],
    };
    let popularCalls = 0;
    const api = {
      detectRegion: vi.fn(async () => ({ countryCode: 'GE', source: 'ip' as const })),
      genres: vi.fn(async () => ({ genres: [{ id: 28, name: 'Action' }] })),
      popular: vi.fn(async () => {
        popularCalls += 1;
        const results = popularCalls === 1 ? [currentFilm] : [englishSavedFilm];
        return { page: 1, results, total_pages: 1, total_results: results.length };
      }),
      search: vi.fn(async () => ({ page: 1, results: [currentFilm], total_pages: 1, total_results: 1 })),
      discover: vi.fn(async () => ({ page: 1, results: [currentFilm], total_pages: 1, total_results: 1 })),
      details: vi.fn(async () => ({
        ...englishSavedFilm,
        runtime: 136,
        genres: [{ id: 28, name: 'Action' }],
        credits: { cast: [], crew: [] },
        videos: { results: [] },
      })),
      providers: vi.fn(async () => null),
      status: vi.fn(async () => ({ ok: true, provider: 'tmdb' as const, configured: true, reachable: true })),
    };

    localStorage.setItem('nova.movies.favorites.v1:movie-test-user', JSON.stringify(['tmdb-603']));
    localStorage.setItem('nova.movies.saved.v1:movie-test-user', JSON.stringify({ 'tmdb-603': savedMovie }));
    const view = render(<MoviesScreen api={api as unknown as MovieCatalogApi} />);
    expect(await screen.findByTestId('movie-hero-tmdb-604')).toBeTruthy();
    fireEvent.click(screen.getByTestId('movies-favorites-toggle'));

    mockLanguageState.language = 'en';
    view.rerender(<MoviesScreen api={api as unknown as MovieCatalogApi} />);
    await waitFor(() => expect(popularCalls).toBe(2));
    await waitFor(() => {
      const stored = JSON.parse(localStorage.getItem('nova.movies.saved.v1:movie-test-user') || '{}');
      expect(stored['tmdb-603']?.localizedLanguage).toBe('en');
    });

    const stored = JSON.parse(localStorage.getItem('nova.movies.saved.v1:movie-test-user') || '{}');
    expect(stored['tmdb-603'].title).toBe('The Matrix');
    expect(stored['tmdb-603'].titleRu).toBe('Матрица');
    expect(stored['tmdb-603'].descriptionRu).toBe('Русское описание');
    expect(api.details).not.toHaveBeenCalled();
  });

  it('refreshes saved movie shelves with at most three concurrent localization requests', async () => {
    const savedMovies = Array.from({ length: 4 }, (_, index) => {
      const tmdbId = 700 + index;
      return {
        id: `tmdb-${tmdbId}`,
        tmdbId,
        localizedLanguage: 'ru',
        title: `Русский фильм ${tmdbId}`,
        titleRu: `Русский фильм ${tmdbId}`,
        year: 2000 + index,
        genres: ['Драма'],
        genresRu: ['Драма'],
        rating: 7.5,
        duration: '1h 45m',
        description: 'Русское описание',
        descriptionRu: 'Русское описание',
        palette: ['#111111', '#222222', '#333333'],
        glyph: '✦',
      };
    });
    const resolvers: Array<() => void> = [];
    let activeRequests = 0;
    let maxActiveRequests = 0;
    const currentFilm: TmdbMovie = {
      id: 699,
      title: 'Current catalogue film',
      release_date: '2000-01-01',
      vote_average: 7.1,
      genre_ids: [28],
    };
    const api = {
      detectRegion: vi.fn(async () => ({ countryCode: 'GE', source: 'ip' as const })),
      genres: vi.fn(async () => ({ genres: [{ id: 28, name: 'Action' }] })),
      popular: vi.fn(async () => ({ page: 1, results: [currentFilm], total_pages: 1, total_results: 1 })),
      search: vi.fn(async () => ({ page: 1, results: [currentFilm], total_pages: 1, total_results: 1 })),
      discover: vi.fn(async () => ({ page: 1, results: [currentFilm], total_pages: 1, total_results: 1 })),
      details: vi.fn((id: number | string) => new Promise<TmdbMovieDetails>((resolve) => {
        activeRequests += 1;
        maxActiveRequests = Math.max(maxActiveRequests, activeRequests);
        resolvers.push(() => {
          activeRequests -= 1;
          resolve({
            id: Number(id),
            title: `English film ${id}`,
            overview: 'English synopsis',
            release_date: '2000-01-01',
            vote_average: 7.5,
            genres: [{ id: 18, name: 'Drama' }],
            credits: { cast: [], crew: [] },
            videos: { results: [] },
          });
        });
      })),
      providers: vi.fn(async () => null),
      status: vi.fn(async () => ({ ok: true, provider: 'tmdb' as const, configured: true, reachable: true })),
    };

    localStorage.setItem('nova.movies.favorites.v1:movie-test-user', JSON.stringify(savedMovies.map((movie) => movie.id)));
    localStorage.setItem('nova.movies.saved.v1:movie-test-user', JSON.stringify(
      Object.fromEntries(savedMovies.map((movie) => [movie.id, movie])),
    ));
    const view = render(<MoviesScreen api={api as unknown as MovieCatalogApi} />);
    expect(await screen.findByTestId('movie-hero-tmdb-699')).toBeTruthy();
    fireEvent.click(screen.getByTestId('movies-favorites-toggle'));

    mockLanguageState.language = 'en';
    view.rerender(<MoviesScreen api={api as unknown as MovieCatalogApi} />);
    await waitFor(() => expect(api.details).toHaveBeenCalledTimes(3));
    expect(activeRequests).toBe(3);
    expect(resolvers).toHaveLength(3);

    await act(async () => {
      resolvers.splice(0).forEach((resolve) => resolve());
    });
    await waitFor(() => expect(api.details).toHaveBeenCalledTimes(4));
    expect(maxActiveRequests).toBe(3);

    await act(async () => {
      resolvers.splice(0).forEach((resolve) => resolve());
    });
    await waitFor(() => {
      const stored = JSON.parse(localStorage.getItem('nova.movies.saved.v1:movie-test-user') || '{}');
      expect(savedMovies.every((movie) => stored[movie.id]?.localizedLanguage === 'en')).toBe(true);
    });
    expect(maxActiveRequests).toBe(3);
  });

  it('hands the movie card to the app chat flow and reports that it is ready in the composer', async () => {
    const onSendToChat = vi.fn();
    render(<MoviesScreen api={null} onSendToChat={onSendToChat} />);
    fireEvent.click(screen.getByTestId('movie-send-aurora'));
    expect(onSendToChat).toHaveBeenCalledTimes(1);
    expect(onSendToChat.mock.calls[0][0]).toContain('Дрейф Авроры');
    expect(await screen.findByRole('status')).toHaveTextContent('Карточка добавлена в поле ввода выбранного чата');
  });

  it('does not report a copied card when the clipboard API is unavailable', async () => {
    const previousClipboard = Object.getOwnPropertyDescriptor(navigator, 'clipboard');
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: undefined });
    try {
      render(<MoviesScreen api={null} />);
      fireEvent.click(screen.getByTestId('movie-send-aurora'));
      expect(await screen.findByRole('status')).toHaveTextContent('Не удалось подготовить карточку');
    } finally {
      if (previousClipboard) Object.defineProperty(navigator, 'clipboard', previousClipboard);
      else delete (navigator as Navigator & { clipboard?: Clipboard }).clipboard;
    }
  });

  it('ignores an older details response when the same movie is opened again', async () => {
    const resolvers: Array<(value: TmdbMovieDetails) => void> = [];
    const movie: TmdbMovie = {
      id: 603, title: 'Матрица', release_date: '1999-03-31', vote_average: 8.2, genre_ids: [28],
    };
    const api = {
      detectRegion: vi.fn(async () => ({ countryCode: 'GE', source: 'ip' as const })),
      genres: vi.fn(async () => ({ genres: [{ id: 28, name: 'Боевик' }] })),
      popular: vi.fn(async () => ({ page: 1, results: [movie], total_pages: 1, total_results: 1 })),
      search: vi.fn(async () => ({ page: 1, results: [movie], total_pages: 1, total_results: 1 })),
      discover: vi.fn(async () => ({ page: 1, results: [movie], total_pages: 1, total_results: 1 })),
      details: vi.fn(() => new Promise<TmdbMovieDetails>((resolve) => resolvers.push(resolve))),
      providers: vi.fn(async () => null),
      status: vi.fn(async () => ({ ok: true, provider: 'tmdb' as const, configured: true, reachable: true })),
    };

    render(<MoviesScreen api={api as unknown as MovieCatalogApi} />);
    expect(await screen.findByTestId('movie-hero-tmdb-603')).toBeTruthy();
    fireEvent.click(screen.getByTestId('movie-open-tmdb-603'));
    fireEvent.click(screen.getByTestId('movie-open-tmdb-603'));
    await waitFor(() => expect(resolvers).toHaveLength(2));

    await act(async () => {
      resolvers[1]({ ...movie, title: 'Newer details', overview: 'Latest response' });
    });
    await act(async () => {
      resolvers[0]({ ...movie, title: 'Older details', overview: 'Stale response' });
    });

    expect(screen.getByTestId('movie-detail')).toHaveTextContent('Newer details');
    expect(screen.getByTestId('movie-detail')).not.toHaveTextContent('Older details');
  });

  it('refreshes an open movie detail card when the app language changes', async () => {
    const resolvers: Array<(value: TmdbMovieDetails) => void> = [];
    const movie: TmdbMovie = {
      id: 603, title: 'The Matrix', overview: 'Original overview',
      release_date: '1999-03-31', vote_average: 8.2, genre_ids: [28],
    };
    const api = {
      detectRegion: vi.fn(async () => ({ countryCode: 'GE', source: 'ip' as const })),
      genres: vi.fn(async () => ({ genres: [{ id: 28, name: 'Action' }] })),
      popular: vi.fn(async () => ({ page: 1, results: [movie], total_pages: 1, total_results: 1 })),
      search: vi.fn(async () => ({ page: 1, results: [movie], total_pages: 1, total_results: 1 })),
      discover: vi.fn(async () => ({ page: 1, results: [movie], total_pages: 1, total_results: 1 })),
      details: vi.fn(() => new Promise<TmdbMovieDetails>((resolve) => resolvers.push(resolve))),
      providers: vi.fn(async () => null),
      status: vi.fn(async () => ({ ok: true, provider: 'tmdb' as const, configured: true, reachable: true })),
    };

    const view = render(<MoviesScreen api={api as unknown as MovieCatalogApi} />);
    expect(await screen.findByTestId('movie-hero-tmdb-603')).toBeTruthy();
    fireEvent.click(screen.getByTestId('movie-open-tmdb-603'));
    await waitFor(() => expect(resolvers).toHaveLength(1));
    await act(async () => {
      resolvers[0]({
        ...movie,
        title: 'Матрица',
        overview: 'Русское описание',
        genres: [{ id: 28, name: 'Фантастика' }],
      });
    });

    expect(screen.getByTestId('movie-detail')).toHaveTextContent('Матрица');
    expect(screen.getByTestId('movie-detail')).toHaveTextContent('Русское описание');

    mockLanguageState.language = 'en';
    view.rerender(<MoviesScreen api={api as unknown as MovieCatalogApi} />);
    await waitFor(() => expect(resolvers).toHaveLength(2));
    await act(async () => {
      resolvers[1]({
        ...movie,
        title: 'The Matrix (English)',
        overview: 'Localized English overview',
        genres: [{ id: 28, name: 'Science Fiction' }],
      });
    });

    expect(screen.getByTestId('movie-detail')).toHaveTextContent('The Matrix (English)');
    expect(screen.getByTestId('movie-detail')).toHaveTextContent('Localized English overview');
    const saved = JSON.parse(localStorage.getItem('nova.movies.saved.v1:movie-test-user') || '{}');
    expect(saved['tmdb-603'].title).toBe('The Matrix (English)');
    expect(saved['tmdb-603'].titleRu).toBe('Матрица');
    expect(saved['tmdb-603'].descriptionRu).toBe('Русское описание');
    expect(saved['tmdb-603'].genresRu).toEqual(['Фантастика']);

    mockLanguageState.language = 'ru';
    view.rerender(<MoviesScreen api={api as unknown as MovieCatalogApi} />);
    await waitFor(() => expect(resolvers).toHaveLength(3));

    mockLanguageState.language = 'en';
    view.rerender(<MoviesScreen api={api as unknown as MovieCatalogApi} />);
    await waitFor(() => expect(resolvers).toHaveLength(4));
    await act(async () => {
      resolvers[3]({
        ...movie,
        title: 'The Matrix (latest English)',
        overview: 'Latest English overview',
      });
    });
    await act(async () => {
      resolvers[2]({
        ...movie,
        title: 'Устаревшая матрица',
        overview: 'Устаревшее описание',
      });
    });

    expect(screen.getByTestId('movie-detail')).toHaveTextContent('The Matrix (latest English)');
    expect(screen.getByTestId('movie-detail')).not.toHaveTextContent('Устаревшая матрица');
    const finalSaved = JSON.parse(localStorage.getItem('nova.movies.saved.v1:movie-test-user') || '{}');
    expect(finalSaved['tmdb-603'].title).toBe('The Matrix (latest English)');
    expect(finalSaved['tmdb-603'].titleRu).toBe('Матрица');
  });

  it('does not refresh a previous account movie when account and language change together', async () => {
    const resolvers: Array<(value: TmdbMovieDetails) => void> = [];
    const movie: TmdbMovie = {
      id: 603, title: 'The Matrix', overview: 'Previous account movie',
      release_date: '1999-03-31', vote_average: 8.2, genre_ids: [28],
    };
    const api = {
      detectRegion: vi.fn(async () => ({ countryCode: 'GE', source: 'ip' as const })),
      genres: vi.fn(async () => ({ genres: [{ id: 28, name: 'Action' }] })),
      popular: vi.fn(async () => ({ page: 1, results: [movie], total_pages: 1, total_results: 1 })),
      search: vi.fn(async () => ({ page: 1, results: [movie], total_pages: 1, total_results: 1 })),
      discover: vi.fn(async () => ({ page: 1, results: [movie], total_pages: 1, total_results: 1 })),
      details: vi.fn(() => new Promise<TmdbMovieDetails>((resolve) => resolvers.push(resolve))),
      providers: vi.fn(async () => null),
      status: vi.fn(async () => ({ ok: true, provider: 'tmdb' as const, configured: true, reachable: true })),
    };

    const view = render(<MoviesScreen api={api as unknown as MovieCatalogApi} />);
    expect(await screen.findByTestId('movie-hero-tmdb-603')).toBeTruthy();
    fireEvent.click(screen.getByTestId('movie-open-tmdb-603'));
    await waitFor(() => expect(resolvers).toHaveLength(1));

    mockAccountState.id = 'second-movie-user';
    mockLanguageState.language = 'en';
    view.rerender(<MoviesScreen api={api as unknown as MovieCatalogApi} />);

    await waitFor(() => expect(screen.queryByTestId('movie-detail')).toBeNull());
    expect(api.details).toHaveBeenCalledTimes(1);

    await act(async () => {
      resolvers[0]({ ...movie, title: 'Stale previous-account response' });
    });
    expect(localStorage.getItem('nova.movies.saved.v1:second-movie-user')).toBeNull();
  });

  it('preserves watch providers when movie details resolve later', async () => {
    let resolveDetails!: (value: TmdbMovieDetails) => void;
    const detailsRequest = new Promise<TmdbMovieDetails>((resolve) => {
      resolveDetails = resolve;
    });
    const movie: TmdbMovie = {
      id: 603,
      title: 'Матрица',
      release_date: '1999-03-31',
      vote_average: 8.2,
      genre_ids: [28],
    };
    const api = {
      detectRegion: vi.fn(async () => ({ countryCode: 'GE', source: 'ip' as const })),
      genres: vi.fn(async () => ({ genres: [{ id: 28, name: 'Боевик' }] })),
      popular: vi.fn(async () => ({
        page: 1, results: [movie], total_pages: 1, total_results: 1,
      })),
      search: vi.fn(async () => ({ page: 1, results: [movie], total_pages: 1, total_results: 1 })),
      discover: vi.fn(async () => ({ page: 1, results: [movie], total_pages: 1, total_results: 1 })),
      details: vi.fn(() => detailsRequest),
      providers: vi.fn(async () => ({
        link: 'https://www.themoviedb.org/movie/603/watch',
        flatrate: [{
          provider_id: 8,
          provider_name: 'Netflix',
          logo_path: '/netflix.png',
        }],
      })),
      status: vi.fn(async () => ({
        ok: true, provider: 'tmdb' as const, configured: true, reachable: true,
      })),
    };

    render(<MoviesScreen api={api as unknown as MovieCatalogApi} />);
    expect(await screen.findByTestId('movie-hero-tmdb-603')).toBeTruthy();
    fireEvent.click(screen.getByTestId('movie-open-tmdb-603'));

    expect(await screen.findByTestId('movie-watch-providers')).toHaveTextContent('Netflix');
    await act(async () => {
      resolveDetails({
        ...movie,
        runtime: 136,
        genres: [{ id: 28, name: 'Боевик' }],
        credits: { cast: [], crew: [] },
        videos: { results: [] },
      });
      await detailsRequest;
    });

    expect(screen.getByTestId('movie-watch-providers')).toHaveTextContent('Netflix');
    expect(screen.getByTestId('movie-watch-providers').querySelector('a')).toHaveAttribute(
      'href',
      'https://www.themoviedb.org/movie/603/watch',
    );
  });

  it('loads live TMDB movies and provider details for the selected country', async () => {
    const matrix: TmdbMovie = {
      id: 603,
      title: 'Матрица',
      original_title: 'The Matrix',
      overview: 'Программист узнаёт правду о реальности.',
      release_date: '1999-03-31',
      vote_average: 8.2,
      poster_path: '/matrix.jpg',
      genre_ids: [28],
    };
    const second: TmdbMovie = {
      id: 604,
      title: 'Матрица: Перезагрузка',
      release_date: '2003-05-15',
      vote_average: 7.2,
      poster_path: '/matrix-2.jpg',
      genre_ids: [28],
    };
    const page = { page: 1, results: [matrix, second], total_pages: 1, total_results: 2 };
    const api = {
      detectRegion: vi.fn(async () => ({ countryCode: 'GE', source: 'ip' as const })),
      genres: vi.fn(async () => ({ genres: [{ id: 28, name: 'Боевик' }] })),
      popular: vi.fn(async () => page),
      search: vi.fn(async () => page),
      discover: vi.fn(async () => page),
      details: vi.fn(async () => ({
        ...matrix,
        runtime: 136,
        genres: [{ id: 28, name: 'Боевик' }],
        credits: {
          cast: [{ id: 1, name: 'Киану Ривз', character: 'Нео' }],
          crew: [{ id: 2, name: 'Лана Вачовски', job: 'Director' }],
        },
        videos: { results: [{ id: 'trailer-1', key: 'abc123', site: 'YouTube', type: 'Trailer', official: true }] },
      })),
      providers: vi.fn(async (_id: number | string, requestedRegion?: string) => ({
        link: `https://www.themoviedb.org/movie/603/watch?region=${requestedRegion}`,
        flatrate: [{
          provider_id: requestedRegion === 'US' ? 15 : 8,
          provider_name: requestedRegion === 'US' ? 'Hulu' : 'Netflix',
          logo_path: '/provider.png',
        }],
        free: [{ provider_id: 99, provider_name: 'YouTube', logo_path: '/youtube.png' }],
        ads: [{ provider_id: 283, provider_name: 'Pluto TV', logo_path: '/pluto.png' }],
        rent: [{ provider_id: 10, provider_name: 'Amazon Video', logo_path: '/amazon.png' }],
        buy: [{ provider_id: 2, provider_name: 'Apple TV', logo_path: '/apple.png' }],
      })),
      status: vi.fn(async () => ({ ok: true, provider: 'tmdb' as const, configured: true, reachable: true })),
    };
    render(<MoviesScreen api={api as unknown as MovieCatalogApi} />);

    expect(await screen.findByTestId('movie-card-tmdb-604')).toBeTruthy();
    expect(screen.getByTestId('movies-catalog-source').textContent).toContain('TMDB');
    expect(api.popular).toHaveBeenCalledWith({ page: 1, language: 'ru-RU', region: 'GE' });
    expect(screen.getByTestId('movie-hero-tmdb-603')).toBeTruthy();

    fireEvent.click(screen.getByTestId('movie-open-tmdb-603'));
    expect(await screen.findByTestId('movie-watch-providers')).toBeTruthy();
    expect(await screen.findByText('Лана Вачовски')).toBeTruthy();
    expect(screen.getByText('Киану Ривз')).toBeTruthy();
    expect(screen.getByTestId('movie-lampa-link').getAttribute('href')).toBe('https://lampa.mx/');
    expect(screen.getByTestId('movies-tmdb-credits').textContent).toContain('не одобрено и не сертифицировано TMDB');
    expect(screen.getByRole('img', { name: 'The Movie Database' }).getAttribute('src')).toContain('themoviedb.org/assets/v4/logos/');
    expect(screen.getByTestId('movie-trailer-link').getAttribute('href')).toBe('https://www.youtube.com/watch?v=abc123');
    expect(api.details).toHaveBeenCalledWith(603, 'ru-RU');
    expect(api.providers).toHaveBeenCalledWith(603, 'GE');
    expect(screen.getByTestId('movie-watch-providers').textContent).toContain('Netflix');
    expect(screen.getByTestId('movie-provider-flatrate')).toHaveTextContent('По подписке');
    expect(screen.getByTestId('movie-provider-flatrate')).toHaveTextContent('Netflix');
    expect(screen.getByTestId('movie-provider-free')).toHaveTextContent('Бесплатно');
    expect(screen.getByTestId('movie-provider-free')).toHaveTextContent('YouTube');
    expect(screen.getByTestId('movie-provider-ads')).toHaveTextContent('С рекламой');
    expect(screen.getByTestId('movie-provider-ads')).toHaveTextContent('Pluto TV');
    expect(screen.getByTestId('movie-provider-rent')).toHaveTextContent('Аренда');
    expect(screen.getByTestId('movie-provider-rent')).toHaveTextContent('Amazon Video');
    expect(screen.getByTestId('movie-provider-buy')).toHaveTextContent('Покупка');
    expect(screen.getByTestId('movie-provider-buy')).toHaveTextContent('Apple TV');

    fireEvent.change(screen.getByTestId('movies-region-select'), { target: { value: 'US' } });
    await waitFor(() => expect(api.providers).toHaveBeenCalledWith(603, 'US'));
    await waitFor(() => expect(screen.getByTestId('movie-watch-providers').textContent).toContain('Hulu'));
  });

  it('shows a connection error when watch providers cannot be loaded', async () => {
    const matrix: TmdbMovie = {
      id: 603,
      title: 'Матрица',
      release_date: '1999-03-31',
      vote_average: 8.2,
      genre_ids: [28],
    };
    const page = { page: 1, results: [matrix], total_pages: 1, total_results: 1 };
    const api = {
      detectRegion: vi.fn(async () => ({ countryCode: 'GE', source: 'ip' as const })),
      genres: vi.fn(async () => ({ genres: [{ id: 28, name: 'Боевик' }] })),
      popular: vi.fn(async () => page),
      search: vi.fn(async () => page),
      discover: vi.fn(async () => page),
      details: vi.fn(async () => ({
        ...matrix,
        runtime: 136,
        genres: [{ id: 28, name: 'Боевик' }],
        credits: { cast: [], crew: [] },
        videos: { results: [] },
      })),
      providers: vi.fn()
        .mockRejectedValueOnce(new Error('TMDB unavailable'))
        .mockResolvedValue({
          link: 'https://www.themoviedb.org/movie/603/watch',
          flatrate: [{ provider_id: 8, provider_name: 'Netflix', logo_path: '/netflix.png' }],
        }),
      status: vi.fn(async () => ({ ok: true, provider: 'tmdb' as const, configured: true, reachable: true })),
    };

    render(<MoviesScreen api={api as unknown as MovieCatalogApi} />);
    expect(await screen.findByTestId('movie-hero-tmdb-603')).toBeTruthy();
    fireEvent.click(screen.getByTestId('movie-open-tmdb-603'));

    expect(await screen.findByTestId('movie-watch-providers-error')).toHaveTextContent(
      'Не удалось загрузить варианты просмотра. Проверьте подключение и повторите попытку.',
    );
    expect(screen.getByTestId('movie-watch-providers')).not.toHaveTextContent(
      'В TMDB нет списка провайдеров для этой страны.',
    );

    fireEvent.click(screen.getByRole('button', { name: 'Повторить' }));
    expect(await screen.findByTestId('movie-provider-flatrate')).toHaveTextContent('Netflix');
    expect(api.providers).toHaveBeenCalledTimes(2);
  });

  it('loads the next catalogue page and removes duplicate movies', async () => {
    const first: TmdbMovie = {
      id: 603,
      title: 'Матрица',
      release_date: '1999-03-31',
      vote_average: 8.2,
      genre_ids: [28],
    };
    const second: TmdbMovie = {
      id: 604,
      title: 'Матрица: Перезагрузка',
      release_date: '2003-05-15',
      vote_average: 7.2,
      genre_ids: [28],
    };
    const third: TmdbMovie = {
      id: 605,
      title: 'Матрица: Революция',
      release_date: '2003-11-05',
      vote_average: 6.8,
      genre_ids: [28],
    };
    const firstPage = { page: 1, results: [first, second], total_pages: 2, total_results: 3 };
    const secondPage = { page: 2, results: [second, third], total_pages: 2, total_results: 3 };
    const api = {
      detectRegion: vi.fn(async () => ({ countryCode: 'GE', source: 'ip' as const })),
      genres: vi.fn(async () => ({ genres: [{ id: 28, name: 'Боевик' }] })),
      popular: vi.fn(async (options?: { page?: number }) => {
        if (options?.page === 2) await new Promise((resolve) => setTimeout(resolve, 30));
        return options?.page === 2 ? secondPage : firstPage;
      }),
      search: vi.fn(async () => firstPage),
      discover: vi.fn(async () => firstPage),
      details: vi.fn(async () => ({ ...first })),
      providers: vi.fn(async () => null),
      status: vi.fn(async () => ({ ok: true, provider: 'tmdb' as const, configured: true, reachable: true })),
    };

    render(<MoviesScreen api={api as unknown as MovieCatalogApi} />);
    expect(await screen.findByTestId('movie-card-tmdb-604')).toBeTruthy();
    expect(screen.getByTestId('movies-pagination-status')).toHaveTextContent('Страница 1 из 2');

    const loadMore = screen.getByTestId('movies-load-more');
    act(() => {
      loadMore.dispatchEvent(new MouseEvent('click', { bubbles: true }));
      loadMore.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    });
    expect(api.popular).toHaveBeenCalledTimes(2);
    expect(await screen.findByTestId('movie-card-tmdb-605')).toBeTruthy();
    expect(screen.getAllByTestId('movie-card-tmdb-604')).toHaveLength(1);
    expect(api.popular).toHaveBeenNthCalledWith(1, { page: 1, language: 'ru-RU', region: 'GE' });
    expect(api.popular).toHaveBeenNthCalledWith(2, { page: 2, language: 'ru-RU', region: 'GE' });
    await waitFor(() => expect(screen.queryByTestId('movies-load-more')).toBeNull());
  });

  it('offers an in-place retry when TMDB is unavailable', async () => {
    const api = {
      detectRegion: vi.fn(async () => ({ countryCode: 'GE', source: 'ip' as const })),
      genres: vi.fn(async () => ({ genres: [{ id: 28, name: 'Боевик' }] })),
      popular: vi.fn(async () => { throw new Error('offline'); }),
      search: vi.fn(async () => { throw new Error('offline'); }),
      discover: vi.fn(async () => { throw new Error('offline'); }),
      details: vi.fn(async () => { throw new Error('offline'); }),
      providers: vi.fn(async () => null),
      status: vi.fn(async () => ({ ok: false, provider: 'tmdb' as const, configured: false, reachable: false })),
    };
    render(<MoviesScreen api={api as unknown as MovieCatalogApi} />);

    expect(await screen.findByTestId('movies-catalog-fallback')).toBeTruthy();
    expect(screen.getByTestId('movies-catalog-retry')).toHaveTextContent('Повторить');
    expect(screen.getByTestId('movies-catalog-empty')).toBeTruthy();
    expect(screen.queryByTestId('movie-hero-poster')).toBeNull();

    fireEvent.click(screen.getByTestId('movies-catalog-retry'));
    await waitFor(() => expect(api.popular).toHaveBeenCalledTimes(2));
  });

  it('uses translated catalog failure copy outside English and Russian', async () => {
    mockLanguageState.language = 'de';
    const api = {
      detectRegion: vi.fn(async () => ({ countryCode: 'GE', source: 'ip' as const })),
      genres: vi.fn(async () => ({ genres: [{ id: 28, name: 'Action' }] })),
      popular: vi.fn(async () => { throw new Error('offline'); }),
      search: vi.fn(async () => { throw new Error('offline'); }),
      discover: vi.fn(async () => { throw new Error('offline'); }),
      details: vi.fn(async () => { throw new Error('offline'); }),
      providers: vi.fn(async () => null),
      status: vi.fn(async () => ({ ok: false, provider: 'tmdb' as const, configured: false, reachable: false })),
    };

    render(<MoviesScreen api={api as unknown as MovieCatalogApi} />);

    const fallback = await screen.findByTestId('movies-catalog-fallback');
    expect(fallback).toHaveTextContent('Der TMDB-Katalog konnte nicht geladen werden.');
    expect(screen.getByTestId('movies-catalog-retry')).toHaveTextContent('Erneut versuchen');
  });

  it('uses translated load-more failure copy outside English and Russian', async () => {
    mockLanguageState.language = 'de';
    const film: TmdbMovie = {
      id: 603, title: 'The Matrix', release_date: '1999-03-31', vote_average: 8.2, genre_ids: [28],
    };
    const api = {
      detectRegion: vi.fn(async () => ({ countryCode: 'GE', source: 'ip' as const })),
      genres: vi.fn(async () => ({ genres: [{ id: 28, name: 'Action' }] })),
      popular: vi.fn(async ({ page = 1 }: { page?: number } = {}) => {
        if (page > 1) throw new Error('offline');
        return { page: 1, results: [film], total_pages: 2, total_results: 2 };
      }),
      search: vi.fn(async () => ({ page: 1, results: [film], total_pages: 1, total_results: 1 })),
      discover: vi.fn(async () => ({ page: 1, results: [film], total_pages: 1, total_results: 1 })),
      details: vi.fn(async () => ({ ...film, genres: [], credits: { cast: [], crew: [] }, videos: { results: [] } })),
      providers: vi.fn(async () => null),
      status: vi.fn(async () => ({ ok: true, provider: 'tmdb' as const, configured: true, reachable: true })),
    };

    render(<MoviesScreen api={api as unknown as MovieCatalogApi} />);
    expect(await screen.findByTestId('movie-hero-tmdb-603')).toBeTruthy();
    fireEvent.click(screen.getByTestId('movies-load-more'));

    expect(await screen.findByTestId('movies-load-more-error'))
      .toHaveTextContent('Die nächste Seite konnte nicht geladen werden.');
  });

  it('does not let a pending automatic region lookup override a newer manual selection', async () => {
    let resolveDetection!: (value: { countryCode: string; source: 'ip' }) => void;
    const detection = new Promise<{ countryCode: string; source: 'ip' }>((resolve) => {
      resolveDetection = resolve;
    });
    const api = {
      detectRegion: vi.fn(() => detection),
      genres: vi.fn(async () => ({ genres: [{ id: 28, name: 'Боевик' }] })),
      popular: vi.fn(async () => ({
        page: 1,
        results: [{
          id: 603, title: 'Матрица', release_date: '1999-03-31',
          vote_average: 8.2, genre_ids: [28],
        }],
        total_pages: 1,
        total_results: 1,
      })),
      search: vi.fn(async () => ({ page: 1, results: [], total_pages: 1, total_results: 0 })),
      discover: vi.fn(async () => ({ page: 1, results: [], total_pages: 1, total_results: 0 })),
      details: vi.fn(async () => ({})),
      providers: vi.fn(async () => null),
      status: vi.fn(async () => ({
        ok: true, provider: 'tmdb' as const, configured: true, reachable: true,
      })),
    };

    render(<MoviesScreen api={api as unknown as MovieCatalogApi} />);
    await waitFor(() => expect(api.detectRegion).toHaveBeenCalledTimes(1));

    fireEvent.change(screen.getByTestId('movies-region-select'), { target: { value: 'US' } });
    expect((screen.getByTestId('movies-region-select') as HTMLSelectElement).value).toBe('US');
    expect(localStorage.getItem('nova_movie_region_v1:movie-test-user')).toBe('US');

    await act(async () => {
      resolveDetection({ countryCode: 'GE', source: 'ip' });
      await detection;
    });

    await waitFor(() => expect((screen.getByTestId('movies-region-select') as HTMLSelectElement).value).toBe('US'));
    expect(localStorage.getItem('nova_movie_region_v1:movie-test-user')).toBe('US');
    expect(api.popular).toHaveBeenCalledWith({ page: 1, language: 'ru-RU', region: 'US' });
  });

  it('persists a manual catalogue country separately for the active account', () => {
    render(<MoviesScreen api={null} />);
    fireEvent.change(screen.getByTestId('movies-region-select'), { target: { value: 'US' } });
    expect(localStorage.getItem('nova_movie_region_v1:movie-test-user')).toBe('US');
    expect((screen.getByTestId('movies-region-select') as HTMLSelectElement).value).toBe('US');
    expect(screen.getByTestId('movies-region-privacy-note').textContent).toContain('IP');
  });
});

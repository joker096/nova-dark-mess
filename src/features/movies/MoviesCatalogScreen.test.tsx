/// <reference types="vitest/globals" />

import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { MovieCatalogApi, TmdbMovie, TmdbPage } from '../../lib/bots/movieCatalogApi';
import { MoviesCatalogScreen } from './MoviesCatalogScreen';

vi.mock('../../context/LanguageContext', () => ({
  useLanguage: () => ({
    language: 'en',
    t: (key: string) => key,
    changeLanguage: vi.fn(),
    languages: [],
  }),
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
  });

  it('loads the TMDB popular catalogue for the configured region', async () => {
    const api = createApi();
    render(<MoviesCatalogScreen onBack={vi.fn()} api={api as unknown as MovieCatalogApi} region="GE" />);

    expect(await screen.findByTestId('movie-card-603')).toBeInTheDocument();
    expect(api.popular).toHaveBeenCalledWith({ page: 1, language: 'en-US', region: 'GE' });
    expect(screen.getByText('MESS&ANGER CINEMA')).toBeInTheDocument();
    expect(screen.getByText('TMDB · GE')).toBeInTheDocument();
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
});

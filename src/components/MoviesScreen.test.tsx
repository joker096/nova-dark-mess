import React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';

vi.mock('../context/LanguageContext', () => ({
  useLanguage: () => ({ language: 'ru', t: (key: string) => key === 'common.back' ? 'Назад' : key === 'common.close' ? 'Закрыть' : key }),
}));
vi.mock('../lib/premium', () => ({ getApiBase: () => 'https://api.example.test' }));
import { MoviesScreen } from './MoviesScreen';

const result = {
  id: 550, title: 'Бойцовский клуб', original_title: 'Fight Club', release_date: '1999-10-15',
  genre_ids: [18], vote_average: 8.4, vote_count: 29000, overview: 'Описание фильма.',
  poster_path: '/poster.jpg', backdrop_path: '/backdrop.jpg',
};
describe('MoviesScreen', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
    vi.stubGlobal('fetch', vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes('/api/movies/genres')) return new Response(JSON.stringify({ genres: [{ id: 18, name: 'Драма' }] }), { status: 200 });
      if (url.includes('/api/movies/550')) return new Response(JSON.stringify({ ...result, genres: [{ id: 18, name: 'Драма' }], runtime: 139, credits: { crew: [{ job: 'Director', name: 'Дэвид Финчер' }], cast: [{ name: 'Эдвард Нортон' }] } }), { status: 200 });
      return new Response(JSON.stringify({ results: [result], totalPages: 2 }), { status: 200 });
    }));
  });

  it('loads real catalog results and renders a poster card', async () => {
    render(<MoviesScreen />);
    expect(await screen.findByTestId('movie-card-550')).toBeTruthy();
    expect(screen.getByAltText('Бойцовский клуб')).toHaveAttribute('src', 'https://image.tmdb.org/t/p/w500/poster.jpg');
    expect(screen.getAllByText('8.4').length).toBeGreaterThan(0);
  });

  it('shows the real TMDB vote count alongside the rating on each poster card', async () => {
    render(<MoviesScreen />);
    const voteCount = await screen.findByTestId('movie-vote-count-550');
    expect(voteCount.textContent).toMatch(/29/);
    expect(voteCount.textContent).toContain('оценок');
  });

  it('opens details, shows metadata, and links out to Lampa', async () => {
    render(<MoviesScreen />);
    fireEvent.click((await screen.findByTestId('movie-card-550')).querySelector('button')!);
    expect(await screen.findByTestId('movie-detail')).toBeTruthy();
    expect(await screen.findByText('Дэвид Финчер')).toBeTruthy();
    expect(screen.getByRole('link', { name: /Открыть в Lampa/i })).toHaveAttribute('href', 'https://lampa.mx');
  });

  it('persists the watchlist and can filter to saved films', async () => {
    render(<MoviesScreen />);
    fireEvent.click(await screen.findByLabelText('В мой список'));
    expect(JSON.parse(localStorage.getItem('nova.movies.watchlist.v2') || '[]')).toEqual(['550']);
    const listLabels = screen.getAllByText('Мой список');
    fireEvent.click(listLabels[listLabels.length - 1]);
    await waitFor(() => expect(screen.getByTestId('movie-card-550')).toBeTruthy());
  });

  it('shares a movie through the native share sheet or clipboard fallback', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } });
    render(<MoviesScreen />);
    fireEvent.click((await screen.findByTestId('movie-card-550')).querySelector('button')!);
    await screen.findByTestId('movie-detail');
    fireEvent.click(screen.getByRole('button', { name: 'Поделиться' }));
    await waitFor(() => expect(writeText).toHaveBeenCalledWith(expect.stringContaining('https://www.themoviedb.org/movie/550')));
  });

  it('shows an actionable setup state when the server has no TMDB token', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({ error: 'MOVIE_CATALOG_NOT_CONFIGURED' }), { status: 503 })));
    render(<MoviesScreen />);
    expect(await screen.findByText('Каталог пока не подключён')).toBeTruthy();
    expect(screen.getByText(/TMDB_API_READ_ACCESS_TOKEN/)).toBeTruthy();
  });
});

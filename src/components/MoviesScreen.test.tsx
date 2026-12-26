import React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';

vi.mock('../context/LanguageContext', () => ({
  useLanguage: () => ({
    language: 'ru',
    t: (key: string, options?: { defaultValue?: string }) => options?.defaultValue ?? key,
  }),
}));

import { MoviesScreen } from './MoviesScreen';

describe('MoviesScreen', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('renders the poster-led cinema layout and accessible genre navigation', () => {
    render(<MoviesScreen />);
    expect(screen.getByTestId('movie-hero-poster')).toBeTruthy();
    expect(screen.getByTestId('movies-catalog-section')).toBeTruthy();
    expect(screen.getByTestId('movies-genre-all')).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByTestId('movies-genre-Thriller')).toHaveAttribute('aria-pressed', 'false');
  });

  it('shows the compact Continue watching shelf when progress exists', () => {
    localStorage.setItem('nova.movies.progress.v1', JSON.stringify({ aurora: 18 }));
    render(<MoviesScreen />);
    expect(screen.getByTestId('movies-continue-section')).toBeTruthy();
    expect(screen.getByTestId('movies-continue-section').textContent).toContain('Дрейф Авроры');
  });

  it('renders the catalog hero and filters movies by search', () => {
    render(<MoviesScreen />);
    expect(screen.getByTestId('movies-screen')).toBeTruthy();
    expect(screen.getByTestId('movie-hero-poster')).toBeTruthy();
    expect(screen.getByTestId('movie-card-glass-city')).toBeTruthy();

    fireEvent.change(screen.getByTestId('movies-search'), { target: { value: 'стеклянный' } });
    expect(screen.getByTestId('movie-hero-glass-city')).toBeTruthy();
    expect(screen.queryByTestId('movie-card-glass-city')).toBeNull();
  });

  it('filters by genre and supports favorites filter', () => {
    render(<MoviesScreen />);
    fireEvent.click(screen.getByTestId('movies-genre-Thriller'));
    expect(screen.getByTestId('movie-card-velvet-noise')).toBeTruthy();
    expect(screen.queryByTestId('movie-card-solstice')).toBeNull();

    fireEvent.click(screen.getByTestId('movies-favorites-toggle'));
    expect(screen.queryByTestId('movie-card-velvet-noise')).toBeNull();
  });

  it('opens a movie card and adds it to continue watching', () => {
    render(<MoviesScreen />);
    fireEvent.click(screen.getByTestId('movie-open-aurora'));
    expect(screen.getByTestId('movie-detail')).toBeTruthy();

    fireEvent.click(screen.getByTestId('movie-detail-continue'));
    expect(JSON.parse(localStorage.getItem('nova.movies.progress.v1') || '{}').aurora).toBeGreaterThan(0);
    expect(screen.getByTestId('movie-detail-continue').textContent).toContain('Продолжить позже');
  });

  it('sends a movie card to chat callback', async () => {
    const onSendToChat = vi.fn();
    render(<MoviesScreen onSendToChat={onSendToChat} />);
    fireEvent.click(screen.getByTestId('movie-send-aurora'));
    expect(onSendToChat).toHaveBeenCalledTimes(1);
    expect(onSendToChat.mock.calls[0][0]).toContain('Дрейф Авроры');
  });
});

/**
 * Movie Catalog Bot manifest — a free movie catalog with streaming links.
 * L1 local bot module.
 */
import type { BotManifest } from '../../../src/lib/bots/types';

export const movieCatalogBotManifest: BotManifest = {
  id: 'movie_catalog',
  name: 'Movie Catalog 🎬',
  username: 'moviecatalog_bot',
  description: 'TMDB-powered movie catalogue with posters, ratings, search, genres and regional provider availability.',
  version: '1.0.0',
  commands: [
    { command: 'start', description: 'Open main menu with categories' },
    { command: 'popular', description: 'Show popular movies' },
    { command: 'genres', description: 'Browse by genre' },
    { command: 'search', description: 'Search movies by title' },
    { command: 'random', description: 'Get a random movie recommendation' },
    { command: 'watchlist', description: 'Show your saved movies' },
    { command: 'history', description: 'Show recently viewed movies' },
    { command: 'faq', description: 'Browse movie catalog help and FAQ' },
    { command: 'help', description: 'Show help and commands' },
    { command: 'about', description: 'Show movie data sources and attribution' },
  ],
  requestedPermissions: ['read_messages', 'send_messages', 'inline_keyboard', 'media'],
  entryPoint: '/examples/bots/movie-catalog/index.ts',
};
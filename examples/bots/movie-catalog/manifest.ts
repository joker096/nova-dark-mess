/**
 * Movie Catalog Bot manifest — local movie suggestions, watchlist, history, and Lampa handoff.
 * L1 local bot module.
 */
import type { BotManifest } from '../../../src/lib/bots/types';

export const movieCatalogBotManifest: BotManifest = {
  id: 'movie_catalog',
  name: 'Movie Catalog 🎬',
  username: 'moviecatalog_bot',
  description: 'Local movie suggestions with a personal watchlist and history. Use Nova Cinema for current titles, ratings, and regional availability; open Lampa as an external service.',
  version: '1.0.0',
  commands: [
    { command: 'start', description: 'Open main menu with categories' },
    { command: 'popular', description: 'Browse bundled movie suggestions' },
    { command: 'genres', description: 'Browse by genre' },
    { command: 'search', description: 'Search movies by title' },
    { command: 'random', description: 'Get a random movie recommendation' },
    { command: 'watchlist', description: 'Show your saved movies' },
    { command: 'history', description: 'Show recently viewed movies' },
    { command: 'faq', description: 'Browse movie catalog help and FAQ' },
    { command: 'help', description: 'Show help and commands' },
  ],
  requestedPermissions: ['read_messages', 'send_messages', 'inline_keyboard', 'media'],
  entryPoint: '/examples/bots/movie-catalog/index.ts',
};
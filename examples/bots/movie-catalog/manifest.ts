/** L1 launcher for the native Mess&Anger cinema catalogue. */
import type { BotManifest } from '../../../src/lib/bots/types';

export const movieCatalogBotManifest: BotManifest = {
  id: 'movie_catalog',
  name: 'Cinema 🎬',
  username: 'moviecatalog_bot',
  description: 'Open the live movie catalogue, save films and share them in chats.',
  version: '2.0.0',
  commands: [
    { command: 'start', description: 'Open the cinema catalogue' },
    { command: 'help', description: 'Open the cinema catalogue' },
  ],
  requestedPermissions: ['read_messages', 'send_messages', 'inline_keyboard'],
  entryPoint: '/examples/bots/movie-catalog/index.ts',
};

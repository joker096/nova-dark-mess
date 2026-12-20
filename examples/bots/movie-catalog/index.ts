/** Native cinema catalogue launcher. Movie metadata and ratings are loaded
 * by MoviesScreen from the server-side TMDB proxy; the bot never ships a
 * second, hard-coded movie list or unverifiable streaming links.
 */
import type { BotContext, BotModule } from '../../../src/lib/bots/runtime';
import { movieCatalogBotManifest } from './manifest';

export const manifest = movieCatalogBotManifest;

function welcome(language?: string): string {
  if (language?.toLowerCase().startsWith('ru')) {
    return '🎬 <b>Кино в Mess&Anger</b>\n\nОткройте каталог с актуальными постерами, описаниями, жанрами и рейтингами. Сохраняйте фильмы в свой список и делитесь ими в чатах.\n\nДля перехода на внешний каталог используйте карточку фильма.';
  }
  return '🎬 <b>Mess&Anger Cinema</b>\n\nBrowse a live catalogue with current posters, descriptions, genres and ratings. Save films to your watchlist and share them in chats.';
}

const movieCatalogBot: BotModule = {
  init(ctx: BotContext): void {
    ctx.onUpdate(async (update) => {
      if (update.type !== 'message' || !update.payload.isCommand) return;
      const chatId = update.payload.chat.id;
      const text = welcome(update.payload.language || ctx.language);
      await ctx.sendMessage(chatId, text, {
        keyboard: [[{
          text: (update.payload.language || ctx.language || '').startsWith('ru') ? '🎬 Открыть каталог' : '🎬 Open cinema',
          callback_data: 'open_catalog',
        }]],
      });
    });
  },
};

export default movieCatalogBot;

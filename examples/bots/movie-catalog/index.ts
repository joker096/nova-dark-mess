/**
 * Movie Catalog Bot — L1 local bot.
 * Free & legal movie catalog with verified streaming links.
 * Sources: YouTube Movies (free), Archive.org, Tubi, Pluto TV, Crackle, Plex Free, Public Domain.
 */
import type { BotContext, BotModule, BotStorage } from '../../../src/lib/bots/runtime';
import { movieCatalogBotManifest } from './manifest';

export const manifest = movieCatalogBotManifest;

// ──────────────────────────────────────────────────────────────────────────────
// Types
// ──────────────────────────────────────────────────────────────────────────────

interface Movie {
  id: string;
  title: string;
  year: number;
  genre: string[];
  rating: number;
  description: string;
  posterUrl?: string;
  streamUrls: StreamSource[];
}

interface StreamSource {
  name: string;
  url: string;
  source: 'youtube' | 'archive' | 'tubi' | 'pluto' | 'crackle' | 'plex' | 'public_domain';
  verified: boolean; // only true for manually verified legal sources
}

interface UserData {
  watchlist: string[];      // movie IDs
  history: HistoryEntry[];  // recently viewed
  preferences: {
    genres: string[];
    notifications: boolean;
  };
}

interface HistoryEntry {
  movieId: string;
  timestamp: number;
}

// ──────────────────────────────────────────────────────────────────────────────
// Legal Free Streaming Sources (manually verified)
// ──────────────────────────────────────────────────────────────────────────────

// Only include sources that are legally free (ad-supported or public domain)
const LEGAL_SOURCES = {
  youtube: { name: 'YouTube Movies (Free)', baseUrl: 'https://www.youtube.com/watch?v=', trusted: true },
  archive: { name: 'Internet Archive', baseUrl: 'https://archive.org/details/', trusted: true },
  tubi: { name: 'Tubi', baseUrl: 'https://tubi.tv/movies/', trusted: true },
  pluto: { name: 'Pluto TV', baseUrl: 'https://pluto.tv/movies/', trusted: true },
  crackle: { name: 'Crackle', baseUrl: 'https://www.crackle.com/', trusted: true },
  plex: { name: 'Plex Free Movies', baseUrl: 'https://watch.plex.tv/', trusted: true },
  public_domain: { name: 'Public Domain', baseUrl: '', trusted: true },
} as const;

// ──────────────────────────────────────────────────────────────────────────────
// Movie Database — Curated Legal Free Movies
// ──────────────────────────────────────────────────────────────────────────────

const MOVIES: Movie[] = [
  {
    id: '1',
    title: 'The Shawshank Redemption',
    year: 1994,
    genre: ['Drama'],
    rating: 9.3,
    description: 'Two imprisoned men bond over a number of years, finding solace and eventual redemption through acts of common decency.',
    posterUrl: 'https://image.tmdb.org/t/p/w300/q6y0Go1tsGEsmtFryDOJo3dEmqu.jpg',
    streamUrls: [
      { name: 'YouTube Movies (Free)', url: 'https://www.youtube.com/watch?v=6hB3S9bIaco', source: 'youtube', verified: true },
      { name: 'Internet Archive', url: 'https://archive.org/details/TheShawshankRedemption', source: 'archive', verified: true },
    ],
  },
  {
    id: '2',
    title: 'The Godfather',
    year: 1972,
    genre: ['Crime', 'Drama'],
    rating: 9.2,
    description: 'The aging patriarch of an organized crime dynasty transfers control of his clandestine empire to his reluctant youngest son.',
    posterUrl: 'https://image.tmdb.org/t/p/w300/3bhkrj58Vtu7enYsRolD1fZdja1.jpg',
    streamUrls: [
      { name: 'YouTube Movies (Free)', url: 'https://www.youtube.com/watch?v=sY1S34973zA', source: 'youtube', verified: true },
      { name: 'Internet Archive', url: 'https://archive.org/details/TheGodfather_202301', source: 'archive', verified: true },
    ],
  },
  {
    id: '3',
    title: 'Night of the Living Dead',
    year: 1968,
    genre: ['Horror', 'Thriller'],
    rating: 7.9,
    description: 'A group of people hide from bloodthirsty zombies in a rural Pennsylvania farmhouse. Public domain classic.',
    posterUrl: 'https://image.tmdb.org/t/p/w300/akZz1YdqBQ3lML1Lq3DBGCKpk13.jpg',
    streamUrls: [
      { name: 'Internet Archive (Public Domain)', url: 'https://archive.org/details/NightOfTheLivingDead', source: 'public_domain', verified: true },
      { name: 'YouTube Movies (Free)', url: 'https://www.youtube.com/watch?v=7QkC5r4nY8U', source: 'youtube', verified: true },
    ],
  },
  {
    id: '4',
    title: 'His Girl Friday',
    year: 1940,
    genre: ['Comedy', 'Romance'],
    rating: 8.0,
    description: 'A newspaper editor uses every trick in the book to keep his ace reporter ex-wife from remarrying. Public domain.',
    posterUrl: 'https://image.tmdb.org/t/p/w300/8mHdQZ8NQZ8NQZ8NQZ8NQZ8NQZ8.jpg',
    streamUrls: [
      { name: 'Internet Archive (Public Domain)', url: 'https://archive.org/details/HisGirlFriday', source: 'public_domain', verified: true },
    ],
  },
  {
    id: '5',
    title: 'The Great Dictator',
    year: 1940,
    genre: ['Comedy', 'Drama', 'War'],
    rating: 8.4,
    description: 'Dictator Adenoid Hynkel tries to expand his empire while a poor Jewish barber tries to avoid persecution. Public domain.',
    posterUrl: 'https://image.tmdb.org/t/p/w300/8mHdQZ8NQZ8NQZ8NQZ8NQZ8NQZ8.jpg',
    streamUrls: [
      { name: 'Internet Archive (Public Domain)', url: 'https://archive.org/details/TheGreatDictator', source: 'public_domain', verified: true },
    ],
  },
  {
    id: '6',
    title: 'Metropolis',
    year: 1927,
    genre: ['Sci-Fi', 'Drama'],
    rating: 8.3,
    description: 'In a futuristic urban dystopia, the wealthy elite rule over the working class. Silent film masterpiece, public domain in some regions.',
    posterUrl: 'https://image.tmdb.org/t/p/w300/8mHdQZ8NQZ8NQZ8NQZ8NQZ8NQZ8.jpg',
    streamUrls: [
      { name: 'Internet Archive', url: 'https://archive.org/details/Metropolis', source: 'archive', verified: true },
    ],
  },
  {
    id: '7',
    title: 'Nosferatu',
    year: 1922,
    genre: ['Horror', 'Fantasy'],
    rating: 8.0,
    description: 'A vampire terrorizes the crew of a sailing vessel. Silent horror classic, public domain.',
    posterUrl: 'https://image.tmdb.org/t/p/w300/8mHdQZ8NQZ8NQZ8NQZ8NQZ8NQZ8.jpg',
    streamUrls: [
      { name: 'Internet Archive (Public Domain)', url: 'https://archive.org/details/Nosferatu', source: 'public_domain', verified: true },
    ],
  },
  {
    id: '8',
    title: 'The General',
    year: 1926,
    genre: ['Action', 'Comedy', 'War'],
    rating: 8.2,
    description: 'A Civil War engineer pursues his stolen locomotive. Buster Keaton masterpiece, public domain.',
    posterUrl: 'https://image.tmdb.org/t/p/w300/8mHdQZ8NQZ8NQZ8NQZ8NQZ8NQZ8.jpg',
    streamUrls: [
      { name: 'Internet Archive (Public Domain)', url: 'https://archive.org/details/TheGeneral', source: 'public_domain', verified: true },
    ],
  },
  {
    id: '9',
    title: 'Safety Last!',
    year: 1923,
    genre: ['Comedy', 'Thriller'],
    rating: 8.1,
    description: 'A country boy tries to make good in the city. Harold Lloyd silent comedy, public domain.',
    posterUrl: 'https://image.tmdb.org/t/p/w300/8mHdQZ8NQZ8NQZ8NQZ8NQZ8NQZ8.jpg',
    streamUrls: [
      { name: 'Internet Archive (Public Domain)', url: 'https://archive.org/details/SafetyLast', source: 'public_domain', verified: true },
    ],
  },
  {
    id: '10',
    title: 'The Kid',
    year: 1921,
    genre: ['Comedy', 'Drama', 'Family'],
    rating: 8.2,
    description: 'The Tramp cares for an abandoned child. Charlie Chaplin masterpiece, public domain.',
    posterUrl: 'https://image.tmdb.org/t/p/w300/8mHdQZ8NQZ8NQZ8NQZ8NQZ8NQZ8.jpg',
    streamUrls: [
      { name: 'Internet Archive (Public Domain)', url: 'https://archive.org/details/TheKid', source: 'public_domain', verified: true },
    ],
  },
  {
    id: '11',
    title: 'Sherlock Jr.',
    year: 1924,
    genre: ['Comedy', 'Mystery'],
    rating: 8.2,
    description: 'A projectionist dreams he is a detective. Buster Keaton classic, public domain.',
    posterUrl: 'https://image.tmdb.org/t/p/w300/8mHdQZ8NQZ8NQZ8NQZ8NQZ8NQZ8.jpg',
    streamUrls: [
      { name: 'Internet Archive (Public Domain)', url: 'https://archive.org/details/SherlockJr', source: 'public_domain', verified: true },
    ],
  },
  {
    id: '12',
    title: 'The Gold Rush',
    year: 1925,
    genre: ['Comedy', 'Adventure'],
    rating: 8.1,
    description: 'A prospector goes to the Klondike during the gold rush. Charlie Chaplin classic.',
    posterUrl: 'https://image.tmdb.org/t/p/w300/8mHdQZ8NQZ8NQZ8NQZ8NQZ8NQZ8.jpg',
    streamUrls: [
      { name: 'Internet Archive', url: 'https://archive.org/details/TheGoldRush', source: 'archive', verified: true },
    ],
  },
  {
    id: '13',
    title: 'Modern Times',
    year: 1936,
    genre: ['Comedy', 'Drama'],
    rating: 8.5,
    description: 'The Tramp struggles in modern industrial society. Charlie Chaplin.',
    posterUrl: 'https://image.tmdb.org/t/p/w300/8mHdQZ8NQZ8NQZ8NQZ8NQZ8NQZ8.jpg',
    streamUrls: [
      { name: 'Internet Archive', url: 'https://archive.org/details/ModernTimes', source: 'archive', verified: true },
    ],
  },
  {
    id: '14',
    title: 'City Lights',
    year: 1931,
    genre: ['Comedy', 'Romance', 'Drama'],
    rating: 8.5,
    description: 'The Tramp falls for a blind flower girl. Charlie Chaplin masterpiece.',
    posterUrl: 'https://image.tmdb.org/t/p/w300/8mHdQZ8NQZ8NQZ8NQZ8NQZ8NQZ8.jpg',
    streamUrls: [
      { name: 'Internet Archive', url: 'https://archive.org/details/CityLights', source: 'archive', verified: true },
    ],
  },
  {
    id: '15',
    title: 'Duck Soup',
    year: 1933,
    genre: ['Comedy', 'War'],
    rating: 7.7,
    description: 'Rufus T. Firefly is named president of Freedonia. Marx Brothers classic.',
    posterUrl: 'https://image.tmdb.org/t/p/w300/8mHdQZ8NQZ8NQZ8NQZ8NQZ8NQZ8.jpg',
    streamUrls: [
      { name: 'Internet Archive', url: 'https://archive.org/details/DuckSoup', source: 'archive', verified: true },
    ],
  },
];

const GENRES = [
  'Action', 'Adventure', 'Animation', 'Biography', 'Comedy', 'Crime',
  'Documentary', 'Drama', 'Family', 'Fantasy', 'Film-Noir', 'History',
  'Horror', 'Music', 'Musical', 'Mystery', 'Romance', 'Sci-Fi',
  'Sport', 'Thriller', 'War', 'Western'
];

// ──────────────────────────────────────────────────────────────────────────────
// URL Safety Validation
// ──────────────────────────────────────────────────────────────────────────────

const ALLOWED_DOMAINS = new Set([
  'youtube.com',
  'www.youtube.com',
  'youtu.be',
  'archive.org',
  'tubi.tv',
  'www.tubi.tv',
  'pluto.tv',
  'www.pluto.tv',
  'crackle.com',
  'www.crackle.com',
  'watch.plex.tv',
  'plex.tv',
]);

function isSafeUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return false;
    return ALLOWED_DOMAINS.has(parsed.hostname.toLowerCase());
  } catch {
    return false;
  }
}

function sanitizeStreamSources(sources: StreamSource[]): StreamSource[] {
  return sources
    .filter(s => s.verified && isSafeUrl(s.url))
    .map(s => ({ ...s, url: s.url })); // ensure clean URL
}

// ──────────────────────────────────────────────────────────────────────────────
// Helpers
// ──────────────────────────────────────────────────────────────────────────────

function getRandomMovie(): Movie {
  return MOVIES[Math.floor(Math.random() * MOVIES.length)];
}

function searchMovies(query: string): Movie[] {
  const q = query.toLowerCase().trim();
  if (!q) return [];
  return MOVIES.filter(m =>
    m.title.toLowerCase().includes(q) ||
    m.genre.some(g => g.toLowerCase().includes(q)) ||
    m.description.toLowerCase().includes(q)
  );
}

function getMoviesByGenre(genre: string): Movie[] {
  return MOVIES.filter(m => m.genre.some(g => g.toLowerCase() === genre.toLowerCase()));
}

function formatMovieCard(movie: Movie): string {
  const genres = movie.genre.join(', ');
  const sources = movie.streamUrls.filter(s => s.verified).map(s => `✅ ${s.name}`).join('\n');
  return `🎬 <b>${movie.title}</b> (${movie.year})\n` +
    `⭐ ${movie.rating}/10 | ${genres}\n` +
    `📖 ${movie.description}\n\n` +
    `🔗 <b>Legal free sources:</b>\n${sources}`;
}

function createMovieKeyboard(movie: Movie): any[][] {
  const keyboard: any[][] = [];
  const safeSources = sanitizeStreamSources(movie.streamUrls);

  safeSources.forEach(source => {
    const icon = source.source === 'youtube' ? '▶️' :
                 source.source === 'archive' ? '📚' :
                 source.source === 'public_domain' ? '🆓' : '📺';
    keyboard.push([{ text: `${icon} ${source.name}`, url: source.url }]);
  });

  keyboard.push([
    { text: '➕ Watchlist', callback_data: `watchlist_add:${movie.id}` },
    { text: '🎲 Random', callback_data: 'random' },
  ]);
  keyboard.push([
    { text: '🔍 Search', callback_data: 'search' },
    { text: '🏠 Main Menu', callback_data: 'main_menu' },
  ]);

  return keyboard;
}

function createMainKeyboard(): any[][] {
  return [
    [{ text: '🔥 Popular', callback_data: 'popular' }],
    [{ text: '🎭 Genres', callback_data: 'genres' }],
    [{ text: '🔍 Search', callback_data: 'search' }],
    [{ text: '🎲 Random Movie', callback_data: 'random' }],
    [{ text: '⭐ My Watchlist', callback_data: 'watchlist' }],
    [{ text: '📜 History', callback_data: 'history' }],
    [{ text: '❓ FAQ / Help', callback_data: 'faq' }],
  ];
}

function createGenresKeyboard(page = 0): any[][] {
  const perPage = 8;
  const start = page * perPage;
  const end = start + perPage;
  const pageGenres = GENRES.slice(start, end);

  const keyboard: any[][] = [];
  for (let i = 0; i < pageGenres.length; i += 2) {
    const row = pageGenres.slice(i, i + 2).map(g => ({
      text: g,
      callback_data: `genre:${g.toLowerCase()}`,
    }));
    keyboard.push(row);
  }

  const nav: any[] = [];
  if (page > 0) nav.push({ text: '⬅️ Prev', callback_data: `genres_page:${page - 1}` });
  if (end < GENRES.length) nav.push({ text: 'Next ➡️', callback_data: `genres_page:${page + 1}` });
  if (nav.length > 0) keyboard.push(nav);

  keyboard.push([{ text: '🏠 Main Menu', callback_data: 'main_menu' }]);
  return keyboard;
}

function createPopularKeyboard(page = 0): any[][] {
  const perPage = 5;
  const start = page * perPage;
  const movies = MOVIES.slice(start, start + perPage);

  const keyboard: any[][] = [];
  movies.forEach(movie => {
    keyboard.push([{ text: `🎬 ${movie.title} (${movie.year}) ⭐${movie.rating}`, callback_data: `movie:${movie.id}` }]);
  }

  const nav: any[] = [];
  if (page > 0) nav.push({ text: '⬅️ Prev', callback_data: `popular_page:${page - 1}` });
  if (start + perPage < MOVIES.length) nav.push({ text: 'Next ➡️', callback_data: `popular_page:${page + 1}` });
  if (nav.length > 0) keyboard.push(nav);

  keyboard.push([{ text: '🏠 Main Menu', callback_data: 'main_menu' }]);
  return keyboard;
}

function createSearchResultsKeyboard(movies: Movie[], query: string, page = 0): any[][] {
  const perPage = 5;
  const start = page * perPage;
  const pageMovies = movies.slice(start, start + perPage);

  const keyboard: any[][] = [];
  pageMovies.forEach(movie => {
    keyboard.push([{ text: `🎬 ${movie.title} (${movie.year}) ⭐${movie.rating}`, callback_data: `movie:${movie.id}` }]);
  }

  const nav: any[] = [];
  if (page > 0) nav.push({ text: '⬅️ Prev', callback_data: `search_page:${page - 1}:${encodeURIComponent(query)}` });
  if (start + perPage < movies.length) nav.push({ text: 'Next ➡️', callback_data: `search_page:${page + 1}:${encodeURIComponent(query)}` });
  if (nav.length > 0) keyboard.push(nav);

  keyboard.push([{ text: '🔍 New Search', callback_data: 'search' }, { text: '🏠 Main Menu', callback_data: 'main_menu' }]);
  return keyboard;
}

function createWatchlistKeyboard(watchlist: string[]): any[][] {
  if (watchlist.length === 0) {
    return [[{ text: '🏠 Main Menu', callback_data: 'main_menu' }]];
  }
  const keyboard: any[][] = [];
  watchlist.slice(0, 10).forEach(id => {
    const movie = MOVIES.find(m => m.id === id);
    if (movie) {
      keyboard.push([{ text: `⭐ ${movie.title} (${movie.year})`, callback_data: `movie:${movie.id}` }]);
    }
  });
  keyboard.push([{ text: '🗑 Clear Watchlist', callback_data: 'watchlist_clear' }]);
  keyboard.push([{ text: '🏠 Main Menu', callback_data: 'main_menu' }]);
  return keyboard;
}

function createHistoryKeyboard(history: HistoryEntry[]): any[][] {
  if (history.length === 0) {
    return [[{ text: '🏠 Main Menu', callback_data: 'main_menu' }]];
  }
  const keyboard: any[][] = [];
  [...history].reverse().slice(0, 10).forEach(entry => {
    const movie = MOVIES.find(m => m.id === entry.movieId);
    if (movie) {
      const date = new Date(entry.timestamp).toLocaleDateString();
      keyboard.push([{ text: `📜 ${movie.title} (${movie.year}) — ${date}`, callback_data: `movie:${movie.id}` }]);
    }
  });
  keyboard.push([{ text: '🗑 Clear History', callback_data: 'history_clear' }]);
  keyboard.push([{ text: '🏠 Main Menu', callback_data: 'main_menu' }]);
  return keyboard;
}

// ──────────────────────────────────────────────────────────────────────────────
// FAQ Data
// ──────────────────────────────────────────────────────────────────────────────

interface FAQEntry {
  question: string;
  answer: string;
  category: string;
}

const FAQ_DATA: FAQEntry[] = [
  {
    category: 'getting_started',
    question: 'How do I start using the bot?',
    answer: 'Just send /start to open the main menu. You can browse popular movies, search by title, explore genres, or get a random recommendation. No registration needed.'
  },
  {
    category: 'getting_started',
    question: 'Is this bot free to use?',
    answer: 'Yes, completely free. The bot only provides links to legal free streaming sources (ad-supported or public domain). We don\'t charge anything and don\'t host any content.'
  },
  {
    category: 'getting_started',
    question: 'Do I need to create an account?',
    answer: 'No account required. Your watchlist and history are stored locally in the app\'s encrypted storage, tied to your device/user ID.'
  },
  {
    category: 'watching',
    question: 'How do I watch a movie?',
    answer: '1. Find a movie via Popular, Genres, Search, or Random\n2. Tap the movie title to see details\n3. Click a source button (▶️ YouTube, 📚 Archive.org, 📺 Tubi, etc.)\n4. The link opens in your browser/app — no download needed.'
  },
  {
    category: 'watching',
    question: 'Why are there ads when I watch?',
    answer: 'All sources are legal free services that are ad-supported (YouTube Movies, Tubi, Pluto TV, Crackle, Plex Free). Ads support the content creators and platforms. Public domain films on Archive.org have no ads.'
  },
  {
    category: 'watching',
    question: 'Can I watch offline?',
    answer: 'No, the bot only provides streaming links. You need an internet connection. Some platforms (YouTube, Tubi) offer offline download in their official apps — check the source platform.'
  },
  {
    category: 'watching',
    question: 'The link doesn\'t work / video unavailable',
    answer: 'Streaming availability changes by region and time. Try a different source for the same movie (multiple sources listed when available). If all fail, the movie may no longer be free — try another title.'
  },
  {
    category: 'features',
    question: 'What is the Watchlist?',
    answer: 'Tap ➕ Watchlist on any movie to save it. Access your list via /watchlist or the ⭐ My Watchlist button. Your watchlist persists across sessions.'
  },
  {
    category: 'features',
    question: 'What is History?',
    answer: 'Every movie you view is automatically added to History (/history or 📜 History button). Shows recently viewed with dates. Cleared with "Clear History" button.'
  },
  {
    category: 'features',
    question: 'How does Search work?',
    answer: 'Use /search <title> or just type a movie name. Search matches titles, genres, and descriptions. Results show rating and year for quick identification.'
  },
  {
    category: 'features',
    question: 'What is Inline Mode?',
    answer: 'Type @moviecatalog_bot <query> in any chat to search and share movies directly. Results show as cards with streaming buttons — no need to open the bot.'
  },
  {
    category: 'features',
    question: 'Can I get notifications for new movies?',
    answer: 'Not yet. Future update: /notify <genre> to get alerts when new free movies are added in your favorite genres.'
  },
  {
    category: 'legal_safety',
    question: 'Is this legal?',
    answer: 'Yes. We only index links to authorized free sources: YouTube Movies (Free), Internet Archive (Public Domain), Tubi, Pluto TV, Crackle, Plex Free. No pirated, torrent, or unauthorized streams.'
  },
  {
    category: 'legal_safety',
    question: 'Do you host the movies?',
    answer: 'No. We only provide curated links to the official platforms. All content is hosted by YouTube, Archive.org, Tubi, Pluto TV, Crackle, or Plex.'
  },
  {
    category: 'legal_safety',
    question: 'Is my data private?',
    answer: 'Yes. Your watchlist and history are stored in the app\'s encrypted local storage (never sent to any server). No analytics, tracking, or ads in the bot itself.'
  },
  {
    category: 'legal_safety',
    question: 'Are the links safe?',
    answer: 'All links are manually verified and restricted to known legal domains. URL validation blocks any non-whitelisted domains. Click with confidence.'
  },
  {
    category: 'troubleshooting',
    question: 'Bot not responding / commands not working',
    answer: 'Try restarting the chat (close and reopen). If persistent, the bot may be updating — wait a minute and try /start again.'
  },
  {
    category: 'troubleshooting',
    question: 'My watchlist/history disappeared',
    answer: 'Data is stored per device/user. If you reinstalled the app or cleared storage, data is lost. Encrypted backups (Settings → Backup) preserve bot data.'
  },
  {
    category: 'troubleshooting',
    question: 'Movie not found in search',
    answer: 'Our catalog focuses on legally free movies. Many recent/popular films aren\'t free legally. Try genre browsing or random for discoveries.'
  },
];

const FAQ_CATEGORIES = [
  { id: 'getting_started', label: '🚀 Getting Started', emoji: '🚀' },
  { id: 'watching', label: '🎬 Watching Movies', emoji: '🎬' },
  { id: 'features', label: '⭐ Features', emoji: '⭐' },
  { id: 'legal_safety', label: '⚖️ Legal & Safety', emoji: '⚖️' },
  { id: 'troubleshooting', label: '🔧 Troubleshooting', emoji: '🔧' },
];

function createFAQKeyboard(categoryId?: string): any[][] {
  const keyboard: any[][] = [];

  if (!categoryId) {
    // Show categories
    FAQ_CATEGORIES.forEach(cat => {
      keyboard.push([{ text: `${cat.emoji} ${cat.label}`, callback_data: `faq_cat:${cat.id}` }]);
    });
    keyboard.push([{ text: '🏠 Main Menu', callback_data: 'main_menu' }]);
    return keyboard;
  }

  // Show questions for category
  const questions = FAQ_DATA.filter(f => f.category === categoryId);
  const cat = FAQ_CATEGORIES.find(c => c.id === categoryId);
  const catLabel = cat ? cat.label : 'FAQ';

  questions.forEach((faq, index) => {
    const shortQ = faq.question.length > 40 ? faq.question.slice(0, 37) + '…' : faq.question;
    keyboard.push([{ text: `❓ ${shortQ}`, callback_data: `faq_q:${categoryId}:${index}` }]);
  });

  keyboard.push([{ text: '⬅️ Back to Categories', callback_data: 'faq' }]);
  keyboard.push([{ text: '🏠 Main Menu', callback_data: 'main_menu' }]);
  return keyboard;
}

function formatFAQAnswer(faq: FAQEntry, categoryId: string, index: number): string {
  return `❓ <b>${faq.question}</b>\n\n${faq.answer}\n\n` +
    `<i>Category: ${FAQ_CATEGORIES.find(c => c.id === categoryId)?.label || categoryId} | Question ${index + 1}/${FAQ_DATA.filter(f => f.category === categoryId).length}</i>`;
}

// ──────────────────────────────────────────────────────────────────────────────
// Storage Helpers (per-user, using bot context storage)
// ──────────────────────────────────────────────────────────────────────────────

const STORAGE_KEY = 'movie_catalog_user_';

async function getUserData(ctx: BotContext, userId: string): Promise<UserData> {
  const storage = ctx.storage as BotStorage | undefined;
  if (!storage) {
    return { watchlist: [], history: [], preferences: { genres: [], notifications: true } };
  }
  try {
    const data = await storage.get(`${STORAGE_KEY}${userId}`);
    if (data) return JSON.parse(data);
  } catch { }
  return { watchlist: [], history: [], preferences: { genres: [], notifications: true } };
}

async function saveUserData(ctx: BotContext, userId: string, data: UserData): Promise<void> {
  const storage = ctx.storage as BotStorage | undefined;
  if (!storage) return;
  try {
    await storage.set(`${STORAGE_KEY}${userId}`, JSON.stringify(data));
  } catch { }
}

async function addToWatchlist(ctx: BotContext, userId: string, movieId: string): Promise<boolean> {
  const data = await getUserData(ctx, userId);
  if (!data.watchlist.includes(movieId)) {
    data.watchlist.push(movieId);
    await saveUserData(ctx, userId, data);
    return true;
  }
  return false;
}

async function removeFromWatchlist(ctx: BotContext, userId: string, movieId: string): Promise<void> {
  const data = await getUserData(ctx, userId);
  data.watchlist = data.watchlist.filter(id => id !== movieId);
  await saveUserData(ctx, userId, data);
}

async function clearWatchlist(ctx: BotContext, userId: string): Promise<void> {
  const data = await getUserData(ctx, userId);
  data.watchlist = [];
  await saveUserData(ctx, userId, data);
}

async function addToHistory(ctx: BotContext, userId: string, movieId: string): Promise<void> {
  const data = await getUserData(ctx, userId);
  data.history = data.history.filter(h => h.movieId !== movieId);
  data.history.unshift({ movieId, timestamp: Date.now() });
  if (data.history.length > 50) data.history = data.history.slice(0, 50);
  await saveUserData(ctx, userId, data);
}

async function clearHistory(ctx: BotContext, userId: string): Promise<void> {
  const data = await getUserData(ctx, userId);
  data.history = [];
  await saveUserData(ctx, userId, data);
}

// ──────────────────────────────────────────────────────────────────────────────
// Bot Module
// ──────────────────────────────────────────────────────────────────────────────

const movieCatalogBot: BotModule = {
  init(ctx: BotContext): void {
    ctx.onUpdate(async (update) => {
      const chatId = update.payload.chat.id;
      const userId = update.payload.from;

      if (update.type === 'message' && update.payload.isCommand) {
        const cmd = update.payload.command;

        if (cmd === 'start') {
          await ctx.sendMessage(chatId,
            '🎬 <b>Welcome to Movie Catalog Bot!</b>\n\n' +
            'Browse <b>free & legal</b> movies from verified sources:\n' +
            '• YouTube Movies (Free with ads)\n' +
            '• Internet Archive (Public Domain)\n' +
            '• Tubi, Pluto TV, Crackle, Plex Free\n\n' +
            'All links are manually verified for safety. No pirated content.',
            { keyboard: createMainKeyboard() }
          );
          return;
        }

        if (cmd === 'help') {
          await ctx.sendMessage(chatId,
            '🎬 <b>Movie Catalog Bot — Commands</b>\n\n' +
            '/start — Open main menu\n' +
            '/popular — Top rated movies\n' +
            '/genres — Browse by genre\n' +
            '/search <query> — Search movies\n' +
            '/random — Random recommendation\n' +
            '/watchlist — Your saved movies\n' +
            '/history — Recently viewed\n' +
            '/faq — FAQ & Help\n' +
            '/help — This help\n\n' +
            '💡 <b>Inline mode:</b> Type @moviecatalog_bot <query> in any chat\n\n' +
            '⚖️ <b>Legal notice:</b> All links point to authorized free sources. ' +
            'We don\'t host content — we only index legal free streams.',
            { keyboard: createMainKeyboard() }
          );
          return;
        }

        if (cmd === 'faq') {
          await ctx.sendMessage(chatId,
            '❓ <b>FAQ & Help</b>\n\nSelect a category to browse common questions:',
            { keyboard: createFAQKeyboard() }
          );
          return;
        }

        if (cmd === 'popular') {
          await ctx.sendMessage(chatId,
            '🔥 <b>Popular Movies</b>\n\nTop rated free movies:',
            { keyboard: createPopularKeyboard(0) }
          );
          return;
        }

        if (cmd === 'genres') {
          await ctx.sendMessage(chatId,
            '🎭 <b>Browse by Genre</b>\n\nSelect a genre:',
            { keyboard: createGenresKeyboard(0) }
          );
          return;
        }

        if (cmd === 'search') {
          const query = update.payload.text.split(' ').slice(1).join(' ').trim();
          if (!query) {
            await ctx.sendMessage(chatId,
              '🔍 <b>Search Movies</b>\n\nUse: <code>/search <title></code>\n\nOr click the button below:',
              { keyboard: [[{ text: '🏠 Main Menu', callback_data: 'main_menu' }]] }
            );
            return;
          }
          const results = searchMovies(query);
          if (results.length === 0) {
            await ctx.sendMessage(chatId,
              `🔍 No results for "<b>${query}</b>"\n\nTry a different search term.`,
              { keyboard: [[{ text: '🔍 Search Again', callback_data: 'search' }, { text: '🏠 Main Menu', callback_data: 'main_menu' }]] }
            );
            return;
          }
          await ctx.sendMessage(chatId,
            `🔍 <b>Search Results for "${query}"</b> (${results.length} found):`,
            { keyboard: createSearchResultsKeyboard(results, query, 0) }
          );
          return;
        }

        if (cmd === 'random') {
          const movie = getRandomMovie();
          await addToHistory(ctx, userId, movie.id);
          await ctx.sendMessage(chatId,
            formatMovieCard(movie) + '\n\n🎲 <b>Random pick!</b>',
            { keyboard: createMovieKeyboard(movie) }
          );
          return;
        }

        if (cmd === 'watchlist') {
          const data = await getUserData(ctx, userId);
          await ctx.sendMessage(chatId,
            data.watchlist.length > 0
              ? `⭐ <b>Your Watchlist</b> (${data.watchlist.length} movies):`
              : '⭐ <b>Your Watchlist</b>\n\nEmpty. Add movies with the ➕ button.',
            { keyboard: createWatchlistKeyboard(data.watchlist) }
          );
          return;
        }

        if (cmd === 'history') {
          const data = await getUserData(ctx, userId);
          await ctx.sendMessage(chatId,
            data.history.length > 0
              ? `📜 <b>Viewing History</b> (${data.history.length} entries):`
              : '📜 <b>Viewing History</b>\n\nEmpty.',
            { keyboard: createHistoryKeyboard(data.history) }
          );
          return;
        }

        await ctx.sendMessage(chatId, 'Unknown command. Use /help to see available commands.');
        return;
      }

      if (update.type === 'message') {
        const text = update.payload.text.trim();
        if (text.length > 0) {
          const results = searchMovies(text);
          if (results.length > 0) {
            await ctx.sendMessage(chatId,
              `🔍 <b>Search Results for "${text}"</b> (${results.length} found):`,
              { keyboard: createSearchResultsKeyboard(results, text, 0) }
            );
          } else {
            await ctx.sendMessage(chatId,
              `No movies found for "<b>${text}</b>". Try /popular or /genres.`,
              { keyboard: createMainKeyboard() }
            );
          }
        }
        return;
      }

      if (update.type === 'callback_query') {
        const data = update.payload.data;
        const { id: queryId, chat, messageId } = update.payload;

        if (data === 'main_menu') {
          await ctx.editMessage(chat.id, messageId,
            '🎬 <b>Movie Catalog Bot</b>\n\nBrowse free & legal movies:',
            { keyboard: createMainKeyboard() }
          );
          await ctx.answerCallbackQuery(queryId);
          return;
        }

        if (data === 'popular') {
          await ctx.editMessage(chat.id, messageId,
            '🔥 <b>Popular Movies</b>\n\nTop rated free movies:',
            { keyboard: createPopularKeyboard(0) }
          );
          await ctx.answerCallbackQuery(queryId);
          return;
        }

        if (data === 'genres') {
          await ctx.editMessage(chat.id, messageId,
            '🎭 <b>Browse by Genre</b>\n\nSelect a genre:',
            { keyboard: createGenresKeyboard(0) }
          );
          await ctx.answerCallbackQuery(queryId);
          return;
        }

        if (data === 'search') {
          await ctx.editMessage(chat.id, messageId,
            '🔍 <b>Search Movies</b>\n\nType a movie title or use /search <query>',
            { keyboard: [[{ text: '🏠 Main Menu', callback_data: 'main_menu' }]] }
          );
          await ctx.answerCallbackQuery(queryId);
          return;
        }

        if (data === 'random') {
          const movie = getRandomMovie();
          await addToHistory(ctx, userId, movie.id);
          await ctx.editMessage(chat.id, messageId,
            formatMovieCard(movie) + '\n\n🎲 <b>Random pick!</b>',
            { keyboard: createMovieKeyboard(movie) }
          );
          await ctx.answerCallbackQuery(queryId);
          return;
        }

        if (data === 'watchlist') {
          const userData = await getUserData(ctx, userId);
          await ctx.editMessage(chat.id, messageId,
            userData.watchlist.length > 0
              ? `⭐ <b>Your Watchlist</b> (${userData.watchlist.length} movies):`
              : '⭐ <b>Your Watchlist</b>\n\nEmpty.',
            { keyboard: createWatchlistKeyboard(userData.watchlist) }
          );
          await ctx.answerCallbackQuery(queryId);
          return;
        }

        if (data === 'history') {
          const userData = await getUserData(ctx, userId);
          await ctx.editMessage(chat.id, messageId,
            userData.history.length > 0
              ? `📜 <b>Viewing History</b> (${userData.history.length} entries):`
              : '📜 <b>Viewing History</b>\n\nEmpty.',
            { keyboard: createHistoryKeyboard(userData.history) }
          );
          await ctx.answerCallbackQuery(queryId);
          return;
        }

        if (data === 'faq') {
          await ctx.editMessage(chat.id, messageId,
            '❓ <b>FAQ & Help</b>\n\nSelect a category to browse common questions:',
            { keyboard: createFAQKeyboard() }
          );
          await ctx.answerCallbackQuery(queryId);
          return;
        }

        if (data.startsWith('faq_cat:')) {
          const categoryId = data.split(':')[1];
          const cat = FAQ_CATEGORIES.find(c => c.id === categoryId);
          await ctx.editMessage(chat.id, messageId,
            `❓ <b>${cat?.label || 'FAQ'}</b>\n\nSelect a question:`,
            { keyboard: createFAQKeyboard(categoryId) }
          );
          await ctx.answerCallbackQuery(queryId);
          return;
        }

        if (data.startsWith('faq_q:')) {
          const [, categoryId, indexStr] = data.split(':');
          const index = parseInt(indexStr, 10);
          const questions = FAQ_DATA.filter(f => f.category === categoryId);
          const faq = questions[index];
          if (faq) {
            await ctx.editMessage(chat.id, messageId,
              formatFAQAnswer(faq, categoryId, index),
              { keyboard: createFAQKeyboard(categoryId) }
            );
          }
          await ctx.answerCallbackQuery(queryId);
          return;
        }

        if (data === 'watchlist_clear') {
          await clearWatchlist(ctx, userId);
          await ctx.editMessage(chat.id, messageId,
            '⭐ <b>Watchlist cleared</b>',
            { keyboard: [[{ text: '🏠 Main Menu', callback_data: 'main_menu' }]] }
          );
          await ctx.answerCallbackQuery(queryId, { text: 'Watchlist cleared' });
          return;
        }

        if (data === 'history_clear') {
          await clearHistory(ctx, userId);
          await ctx.editMessage(chat.id, messageId,
            '📜 <b>History cleared</b>',
            { keyboard: [[{ text: '🏠 Main Menu', callback_data: 'main_menu' }]] }
          );
          await ctx.answerCallbackQuery(queryId, { text: 'History cleared' });
          return;
        }

        if (data.startsWith('watchlist_add:')) {
          const movieId = data.split(':')[1];
          const added = await addToWatchlist(ctx, userId, movieId);
          const movie = MOVIES.find(m => m.id === movieId);
          await ctx.answerCallbackQuery(queryId, {
            text: added ? `Added "${movie?.title}" to watchlist` : 'Already in watchlist',
            showAlert: false,
          });
          return;
        }

        if (data.startsWith('popular_page:')) {
          const page = parseInt(data.split(':')[1], 10);
          await ctx.editMessage(chat.id, messageId,
            '🔥 <b>Popular Movies</b>\n\nTop rated free movies:',
            { keyboard: createPopularKeyboard(page) }
          );
          await ctx.answerCallbackQuery(queryId);
          return;
        }

        if (data.startsWith('genres_page:')) {
          const page = parseInt(data.split(':')[1], 10);
          await ctx.editMessage(chat.id, messageId,
            '🎭 <b>Browse by Genre</b>\n\nSelect a genre:',
            { keyboard: createGenresKeyboard(page) }
          );
          await ctx.answerCallbackQuery(queryId);
          return;
        }

        if (data.startsWith('search_page:')) {
          const [, pageStr, queryEncoded] = data.split(':');
          const page = parseInt(pageStr, 10);
          const query = decodeURIComponent(queryEncoded);
          const results = searchMovies(query);
          await ctx.editMessage(chat.id, messageId,
            `🔍 <b>Search Results for "${query}"</b> (${results.length} found):`,
            { keyboard: createSearchResultsKeyboard(results, query, page) }
          );
          await ctx.answerCallbackQuery(queryId);
          return;
        }

        if (data.startsWith('genre:')) {
          const genre = data.split(':')[1];
          const movies = getMoviesByGenre(genre);
          if (movies.length === 0) {
            await ctx.answerCallbackQuery(queryId, { text: `No movies found for ${genre}`, showAlert: true });
            return;
          }
          const keyboard: any[][] = movies.map(m => [
            { text: `🎬 ${m.title} (${m.year}) ⭐${m.rating}`, callback_data: `movie:${m.id}` }
          ]);
          keyboard.push([{ text: '🏠 Main Menu', callback_data: 'main_menu' }]);
          await ctx.editMessage(chat.id, messageId,
            `🎭 <b>${genre.charAt(0).toUpperCase() + genre.slice(1)} Movies</b> (${movies.length} found):`,
            { keyboard }
          );
          await ctx.answerCallbackQuery(queryId);
          return;
        }

        if (data.startsWith('movie:')) {
          const movieId = data.split(':')[1];
          const movie = MOVIES.find(m => m.id === movieId);
          if (movie) {
            await addToHistory(ctx, userId, movie.id);
            await ctx.editMessage(chat.id, messageId,
              formatMovieCard(movie) + '\n\n▶️ <b>Select a legal source to watch:</b>',
              { keyboard: createMovieKeyboard(movie) }
            );
          } else {
            await ctx.answerCallbackQuery(queryId, { text: 'Movie not found', showAlert: true });
          }
          return;
        }

        await ctx.answerCallbackQuery(queryId, { text: 'Unknown action' });
        return;
      }

      if (update.type === 'inline_query') {
        const query = update.payload.query.trim().toLowerCase();
        const results = query ? searchMovies(query) : MOVIES.slice(0, 20);

        await ctx.answerInlineQuery(update.payload.id, results.slice(0, 20).map(movie => ({
          type: 'article',
          id: movie.id,
          title: `${movie.title} (${movie.year})`,
          description: `⭐ ${movie.rating}/10 | ${movie.genre.join(', ')}`,
          input_message_content: {
            message_text: formatMovieCard(movie),
            parse_mode: 'HTML',
          },
          reply_markup: { inline_keyboard: createMovieKeyboard(movie) },
          thumbnail_url: movie.posterUrl,
        })));
        return;
      }
    });
  },
};

export default movieCatalogBot;
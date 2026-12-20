import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Clock,
  Film,
  Heart,
  Play,
  Plus,
  Search,
  Send,
  Star,
  X,
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { triggerHaptic } from '../lib/ui/appearance';

export interface Movie {
  id: string;
  title: string;
  titleRu: string;
  year: number;
  genres: string[];
  genresRu: string[];
  rating: number;
  duration: string;
  description: string;
  descriptionRu: string;
  palette: [string, string, string];
  glyph: string;
}

export const MOVIES: Movie[] = [
  {
    id: 'aurora',
    title: 'Aurora Drift',
    titleRu: 'Дрейф Авроры',
    year: 2026,
    genres: ['Sci-Fi', 'Drama'],
    genresRu: ['Фантастика', 'Драма'],
    rating: 8.7,
    duration: '2h 14m',
    description: 'A lone navigator crosses a silent ocean of ice to bring a lost signal home.',
    descriptionRu: 'Одинокий штурман пересекает ледяной океан, чтобы вернуть домой потерянный сигнал.',
    palette: ['#3b1d5e', '#7c3aed', '#f472b6'],
    glyph: '✦',
  },
  {
    id: 'glass-city',
    title: 'Glass City',
    titleRu: 'Стеклянный город',
    year: 2025,
    genres: ['Thriller', 'Noir'],
    genresRu: ['Триллер', 'Нуар'],
    rating: 8.2,
    duration: '1h 58m',
    description: 'A night courier uncovers a conspiracy hidden inside reflections of the city.',
    descriptionRu: 'Ночной курьер раскрывает заговор, спрятанный в отражениях города.',
    palette: ['#0f172a', '#0e7490', '#67e8f9'],
    glyph: '◈',
  },
  {
    id: 'solstice',
    title: 'Solstice',
    titleRu: 'Солнцестояние',
    year: 2026,
    genres: ['Adventure', 'Drama'],
    genresRu: ['Приключения', 'Драма'],
    rating: 8.9,
    duration: '2h 02m',
    description: 'Two strangers chase the longest day across mountains and forgotten roads.',
    descriptionRu: 'Двое незнакомцев гонятся за самым долгим днём через горы и забытые дороги.',
    palette: ['#7c2d12', '#ea580c', '#fde68a'],
    glyph: '☀',
  },
  {
    id: 'echoes',
    title: 'Echoes of Mars',
    titleRu: 'Эхо Марса',
    year: 2024,
    genres: ['Sci-Fi', 'Mystery'],
    genresRu: ['Фантастика', 'Мистика'],
    rating: 7.9,
    duration: '2h 21m',
    description: 'A rescue crew hears their own voices calling from a red canyon.',
    descriptionRu: 'Спасатели слышат собственные голоса из красного каньона.',
    palette: ['#450a0a', '#b91c1c', '#fca5a5'],
    glyph: '●',
  },
  {
    id: 'paper-moons',
    title: 'Paper Moons',
    titleRu: 'Бумажные луны',
    year: 2025,
    genres: ['Romance', 'Drama'],
    genresRu: ['Романтика', 'Драма'],
    rating: 8.1,
    duration: '1h 44m',
    description: 'A lantern maker and a pianist meet only on the last night of each month.',
    descriptionRu: 'Мастер фонарей и пианистка встречаются лишь в последнюю ночь месяца.',
    palette: ['#1e1b4b', '#4338ca', '#c4b5fd'],
    glyph: '☾',
  },
  {
    id: 'deep-signal',
    title: 'Deep Signal',
    titleRu: 'Глубокий сигнал',
    year: 2026,
    genres: ['Thriller', 'Sci-Fi'],
    genresRu: ['Триллер', 'Фантастика'],
    rating: 8.5,
    duration: '2h 08m',
    description: 'A submarine crew receives a transmission from a station that vanished decades ago.',
    descriptionRu: 'Экипаж подлодки получает сигнал со станции, исчезнувшей десятилетия назад.',
    palette: ['#052e16', '#047857', '#6ee7b7'],
    glyph: '≋',
  },
  {
    id: 'midnight-garden',
    title: 'Midnight Garden',
    titleRu: 'Полуночный сад',
    year: 2024,
    genres: ['Fantasy', 'Drama'],
    genresRu: ['Фэнтези', 'Драма'],
    rating: 8.3,
    duration: '1h 52m',
    description: 'Every midnight a forgotten garden opens for those who still remember it.',
    descriptionRu: 'Каждую полночь забытый сад открывается для тех, кто его помнит.',
    palette: ['#14532d', '#16a34a', '#fef08a'],
    glyph: '❋',
  },
  {
    id: 'north-line',
    title: 'North Line',
    titleRu: 'Северная линия',
    year: 2025,
    genres: ['Adventure', 'Mystery'],
    genresRu: ['Приключения', 'Мистика'],
    rating: 8.0,
    duration: '2h 16m',
    description: 'The last train to the north carries one passenger who should not exist.',
    descriptionRu: 'Последний северный поезд везёт пассажира, которого не должно существовать.',
    palette: ['#0c4a6e', '#0284c7', '#bae6fd'],
    glyph: '▲',
  },
  {
    id: 'velvet-noise',
    title: 'Velvet Noise',
    titleRu: 'Бархатный шум',
    year: 2026,
    genres: ['Thriller', 'Mystery'],
    genresRu: ['Триллер', 'Мистика'],
    rating: 8.4,
    duration: '1h 49m',
    description: 'A sound engineer restores a lost record and hears tomorrow inside the static.',
    descriptionRu: 'Звукорежиссёр восстанавливает утраченную запись и слышит в шуме завтрашний день.',
    palette: ['#3b0764', '#a21caf', '#f0abfc'],
    glyph: '◉',
  },
  {
    id: 'wandering-star',
    title: 'Wandering Star',
    titleRu: 'Блуждающая звезда',
    year: 2025,
    genres: ['Sci-Fi', 'Adventure'],
    genresRu: ['Фантастика', 'Приключения'],
    rating: 8.6,
    duration: '2h 27m',
    description: 'A young pilot follows a star that refuses to stay in the sky.',
    descriptionRu: 'Юная пилотесса летит за звездой, которая не желает оставаться на небе.',
    palette: ['#1e3a8a', '#2563eb', '#fde047'],
    glyph: '★',
  },
];

const FAVORITES_KEY = 'nova.movies.favorites.v1';
const HISTORY_KEY = 'nova.movies.history.v1';
const PROGRESS_KEY = 'nova.movies.progress.v1';

function loadStoredSet(key: string): Set<string> {
  try {
    const raw = localStorage.getItem(key);
    const parsed = raw ? JSON.parse(raw) : [];
    return new Set(Array.isArray(parsed) ? parsed.filter((item): item is string => typeof item === 'string') : []);
  } catch {
    return new Set();
  }
}

function loadProgress(): Record<string, number> {
  try {
    const raw = localStorage.getItem(PROGRESS_KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function saveStored(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* storage unavailable */
  }
}

function movieCardText(movie: Movie, ru: boolean): string {
  const title = ru ? movie.titleRu : movie.title;
  const genre = (ru ? movie.genresRu : movie.genres).join(' · ');
  return `🎬 ${title} (${movie.year}) · ${genre} · ${movie.rating.toFixed(1)}\n${ru ? movie.descriptionRu : movie.description}`;
}

export interface MoviesScreenProps {
  onBack?: () => void;
  onSendToChat?: (text: string, movie: Movie) => void;
}

export const MoviesScreen: React.FC<MoviesScreenProps> = ({ onBack, onSendToChat }) => {
  const { t, language } = useLanguage();
  const ru = language === 'ru';
  const [query, setQuery] = useState('');
  const [activeGenre, setActiveGenre] = useState('all');
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [favorites, setFavorites] = useState<Set<string>>(() => loadStoredSet(FAVORITES_KEY));
  const [history, setHistory] = useState<string[]>(() => Array.from(loadStoredSet(HISTORY_KEY)));
  const [progress, setProgress] = useState<Record<string, number>>(loadProgress);
  const [selectedMovie, setSelectedMovie] = useState<Movie | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimer = useRef<number | null>(null);

  useEffect(() => () => {
    if (toastTimer.current !== null) window.clearTimeout(toastTimer.current);
  }, []);

  const showToast = (message: string) => {
    setToast(message);
    if (toastTimer.current !== null) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 2200);
  };

  const genres = useMemo(() => {
    const all = new Map<string, string>();
    MOVIES.forEach((movie) => {
      movie.genres.forEach((genre, index) => {
        if (!all.has(genre)) all.set(genre, movie.genresRu[index] ?? genre);
      });
    });
    return Array.from(all.entries());
  }, []);

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return MOVIES.filter((movie) => {
      if (favoritesOnly && !favorites.has(movie.id)) return false;
      if (activeGenre !== 'all' && !movie.genres.includes(activeGenre)) return false;
      if (!needle) return true;
      return [
        movie.title,
        movie.titleRu,
        movie.description,
        movie.descriptionRu,
        ...movie.genres,
        ...movie.genresRu,
        String(movie.year),
      ].some((value) => value.toLowerCase().includes(needle));
    });
  }, [query, activeGenre, favoritesOnly, favorites]);

  const heroMovie = filtered[0] ?? MOVIES[0];
  const visibleRows = filtered.slice(1);
  const continueIds = Object.keys(progress).filter((id) => (progress[id] ?? 0) > 0);
  const continueMovies = continueIds
    .map((id) => MOVIES.find((movie) => movie.id === id))
    .filter((movie): movie is Movie => Boolean(movie));

  const persistProgress = (next: Record<string, number>) => {
    setProgress(next);
    saveStored(PROGRESS_KEY, next);
  };

  const openMovie = (movie: Movie) => {
    triggerHaptic('light');
    setSelectedMovie(movie);
    const nextHistory = [movie.id, ...history.filter((id) => id !== movie.id)].slice(0, 12);
    setHistory(nextHistory);
    saveStored(HISTORY_KEY, nextHistory);
  };

  const toggleFavorite = (movie: Movie) => {
    triggerHaptic('light');
    setFavorites((prev) => {
      const next = new Set(prev);
      if (next.has(movie.id)) next.delete(movie.id);
      else next.add(movie.id);
      saveStored(FAVORITES_KEY, Array.from(next));
      return next;
    });
  };

  const toggleProgress = (movie: Movie) => {
    triggerHaptic('light');
    const next = { ...progress };
    if (next[movie.id]) {
      delete next[movie.id];
      showToast(ru ? 'Удалено из «Продолжить просмотр»' : 'Removed from Continue watching');
    } else {
      next[movie.id] = 18;
      showToast(ru ? 'Добавлено в «Продолжить просмотр»' : 'Added to Continue watching');
    }
    persistProgress(next);
  };

  const sendToChat = async (movie: Movie) => {
    const text = movieCardText(movie, ru);
    triggerHaptic('success');
    try {
      if (onSendToChat) {
        onSendToChat(text, movie);
      } else if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
      }
      showToast(ru ? 'Карточка фильма скопирована для отправки в чат' : 'Movie card copied to send to chat');
    } catch {
      triggerHaptic('error');
      showToast(ru ? 'Не удалось подготовить карточку' : 'Could not prepare the movie card');
    }
  };

  return (
    <main
      data-testid="movies-screen"
      className="flex h-full min-h-0 w-full flex-col overflow-hidden bg-[var(--nova-canvas)] text-[var(--nova-text-primary)]"
      style={{
        backgroundImage: 'radial-gradient(120% 50% at 50% 0%, color-mix(in srgb, var(--nova-accent-color) 12%, transparent), transparent 70%)',
      }}
    >
      <header className="shrink-0 px-4 pt-[max(0.75rem,var(--nova-safe-top))] pb-3 sm:px-6">
        <div className="flex items-center gap-2">
          {onBack && (
            <button
              type="button"
              onClick={onBack}
              aria-label={t('common.back')}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border border-[var(--nova-border-subtle)] bg-[var(--nova-surface)] text-[var(--nova-text-secondary)] transition active:scale-95"
            >
              <ArrowLeft className="h-5 w-5" />
            </button>
          )}
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.22em] text-[var(--nova-accent-color)]">
              <Film className="h-3 w-3" />
              <span>NOVA Cinema</span>
            </div>
            <h1 className="truncate font-serif text-2xl font-bold tracking-tight">
              {ru ? 'Кино' : 'Movies'}
            </h1>
          </div>
          <button
            type="button"
            onClick={() => {
              setFavoritesOnly((prev) => !prev);
              triggerHaptic('selection');
            }}
            aria-pressed={favoritesOnly}
            aria-label={ru ? 'Избранное' : 'Favorites'}
            data-testid="movies-favorites-toggle"
            className={`flex h-10 items-center gap-1.5 rounded-2xl border px-3 text-xs font-semibold transition active:scale-95 ${
              favoritesOnly
                ? 'border-[var(--nova-accent-color)] bg-[var(--nova-accent-color)]/15 text-[var(--nova-accent-color)]'
                : 'border-[var(--nova-border-subtle)] bg-[var(--nova-surface)] text-[var(--nova-text-secondary)]'
            }`}
          >
            <Heart className={`h-4 w-4 ${favoritesOnly ? 'fill-current' : ''}`} />
            <span className="hidden sm:inline">{ru ? 'Избранное' : 'Favorites'}</span>
          </button>
        </div>

        <label className="mt-3 flex h-11 items-center gap-2 rounded-2xl border border-[var(--nova-border-subtle)] bg-[var(--nova-surface)] px-3 focus-within:border-[var(--nova-accent-color)]/60">
          <Search className="h-4 w-4 shrink-0 text-[var(--nova-text-muted)]" />
          <input
            data-testid="movies-search"
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={ru ? 'Фильмы, жанры, годы…' : 'Movies, genres, years…'}
            aria-label={ru ? 'Поиск по каталогу' : 'Search catalog'}
            className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-[var(--nova-text-muted)]"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label={ru ? 'Очистить поиск' : 'Clear search'}
              className="text-[var(--nova-text-muted)]"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </label>

        <div className="mt-2.5 flex gap-1.5 overflow-x-auto pb-0.5 [scrollbar-width:none]">
          <button
            type="button"
            onClick={() => setActiveGenre('all')}
            className={`shrink-0 rounded-full px-3 py-1.5 text-[11px] font-semibold transition ${
              activeGenre === 'all'
                ? 'bg-[var(--nova-accent-color)] text-[var(--nova-on-accent)]'
                : 'bg-[var(--nova-overlay-weak)] text-[var(--nova-text-secondary)]'
            }`}
          >
            {ru ? 'Все' : 'All'}
          </button>
          {genres.map(([genre, genreRu]) => (
            <button
              key={genre}
              type="button"
              data-testid={`movies-genre-${genre}`}
              onClick={() => {
                setActiveGenre(genre);
                triggerHaptic('selection');
              }}
              className={`shrink-0 rounded-full px-3 py-1.5 text-[11px] font-semibold transition ${
                activeGenre === genre
                  ? 'bg-[var(--nova-accent-color)] text-[var(--nova-on-accent)]'
                  : 'bg-[var(--nova-overlay-weak)] text-[var(--nova-text-secondary)]'
              }`}
            >
              {ru ? genreRu : genre}
            </button>
          ))}
        </div>
      </header>

      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-24 sm:px-6">
        {continueMovies.length > 0 && (
          <section className="mb-4" aria-label={ru ? 'Продолжить просмотр' : 'Continue watching'}>
            <h2 className="mb-2 text-xs font-bold uppercase tracking-[0.16em] text-[var(--nova-text-muted)]">
              {ru ? 'Продолжить просмотр' : 'Continue watching'}
            </h2>
            <div className="flex gap-3 overflow-x-auto pb-1 [scrollbar-width:none]">
              {continueMovies.map((movie) => (
                <button
                  key={movie.id}
                  type="button"
                  onClick={() => openMovie(movie)}
                  className="relative w-44 shrink-0 overflow-hidden rounded-2xl border border-[var(--nova-border-subtle)] text-left"
                  style={{ background: `linear-gradient(135deg, ${movie.palette[0]}, ${movie.palette[1]})` }}
                >
                  <div className="flex h-24 items-end p-3">
                    <span className="font-serif text-sm font-bold text-white drop-shadow">{ru ? movie.titleRu : movie.title}</span>
                  </div>
                  <div className="h-1 w-full bg-black/35">
                    <div
                      className="h-full rounded-r-full bg-white/90"
                      style={{ width: `${Math.min(100, Math.max(4, progress[movie.id] ?? 0))}%` }}
                    />
                  </div>
                  <div className="absolute right-2 top-2 flex h-7 w-7 items-center justify-center rounded-full bg-black/45 text-white">
                    <Play className="ml-0.5 h-3 w-3 fill-current" />
                  </div>
                </button>
              ))}
            </div>
          </section>
        )}

        {filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-[var(--nova-border-color)] px-6 py-14 text-center">
            <Film className="mb-3 h-8 w-8 text-[var(--nova-text-muted)]" />
            <p className="text-sm font-semibold">{ru ? 'Ничего не найдено' : 'Nothing found'}</p>
            <p className="mt-1 text-xs text-[var(--nova-text-muted)]">
              {ru ? 'Попробуйте изменить запрос или выбрать другой жанр.' : 'Try another query or genre.'}
            </p>
          </div>
        ) : (
          <>
            <article
              data-testid={`movie-hero-${heroMovie.id}`}
              className="relative mb-5 overflow-hidden rounded-[28px] border border-[var(--nova-border-subtle)] shadow-[var(--shadow-2)]"
              style={{
                background: `linear-gradient(135deg, ${heroMovie.palette[0]} 0%, ${heroMovie.palette[1]} 58%, ${heroMovie.palette[2]} 130%)`,
              }}
            >
              <div className="absolute inset-0 opacity-30" style={{ backgroundImage: 'radial-gradient(circle at 78% 28%, rgba(255,255,255,.65), transparent 42%)' }} />
              <div className="relative flex min-h-[220px] flex-col justify-between p-5 sm:min-h-[260px] sm:p-6">
                <div className="flex items-start justify-between">
                  <span className="rounded-full border border-white/25 bg-black/25 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.18em] text-white/90 backdrop-blur">
                    {ru ? 'Главное сейчас' : 'Featured now'}
                  </span>
                  <span className="font-serif text-4xl leading-none text-white/45 sm:text-5xl">{heroMovie.glyph}</span>
                </div>
                <div>
                  <h2 className="max-w-lg font-serif text-3xl font-bold leading-tight text-white sm:text-4xl">
                    {ru ? heroMovie.titleRu : heroMovie.title}
                  </h2>
                  <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] font-medium text-white/85">
                    <span>{heroMovie.year}</span>
                    <span>·</span>
                    <span>{(ru ? heroMovie.genresRu : heroMovie.genres).join(', ')}</span>
                    <span>·</span>
                    <span>{heroMovie.duration}</span>
                    <span className="ml-1 inline-flex items-center gap-1 rounded-full bg-black/25 px-2 py-0.5">
                      <Star className="h-3 w-3 fill-current text-amber-300" />
                      {heroMovie.rating.toFixed(1)}
                    </span>
                  </div>
                  <p className="mt-2 max-w-xl text-xs leading-relaxed text-white/80">
                    {ru ? heroMovie.descriptionRu : heroMovie.description}
                  </p>
                  <div className="mt-4 flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      data-testid={`movie-open-${heroMovie.id}`}
                      onClick={() => openMovie(heroMovie)}
                      className="inline-flex h-10 items-center gap-1.5 rounded-2xl bg-white px-4 text-xs font-bold text-slate-950 transition active:scale-95"
                    >
                      {ru ? 'Подробнее' : 'Details'}
                    </button>
                    <button
                      type="button"
                      aria-label={ru ? 'В избранное' : 'Add to favorites'}
                      data-testid={`movie-favorite-${heroMovie.id}`}
                      onClick={() => toggleFavorite(heroMovie)}
                      className="flex h-10 w-10 items-center justify-center rounded-2xl border border-white/30 bg-black/25 text-white backdrop-blur transition active:scale-95"
                    >
                      <Heart className={`h-4 w-4 ${favorites.has(heroMovie.id) ? 'fill-current text-rose-400' : ''}`} />
                    </button>
                    <button
                      type="button"
                      aria-label={ru ? 'Отправить в чат' : 'Send to chat'}
                      data-testid={`movie-send-${heroMovie.id}`}
                      onClick={() => void sendToChat(heroMovie)}
                      className="flex h-10 w-10 items-center justify-center rounded-2xl border border-white/30 bg-black/25 text-white backdrop-blur transition active:scale-95"
                    >
                      <Send className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            </article>

            <section aria-label={ru ? 'Новинки' : 'New releases'}>
              <div className="mb-2 flex items-center justify-between">
                <h2 className="text-xs font-bold uppercase tracking-[0.16em] text-[var(--nova-text-muted)]">
                  {favoritesOnly ? (ru ? 'Избранное' : 'Favorites') : activeGenre !== 'all' ? (ru ? genres.find(([g]) => g === activeGenre)?.[1] ?? activeGenre : activeGenre) : (ru ? 'Каталог' : 'Catalog')}
                </h2>
                <span className="text-[11px] text-[var(--nova-text-muted)]">
                  {filtered.length} {ru ? 'фильмов' : 'movies'}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
                {(visibleRows.length > 0 ? visibleRows : filtered.length === 1 ? [] : filtered.slice(1)).map((movie) => (
                  <article
                    key={movie.id}
                    data-testid={`movie-card-${movie.id}`}
                    className="group overflow-hidden rounded-2xl border border-[var(--nova-border-subtle)] bg-[var(--nova-surface)] transition hover:-translate-y-0.5 hover:border-[var(--nova-accent-color)]/40"
                  >
                    <button
                      type="button"
                      onClick={() => openMovie(movie)}
                      className="relative block w-full text-left"
                      style={{ background: `linear-gradient(150deg, ${movie.palette[0]}, ${movie.palette[1]})` }}
                      aria-label={ru ? movie.titleRu : movie.title}
                    >
                      <div className="flex aspect-[2/3] flex-col justify-between p-3">
                        <span className="self-end font-serif text-3xl leading-none text-white/35">{movie.glyph}</span>
                        <span className="font-serif text-base font-bold leading-tight text-white drop-shadow">
                          {ru ? movie.titleRu : movie.title}
                        </span>
                      </div>
                    </button>
                    <div className="p-2.5">
                      <div className="flex items-center justify-between gap-1">
                        <span className="truncate text-[11px] font-semibold">{movie.year}</span>
                        <span className="inline-flex shrink-0 items-center gap-0.5 text-[10px] font-semibold text-amber-400">
                          <Star className="h-2.5 w-2.5 fill-current" />
                          {movie.rating.toFixed(1)}
                        </span>
                      </div>
                      <div className="mt-1 flex items-center justify-between gap-1">
                        <span className="truncate text-[10px] text-[var(--nova-text-muted)]">
                          {(ru ? movie.genresRu : movie.genres).join(' · ')}
                        </span>
                        <button
                          type="button"
                          onClick={() => toggleFavorite(movie)}
                          aria-label={ru ? 'В избранное' : 'Add to favorites'}
                          data-testid={`movie-favorite-${movie.id}`}
                          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[var(--nova-text-muted)] transition hover:bg-[var(--nova-overlay-weak)]"
                        >
                          <Heart className={`h-3.5 w-3.5 ${favorites.has(movie.id) ? 'fill-current text-rose-400' : ''}`} />
                        </button>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
              {filtered.length > 0 && visibleRows.length === 0 && (
                <div className="mt-3 flex flex-wrap gap-2">
                  {filtered.map((movie) => (
                    <button
                      key={movie.id}
                      type="button"
                      onClick={() => openMovie(movie)}
                      className="inline-flex items-center gap-2 rounded-full border border-[var(--nova-border-subtle)] bg-[var(--nova-surface)] px-3 py-1.5 text-[11px] font-semibold"
                    >
                      <span>{ru ? movie.titleRu : movie.title}</span>
                      <span className="text-[var(--nova-text-muted)]">{movie.year}</span>
                    </button>
                  ))}
                </div>
              )}
            </section>

            {history.length > 0 && (
              <section className="mt-6" aria-label={ru ? 'История просмотра' : 'Viewing history'}>
                <h2 className="mb-2 text-xs font-bold uppercase tracking-[0.16em] text-[var(--nova-text-muted)]">
                  {ru ? 'Вы недавно смотрели' : 'Recently viewed'}
                </h2>
                <div className="flex flex-wrap gap-2">
                  {history.slice(0, 6).map((id) => {
                    const movie = MOVIES.find((item) => item.id === id);
                    if (!movie) return null;
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => openMovie(movie)}
                        className="inline-flex items-center gap-2 rounded-xl border border-[var(--nova-border-subtle)] bg-[var(--nova-surface)] px-2.5 py-2 text-[11px] font-medium"
                      >
                        <Clock className="h-3 w-3 text-[var(--nova-text-muted)]" />
                        {ru ? movie.titleRu : movie.title}
                      </button>
                    );
                  })}
                </div>
              </section>
            )}
          </>
        )}
      </div>

      {selectedMovie && (
        <div
          className="fixed inset-0 z-[90] flex items-end justify-center bg-black/70 p-0 backdrop-blur-sm sm:items-center sm:p-4"
          onClick={() => setSelectedMovie(null)}
          role="presentation"
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="movie-detail-title"
            data-testid="movie-detail"
            onClick={(event) => event.stopPropagation()}
            className="flex max-h-[90dvh] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl border border-[var(--nova-border-subtle)] bg-[var(--nova-surface)] shadow-[var(--shadow-2)] sm:rounded-3xl"
          >
            <div
              className="relative flex min-h-[190px] flex-col justify-between p-5"
              style={{ background: `linear-gradient(135deg, ${selectedMovie.palette[0]}, ${selectedMovie.palette[1]})` }}
            >
              <div className="flex items-start justify-between">
                <span className="font-serif text-5xl leading-none text-white/40">{selectedMovie.glyph}</span>
                <button
                  type="button"
                  onClick={() => setSelectedMovie(null)}
                  aria-label={t('common.close')}
                  className="flex h-9 w-9 items-center justify-center rounded-full bg-black/30 text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div>
                <h2 id="movie-detail-title" className="font-serif text-2xl font-bold text-white">
                  {ru ? selectedMovie.titleRu : selectedMovie.title}
                </h2>
                <div className="mt-1 flex flex-wrap items-center gap-x-2 text-[11px] font-medium text-white/85">
                  <span>{selectedMovie.year}</span>
                  <span>·</span>
                  <span>{(ru ? selectedMovie.genresRu : selectedMovie.genres).join(' · ')}</span>
                  <span>·</span>
                  <span>{selectedMovie.duration}</span>
                  <span className="inline-flex items-center gap-1">
                    <Star className="h-3 w-3 fill-current text-amber-300" />
                    {selectedMovie.rating.toFixed(1)}
                  </span>
                </div>
              </div>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto p-5">
              <p className="text-sm leading-relaxed text-[var(--nova-text-secondary)]">
                {ru ? selectedMovie.descriptionRu : selectedMovie.description}
              </p>
              <div className="mt-4 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  data-testid="movie-detail-favorite"
                  onClick={() => toggleFavorite(selectedMovie)}
                  className="inline-flex h-11 items-center justify-center gap-1.5 rounded-2xl border border-[var(--nova-border-subtle)] bg-[var(--nova-overlay-weak)] text-xs font-semibold"
                >
                  <Heart className={`h-4 w-4 ${favorites.has(selectedMovie.id) ? 'fill-current text-rose-400' : ''}`} />
                  {favorites.has(selectedMovie.id)
                    ? (ru ? 'В избранном' : 'In favorites')
                    : (ru ? 'В избранное' : 'Favorite')}
                </button>
                <button
                  type="button"
                  data-testid="movie-detail-continue"
                  onClick={() => toggleProgress(selectedMovie)}
                  className={`inline-flex h-11 items-center justify-center gap-1.5 rounded-2xl border text-xs font-semibold ${
                    progress[selectedMovie.id]
                      ? 'border-[var(--nova-accent-color)]/50 bg-[var(--nova-accent-color)]/12 text-[var(--nova-accent-color)]'
                      : 'border-[var(--nova-border-subtle)] bg-[var(--nova-overlay-weak)]'
                  }`}
                >
                  {progress[selectedMovie.id] ? <Check className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
                  {progress[selectedMovie.id]
                    ? (ru ? 'Продолжить позже' : 'Continue later')
                    : (ru ? 'Начать просмотр' : 'Start watching')}
                </button>
                <button
                  type="button"
                  data-testid="movie-detail-send"
                  onClick={() => void sendToChat(selectedMovie)}
                  className="col-span-2 inline-flex h-11 items-center justify-center gap-1.5 rounded-2xl bg-[var(--nova-accent-color)] text-xs font-bold text-[var(--nova-on-accent)]"
                >
                  <Send className="h-4 w-4" />
                  {ru ? 'Отправить карточку в переписку' : 'Send card to chat'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div
          role="status"
          className="pointer-events-none fixed bottom-24 left-1/2 z-[100] -translate-x-1/2 rounded-2xl border border-[var(--nova-border-subtle)] bg-[var(--nova-surface)] px-4 py-2 text-xs font-medium shadow-[var(--shadow-2)]"
        >
          {toast}
        </div>
      )}
    </main>
  );
};

export default MoviesScreen;

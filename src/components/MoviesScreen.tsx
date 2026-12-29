import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Check,
  ChevronDown,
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
import { useAccount } from '../hooks/useAccount';
import { triggerHaptic } from '../lib/ui/appearance';
import {
  movieCatalogApi,
  type MovieCatalogApi,
  type TmdbGenre,
  type TmdbMovie,
  type TmdbMovieDetails,
  type TmdbWatchProviders,
} from '../lib/bots/movieCatalogApi';
import { movieCatalogCopyFor, type MovieCatalogCopy } from '../features/movies/movieCatalogCopy';
import { useFocusTrap } from '../lib/ui/useFocusTrap';
import {
  isMovieRegionCode,
  MOVIE_REGION_CODES,
  movieRegionFlag,
  movieRegionName,
} from '../features/movies/movieRegions';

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
  tmdbId?: number;
  localizedLanguage?: string;
  posterUrl?: string;
  tmdbUrl?: string;
  watchProvidersUrl?: string;
  watchProviders?: TmdbWatchProviders | null;
  director?: string;
  actors?: string[];
  trailerUrl?: string;
}

function movieWithCatalogLanguage(saved: Movie, catalogMovie: Movie, language: string): Movie {
  const localizedFields = language === 'ru'
    ? {
      titleRu: catalogMovie.titleRu,
      descriptionRu: catalogMovie.descriptionRu,
      genresRu: catalogMovie.genresRu,
    }
    : {
      title: catalogMovie.title,
      description: catalogMovie.description,
      genres: catalogMovie.genres,
    };
  return {
    ...saved,
    ...localizedFields,
    localizedLanguage: language,
    posterUrl: catalogMovie.posterUrl ?? saved.posterUrl,
    tmdbUrl: catalogMovie.tmdbUrl ?? saved.tmdbUrl,
  };
}

function movieWithLocalizedDetails(movie: Movie, details: TmdbMovieDetails, language: string): Movie {
  const detailGenres = details.genres?.map((genre) => genre.name).filter(Boolean);
  const director = details.credits?.crew?.find((member) => member.job === 'Director')?.name;
  const actors = details.credits?.cast?.slice(0, 8).map((member) => member.name).filter(Boolean);
  const trailer = details.videos?.results?.find((video) =>
    video.site === 'YouTube' && video.type === 'Trailer' && /^[A-Za-z0-9_-]{6,}$/.test(video.key),
  );
  const runtime = Number(details.runtime || 0);
  const duration = runtime > 0
    ? `${Math.floor(runtime / 60)}h ${String(runtime % 60).padStart(2, '0')}m`
    : movie.duration;

  // Keep the Russian fallback separate from the primary (English/selected non-Russian) fields.
  const localizedFields = language === 'ru'
    ? {
      titleRu: details.title || movie.titleRu,
      descriptionRu: details.overview || movie.descriptionRu,
      genresRu: detailGenres?.length ? detailGenres : movie.genresRu,
    }
    : {
      title: details.title || movie.title,
      description: details.overview || movie.description,
      genres: detailGenres?.length ? detailGenres : movie.genres,
    };

  return {
    ...movie,
    ...localizedFields,
    localizedLanguage: language,
    duration,
    director,
    actors,
    trailerUrl: trailer ? `https://www.youtube.com/watch?v=${trailer.key}` : undefined,
  };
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
    palette: ['#262626', '#4a3a22', '#b9791f'],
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
const SAVED_MOVIES_KEY = 'nova.movies.saved.v1';

function readScopedOrLegacy(key: string, legacyKey?: string): string | null {
  try {
    const scoped = localStorage.getItem(key);
    if (scoped !== null) return scoped;
    if (!legacyKey) return null;
    const legacy = localStorage.getItem(legacyKey);
    if (legacy !== null) {
      localStorage.setItem(key, legacy);
      localStorage.removeItem(legacyKey);
    }
    return legacy;
  } catch {
    return null;
  }
}

function loadStoredSet(key: string, legacyKey?: string): Set<string> {
  try {
    const raw = readScopedOrLegacy(key, legacyKey);
    const parsed = raw ? JSON.parse(raw) : [];
    return new Set(Array.isArray(parsed) ? parsed.filter((item): item is string => typeof item === 'string') : []);
  } catch {
    return new Set();
  }
}

function loadProgress(key: string, legacyKey?: string): Record<string, number> {
  try {
    const raw = readScopedOrLegacy(key, legacyKey);
    const parsed = raw ? JSON.parse(raw) : {};
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
  } catch {
    return {};
  }
}

function loadStoredMovies(key: string): Record<string, Movie> {
  try {
    const raw = localStorage.getItem(key);
    const parsed = raw ? JSON.parse(raw) : {};
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};

    const movies: Record<string, Movie> = {};
    for (const [id, value] of Object.entries(parsed)) {
      if (!value || typeof value !== 'object') continue;
      const movie = value as Partial<Movie>;
      if (
        movie.id !== id ||
        typeof movie.title !== 'string' ||
        typeof movie.titleRu !== 'string' ||
        !Number.isFinite(movie.year) ||
        !Array.isArray(movie.genres) ||
        !movie.genres.every((genre) => typeof genre === 'string') ||
        !Array.isArray(movie.genresRu) ||
        !movie.genresRu.every((genre) => typeof genre === 'string') ||
        !Number.isFinite(movie.rating) ||
        typeof movie.duration !== 'string' ||
        typeof movie.description !== 'string' ||
        typeof movie.descriptionRu !== 'string' ||
        !Array.isArray(movie.palette) ||
        movie.palette.length !== 3 ||
        !movie.palette.every((color) => typeof color === 'string') ||
        typeof movie.glyph !== 'string'
      ) continue;
      movies[id] = movie as Movie;
    }
    return movies;
  } catch {
    return {};
  }
}

function movieAccountStorageKey(accountId: string, key: string): string {
  return `${key}:${encodeURIComponent(accountId)}`;
}

function saveStored(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* storage unavailable */
  }
}

function movieDurationLabel(duration: string, copy: MovieCatalogCopy): string {
  const match = duration.match(/^(\d+)h\s*(\d+)m$/i);
  if (!match) return duration;
  return `${match[1]}${copy.hourShort} ${match[2]}${copy.minuteShort}`;
}

const MOVIE_PALETTES: Array<[string, string, string]> = [
  ['#262626', '#4a3a22', '#b9791f'],
  ['#450a0a', '#7f1d1d', '#b45309'],
  ['#292524', '#57534e', '#a8a29e'],
  ['#3f1d2e', '#722f49', '#c08497'],
  ['#1c1917', '#78350f', '#d97706'],
];

const TMDB_LANGUAGE_BY_APP_LANGUAGE: Record<string, string> = {
  en: 'en-US', ru: 'ru-RU', uk: 'uk-UA', de: 'de-DE', es: 'es-ES',
  tr: 'tr-TR', id: 'id-ID', vi: 'vi-VN', ar: 'ar-SA', th: 'th-TH',
  fr: 'fr-FR', pt: 'pt-BR', it: 'it-IT', pl: 'pl-PL', nl: 'nl-NL',
  sv: 'sv-SE', zh: 'zh-CN', ja: 'ja-JP', ko: 'ko-KR', hi: 'hi-IN',
};

function tmdbLanguage(language: string): string {
  return TMDB_LANGUAGE_BY_APP_LANGUAGE[language] || 'en-US';
}

function movieFromTmdb(record: TmdbMovie, genres: TmdbGenre[], language: string): Movie {
  const title = String(record.title || record.original_title || 'Untitled');
  const year = Number(String(record.release_date || '').slice(0, 4)) || 0;
  const genreNames = (record.genre_ids || [])
    .map((id) => genres.find((genre) => genre.id === id)?.name)
    .filter((name): name is string => Boolean(name));
  const palette = MOVIE_PALETTES[Math.abs(record.id) % MOVIE_PALETTES.length];
  const posterPath = typeof record.poster_path === 'string' && /^\/[a-zA-Z0-9._-]+$/.test(record.poster_path)
    ? record.poster_path
    : null;
  const overview = String(record.overview || '');
  return {
    id: `tmdb-${record.id}`,
    tmdbId: record.id,
    localizedLanguage: language,
    title,
    titleRu: title,
    year,
    genres: genreNames,
    genresRu: genreNames,
    rating: Number.isFinite(record.vote_average) ? Number(record.vote_average) : 0,
    duration: '—',
    description: overview,
    descriptionRu: overview,
    palette,
    glyph: '✦',
    posterUrl: posterPath ? `https://image.tmdb.org/t/p/w500${posterPath}` : undefined,
    tmdbUrl: `https://www.themoviedb.org/movie/${record.id}`,
  };
}

function movieRegionStorageKey(accountId: string): string {
  return `nova_movie_region_v1:${accountId}`;
}

function readManualMovieRegion(accountId: string): string | null {
  try {
    const stored = localStorage.getItem(movieRegionStorageKey(accountId));
    return isMovieRegionCode(stored) ? stored : null;
  } catch {
    return null;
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
  api?: MovieCatalogApi | null;
}

export const MoviesScreen: React.FC<MoviesScreenProps> = ({ onBack, onSendToChat, api }) => {
  const { t, language } = useLanguage();
  const { activeAccount } = useAccount();
  const ru = language === 'ru';
  const copy = movieCatalogCopyFor(language);
  const apiClient = api === undefined ? movieCatalogApi : api;
  const accountId = activeAccount?.id || 'default';
  const favoritesStorageKey = movieAccountStorageKey(accountId, FAVORITES_KEY);
  const historyStorageKey = movieAccountStorageKey(accountId, HISTORY_KEY);
  const progressStorageKey = movieAccountStorageKey(accountId, PROGRESS_KEY);
  const savedMoviesStorageKey = movieAccountStorageKey(accountId, SAVED_MOVIES_KEY);
  const [query, setQuery] = useState('');
  const [activeGenre, setActiveGenre] = useState('all');
  const genreScrollerRef = useRef<HTMLDivElement | null>(null);
  const genreButtonRefs = useRef(new Map<string, HTMLButtonElement>());
  const previousActiveGenreRef = useRef(activeGenre);
  const initialManualRegion = readManualMovieRegion(accountId);
  const [region, setRegion] = useState(initialManualRegion || 'GE');
  const [manualRegion, setManualRegion] = useState<string | null>(initialManualRegion);
  const regionRequestKeyRef = useRef(0);
  const [regionSource, setRegionSource] = useState<'manual' | 'automatic' | 'fallback'>(
    initialManualRegion ? 'manual' : 'fallback',
  );
  const [catalogMovies, setCatalogMovies] = useState<Movie[]>(() => (apiClient ? [] : MOVIES));
  const [catalogLanguage, setCatalogLanguage] = useState(language);
  const [remoteGenres, setRemoteGenres] = useState<TmdbGenre[]>([]);
  const genresCacheRef = useRef<TmdbGenre[]>([]);
  const [catalogLoading, setCatalogLoading] = useState(Boolean(apiClient));
  const [catalogError, setCatalogError] = useState<string | null>(null);
  const [catalogRetryKey, setCatalogRetryKey] = useState(0);
  const [catalogPage, setCatalogPage] = useState(1);
  const [catalogTotalPages, setCatalogTotalPages] = useState(1);
  const [loadingMore, setLoadingMore] = useState(false);
  const loadingMoreRef = useRef(false);
  const [loadMoreError, setLoadMoreError] = useState<string | null>(null);
  const catalogRequestKeyRef = useRef(0);
  const [isLiveCatalog, setIsLiveCatalog] = useState(false);
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [favorites, setFavorites] = useState<Set<string>>(() => loadStoredSet(favoritesStorageKey, FAVORITES_KEY));
  const [history, setHistory] = useState<string[]>(() => Array.from(loadStoredSet(historyStorageKey, HISTORY_KEY)));
  const [progress, setProgress] = useState<Record<string, number>>(() => loadProgress(progressStorageKey, PROGRESS_KEY));
  const [savedMovies, setSavedMovies] = useState<Record<string, Movie>>(() => loadStoredMovies(savedMoviesStorageKey));
  const [savedMoviesOwnerAccountId, setSavedMoviesOwnerAccountId] = useState(accountId);
  const [selectedMovie, setSelectedMovie] = useState<Movie | null>(null);
  const selectedMovieAccountIdRef = useRef<string | null>(null);
  const movieDetailsRequestKeyRef = useRef(0);
  const closeMovieDetails = useCallback(() => {
    selectedMovieAccountIdRef.current = null;
    movieDetailsRequestKeyRef.current += 1;
    setSelectedMovie(null);
  }, []);
  const movieDetailFocusTrapRef = useFocusTrap<HTMLDivElement>(Boolean(selectedMovie), closeMovieDetails);
  const localizedMovieRefreshAttemptsRef = useRef(new Set<string>());
  const [savedMovieRefreshCycle, setSavedMovieRefreshCycle] = useState(0);
  const [watchProvidersLoading, setWatchProvidersLoading] = useState(false);
  const [watchProvidersError, setWatchProvidersError] = useState(false);
  const [watchProvidersRetryKey, setWatchProvidersRetryKey] = useState(0);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimer = useRef<number | null>(null);

  useEffect(() => () => {
    if (toastTimer.current !== null) window.clearTimeout(toastTimer.current);
  }, []);

  useEffect(() => {
    if (previousActiveGenreRef.current === activeGenre) return;
    previousActiveGenreRef.current = activeGenre;

    const scroller = genreScrollerRef.current;
    const activeButton = genreButtonRefs.current.get(activeGenre);
    if (!scroller || !activeButton) return;

    const scrollerRect = scroller.getBoundingClientRect();
    const buttonRect = activeButton.getBoundingClientRect();
    const offset = buttonRect.left + buttonRect.width / 2 - (scrollerRect.left + scrollerRect.width / 2);
    if (Math.abs(offset) < 2) return;

    const prefersReducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true;
    scroller.scrollTo({
      left: scroller.scrollLeft + offset,
      behavior: prefersReducedMotion ? 'auto' : 'smooth',
    });
  }, [activeGenre]);

  const showToast = (message: string) => {
    setToast(message);
    if (toastTimer.current !== null) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 2200);
  };

  useEffect(() => {
    movieDetailsRequestKeyRef.current += 1;
    selectedMovieAccountIdRef.current = null;
    setFavorites(loadStoredSet(favoritesStorageKey, FAVORITES_KEY));
    setHistory(Array.from(loadStoredSet(historyStorageKey, HISTORY_KEY)));
    setProgress(loadProgress(progressStorageKey, PROGRESS_KEY));
    setSavedMovies(loadStoredMovies(savedMoviesStorageKey));
    setSavedMoviesOwnerAccountId(accountId);
    setFavoritesOnly(false);
    setSelectedMovie(null);
    setWatchProvidersLoading(false);
    setWatchProvidersError(false);
  }, [accountId, favoritesStorageKey, historyStorageKey, progressStorageKey, savedMoviesStorageKey]);

  useEffect(() => {
    if (!apiClient) {
      catalogRequestKeyRef.current += 1;
      setCatalogLoading(false);
      setCatalogError(null);
      setCatalogPage(1);
      setCatalogTotalPages(1);
      setLoadingMore(false);
      loadingMoreRef.current = false;
      setLoadMoreError(null);
      setIsLiveCatalog(false);
      setCatalogMovies(MOVIES);
      return;
    }

    let cancelled = false;
    const regionRequestKey = ++regionRequestKeyRef.current;
    catalogRequestKeyRef.current += 1;
    setCatalogPage(1);
    setCatalogTotalPages(1);
    setLoadingMore(false);
    setLoadMoreError(null);
    const manual = readManualMovieRegion(accountId);
    setManualRegion(manual);
    if (manual) {
      setRegion(manual);
      setRegionSource('manual');
      return () => { cancelled = true; };
    }

    setRegion('GE');
    setRegionSource('fallback');
    apiClient.detectRegion().then((detected) => {
      if (cancelled || regionRequestKey !== regionRequestKeyRef.current || !isMovieRegionCode(detected.countryCode)) return;
      setRegion(detected.countryCode);
      setRegionSource('automatic');
    }).catch(() => {
      // Country detection is optional. The default region remains usable.
    });

    return () => { cancelled = true; };
  }, [accountId, apiClient]);

  useEffect(() => {
    const tmdbId = selectedMovie?.tmdbId;
    if (!apiClient || !tmdbId) return undefined;

    let cancelled = false;
    setWatchProvidersLoading(true);
    setWatchProvidersError(false);
    setSelectedMovie((current) => current?.tmdbId === tmdbId
      ? { ...current, watchProviders: null, watchProvidersUrl: undefined }
      : current);
    apiClient.providers(tmdbId, region).then((providers) => {
      if (cancelled) return;
      setSelectedMovie((current) => current?.tmdbId === tmdbId
        ? { ...current, watchProviders: providers, watchProvidersUrl: providers?.link }
        : current);
      setWatchProvidersError(false);
    }).catch(() => {
      if (!cancelled) setWatchProvidersError(true);
    }).finally(() => {
      if (!cancelled) setWatchProvidersLoading(false);
    });

    return () => { cancelled = true; };
  }, [apiClient, region, selectedMovie?.tmdbId, watchProvidersRetryKey]);

  // The selected movie is intentionally captured when the language changes.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => {
    const requestKey = ++movieDetailsRequestKeyRef.current;
    const movie = selectedMovie;
    genresCacheRef.current = [];
    setRemoteGenres([]);
    setActiveGenre('all');

    if (!apiClient || !movie?.tmdbId || selectedMovieAccountIdRef.current !== accountId) return;
    let cancelled = false;
    void apiClient.details(movie.tmdbId, tmdbLanguage(language)).then((details) => {
      if (cancelled || requestKey !== movieDetailsRequestKeyRef.current) return;
      const updated = movieWithLocalizedDetails(movie, details, language);
      setSelectedMovie((current) => current?.tmdbId === movie.tmdbId
        ? { ...updated, watchProviders: current.watchProviders, watchProvidersUrl: current.watchProvidersUrl }
        : current);
      rememberMovie(updated);
    }).catch(() => {
      // Keep the currently displayed movie details if the localized refresh fails.
    });
    return () => { cancelled = true; };
  }, [language]);

  useEffect(() => {
    if (!apiClient) return undefined;
    let cancelled = false;
    const requestKey = ++catalogRequestKeyRef.current;
    setCatalogPage(1);
    setCatalogTotalPages(1);
    setLoadingMore(false);
    loadingMoreRef.current = false;
    setLoadMoreError(null);
    setCatalogLoading(true);
    const timer = window.setTimeout(async () => {
      setCatalogError(null);
      try {
        let availableGenres = genresCacheRef.current;
        if (availableGenres.length === 0) {
          const response = await apiClient.genres(tmdbLanguage(language));
          availableGenres = response.genres;
          if (cancelled || catalogRequestKeyRef.current !== requestKey) return;
          genresCacheRef.current = availableGenres;
          setRemoteGenres(availableGenres);
        }

        const genreId = activeGenre === 'all'
          ? undefined
          : availableGenres.find((genre) => genre.name === activeGenre)?.id;
        const page = query.trim()
          ? await apiClient.search(query.trim(), { page: 1, language: tmdbLanguage(language), region })
          : genreId !== undefined
            ? await apiClient.discover({ page: 1, language: tmdbLanguage(language), region, genreId })
            : await apiClient.popular({ page: 1, language: tmdbLanguage(language), region });

        if (cancelled) return;
        const mapped = page.results.map((movie) => movieFromTmdb(movie, availableGenres, language));
        setCatalogMovies(mapped);
        setCatalogPage(1);
        setCatalogTotalPages(Math.max(1, Math.min(500, Number(page.total_pages) || 1)));
        setIsLiveCatalog(true);
      } catch {
        if (!cancelled) {
          setCatalogError(copy.catalogLoadError);
          setCatalogTotalPages(1);
          setCatalogMovies((current) => isLiveCatalog ? current : []);
        }
      } finally {
        if (!cancelled && catalogRequestKeyRef.current === requestKey) {
          setCatalogLanguage(language);
          setCatalogLoading(false);
        }
      }
    }, query.trim() ? 320 : 0);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [apiClient, activeGenre, language, query, region, ru, copy, catalogRetryKey]);

  const genres = useMemo(() => {
    if (remoteGenres.length > 0) return remoteGenres.map((genre) => [genre.name, genre.name] as [string, string]);
    const all = new Map<string, string>();
    MOVIES.forEach((movie) => {
      movie.genres.forEach((genre, index) => {
        if (!all.has(genre)) all.set(genre, movie.genresRu[index] ?? genre);
      });
    });
    return Array.from(all.entries());
  }, [remoteGenres]);

  const moviesForFiltering = useMemo(() => {
    if (!favoritesOnly) return catalogMovies;
    const byId = new Map<string, Movie>();
    catalogMovies.forEach((movie) => byId.set(movie.id, movie));
    favorites.forEach((id) => {
      const saved = savedMovies[id];
      if (saved && !byId.has(id)) byId.set(id, saved);
    });
    return Array.from(byId.values());
  }, [catalogMovies, favoritesOnly, favorites, savedMovies]);

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return moviesForFiltering.filter((movie) => {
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
  }, [moviesForFiltering, query, activeGenre, favoritesOnly, favorites]);

  const heroMovie = filtered[0] ?? MOVIES[0];
  const visibleRows = filtered.slice(1);
  const continueIds = Object.keys(progress).filter((id) => (progress[id] ?? 0) > 0);
  const continueMovies = continueIds
    .map((id) => catalogMovies.find((movie) => movie.id === id) || savedMovies[id] || MOVIES.find((movie) => movie.id === id))
    .filter((movie): movie is Movie => Boolean(movie));

  const savedMoviesNeedingLocalization = useMemo(() => {
    const visibleIds = new Set<string>([
      ...continueIds,
      ...history.slice(0, 8),
      ...(favoritesOnly ? Array.from(favorites) : []),
    ]);
    return Array.from(visibleIds)
      .map((id) => savedMovies[id])
      .filter((movie): movie is Movie => Boolean(
        movie?.tmdbId && movie.localizedLanguage !== language && selectedMovie?.id !== movie.id,
      ));
  }, [progress, history, favoritesOnly, favorites, catalogMovies, savedMovies, language, selectedMovie?.id]);

  useEffect(() => {
    if (savedMoviesOwnerAccountId !== accountId || !apiClient || catalogLanguage !== language || catalogLoading || savedMoviesNeedingLocalization.length === 0) return undefined;

    const catalogById = new Map(catalogMovies.map((movie) => [movie.id, movie]));
    const catalogLocalizations = savedMoviesNeedingLocalization
      .map((movie) => ({ movie, catalogMovie: catalogById.get(movie.id) }))
      .filter((item): item is { movie: Movie; catalogMovie: Movie } =>
        Boolean(item.catalogMovie?.localizedLanguage === language),
      );
    if (catalogLocalizations.length > 0) {
      setSavedMovies((current) => {
        const next = { ...current };
        for (const { movie, catalogMovie } of catalogLocalizations) {
          const existing = current[movie.id];
          if (!existing || existing.tmdbId !== catalogMovie.tmdbId || existing.localizedLanguage === language) continue;
          next[movie.id] = movieWithCatalogLanguage(existing, catalogMovie, language);
        }
        saveStored(savedMoviesStorageKey, next);
        return next;
      });
      return undefined;
    }

    const candidates = savedMoviesNeedingLocalization
      .map((movie) => ({
        movie,
        attemptKey: `${accountId}:${language}:${movie.id}`,
      }))
      .filter(({ attemptKey }) => !localizedMovieRefreshAttemptsRef.current.has(attemptKey))
      .slice(0, 3);

    if (candidates.length === 0) return undefined;
    candidates.forEach(({ attemptKey }) => localizedMovieRefreshAttemptsRef.current.add(attemptKey));

    let cancelled = false;
    let completed = false;
    const refreshBatch = async () => {
      const results = await Promise.all(candidates.map(async ({ movie }) => {
        try {
          const details = await apiClient.details(movie.tmdbId as number, tmdbLanguage(language));
          return { id: movie.id, tmdbId: movie.tmdbId, details };
        } catch {
          return null;
        }
      }));
      if (cancelled) return;

      const updates = results.filter((result): result is NonNullable<typeof result> => Boolean(result));
      if (updates.length > 0) {
        const detailsByMovieId = new Map(updates.map((result) => [result.id, result]));
        setSavedMovies((current) => {
          const next = { ...current };
          for (const result of updates) {
            const existing = current[result.id];
            if (!existing || existing.tmdbId !== result.tmdbId || existing.localizedLanguage === language) continue;
            next[result.id] = movieWithLocalizedDetails(existing, result.details, language);
          }
          saveStored(savedMoviesStorageKey, next);
          return next;
        });
        setCatalogMovies((current) => current.map((movie) => {
          const result = detailsByMovieId.get(movie.id);
          return result && movie.tmdbId === result.tmdbId
            ? movieWithLocalizedDetails(movie, result.details, language)
            : movie;
        }));
      }

      completed = true;
      // Process the next small batch without issuing an unbounded burst of TMDB requests.
      setSavedMovieRefreshCycle((cycle) => cycle + 1);
    };

    void refreshBatch();
    return () => {
      cancelled = true;
      if (!completed) {
        candidates.forEach(({ attemptKey }) => localizedMovieRefreshAttemptsRef.current.delete(attemptKey));
      }
    };
  }, [
    apiClient,
    catalogLanguage,
    catalogLoading,
    accountId,
    savedMoviesOwnerAccountId,
    language,
    savedMoviesStorageKey,
    catalogMovies,
    savedMoviesNeedingLocalization,
    savedMovieRefreshCycle,
  ]);

  const persistProgress = (next: Record<string, number>) => {
    setProgress(next);
    saveStored(progressStorageKey, next);
  };

  const rememberMovie = (movie: Movie) => {
    setSavedMovies((current) => {
      const next = { ...current, [movie.id]: movie };
      saveStored(savedMoviesStorageKey, next);
      return next;
    });
  };

  const openMovie = async (movie: Movie) => {
    triggerHaptic('light');
    selectedMovieAccountIdRef.current = accountId;
    const detailsRequestKey = ++movieDetailsRequestKeyRef.current;
    rememberMovie(movie);
    setSelectedMovie(movie);
    const nextHistory = [movie.id, ...history.filter((id) => id !== movie.id)].slice(0, 12);
    setHistory(nextHistory);
    saveStored(historyStorageKey, nextHistory);

    if (!apiClient || !movie.tmdbId) return;
    try {
      const details = await apiClient.details(movie.tmdbId, tmdbLanguage(language));
      if (detailsRequestKey !== movieDetailsRequestKeyRef.current) return;
      const updated = movieWithLocalizedDetails(movie, details, language);
      setSelectedMovie((current) => current?.tmdbId === movie.tmdbId
        ? {
          ...updated,
          // Provider lookup may finish before movie details. Preserve its
          // region-specific result instead of replacing it with stale fields.
          watchProviders: current.watchProviders,
          watchProvidersUrl: current.watchProvidersUrl,
        }
        : current);
      rememberMovie(updated);
    } catch {
      // Core title data remains available even when details/providers are offline.
    }
  };

  const loadMoreMovies = async () => {
    if (
      !apiClient || loadingMoreRef.current || catalogLoading || catalogPage >= catalogTotalPages ||
      favoritesOnly || !isLiveCatalog
    ) return;

    loadingMoreRef.current = true;
    const nextPage = catalogPage + 1;
    const requestKey = catalogRequestKeyRef.current;
    const availableGenres = genresCacheRef.current.length > 0 ? genresCacheRef.current : remoteGenres;
    const genreId = activeGenre === 'all'
      ? undefined
      : availableGenres.find((genre) => genre.name === activeGenre)?.id;

    setLoadingMore(true);
    setLoadMoreError(null);
    try {
      const page = query.trim()
        ? await apiClient.search(query.trim(), { page: nextPage, language: tmdbLanguage(language), region })
        : genreId !== undefined
          ? await apiClient.discover({ page: nextPage, language: tmdbLanguage(language), region, genreId })
          : await apiClient.popular({ page: nextPage, language: tmdbLanguage(language), region });

      if (requestKey !== catalogRequestKeyRef.current) return;
      const mapped = page.results.map((movie) => movieFromTmdb(movie, availableGenres, language));
      setCatalogMovies((current) => {
        const existingIds = new Set(current.map((movie) => movie.id));
        return [...current, ...mapped.filter((movie) => !existingIds.has(movie.id))];
      });
      setCatalogPage(nextPage);
      setCatalogTotalPages(Math.max(nextPage, Math.min(500, Number(page.total_pages) || nextPage)));
    } catch {
      if (requestKey === catalogRequestKeyRef.current) {
        setLoadMoreError(copy.loadMoreError);
      }
    } finally {
      if (requestKey === catalogRequestKeyRef.current) {
        loadingMoreRef.current = false;
        setLoadingMore(false);
      }
    }
  };

  const toggleFavorite = (movie: Movie) => {
    triggerHaptic('light');
    rememberMovie(movie);
    setFavorites((prev) => {
      const next = new Set(prev);
      if (next.has(movie.id)) next.delete(movie.id);
      else next.add(movie.id);
      saveStored(favoritesStorageKey, Array.from(next));
      return next;
    });
  };

  const toggleProgress = (movie: Movie) => {
    triggerHaptic('light');
    rememberMovie(movie);
    const next = { ...progress };
    if (next[movie.id]) {
      delete next[movie.id];
      showToast(copy.removedContinue);
    } else {
      next[movie.id] = 18;
      showToast(copy.addedContinue);
    }
    persistProgress(next);
  };

  const handleRegionChange = async (value: string) => {
    if (value === 'AUTO') {
      const regionRequestKey = ++regionRequestKeyRef.current;
      try { localStorage.removeItem(movieRegionStorageKey(accountId)); } catch { /* storage unavailable */ }
      setManualRegion(null);
      setRegionSource('fallback');
      setRegion('GE');
      if (apiClient) {
        try {
          const detected = await apiClient.detectRegion();
          if (regionRequestKey === regionRequestKeyRef.current && isMovieRegionCode(detected.countryCode)) {
            setRegion(detected.countryCode);
            setRegionSource('automatic');
          }
        } catch {
          // Keep the fallback country.
        }
      }
      return;
    }
    if (!isMovieRegionCode(value)) return;
    regionRequestKeyRef.current += 1;
    setRegion(value);
    setManualRegion(value);
    setRegionSource('manual');
    try { localStorage.setItem(movieRegionStorageKey(accountId), value); } catch { /* storage unavailable */ }
  };

  const sendToChat = async (movie: Movie) => {
    const text = movieCardText(movie, ru);
    triggerHaptic('success');
    try {
      if (onSendToChat) {
        onSendToChat(text, movie);
        showToast(copy.cardReadyToSend);
      } else if (typeof navigator.clipboard?.writeText === 'function') {
        await navigator.clipboard.writeText(text);
        showToast(copy.cardCopied);
      } else {
        throw new Error('Clipboard API is unavailable.');
      }
    } catch {
      triggerHaptic('error');
      showToast(copy.cardCopyFailed);
    }
  };

  return (
    <div
      data-testid="movies-screen"
      className="flex h-full min-h-0 w-full flex-col overflow-hidden bg-[var(--nova-canvas)] text-[var(--nova-text-primary)]"
    >
      <header className="shrink-0 border-b border-[var(--nova-border-subtle)] bg-[var(--nova-canvas)] px-4 pb-3 pt-[max(0.75rem,var(--nova-safe-top))] sm:px-6">
        <div className="flex items-center gap-2.5">
          {onBack && (
            <button
              type="button"
              onClick={onBack}
              aria-label={t('common.back')}
              data-testid="movies-back-button"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[10px] border border-[var(--nova-border-subtle)] bg-[var(--nova-surface)] text-[var(--nova-text-secondary)] transition active:scale-95"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
          )}
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5 text-[9px] font-bold uppercase tracking-[0.22em] text-[var(--nova-accent-color)]">
              <Film className="h-3 w-3" />
              <span>NOVA / CINEMA</span>
            </div>
            <h1 className="truncate text-[20px] font-bold leading-tight tracking-[-0.03em]">
              {copy.cinema}
            </h1>
          </div>
          <button
            type="button"
            onClick={() => {
              setFavoritesOnly((prev) => !prev);
              triggerHaptic('selection');
            }}
            aria-pressed={favoritesOnly}
            aria-label={copy.favorites}
            data-testid="movies-favorites-toggle"
            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-[10px] border transition active:scale-95 ${
              favoritesOnly
                ? 'border-[var(--nova-accent-color)] bg-[var(--nova-accent-color)]/15 text-[var(--nova-accent-color)]'
                : 'border-[var(--nova-border-subtle)] bg-[var(--nova-surface)] text-[var(--nova-text-secondary)]'
            }`}
          >
            <Heart className={`h-4 w-4 ${favoritesOnly ? 'fill-current' : ''}`} />
          </button>
        </div>

        <label className="mt-3 flex min-h-11 items-center gap-2.5 rounded-[12px] border border-[var(--nova-border-subtle)] bg-[var(--nova-surface)] px-3.5 transition focus-within:border-[var(--nova-accent-color)]/70 focus-within:ring-2 focus-within:ring-[var(--nova-accent-color)]/10">
          <Search className="h-4 w-4 shrink-0 text-[var(--nova-text-muted)]" />
          <input
            data-testid="movies-search"
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={copy.searchPlaceholder}
            aria-label={copy.searchCatalog}
            className="min-w-0 w-auto flex-1 appearance-none rounded-none border-0 bg-transparent p-0 text-[13px] shadow-none outline-none placeholder:text-[var(--nova-text-muted)]"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label={copy.clearSearch}
              className="flex h-10 w-10 items-center justify-center rounded-[8px] text-[var(--nova-text-muted)] transition hover:bg-[var(--nova-overlay-weak)]"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </label>

        <div
          ref={genreScrollerRef}
          data-testid="movies-genre-list"
          className="mt-3 flex gap-1.5 overflow-x-auto overscroll-x-contain pb-0.5 no-scrollbar"
        >
          <button
            ref={(node) => {
              if (node) genreButtonRefs.current.set('all', node);
              else genreButtonRefs.current.delete('all');
            }}
            type="button"
            data-testid="movies-genre-all"
            aria-pressed={activeGenre === 'all'}
            onClick={() => setActiveGenre('all')}
            className={`min-h-11 shrink-0 rounded-[8px] px-3 text-[11px] font-semibold transition-all duration-200 ease-[var(--ease-spring)] motion-safe:active:scale-[0.98] motion-reduce:transition-none ${
              activeGenre === 'all'
                ? 'bg-[var(--nova-accent-color)] text-[var(--nova-on-accent)]'
                : 'border border-[var(--nova-border-subtle)] bg-[var(--nova-surface)] text-[var(--nova-text-secondary)]'
            }`}
          >
            {copy.all}
          </button>
          {genres.map(([genre, genreRu]) => (
            <button
              key={genre}
              ref={(node) => {
                if (node) genreButtonRefs.current.set(genre, node);
                else genreButtonRefs.current.delete(genre);
              }}
              type="button"
              data-testid={`movies-genre-${genre}`}
              aria-pressed={activeGenre === genre}
              onClick={() => {
                setActiveGenre(genre);
                triggerHaptic('selection');
              }}
              className={`min-h-11 shrink-0 rounded-[8px] px-3 text-[11px] font-semibold transition-all duration-200 ease-[var(--ease-spring)] motion-safe:active:scale-[0.98] motion-reduce:transition-none ${
                activeGenre === genre
                  ? 'bg-[var(--nova-accent-color)] text-[var(--nova-on-accent)]'
                  : 'border border-[var(--nova-border-subtle)] bg-[var(--nova-surface)] text-[var(--nova-text-secondary)]'
              }`}
            >
              {ru ? genreRu : genre}
            </button>
          ))}
        </div>
        <label className="mt-2 flex min-h-10 items-center gap-2 rounded-[9px] border border-[var(--nova-border-subtle)] bg-[var(--nova-surface)] px-3 text-[10px] text-[var(--nova-text-secondary)] transition focus-within:border-[var(--nova-accent-color)]/70 focus-within:ring-2 focus-within:ring-[var(--nova-accent-color)]/10">
          <span className="shrink-0">{copy.viewingRegion}</span>
          <span className="relative flex min-w-0 flex-1 items-center justify-end gap-2 overflow-hidden">
            <span data-testid="movies-region-value" className="min-w-0 truncate text-right text-[10px] font-semibold">
              {manualRegion
                ? `${movieRegionFlag(manualRegion)} ${movieRegionName(manualRegion, language)}`
                : `${copy.automatic} · ${movieRegionFlag(region)} ${region}`}
            </span>
            <ChevronDown data-testid="movies-region-chevron" aria-hidden="true" className="h-3.5 w-3.5 shrink-0 text-[var(--nova-text-muted)]" />
            <select
              data-testid="movies-region-select"
              aria-label={copy.countryWatchOptions}
              value={manualRegion || 'AUTO'}
              onChange={(event) => void handleRegionChange(event.target.value)}
              className="absolute inset-0 h-full w-full cursor-pointer appearance-none opacity-0"
            >
              <option value="AUTO">
                {`${copy.automatic} · ${movieRegionFlag(region)} ${region}`}
              </option>
              {MOVIE_REGION_CODES.map((code) => (
                <option key={code} value={code}>{movieRegionFlag(code)} {movieRegionName(code, language)}</option>
              ))}
            </select>
          </span>
        </label>
        <p className="mt-1.5 px-1 text-[9px] leading-relaxed text-[var(--nova-text-muted)]" data-testid="movies-region-privacy-note">
          {copy.regionPrivacy}
        </p>
      </header>

      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-24 pt-4 sm:px-6 sm:pt-5">
        {catalogLoading && (
          <div data-testid="movies-catalog-loading" role="status" className="mb-3 rounded-[9px] border border-[var(--nova-border-subtle)] bg-[var(--nova-surface)] px-3 py-2 text-[10px] text-[var(--nova-text-muted)]">
            {copy.loadingCatalog}
          </div>
        )}
        {catalogError && (
          <div data-testid="movies-catalog-fallback" role="status" className="mb-3 flex items-center justify-between gap-3 rounded-[9px] border border-[var(--nova-accent-color)]/25 bg-[var(--nova-accent-color)]/5 px-3 py-2">
            <p className="min-w-0 text-[10px] leading-relaxed text-[var(--nova-text-secondary)]">{catalogError}</p>
            <button
              type="button"
              data-testid="movies-catalog-retry"
              disabled={catalogLoading}
              onClick={() => setCatalogRetryKey((value) => value + 1)}
              className="min-h-9 shrink-0 rounded-[7px] border border-[var(--nova-border-subtle)] bg-[var(--nova-surface)] px-2.5 text-[10px] font-semibold text-[var(--nova-text-primary)] disabled:opacity-50"
            >
              {copy.retry}
            </button>
          </div>
        )}
        {isLiveCatalog && (
          <div data-testid="movies-catalog-source" className="mb-3 flex items-center justify-between text-[9px] text-[var(--nova-text-muted)]">
            <span>TMDB · {movieRegionFlag(region)} {region}</span>
            <span>
              {regionSource === 'manual'
                ? (copy.manualRegion)
                : regionSource === 'automatic'
                  ? (copy.automaticRegion)
                  : (copy.fallbackRegion)}
            </span>
          </div>
        )}
        {continueMovies.length > 0 && (
          <section className="mb-5" aria-label={copy.continueWatching} data-testid="movies-continue-section">
            <div className="mb-2.5 flex items-center justify-between">
              <h2 className="text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--nova-text-secondary)]">
                {copy.continueWatching}
              </h2>
              <span className="text-[10px] tabular-nums text-[var(--nova-text-muted)]">{continueMovies.length}</span>
            </div>
            <div
              data-testid="movies-continue-rail"
              className="flex snap-x snap-proximity gap-2.5 overflow-x-auto overscroll-x-contain pb-1 no-scrollbar"
            >
              {continueMovies.map((movie) => (
                <button
                  key={movie.id}
                  type="button"
                  data-theme-preserve="dark"
                  onClick={() => openMovie(movie)}
                  className="flex w-[220px] shrink-0 snap-start items-center gap-2.5 rounded-[12px] border border-[var(--nova-border-subtle)] bg-[var(--nova-surface)] p-2 text-left transition active:scale-[0.99]"
                >
                  <span
                    className="relative flex h-[72px] w-[52px] shrink-0 items-end justify-center overflow-hidden rounded-[8px] p-1.5"
                    style={{ background: `linear-gradient(155deg, ${movie.palette[0]}, ${movie.palette[1]} 68%, ${movie.palette[2]})` }}
                  >
                    {movie.posterUrl && <img src={movie.posterUrl} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover" />}
                    <span className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-black/10" />
                    <span className="absolute right-1 top-1 text-sm text-white/55">{movie.glyph}</span>
                    <span className="relative line-clamp-2 text-center text-[8px] font-bold leading-tight text-white drop-shadow">{ru ? movie.titleRu : movie.title}</span>
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[11px] font-semibold">{ru ? movie.titleRu : movie.title}</span>
                    <span className="mt-1 block text-[10px] text-[var(--nova-text-muted)]">{movie.year} · {movie.duration}</span>
                    <span className="mt-2 block h-1 overflow-hidden rounded-full bg-[var(--nova-overlay-medium)]">
                      <span className="block h-full rounded-full bg-[var(--nova-accent-color)]" style={{ width: `${Math.min(100, Math.max(4, progress[movie.id] ?? 0))}%` }} />
                    </span>
                  </span>
                  <Play className="h-3.5 w-3.5 shrink-0 text-[var(--nova-accent-color)]" />
                </button>
              ))}
            </div>
          </section>
        )}

        {filtered.length === 0 ? (
          <div
            data-testid="movies-catalog-empty"
            className="flex flex-col items-center justify-center rounded-[14px] border border-dashed border-[var(--nova-border-color)] px-6 py-14 text-center"
          >
            <Film className="mb-3 h-8 w-8 text-[var(--nova-text-muted)]" />
            <p className="text-sm font-semibold">
              {catalogError
                ? (copy.catalogUnavailable)
                : (copy.nothingFound)}
            </p>
            <p className="mt-1 text-xs text-[var(--nova-text-muted)]">
              {catalogError
                ? (copy.noPlaceholder)
                : (copy.changeSearch)}
            </p>
          </div>
        ) : (
          <>
            <article
              data-testid={`movie-hero-${heroMovie.id}`}
              data-theme-preserve="dark"
              className="relative mb-5 overflow-hidden rounded-[14px] border border-[var(--nova-border-subtle)] bg-[var(--nova-surface)] shadow-[var(--shadow-2)]"
            >
              <div className="flex gap-3 p-3 sm:gap-4 sm:p-4">
                <div
                  data-testid="movie-hero-poster"
                  className="relative flex aspect-[2/3] w-[104px] shrink-0 items-end justify-center overflow-hidden rounded-[10px] p-2 sm:w-[148px]"
                  style={{ background: `linear-gradient(155deg, ${heroMovie.palette[0]}, ${heroMovie.palette[1]} 62%, ${heroMovie.palette[2]})` }}
                >
                  {heroMovie.posterUrl && <img src={heroMovie.posterUrl} alt="" loading="eager" className="absolute inset-0 h-full w-full object-cover" />}
                  <div className="absolute inset-0 opacity-70" style={{ backgroundImage: 'radial-gradient(circle at 50% 24%, rgba(255,255,255,.22), transparent 36%), linear-gradient(180deg, transparent 36%, rgba(0,0,0,.76) 100%)' }} />
                  <span className="absolute left-2 top-2 rounded-[4px] border border-white/20 bg-black/25 px-1.5 py-0.5 text-[7px] font-bold uppercase tracking-[0.16em] text-white/80">NOVA</span>
                  <span className="absolute right-2 top-2 text-3xl text-white/55">{heroMovie.glyph}</span>
                  <span className="relative line-clamp-3 text-center text-[13px] font-extrabold leading-[1.05] tracking-tight text-white drop-shadow sm:text-base">
                    {ru ? heroMovie.titleRu : heroMovie.title}
                  </span>
                </div>
                <div className="flex min-w-0 flex-1 flex-col justify-between py-0.5">
                  <div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-[9px] font-bold uppercase tracking-[0.16em] text-[var(--nova-accent-color)]">
                        {copy.editorsPick}
                      </span>
                      <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-[var(--nova-text-secondary)]">
                        <Star className="h-3 w-3 fill-current text-[var(--nova-accent-color)]" />
                        {heroMovie.rating.toFixed(1)}
                      </span>
                    </div>
                    <h2 className="mt-2 line-clamp-2 text-[19px] font-bold leading-[1.08] tracking-[-0.025em] sm:text-2xl">
                      {ru ? heroMovie.titleRu : heroMovie.title}
                    </h2>
                    <div className="mt-2 space-y-1 text-[10px] text-[var(--nova-text-muted)] sm:text-[11px]">
                      <p>{heroMovie.year} <span className="px-1 text-[var(--nova-border-color)]">·</span> {movieDurationLabel(heroMovie.duration, copy)}</p>
                      <p className="line-clamp-1 text-[var(--nova-text-secondary)]">{(ru ? heroMovie.genresRu : heroMovie.genres).join(' · ')}</p>
                    </div>
                    <p className="mt-2 line-clamp-3 text-[10px] leading-relaxed text-[var(--nova-text-secondary)] sm:text-xs">
                      {ru ? heroMovie.descriptionRu : heroMovie.description}
                    </p>
                  </div>
                  <div className="mt-3 flex items-center gap-1.5">
                    <button
                      type="button"
                      data-testid={`movie-open-${heroMovie.id}`}
                      onClick={() => openMovie(heroMovie)}
                      className="inline-flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-[8px] bg-[var(--nova-accent-color)] px-2.5 text-[11px] font-bold text-[var(--nova-on-accent)] transition active:scale-[0.98]"
                    >
                      {copy.details}
                      <ArrowLeft className="h-3 w-3 rotate-180" />
                    </button>
                    <button
                      type="button"
                      aria-label={favorites.has(heroMovie.id) ? copy.removeFavorite : copy.addFavorite}
                      aria-pressed={favorites.has(heroMovie.id)}
                      data-testid={`movie-favorite-${heroMovie.id}`}
                      onClick={() => toggleFavorite(heroMovie)}
                      className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[8px] border border-[var(--nova-border-subtle)] bg-[var(--nova-overlay-weak)] text-[var(--nova-text-secondary)] transition active:scale-95"
                    >
                      <Heart className={`h-4 w-4 ${favorites.has(heroMovie.id) ? 'fill-current text-[var(--nova-accent-color)]' : ''}`} />
                    </button>
                    <button
                      type="button"
                      aria-label={copy.sendToChat}
                      data-testid={`movie-send-${heroMovie.id}`}
                      onClick={() => void sendToChat(heroMovie)}
                      className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[8px] border border-[var(--nova-border-subtle)] bg-[var(--nova-overlay-weak)] text-[var(--nova-text-secondary)] transition active:scale-95"
                    >
                      <Send className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            </article>

            <section aria-label={copy.catalogHeading} data-testid="movies-catalog-section">
              <div className="mb-2.5 flex items-end justify-between">
                <div>
                  <p className="text-[9px] font-bold uppercase tracking-[0.2em] text-[var(--nova-accent-color)]">NOVA / FILMS</p>
                  <h2 className="mt-0.5 text-[14px] font-bold tracking-tight">
                    {favoritesOnly
                      ? (copy.myList)
                      : activeGenre !== 'all'
                        ? (ru ? genres.find(([g]) => g === activeGenre)?.[1] ?? activeGenre : activeGenre)
                        : (copy.nowShowing)}
                  </h2>
                </div>
                <span className="text-[10px] tabular-nums text-[var(--nova-text-muted)]">
                  {copy.filmCount(filtered.length)}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-3 lg:grid-cols-4 xl:grid-cols-5">
                {visibleRows.map((movie) => (
                  <article
                    key={movie.id}
                    data-testid={`movie-card-${movie.id}`}
                    className="group min-w-0 overflow-hidden rounded-[12px] border border-[var(--nova-border-subtle)] bg-[var(--nova-surface)] transition hover:border-[var(--nova-accent-color)]/45"
                  >
                    <button
                      type="button"
                      data-theme-preserve="dark"
                      onClick={() => openMovie(movie)}
                      className="relative block w-full text-left motion-safe:transition-transform motion-safe:duration-150 motion-safe:active:scale-[0.985] motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--nova-accent-color)]"
                      style={{ background: `linear-gradient(155deg, ${movie.palette[0]}, ${movie.palette[1]} 68%, ${movie.palette[2]})` }}
                      aria-label={ru ? movie.titleRu : movie.title}
                    >
                      <div className="relative flex aspect-[2/3] flex-col justify-between overflow-hidden p-2.5 sm:p-3">
                        {movie.posterUrl && <img src={movie.posterUrl} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover" />}
                        <div className="absolute inset-0 opacity-75" style={{ backgroundImage: 'radial-gradient(circle at 50% 22%, rgba(255,255,255,.19), transparent 34%), linear-gradient(180deg, transparent 35%, rgba(0,0,0,.78) 100%)' }} />
                        <div className="relative flex items-start justify-between">
                          <span className="rounded-[4px] border border-white/20 bg-black/25 px-1.5 py-0.5 text-[7px] font-bold uppercase tracking-[0.15em] text-white/80">NOVA</span>
                          <span className="text-[23px] leading-none text-white/55">{movie.glyph}</span>
                        </div>
                        <div className="relative">
                          <span className="mb-1 flex items-center gap-1 text-[9px] font-semibold text-white/85">
                            <Star className="h-2.5 w-2.5 fill-current text-[var(--nova-accent-color)]" />
                            {movie.rating.toFixed(1)}
                          </span>
                          <span className="line-clamp-2 block text-[13px] font-bold leading-[1.08] text-white drop-shadow sm:text-sm">
                            {ru ? movie.titleRu : movie.title}
                          </span>
                        </div>
                      </div>
                    </button>
                    <div className="flex items-center justify-between gap-1.5 px-2.5 py-2">
                      <span className="min-w-0 truncate text-[9px] font-medium text-[var(--nova-text-muted)]">
                        {movie.year} <span className="px-0.5">·</span> {(ru ? movie.genresRu : movie.genres)[0]}
                      </span>
                      <button
                        type="button"
                        onClick={() => toggleFavorite(movie)}
                        aria-label={favorites.has(movie.id) ? copy.removeFavorite : copy.addFavorite}
                        aria-pressed={favorites.has(movie.id)}
                        data-testid={`movie-favorite-${movie.id}`}
                        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[8px] text-[var(--nova-text-muted)] transition hover:bg-[var(--nova-overlay-weak)]"
                      >
                        <Heart className={`h-3.5 w-3.5 ${favorites.has(movie.id) ? 'fill-current text-[var(--nova-accent-color)]' : ''}`} />
                      </button>
                    </div>
                  </article>
                ))}
              </div>
              {isLiveCatalog && !favoritesOnly && catalogPage < catalogTotalPages && (
                <div className="mt-4 flex flex-col items-center gap-2">
                  {loadMoreError && (
                    <p role="status" data-testid="movies-load-more-error" className="text-center text-[10px] text-[var(--nova-text-muted)]">
                      {loadMoreError}
                    </p>
                  )}
                  <button
                    type="button"
                    data-testid="movies-load-more"
                    disabled={loadingMore || catalogLoading}
                    onClick={() => void loadMoreMovies()}
                    className="inline-flex min-h-10 items-center justify-center rounded-[8px] border border-[var(--nova-border-subtle)] bg-[var(--nova-surface)] px-5 text-[10px] font-semibold text-[var(--nova-text-primary)] transition hover:border-[var(--nova-accent-color)]/50 disabled:opacity-50"
                  >
                    {loadingMore
                      ? (copy.loadingMore)
                      : (copy.loadMore)}
                  </button>
                  <span data-testid="movies-pagination-status" className="text-[9px] tabular-nums text-[var(--nova-text-muted)]">
                    {copy.pageStatus(catalogPage, catalogTotalPages)}
                  </span>
                </div>
              )}
            </section>

            {history.length > 0 && (
              <section className="mt-6" aria-label={copy.viewHistory}>
                <div className="mb-2.5 flex items-center justify-between">
                  <h2 className="text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--nova-text-secondary)]">
                    {copy.recentlyViewed}
                  </h2>
                  <Clock className="h-3.5 w-3.5 text-[var(--nova-text-muted)]" />
                </div>
                <div
                  data-testid="movies-history-rail"
                  className="flex snap-x snap-proximity gap-2 overflow-x-auto overscroll-x-contain pb-1 no-scrollbar"
                >
                  {history.slice(0, 8).map((id) => {
                    const movie = catalogMovies.find((item) => item.id === id) || savedMovies[id] || MOVIES.find((item) => item.id === id);
                    if (!movie) return null;
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => openMovie(movie)}
                        className="flex min-h-11 shrink-0 snap-start items-center gap-2 rounded-[8px] border border-[var(--nova-border-subtle)] bg-[var(--nova-surface)] px-2.5 text-[10px] font-medium"
                      >
                        <span className="h-5 w-1 rounded-full bg-[var(--nova-accent-color)]" />
                        <span>{ru ? movie.titleRu : movie.title}</span>
                        <span className="text-[var(--nova-text-muted)]">{movie.year}</span>
                      </button>
                    );
                  })}
                </div>
              </section>
            )}
            <section
              aria-label={copy.credits}
              data-testid="movies-tmdb-credits"
              className="mt-6 border-t border-[var(--nova-border-subtle)] pt-3"
            >
              <h2 className="mb-1 text-[9px] font-bold uppercase tracking-[0.16em] text-[var(--nova-text-secondary)]">
                {copy.aboutCredits}
              </h2>
              <p className="text-[10px] font-medium leading-relaxed text-[var(--nova-text-secondary)]">
                {copy.tmdbDisclaimer}
              </p>
              <a
                href="https://www.themoviedb.org/"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="The Movie Database"
                className="mt-2 inline-flex items-center rounded-[4px] bg-white px-2 py-1"
              >
                <img
                  src="https://www.themoviedb.org/assets/v4/logos/v2/blue_long_2-9665a76b1ae401a510ec1e0ca40ddcb3b0cfe45f1d51b77a308fea0845885648.svg"
                  alt="The Movie Database"
                  loading="lazy"
                  className="h-6 w-auto"
                />
              </a>
              <div className="mt-1 flex flex-wrap gap-x-3 text-[9px] text-[var(--nova-text-muted)]">
                <a href="https://www.themoviedb.org/" target="_blank" rel="noopener noreferrer" className="underline underline-offset-2">
                  The Movie Database
                </a>
                <a href="https://www.themoviedb.org/about/logos-attribution" target="_blank" rel="noopener noreferrer" className="underline underline-offset-2">
                  {copy.officialLogos}
                </a>
              </div>
            </section>
          </>
        )}
      </div>

      {selectedMovie && (
        <div
          data-testid="movie-detail-backdrop"
          className="movie-detail-backdrop fixed inset-0 z-[90] flex items-end justify-center bg-black/70 p-0 sm:items-center sm:p-4"
          onClick={closeMovieDetails}
          role="presentation"
        >
          <div
            ref={movieDetailFocusTrapRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="movie-detail-title"
            tabIndex={-1}
            data-testid="movie-detail"
            onClick={(event) => event.stopPropagation()}
            className="movie-detail-sheet flex max-h-[90dvh] w-full max-w-lg flex-col overflow-hidden rounded-t-[14px] border border-[var(--nova-border-subtle)] bg-[var(--nova-surface)] shadow-[var(--shadow-2)] sm:rounded-[14px]"
          >
            <div className="flex items-start gap-3 border-b border-[var(--nova-border-subtle)] bg-[var(--nova-surface-raised)] p-4">
              <div
                data-theme-preserve="dark"
                className="relative flex aspect-[2/3] w-[104px] shrink-0 items-end justify-center overflow-hidden rounded-[10px] p-2"
                style={{ background: `linear-gradient(155deg, ${selectedMovie.palette[0]}, ${selectedMovie.palette[1]} 64%, ${selectedMovie.palette[2]})` }}
              >
                {selectedMovie.posterUrl && <img src={selectedMovie.posterUrl} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover" />}
                <span className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-black/10" />
                <span className="absolute left-1.5 top-1.5 text-[7px] font-bold uppercase tracking-[0.16em] text-white/75">NOVA</span>
                <span className="absolute right-2 top-2 text-2xl text-white/55">{selectedMovie.glyph}</span>
                <span className="relative line-clamp-3 text-center text-[12px] font-extrabold leading-tight text-white drop-shadow">{ru ? selectedMovie.titleRu : selectedMovie.title}</span>
              </div>
              <div className="min-w-0 flex-1 self-stretch">
                <div className="flex items-start justify-between gap-2">
                  <p className="text-[9px] font-bold uppercase tracking-[0.18em] text-[var(--nova-accent-color)]">
                    {copy.filmDetails}
                  </p>
                  <button
                    type="button"
                    onClick={closeMovieDetails}
                    aria-label={t('common.close')}
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[8px] border border-[var(--nova-border-subtle)] bg-[var(--nova-overlay-weak)] text-[var(--nova-text-secondary)]"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
                <h2 id="movie-detail-title" className="mt-3 line-clamp-3 text-[20px] font-bold leading-[1.08] tracking-tight">
                  {ru ? selectedMovie.titleRu : selectedMovie.title}
                </h2>
                <div className="mt-2 flex flex-wrap items-center gap-x-1.5 gap-y-1 text-[10px] font-medium text-[var(--nova-text-muted)]">
                  <span>{selectedMovie.year}</span>
                  <span>·</span>
                  <span>{movieDurationLabel(selectedMovie.duration, copy)}</span>
                </div>
                <div className="mt-2 flex items-center gap-1.5">
                  <span className="inline-flex items-center gap-1 rounded-[5px] border border-[var(--nova-accent-color)]/25 bg-[var(--nova-accent-color)]/10 px-1.5 py-1 text-[10px] font-bold text-[var(--nova-accent-color)]">
                    <Star className="h-3 w-3 fill-current" /> {selectedMovie.rating.toFixed(1)}
                  </span>
                  <span className="text-[9px] text-[var(--nova-text-secondary)]">{(ru ? selectedMovie.genresRu : selectedMovie.genres).join(' · ')}</span>
                </div>
              </div>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto p-4 sm:p-5">
              <h3 className="mb-1.5 text-[10px] font-bold uppercase tracking-[0.16em] text-[var(--nova-text-muted)]">
                {copy.synopsis}
              </h3>
              <p className="text-[13px] leading-relaxed text-[var(--nova-text-secondary)]">
                {ru ? selectedMovie.descriptionRu : selectedMovie.description}
              </p>
              {selectedMovie.director && (
                <p className="mt-3 text-[11px] text-[var(--nova-text-secondary)]">
                  <span className="font-semibold">{copy.director}</span>{selectedMovie.director}
                </p>
              )}
              {selectedMovie.actors && selectedMovie.actors.length > 0 && (
                <p className="mt-2 text-[11px] leading-relaxed text-[var(--nova-text-secondary)]">
                  <span className="font-semibold">{copy.cast}</span>{selectedMovie.actors.join(', ')}
                </p>
              )}
              {selectedMovie.tmdbId && (
                <section className="mt-4 rounded-[10px] border border-[var(--nova-border-subtle)] bg-[var(--nova-surface-raised)] p-3" data-testid="movie-watch-providers">
                  <h3 className="mb-2 text-[10px] font-bold uppercase tracking-[0.16em] text-[var(--nova-text-muted)]">
                    {`${copy.whereToWatch} · ${region}`}
                  </h3>
                  {(() => {
                    const providerSections = [
                      { key: 'flatrate', label: copy.subscriptionProviders, providers: selectedMovie.watchProviders?.flatrate },
                      { key: 'free', label: copy.freeProviders, providers: selectedMovie.watchProviders?.free },
                      { key: 'ads', label: copy.adSupportedProviders, providers: selectedMovie.watchProviders?.ads },
                      { key: 'rent', label: copy.rentProviders, providers: selectedMovie.watchProviders?.rent },
                      { key: 'buy', label: copy.buyProviders, providers: selectedMovie.watchProviders?.buy },
                    ].flatMap((section) => {
                      const unique = Array.from(new Map((section.providers ?? []).map((provider) => [provider.provider_id, provider])).values());
                      return unique.length > 0 ? [{ ...section, providers: unique }] : [];
                    });
                    return watchProvidersLoading
                      ? <p role="status" className="text-[10px] text-[var(--nova-text-muted)]">{copy.loadingProviders}</p>
                      : watchProvidersError
                        ? (
                          <div role="status" data-testid="movie-watch-providers-error" className="space-y-2">
                            <p className="text-[10px] leading-relaxed text-[var(--nova-text-muted)]">{copy.providersUnavailable}</p>
                            <button
                              type="button"
                              onClick={() => setWatchProvidersRetryKey((current) => current + 1)}
                              className="inline-flex min-h-8 items-center justify-center rounded-[6px] border border-[var(--nova-border-subtle)] px-3 text-[10px] font-semibold text-[var(--nova-accent-color)]"
                            >
                              {copy.retry}
                            </button>
                          </div>
                        )
                        : providerSections.length > 0
                        ? (
                          <div className="space-y-2" data-testid="movie-provider-groups">
                            {providerSections.map((section) => (
                              <div key={section.key} data-testid={`movie-provider-${section.key}`}>
                                <h4 className="mb-0.5 text-[9px] font-bold uppercase tracking-[0.12em] text-[var(--nova-text-muted)]">{section.label}</h4>
                                <p className="text-[11px] leading-relaxed text-[var(--nova-text-secondary)]">
                                  {section.providers.map((provider) => provider.provider_name).join(' · ')}
                                </p>
                              </div>
                            ))}
                          </div>
                        )
                        : <p className="text-[10px] text-[var(--nova-text-muted)]">{copy.noProviders}</p>;
                  })()}
                  {(selectedMovie.watchProvidersUrl || selectedMovie.tmdbUrl) && (
                    <a href={selectedMovie.watchProvidersUrl || selectedMovie.tmdbUrl} target="_blank" rel="noopener noreferrer" className="mt-2 inline-flex min-h-9 items-center text-[10px] font-semibold text-[var(--nova-accent-color)]">
                      {copy.checkTmdb} ↗
                    </a>
                  )}
                </section>
              )}
              <div className="mt-3 flex flex-wrap gap-2">
                <a href="https://lampa.mx/" target="_blank" rel="noopener noreferrer" data-testid="movie-lampa-link" className="inline-flex min-h-10 items-center justify-center rounded-[8px] border border-[var(--nova-border-subtle)] bg-[var(--nova-overlay-weak)] px-3 text-[10px] font-semibold text-[var(--nova-text-secondary)]">
                  {copy.openLampa} ↗
                </a>
                {selectedMovie.trailerUrl && (
                  <a href={selectedMovie.trailerUrl} target="_blank" rel="noopener noreferrer" data-testid="movie-trailer-link" className="inline-flex min-h-10 items-center justify-center rounded-[8px] border border-[var(--nova-border-subtle)] bg-[var(--nova-overlay-weak)] px-3 text-[10px] font-semibold text-[var(--nova-text-secondary)]">
                    {copy.trailer} ↗
                  </a>
                )}
              </div>
              <div className="mt-4 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  data-testid="movie-detail-favorite"
                  aria-label={favorites.has(selectedMovie.id) ? copy.removeFavorite : copy.addFavorite}
                  aria-pressed={favorites.has(selectedMovie.id)}
                  onClick={() => toggleFavorite(selectedMovie)}
                  className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-[8px] border border-[var(--nova-border-subtle)] bg-[var(--nova-overlay-weak)] text-[11px] font-semibold"
                >
                  <Heart className={`h-4 w-4 ${favorites.has(selectedMovie.id) ? 'fill-current text-[var(--nova-accent-color)]' : ''}`} />
                  {favorites.has(selectedMovie.id)
                    ? (copy.inFavorites)
                    : copy.addFavorite}
                </button>
                <button
                  type="button"
                  data-testid="movie-detail-continue"
                  aria-pressed={Boolean(progress[selectedMovie.id])}
                  onClick={() => toggleProgress(selectedMovie)}
                  className={`inline-flex min-h-11 items-center justify-center gap-1.5 rounded-[8px] border text-[11px] font-semibold ${
                    progress[selectedMovie.id]
                      ? 'border-[var(--nova-accent-color)]/50 bg-[var(--nova-accent-color)]/12 text-[var(--nova-accent-color)]'
                      : 'border-[var(--nova-border-subtle)] bg-[var(--nova-overlay-weak)]'
                  }`}
                >
                  {progress[selectedMovie.id] ? (
                    <Check data-testid="movie-detail-watch-icon" data-state="saved" className="movie-action-icon-enter h-4 w-4" />
                  ) : (
                    <Plus data-testid="movie-detail-watch-icon" data-state="idle" className="h-4 w-4" />
                  )}
                  {progress[selectedMovie.id]
                    ? (copy.continueLater)
                    : (copy.watchLater)}
                </button>
                <button
                  type="button"
                  data-testid="movie-detail-send"
                  onClick={() => void sendToChat(selectedMovie)}
                  className="col-span-2 inline-flex min-h-11 items-center justify-center gap-1.5 rounded-[8px] bg-[var(--nova-accent-color)] text-[11px] font-bold text-[var(--nova-on-accent)]"
                >
                  <Send className="h-4 w-4" />
                  {copy.sendCardToChat}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div
          role="status"
          className="pointer-events-none fixed bottom-24 left-1/2 z-[100] -translate-x-1/2 rounded-[10px] border border-[var(--nova-border-subtle)] bg-[var(--nova-surface)] px-4 py-2 text-xs font-medium shadow-[var(--shadow-2)]"
        >
          {toast}
        </div>
      )}
    </div>
  );
};

export default MoviesScreen;

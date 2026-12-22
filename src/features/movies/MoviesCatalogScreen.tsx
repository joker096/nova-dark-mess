import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowUpRight,
  Clapperboard,
  Film,
  LoaderCircle,
  Play,
  Search,
  Star,
  X,
} from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import {
  movieCatalogApi,
  type MovieCatalogApi,
  type TmdbGenre,
  type TmdbMovie,
  type TmdbMovieDetails,
  type TmdbPage,
  type TmdbWatchProviders,
} from '../../lib/bots/movieCatalogApi';
import { useFocusTrap } from '../../lib/ui/useFocusTrap';
import { useAccount } from '../../hooks/useAccount';
import { isMovieRegionCode, MOVIE_REGION_CODES, movieRegionFlag, movieRegionName } from './movieRegions';

type CatalogMode = 'popular' | 'search' | 'genre';

interface MoviesCatalogScreenProps {
  onBack: () => void;
  api?: MovieCatalogApi;
  region?: string;
  /** Only the currently visible responsive app tree should fetch catalogue data. */
  active?: boolean;
}

interface CatalogRequest {
  mode: CatalogMode;
  page: number;
  append: boolean;
  query?: string;
  genreId?: number | null;
}

const IMAGE_BASE = 'https://image.tmdb.org/t/p/';
const LAMPA_URL = 'https://lampa.mx/';
const DEFAULT_CATALOG_REGION = (() => {
  const configured = String((import.meta.env.VITE_MOVIE_CATALOG_REGION as string | undefined) || 'GE')
    .trim()
    .toUpperCase();
  return isMovieRegionCode(configured) ? configured : 'GE';
})();

function readManualRegion(key: string): string | null {
  try {
    const stored = localStorage.getItem(key);
    return isMovieRegionCode(stored) ? stored : null;
  } catch {
    return null;
  }
}

const COPY = {
  ru: {
    title: 'Кино',
    eyebrow: 'КИНОТЕКА MESS&ANGER',
    headline: 'Что посмотрим сегодня?',
    subtitle: 'Ищите фильмы, изучайте оценки и смотрите, где они доступны.',
    search: 'Название фильма или актёр',
    searchCompact: 'Фильм или актёр',
    searchLabel: 'Поиск фильмов',
    searchAction: 'Найти',
    popular: 'Популярное',
    allGenres: 'Все фильмы',
    loading: 'Загружаем фильмы…',
    loadingMore: 'Загружаем ещё…',
    loadMore: 'Показать ещё',
    empty: 'Ничего не найдено',
    emptyHint: 'Попробуйте другое название или выберите жанр.',
    error: 'Не удалось загрузить каталог',
    retry: 'Повторить',
    rating: 'Рейтинг TMDB',
    details: 'О фильме',
    overview: 'Описание',
    noOverview: 'Описание пока недоступно.',
    cast: 'В ролях',
    director: 'Режиссёр',
    runtime: 'Продолжительность',
    minutes: 'мин',
    release: 'Премьера',
    providers: 'Где смотреть',
    providersMissing: 'Данные о доступности для этого региона не найдены.',
    watchOptions: 'Открыть варианты просмотра',
    trailer: 'Трейлер',
    lampa: 'Открыть Lampa.mx',
    lampaHint: 'Внешний каталог Lampa',
    close: 'Закрыть',
    tmdbNote: 'Данные о фильмах и оценки предоставлены TMDB. Mess&Anger не связан с TMDB.',
    featured: 'ВЫБОР КАТАЛОГА',
    movies: 'фильмов',
    searchResults: 'Результаты поиска',
    genreResults: 'Подборка по жанру',
    region: 'Страна каталога',
    regionDetected: 'Определена автоматически по IP',
    regionManual: 'Выбрана вручную',
    regionConfigured: 'Заданная страна каталога',
    regionFallback: 'Автоопределение недоступно · резервная страна каталога',
    regionLoading: 'Определяем страну…',
    regionSelect: 'Выберите страну',
    regionUnavailable: 'Не удалось определить страну автоматически. Используется резервная страна каталога.',
    useAutomatic: 'Определять автоматически',
    regionPrivacy: 'Страна оценивается по публичному IP через IPWhois.io. GPS не запрашивается.',
    recentPopularEyebrow: 'СВЕЖЕЕ ИЗ ПОПУЛЯРНОГО',
    recentPopular: 'Недавние премьеры',
    recentPopularHint: 'Популярные фильмы TMDB с датой выхода за последние 18 месяцев.',
  },
  en: {
    title: 'Movies',
    eyebrow: 'MESS&ANGER CINEMA',
    headline: 'What are we watching today?',
    subtitle: 'Explore movies, compare ratings and find where they are available.',
    search: 'Movie title or actor',
    searchCompact: 'Movie or actor',
    searchLabel: 'Search movies',
    searchAction: 'Search',
    popular: 'Popular',
    allGenres: 'All movies',
    loading: 'Loading movies…',
    loadingMore: 'Loading more…',
    loadMore: 'Show more',
    empty: 'No movies found',
    emptyHint: 'Try another title or choose a genre.',
    error: 'Could not load the catalogue',
    retry: 'Try again',
    rating: 'TMDB rating',
    details: 'Movie details',
    overview: 'Overview',
    noOverview: 'No overview is available yet.',
    cast: 'Cast',
    director: 'Director',
    runtime: 'Runtime',
    minutes: 'min',
    release: 'Release',
    providers: 'Where to watch',
    providersMissing: 'No availability data was found for this region.',
    watchOptions: 'Open watch options',
    trailer: 'Trailer',
    lampa: 'Open Lampa.mx',
    lampaHint: 'External catalogue by Lampa',
    close: 'Close',
    tmdbNote: 'Movie data and ratings are provided by TMDB. Mess&Anger is not endorsed by TMDB.',
    featured: 'CATALOG SPOTLIGHT',
    movies: 'movies',
    searchResults: 'Search results',
    genreResults: 'Genre collection',
    region: 'Catalogue country',
    regionDetected: 'Detected automatically by IP',
    regionManual: 'Selected manually',
    regionConfigured: 'Configured catalogue country',
    regionFallback: 'IP detection unavailable · using default catalogue country',
    regionLoading: 'Detecting country…',
    regionSelect: 'Select a country',
    regionUnavailable: 'Could not detect your country automatically. Using the default catalogue country.',
    useAutomatic: 'Use automatic detection',
    regionPrivacy: 'Your country is estimated from your public IP by IPWhois.io. GPS is not accessed.',
    recentPopularEyebrow: 'LATEST FROM POPULAR',
    recentPopular: 'Recent releases',
    recentPopularHint: 'TMDB Popular titles released within the last 18 months.',
  },
} as const;

function posterUrl(path: string | null | undefined, size = 'w500'): string | null {
  return typeof path === 'string' && path.startsWith('/')
    ? `${IMAGE_BASE}${size}${path}`
    : null;
}

function releaseYear(date?: string): string {
  return typeof date === 'string' && /^\d{4}/.test(date) ? date.slice(0, 4) : '';
}

const RECENT_RELEASE_WINDOW_MS = 548 * 24 * 60 * 60 * 1000;

function getRecentPopularMovies(items: TmdbMovie[], now = Date.now()): TmdbMovie[] {
  const cutoff = now - RECENT_RELEASE_WINDOW_MS;
  return items
    .filter((movie) => {
      const releaseDate = movie.release_date;
      if (!releaseDate || !/^\d{4}-\d{2}-\d{2}$/.test(releaseDate)) return false;
      const timestamp = Date.parse(`${releaseDate}T00:00:00.000Z`);
      return Number.isFinite(timestamp) && timestamp >= cutoff && timestamp <= now;
    })
    .sort((left, right) => Date.parse(`${right.release_date}T00:00:00.000Z`) - Date.parse(`${left.release_date}T00:00:00.000Z`))
    .slice(0, 8);
}

function uniqueMovies(items: TmdbMovie[]): TmdbMovie[] {
  const seen = new Set<number>();
  return items.filter((movie) => {
    if (!Number.isFinite(movie.id) || seen.has(movie.id)) return false;
    seen.add(movie.id);
    return true;
  });
}

function MoviePosterCard({
  movie,
  onOpen,
  copy,
  testIdPrefix = 'movie-card',
}: {
  movie: TmdbMovie;
  onOpen: (movie: TmdbMovie) => void;
  copy: (typeof COPY)['en'] | (typeof COPY)['ru'];
  testIdPrefix?: string;
}) {
  const image = posterUrl(movie.poster_path);
  const rating = typeof movie.vote_average === 'number' && movie.vote_average > 0
    ? movie.vote_average.toFixed(1)
    : null;

  return (
    <button
      type="button"
      data-testid={`${testIdPrefix}-${movie.id}`}
      data-release-date={movie.release_date ?? ''}
      aria-label={copy.details + ': ' + movie.title}
      onClick={() => onOpen(movie)}
      className="group block w-full min-w-0 text-left focus-visible:outline-none"
    >
      <div data-theme-preserve="dark" className="relative aspect-[2/3] overflow-hidden rounded-[10px] border border-[var(--nova-border-color)] bg-[var(--nova-surface-raised)] shadow-[0_12px_30px_-22px_rgba(0,0,0,.75)] transition duration-200 group-hover:-translate-y-1 group-hover:border-[color-mix(in_srgb,var(--nova-accent-color)_45%,var(--nova-border-color))] group-hover:shadow-[0_18px_38px_-22px_rgba(0,0,0,.8)]">
        <div className="absolute inset-0 flex items-center justify-center text-[var(--nova-text-muted)]">
          <Clapperboard className="h-8 w-8 opacity-40" aria-hidden="true" />
        </div>
        {image && (
          <img
            src={image}
            alt={movie.title + ' poster'}
            loading="lazy"
            decoding="async"
            className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
            onError={(event) => { event.currentTarget.style.display = 'none'; }}
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/95 via-black/5 to-black/10" />
        {rating && (
          <span className="absolute right-2 top-2 inline-flex items-center gap-1 rounded-lg border border-white/15 bg-black/80 px-2 py-1 text-[11px] font-bold tabular-nums !text-white shadow-lg backdrop-blur-md">
            <Star className="h-3 w-3 fill-amber-300 text-amber-300" aria-hidden="true" />
            {rating}
          </span>
        )}
        <span className="absolute inset-x-0 bottom-0 p-3">
          <span className="block line-clamp-2 text-[13px] font-semibold leading-snug !text-white sm:text-sm">
            {movie.title}
          </span>
          <span className="mt-1 block text-[11px] font-medium !text-white/80">
            {releaseYear(movie.release_date) || '—'}
          </span>
        </span>
      </div>
    </button>
  );
}

function getProviders(providers: TmdbWatchProviders | null): Array<{ provider_id: number; provider_name: string; logo_path: string }> {
  if (!providers) return [];
  const all = [
    ...(providers.flatrate ?? []),
    ...(providers.free ?? []),
    ...(providers.ads ?? []),
    ...(providers.rent ?? []),
    ...(providers.buy ?? []),
  ];
  const seen = new Set<number>();
  return all.filter((provider) => {
    if (seen.has(provider.provider_id)) return false;
    seen.add(provider.provider_id);
    return true;
  });
}

export function MoviesCatalogScreen({ onBack, api = movieCatalogApi, region, active = true }: MoviesCatalogScreenProps) {
  const { language } = useLanguage();
  const { account } = useAccount();
  const copy = language === 'ru' ? COPY.ru : COPY.en;
  const apiLanguage = ({
    en: 'en-US',
    ru: 'ru-RU',
    uk: 'uk-UA',
    de: 'de-DE',
    es: 'es-ES',
    tr: 'tr-TR',
    id: 'id-ID',
    vi: 'vi-VN',
    ar: 'ar-SA',
    th: 'th-TH',
    fr: 'fr-FR',
    pt: 'pt-BR',
    it: 'it-IT',
    pl: 'pl-PL',
    nl: 'nl-NL',
    sv: 'sv-SE',
    zh: 'zh-CN',
    ja: 'ja-JP',
    ko: 'ko-KR',
    hi: 'hi-IN',
  } as const)[language] ?? 'en-US';
  const regionStorageKey = `nova_movie_region_v1:${account.id || 'default'}`;
  const [manualRegionState, setManualRegionState] = useState<{ key: string; value: string | null }>(() => ({
    key: regionStorageKey,
    value: readManualRegion(regionStorageKey),
  }));
  // Resolve the account's saved country synchronously during an account switch.
  // This prevents one account's previous selection from flashing or being queried for another.
  const manualRegion = manualRegionState.key === regionStorageKey
    ? manualRegionState.value
    : readManualRegion(regionStorageKey);
  const [detectedRegionState, setDetectedRegionState] = useState<{ key: string; value: string | null }>({
    key: regionStorageKey,
    value: region && isMovieRegionCode(region) ? region : null,
  });
  const detectedRegion = detectedRegionState.key === regionStorageKey ? detectedRegionState.value : null;
  const setDetectedRegion = (value: string | null) => {
    setDetectedRegionState({ key: regionStorageKey, value });
  };
  const [regionLoading, setRegionLoading] = useState(!region && !manualRegion);
  const [regionRetryKey, setRegionRetryKey] = useState(0);
  // Keep the catalogue usable while IP detection is unavailable or still in flight.
  // The fallback is not persisted as a manual preference and can be replaced by IP detection.
  const catalogRegion = manualRegion ?? (region && isMovieRegionCode(region) ? region : detectedRegion ?? DEFAULT_CATALOG_REGION);
  const countryOptions = useMemo(() => MOVIE_REGION_CODES
    .map((code) => ({
      code,
      label: `${movieRegionFlag(code)} ${movieRegionName(code, language)}`,
    }))
    .sort((a, b) => a.label.localeCompare(b.label, language)), [language]);

  // Desktop and mobile layouts keep separate screen trees mounted. When a
  // previously hidden tree becomes active (for example after rotation), read
  // the latest per-account choice instead of reusing its stale component state.
  useEffect(() => {
    if (!active) return;
    try {
      const stored = localStorage.getItem(regionStorageKey);
      setManualRegionState({
        key: regionStorageKey,
        value: isMovieRegionCode(stored) ? stored : null,
      });
    } catch {
      // Preserve this instance's in-memory choice when storage is unavailable.
    }
  }, [active, regionStorageKey]);

  useEffect(() => {
    setDetectedRegion(null);
  }, [regionStorageKey]);

  useEffect(() => {
    if (!active) return;
    if (manualRegion) {
      setRegionLoading(false);
      return;
    }
    if (region && isMovieRegionCode(region)) {
      setDetectedRegion(region);
      setRegionLoading(false);
      return;
    }

    let isCurrent = true;
    setRegionLoading(true);
    api.detectRegion()
      .then((result) => {
        if (isCurrent && isMovieRegionCode(result.countryCode)) {
          setDetectedRegion(result.countryCode);
        }
      })
      .catch(() => {
        if (isCurrent) setDetectedRegion(null);
      })
      .finally(() => {
        if (isCurrent) setRegionLoading(false);
      });

    return () => { isCurrent = false; };
  }, [active, api, manualRegion, region, regionRetryKey, regionStorageKey]);

  const [movies, setMovies] = useState<TmdbMovie[]>([]);
  const [genres, setGenres] = useState<TmdbGenre[]>([]);
  const [mode, setMode] = useState<CatalogMode>('popular');
  const [selectedGenre, setSelectedGenre] = useState<number | null>(null);
  const [searchText, setSearchText] = useState('');
  const [submittedQuery, setSubmittedQuery] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState(false);
  const requestId = useRef(0);

  const [selectedMovie, setSelectedMovie] = useState<TmdbMovie | null>(null);
  const [details, setDetails] = useState<TmdbMovieDetails | null>(null);
  const [watchProviders, setWatchProviders] = useState<TmdbWatchProviders | null>(null);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [detailsError, setDetailsError] = useState(false);
  const detailDialogRef = useFocusTrap<HTMLDivElement>(Boolean(selectedMovie), () => setSelectedMovie(null));

  const requestMovies = useCallback(async ({ mode: requestMode, page: requestPage, append, query, genreId }: CatalogRequest) => {
    const id = ++requestId.current;
    if (!catalogRegion && requestMode !== 'search') {
      setLoading(false);
      setLoadingMore(false);
      return;
    }
    if (append) setLoadingMore(true);
    else {
      setLoading(true);
      setError(false);
    }

    try {
      let result: TmdbPage<TmdbMovie>;
      if (requestMode === 'search' && query) {
        result = await api.search(query, { page: requestPage, language: apiLanguage });
      } else if (requestMode === 'genre' && genreId !== null && genreId !== undefined) {
        result = await api.discover({ page: requestPage, language: apiLanguage, region: catalogRegion!, genreId });
      } else {
        result = await api.popular({ page: requestPage, language: apiLanguage, region: catalogRegion! });
      }

      if (id !== requestId.current) return;
      setMovies((previous) => append ? uniqueMovies([...previous, ...result.results]) : uniqueMovies(result.results));
      setPage(result.page);
      setTotalPages(Math.max(1, result.total_pages));
      setError(false);
    } catch {
      if (id !== requestId.current) return;
      setError(true);
      if (!append) setMovies([]);
    } finally {
      if (id === requestId.current) {
        setLoading(false);
        setLoadingMore(false);
      }
    }
  }, [api, apiLanguage, catalogRegion]);

  useEffect(() => {
    if (!active) return;
    if (!catalogRegion) {
      setLoading(false);
      setMovies([]);
      return;
    }
    let isCurrent = true;
    void requestMovies({ mode: 'popular', page: 1, append: false });
    api.genres(apiLanguage)
      .then((result) => { if (isCurrent) setGenres(result.genres ?? []); })
      .catch(() => { if (isCurrent) setGenres([]); });
    return () => {
      isCurrent = false;
      requestId.current += 1;
    };
  }, [active, api, apiLanguage, catalogRegion, requestMovies]);

  useEffect(() => {
    if (!active) return;
    if (!selectedMovie) {
      setDetails(null);
      setWatchProviders(null);
      setDetailsError(false);
      return;
    }

    let isCurrent = true;
    setDetails(null);
    setWatchProviders(null);
    setDetailsLoading(true);
    setDetailsError(false);
    Promise.allSettled([
      api.details(selectedMovie.id, apiLanguage),
      catalogRegion ? api.providers(selectedMovie.id, catalogRegion) : Promise.resolve(null),
    ]).then(([detailResult, providerResult]) => {
      if (!isCurrent) return;
      if (detailResult.status === 'fulfilled') setDetails(detailResult.value);
      else setDetailsError(true);
      setWatchProviders(providerResult.status === 'fulfilled' ? providerResult.value : null);
    }).finally(() => {
      if (isCurrent) setDetailsLoading(false);
    });

    return () => { isCurrent = false; };
  }, [active, api, apiLanguage, catalogRegion, selectedMovie]);

  const recentPopularMovies = useMemo(
    () => mode === 'popular' ? getRecentPopularMovies(movies) : [],
    [mode, movies],
  );

  const heroMovie = movies[0];
  const heroBackdrop = posterUrl(heroMovie?.backdrop_path, 'w1280');

  const title = useMemo(() => {
    if (mode === 'search') return copy.searchResults;
    if (mode === 'genre') return copy.genreResults;
    return copy.popular;
  }, [copy, mode]);

  const handlePopular = () => {
    setMode('popular');
    setSelectedGenre(null);
    setSubmittedQuery('');
    setSearchText('');
    void requestMovies({ mode: 'popular', page: 1, append: false });
  };

  const handleGenre = (genreId: number | null) => {
    setSelectedGenre(genreId);
    setSubmittedQuery('');
    setSearchText('');
    const nextMode: CatalogMode = genreId === null ? 'popular' : 'genre';
    setMode(nextMode);
    void requestMovies({ mode: nextMode, page: 1, append: false, genreId });
  };

  const handleSearch = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const query = searchText.trim();
    if (!query) {
      handlePopular();
      return;
    }
    setMode('search');
    setSelectedGenre(null);
    setSubmittedQuery(query);
    void requestMovies({ mode: 'search', page: 1, append: false, query });
  };

  const handleRegionChange = (nextRegion: string) => {
    if (!isMovieRegionCode(nextRegion)) return;
    try {
      localStorage.setItem(regionStorageKey, nextRegion);
    } catch {
      // Keep the selection in memory for this session if storage is unavailable.
    }
    setManualRegionState({ key: regionStorageKey, value: nextRegion });
    setDetectedRegion(null);
    setMode('popular');
    setSelectedGenre(null);
    setSubmittedQuery('');
    setSearchText('');
    setMovies([]);
    setError(false);
    setLoading(true);
  };

  const useAutomaticRegion = () => {
    try {
      localStorage.removeItem(regionStorageKey);
    } catch {
      // Automatic detection still works for this session.
    }
    setManualRegionState({ key: regionStorageKey, value: null });
    setDetectedRegion(null);
    setRegionLoading(true);
    setRegionRetryKey((value) => value + 1);
    setMode('popular');
    setSelectedGenre(null);
    setSubmittedQuery('');
    setSearchText('');
    setMovies([]);
    setError(false);
    setLoading(true);
  };

  const loadMore = () => {
    if (loading || loadingMore || page >= totalPages) return;
    void requestMovies({
      mode,
      page: page + 1,
      append: true,
      query: submittedQuery,
      genreId: selectedGenre,
    });
  };

  const retry = () => {
    void requestMovies({
      mode,
      page: 1,
      append: false,
      query: submittedQuery,
      genreId: selectedGenre,
    });
  };

  const providerList = getProviders(watchProviders);
  const director = details?.credits?.crew?.find((person) => person.job === 'Director')?.name;
  const trailer = details?.videos?.results?.find((video) => video.site === 'YouTube' && video.type === 'Trailer');

  return (
    <div className="movie-catalog flex h-full min-h-0 flex-col overflow-hidden bg-[var(--nova-canvas)] text-[var(--nova-text-primary)]">
      <header className="z-10 flex shrink-0 items-center gap-3 border-b border-[var(--nova-border-color)] bg-[color-mix(in_srgb,var(--nova-surface)_86%,transparent)] px-3 py-3 backdrop-blur-xl sm:px-5">
        <button
          type="button"
          data-testid="movie-catalog-back-button"
          onClick={onBack}
          aria-label={copy.close}
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[var(--nova-border-color)] bg-[var(--nova-surface-raised)] text-[var(--nova-text-secondary)] transition hover:text-[var(--nova-text-primary)] active:scale-95"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        </button>
        <div data-testid="movie-catalog-mark" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[var(--nova-border-color)] bg-[var(--nova-surface-raised)] text-[var(--nova-accent-color)] shadow-[inset_0_1px_0_rgba(255,255,255,.08)]">
          <Film className="h-5 w-5" aria-hidden="true" />
        </div>
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-[15px] font-bold tracking-tight">{copy.title}</h1>
          <p className="truncate text-[11px] text-[var(--nova-text-muted)]">TMDB · {catalogRegion ?? (regionLoading ? copy.regionLoading : copy.regionSelect)}</p>
        </div>
        <a
          href={LAMPA_URL}
          target="_blank"
          rel="noreferrer noopener"
          className="inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-xl border border-[var(--nova-border-color)] bg-[var(--nova-surface-raised)] px-3 text-[11px] font-semibold text-[var(--nova-text-secondary)] transition hover:border-[var(--nova-accent-color)]/40 hover:text-[var(--nova-text-primary)]"
        >
          <span className="hidden sm:inline">{copy.lampa}</span>
          <span className="sm:hidden">Lampa</span>
          <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
        </a>
      </header>

      <main className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
        <div className="mx-auto w-full max-w-[1500px] space-y-6 px-3 pb-10 pt-4 sm:space-y-7 sm:px-5 sm:pt-6 xl:px-8">
          <section className="space-y-4" data-testid="movie-search-panel">
            <form
              data-testid="movie-search-form"
              onSubmit={handleSearch}
              className="flex min-w-0 items-center gap-2 rounded-xl border border-[var(--nova-field-border,var(--nova-border-color))] bg-[var(--nova-field-bg,var(--nova-surface))] p-1.5 shadow-[inset_0_1px_2px_rgba(0,0,0,.12),0_12px_28px_-24px_rgba(0,0,0,.7)] transition focus-within:border-[var(--nova-accent-color)] focus-within:shadow-[0_0_0_3px_color-mix(in_srgb,var(--nova-accent-color)_16%,transparent)]"
            >
              <Search className="ml-2 h-5 w-5 shrink-0 text-[var(--nova-text-muted)]" aria-hidden="true" />
              <input
                type="search"
                value={searchText}
                onChange={(event) => setSearchText(event.target.value)}
                aria-label={copy.searchLabel}
                placeholder={copy.searchCompact}
                autoComplete="off"
                className="h-10 min-w-0 flex-1 border-0 bg-transparent px-1 text-sm text-[var(--nova-text-primary)] outline-none placeholder:text-[var(--nova-text-muted)] focus:ring-0"
              />
              {searchText && (
                <button
                  type="button"
                  onClick={() => { setSearchText(''); if (submittedQuery) handlePopular(); }}
                  aria-label={copy.close}
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-[var(--nova-text-muted)] hover:bg-[var(--nova-overlay-weak)] hover:text-[var(--nova-text-primary)]"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
              <button
                type="submit"
                className="flex h-10 shrink-0 items-center gap-2 rounded-xl bg-[var(--nova-accent-color)] px-4 text-xs font-bold text-[var(--nova-on-action,#fff)] shadow-[0_7px_18px_color-mix(in_srgb,var(--nova-accent-color)_26%,transparent)] transition hover:brightness-110 active:scale-[.98]"
              >
                {copy.searchAction}
              </button>
            </form>
          </section>

          <section data-testid="movie-featured-hero" className="relative isolate min-h-[190px] overflow-hidden rounded-[14px] border border-[var(--nova-border-color)] bg-[linear-gradient(120deg,color-mix(in_srgb,var(--nova-text-primary)_4%,var(--nova-surface)),var(--nova-surface)_62%,var(--nova-surface-raised))] shadow-[0_18px_48px_-34px_rgba(0,0,0,.8)] sm:min-h-[220px] sm:rounded-[14px]">
            {heroBackdrop && (
              <img
                src={heroBackdrop}
                alt=""
                aria-hidden="true"
                className="absolute inset-0 h-full w-full object-cover opacity-30"
              />
            )}
            <div className="absolute inset-0 bg-[linear-gradient(90deg,var(--nova-surface)_0%,color-mix(in_srgb,var(--nova-surface)_92%,transparent)_55%,transparent_100%)]" />
            <div data-testid="movie-featured-hero-glow" className="absolute inset-0 bg-[radial-gradient(ellipse_at_85%_0%,color-mix(in_srgb,var(--nova-text-primary)_5%,transparent),transparent_55%)]" />
            <div className="relative z-[1] flex min-h-[190px] max-w-3xl flex-col justify-center p-5 sm:min-h-[220px] sm:p-8">
              <span data-testid="movie-featured-eyebrow" className="mb-3 inline-flex w-fit items-center gap-2 rounded-full border border-[var(--nova-border-color)] bg-[var(--nova-surface-raised)] px-3 py-1 text-[9px] font-bold tracking-[.18em] text-[var(--nova-accent-color)]">
                <span className="h-1.5 w-1.5 rounded-full bg-[var(--nova-accent-color)] shadow-[0_0_10px_var(--nova-accent-color)]" />
                {copy.eyebrow}
              </span>
              <div className="flex min-w-0 items-center gap-4 sm:gap-6">
                {heroMovie && mode === 'popular' && posterUrl(heroMovie.poster_path) && (
                  <img
                    src={posterUrl(heroMovie.poster_path)!}
                    alt={heroMovie.title + ' poster'}
                    data-testid="movie-featured-poster"
                    loading="lazy"
                    decoding="async"
                    className="order-2 aspect-[2/3] w-[clamp(76px,22vw,148px)] shrink-0 rounded-[10px] border border-white/15 object-cover shadow-[0_18px_38px_-18px_rgba(0,0,0,.9)]"
                  />
                )}
                <div className="min-w-0 flex-1">
                  <h2 data-testid="movie-featured-title" className="max-w-xl text-[clamp(1.55rem,4vw,2.8rem)] font-black leading-[1.05] tracking-tight text-[var(--nova-text-primary)]">
                    {heroMovie && mode === 'popular' ? heroMovie.title : copy.headline}
                  </h2>
                  <p className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] font-semibold text-[var(--nova-text-secondary)] sm:text-xs">
                    {heroMovie && mode === 'popular' ? (
                      <>
                        <span>{releaseYear(heroMovie.release_date) || '—'}</span>
                        <span aria-hidden="true">·</span>
                        <span>{copy.rating} {heroMovie.vote_average > 0 ? heroMovie.vote_average.toFixed(1) : '—'}</span>
                      </>
                    ) : copy.subtitle}
                  </p>
                  {heroMovie && mode === 'popular' && (
                    <button
                      type="button"
                      data-testid="movie-featured-details"
                      onClick={() => setSelectedMovie(heroMovie)}
                      className="mt-4 inline-flex min-h-10 items-center gap-2 rounded-[8px] bg-[var(--nova-accent-color)] px-4 text-xs font-bold text-[var(--nova-on-action,#fff)] shadow-[0_8px_20px_color-mix(in_srgb,var(--nova-accent-color)_24%,transparent)] transition hover:brightness-110 active:scale-[.98]"
                    >
                      {copy.details}
                      <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  )}
                </div>
              </div>
              <div className="mt-5 flex flex-wrap items-center gap-2 text-[10px] text-[var(--nova-text-muted)]">
                <span className="rounded-lg border border-[var(--nova-border-color)] bg-black/10 px-2.5 py-1.5">{copy.rating}</span>
                <label className="inline-flex min-h-9 items-center gap-2 rounded-lg border border-[var(--nova-border-color)] bg-black/10 px-2.5 py-1.5">
                  <span className="font-semibold">{copy.region}</span>
                  <select
                    data-testid="movie-region-select"
                    aria-label={copy.region}
                    value={catalogRegion ?? ''}
                    onChange={(event) => handleRegionChange(event.target.value)}
                    className="max-w-[190px] min-w-0 border-0 bg-transparent text-[11px] font-semibold text-[var(--nova-text-primary)] outline-none focus:ring-0"
                  >
                    <option value="">{regionLoading ? copy.regionLoading : copy.regionSelect}</option>
                    {countryOptions.map((country) => (
                      <option key={country.code} value={country.code}>{country.label}</option>
                    ))}
                  </select>
                </label>
                <span data-testid="movie-region-source" className="text-[10px] text-[var(--nova-text-muted)]">
                  {manualRegion ? copy.regionManual : detectedRegion ? copy.regionDetected : region && isMovieRegionCode(region) ? copy.regionConfigured : regionLoading ? copy.regionLoading : copy.regionFallback}
                </span>
                {manualRegion && (
                  <button
                    type="button"
                    onClick={useAutomaticRegion}
                    className="min-h-8 rounded-lg border border-[var(--nova-border-color)] px-2.5 text-[10px] font-semibold text-[var(--nova-text-secondary)] transition hover:border-[var(--nova-accent-color)]/45 hover:text-[var(--nova-text-primary)]"
                  >
                    {copy.useAutomatic}
                  </button>
                )}
                <p className="w-full px-1 text-[9px] leading-relaxed text-[var(--nova-text-muted)]">{copy.regionPrivacy}</p>
              </div>
            </div>
          </section>

          <section className="space-y-4">
            {genres.length > 0 && (
              <div data-testid="movie-genre-filter" className="flex min-w-0 items-center gap-2 overflow-x-auto pb-1 no-scrollbar" aria-label={copy.genreResults}>
                <button
                  type="button"
                  onClick={() => handleGenre(null)}
                  aria-pressed={selectedGenre === null && mode !== 'search'}
                  className={`shrink-0 rounded-full border px-3.5 py-2 text-[11px] font-semibold transition ${selectedGenre === null && mode !== 'search'
                    ? 'border-[var(--nova-accent-color)]/65 bg-[var(--nova-surface-raised)] text-[var(--nova-accent-color)]'
                    : 'border-[var(--nova-border-color)] bg-[var(--nova-surface)] text-[var(--nova-text-secondary)] hover:border-[var(--nova-accent-color)]/35'}`}
                >
                  {copy.allGenres}
                </button>
                {genres.map((genre) => (
                  <button
                    key={genre.id}
                    type="button"
                    data-testid={`movie-genre-${genre.id}`}
                    onClick={() => handleGenre(genre.id)}
                    aria-pressed={selectedGenre === genre.id}
                    className={`shrink-0 rounded-full border px-3.5 py-2 text-[11px] font-semibold transition ${selectedGenre === genre.id
                      ? 'border-[var(--nova-accent-color)]/65 bg-[var(--nova-surface-raised)] text-[var(--nova-accent-color)]'
                      : 'border-[var(--nova-border-color)] bg-[var(--nova-surface)] text-[var(--nova-text-secondary)] hover:border-[var(--nova-accent-color)]/35'}`}
                  >
                    {genre.name}
                  </button>
                ))}
              </div>
            )}
          </section>

          {recentPopularMovies.length > 0 && (
            <section data-testid="movie-recent-rail" className="min-w-0 space-y-3">
              <div className="space-y-1">
                <p className="text-[9px] font-bold uppercase tracking-[.2em] text-[var(--nova-accent-color)]">{copy.recentPopularEyebrow}</p>
                <div className="flex items-end justify-between gap-3">
                  <h2 className="truncate text-lg font-bold tracking-tight sm:text-xl">{copy.recentPopular}</h2>
                  <span className="shrink-0 text-[10px] font-medium tabular-nums text-[var(--nova-text-muted)]">{recentPopularMovies.length} {copy.movies}</span>
                </div>
                <p className="text-[10px] leading-relaxed text-[var(--nova-text-muted)]">{copy.recentPopularHint}</p>
              </div>
              <div className="flex min-w-0 snap-x snap-mandatory gap-3 overflow-x-auto overscroll-x-contain pb-2 no-scrollbar" aria-label={copy.recentPopular}>
                {recentPopularMovies.map((movie) => (
                  <div key={movie.id} className="w-[112px] shrink-0 snap-start sm:w-[136px]">
                    <MoviePosterCard movie={movie} onOpen={setSelectedMovie} copy={copy} testIdPrefix="movie-recent-card" />
                  </div>
                ))}
              </div>
            </section>
          )}

          <section className="space-y-4">
            <div className="flex items-end justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[9px] font-bold uppercase tracking-[.2em] text-[var(--nova-accent-color)]">{copy.featured}</p>
                <h2 className="mt-1 truncate text-lg font-bold tracking-tight sm:text-xl">{title}</h2>
              </div>
              {!loading && movies.length > 0 && (
                <span className="shrink-0 text-[10px] font-medium tabular-nums text-[var(--nova-text-muted)]">
                  {movies.length} {copy.movies}
                </span>
              )}
            </div>

            {error && (
              <div role="alert" className="flex flex-col items-start gap-3 rounded-xl border border-red-500/25 bg-red-500/5 p-4 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-sm text-[var(--nova-text-secondary)]">{copy.error}</p>
                <button type="button" onClick={retry} className="rounded-xl border border-[var(--nova-border-color)] px-3 py-2 text-xs font-semibold text-[var(--nova-text-primary)] hover:border-[var(--nova-accent-color)]/45">
                  {copy.retry}
                </button>
              </div>
            )}

            {loading && movies.length === 0 ? (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4 2xl:grid-cols-5">
                {Array.from({ length: 8 }, (_, index) => (
                  <div key={index} className="aspect-[2/3] animate-pulse rounded-[10px] border border-[var(--nova-border-color)] bg-[var(--nova-surface-raised)]" />
                ))}
              </div>
            ) : movies.length > 0 ? (
              <div data-testid="movie-grid" className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4 2xl:grid-cols-5">
                {movies.map((movie) => (
                  <MoviePosterCard key={movie.id} movie={movie} onOpen={setSelectedMovie} copy={copy} />
                ))}
              </div>
            ) : !error ? (
              <div data-testid="movie-grid-empty" className="flex flex-col items-center justify-center rounded-[12px] border border-dashed border-[var(--nova-border-color)] bg-[var(--nova-surface)]/55 px-5 py-14 text-center">
                <Film className="mb-3 h-8 w-8 text-[var(--nova-text-muted)]" aria-hidden="true" />
                <h3 className="text-sm font-bold">{copy.empty}</h3>
                <p className="mt-1 max-w-sm text-xs leading-relaxed text-[var(--nova-text-muted)]">{copy.emptyHint}</p>
              </div>
            ) : null}

            {page < totalPages && movies.length > 0 && (
              <div className="flex justify-center pt-2">
                <button
                  type="button"
                  onClick={loadMore}
                  disabled={loadingMore}
                  className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-[var(--nova-border-color)] bg-[var(--nova-surface)] px-5 text-xs font-bold text-[var(--nova-text-secondary)] transition hover:border-[var(--nova-accent-color)]/45 hover:text-[var(--nova-text-primary)] disabled:opacity-60"
                >
                  {loadingMore && <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" />}
                  {loadingMore ? copy.loadingMore : copy.loadMore}
                </button>
              </div>
            )}
          </section>

          <footer className="flex flex-col gap-3 border-t border-[var(--nova-border-color)] pt-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="max-w-3xl text-[10px] leading-relaxed text-[var(--nova-text-muted)]">{copy.tmdbNote}</p>
            <a href={LAMPA_URL} target="_blank" rel="noreferrer noopener" className="inline-flex shrink-0 items-center gap-1 text-[11px] font-semibold text-[var(--nova-accent-color)] hover:underline">
              {copy.lampa} <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
            </a>
          </footer>
        </div>
      </main>

      {selectedMovie && (
        <div
          className="fixed inset-0 z-[80] flex items-center justify-center bg-black/75 p-2 backdrop-blur-md sm:p-5"
          onMouseDown={(event) => { if (event.target === event.currentTarget) setSelectedMovie(null); }}
        >
          <section
            ref={detailDialogRef}
            role="dialog"
            aria-modal="true"
            aria-label={copy.details}
            tabIndex={-1}
            className="relative flex max-h-[min(92dvh,900px)] w-full max-w-4xl flex-col overflow-hidden rounded-[14px] border border-white/10 bg-[var(--nova-surface)] text-[var(--nova-text-primary)] shadow-[0_32px_100px_rgba(0,0,0,.65)] outline-none sm:rounded-[14px]"
          >
            <button
              type="button"
              onClick={() => setSelectedMovie(null)}
              aria-label={copy.close}
              className="absolute right-3 top-3 z-20 flex h-10 w-10 items-center justify-center rounded-xl border border-white/15 bg-black/55 text-white backdrop-blur-md transition hover:bg-black/75"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="relative min-h-[200px] shrink-0 overflow-hidden sm:min-h-[270px]">
              {posterUrl(details?.backdrop_path ?? selectedMovie.backdrop_path, 'w1280') && (
                <img
                  src={posterUrl(details?.backdrop_path ?? selectedMovie.backdrop_path, 'w1280')!}
                  alt=""
                  aria-hidden="true"
                  className="absolute inset-0 h-full w-full object-cover opacity-45"
                />
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-[var(--nova-surface)] via-[var(--nova-surface)]/45 to-black/10" />
              <div className="relative z-10 flex h-full min-h-[200px] items-end gap-4 p-4 sm:min-h-[270px] sm:gap-6 sm:p-7">
                <div className="hidden w-28 shrink-0 overflow-hidden rounded-xl border border-white/15 shadow-2xl sm:block">
                  {posterUrl(details?.poster_path ?? selectedMovie.poster_path) ? (
                    <img src={posterUrl(details?.poster_path ?? selectedMovie.poster_path)!} alt={selectedMovie.title + ' poster'} className="aspect-[2/3] w-full object-cover" />
                  ) : (
                    <div className="flex aspect-[2/3] items-center justify-center bg-[var(--nova-surface-raised)]"><Film className="h-8 w-8 opacity-30" /></div>
                  )}
                </div>
                <div className="min-w-0 flex-1 pb-1">
                  <p className="mb-2 text-[9px] font-bold uppercase tracking-[.2em] text-[var(--nova-accent-color)]">{copy.details}</p>
                  <h2 className="max-w-2xl text-2xl font-black leading-tight tracking-tight text-white drop-shadow sm:text-4xl">{details?.title ?? selectedMovie.title}</h2>
                  <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2 text-[11px] font-medium text-white/80">
                    <span>{releaseYear(details?.release_date ?? selectedMovie.release_date) || '—'}</span>
                    {details?.runtime ? <span>{details.runtime} {copy.minutes}</span> : null}
                    {(details?.vote_average ?? selectedMovie.vote_average ?? 0) > 0 && (
                      <span className="inline-flex items-center gap-1 text-amber-300">
                        <Star className="h-3 w-3 fill-current" /> {(details?.vote_average ?? selectedMovie.vote_average ?? 0).toFixed(1)} / 10
                      </span>
                    )}
                    {(details?.genres ?? []).slice(0, 3).map((genre) => (
                      <span key={genre.id} className="rounded-md border border-white/15 bg-black/20 px-2 py-1">{genre.name}</span>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-5 pt-1 sm:px-7 sm:pb-7">
              {detailsLoading && (
                <div className="flex items-center gap-2 py-4 text-xs text-[var(--nova-text-muted)]">
                  <LoaderCircle className="h-4 w-4 animate-spin" /> {copy.loading}
                </div>
              )}
              {detailsError && <p role="status" className="py-3 text-xs text-[var(--nova-text-muted)]">{copy.noOverview}</p>}
              <div className="grid gap-6 py-4 md:grid-cols-[minmax(0,1.5fr)_minmax(220px,1fr)]">
                <div className="space-y-5">
                  <section>
                    <h3 className="mb-2 text-[10px] font-bold uppercase tracking-[.16em] text-[var(--nova-accent-color)]">{copy.overview}</h3>
                    <p className="text-[13px] leading-relaxed text-[var(--nova-text-secondary)]">{details?.overview || selectedMovie.overview || copy.noOverview}</p>
                  </section>
                  {director && (
                    <section>
                      <h3 className="mb-1 text-[10px] font-bold uppercase tracking-[.16em] text-[var(--nova-text-muted)]">{copy.director}</h3>
                      <p className="text-sm font-semibold">{director}</p>
                    </section>
                  )}
                  {(details?.credits?.cast?.length ?? 0) > 0 && (
                    <section>
                      <h3 className="mb-2 text-[10px] font-bold uppercase tracking-[.16em] text-[var(--nova-text-muted)]">{copy.cast}</h3>
                      <div className="flex flex-wrap gap-2">
                        {details!.credits!.cast!.slice(0, 8).map((person) => (
                          <span key={person.id} className="rounded-xl border border-[var(--nova-border-color)] bg-[var(--nova-surface-raised)] px-3 py-2 text-[11px] text-[var(--nova-text-secondary)]">
                            <span className="block font-semibold text-[var(--nova-text-primary)]">{person.name}</span>
                            {person.character && <span className="mt-0.5 block text-[10px] text-[var(--nova-text-muted)]">{person.character}</span>}
                          </span>
                        ))}
                      </div>
                    </section>
                  )}
                </div>

                <aside className="space-y-4">
                  <section className="rounded-xl border border-[var(--nova-border-color)] bg-[var(--nova-surface-raised)]/70 p-4">
                    <h3 className="mb-3 text-[10px] font-bold uppercase tracking-[.16em] text-[var(--nova-accent-color)]">{copy.providers}</h3>
                    {providerList.length > 0 ? (
                      <>
                        <div className="flex flex-wrap gap-2">
                          {providerList.slice(0, 8).map((provider) => (
                            <div key={provider.provider_id} title={provider.provider_name} className="flex items-center gap-2 rounded-xl border border-[var(--nova-border-color)] bg-[var(--nova-surface)] px-2 py-2">
                              {posterUrl(provider.logo_path, 'w92') && <img src={posterUrl(provider.logo_path, 'w92')!} alt="" className="h-6 w-6 rounded-md object-cover" />}
                              <span className="max-w-[110px] truncate text-[10px] font-semibold">{provider.provider_name}</span>
                            </div>
                          ))}
                        </div>
                        {watchProviders?.link && (
                          <a href={watchProviders.link} target="_blank" rel="noreferrer noopener" className="mt-3 flex min-h-10 items-center justify-center gap-2 rounded-xl bg-[var(--nova-accent-color)] px-3 text-[11px] font-bold text-[var(--nova-on-action,#fff)] transition hover:brightness-110">
                            {copy.watchOptions} <ArrowUpRight className="h-3.5 w-3.5" />
                          </a>
                        )}
                      </>
                    ) : (
                      <p className="text-[11px] leading-relaxed text-[var(--nova-text-muted)]">{copy.providersMissing}</p>
                    )}
                  </section>
                  {trailer && (
                    <a
                      href={`https://www.youtube.com/watch?v=${encodeURIComponent(trailer.key)}`}
                      target="_blank"
                      rel="noreferrer noopener"
                      className="flex min-h-11 items-center justify-center gap-2 rounded-xl border border-[var(--nova-border-color)] bg-[var(--nova-surface-raised)] px-3 text-xs font-bold text-[var(--nova-text-primary)] transition hover:border-[var(--nova-accent-color)]/45"
                    >
                      <Play className="h-4 w-4 fill-current" /> {copy.trailer}
                    </a>
                  )}
                  <a href={LAMPA_URL} target="_blank" rel="noreferrer noopener" className="flex min-h-11 items-center justify-center gap-2 rounded-xl border border-[var(--nova-border-color)] px-3 text-xs font-semibold text-[var(--nova-text-secondary)] transition hover:text-[var(--nova-text-primary)]">
                    {copy.lampa} <ArrowUpRight className="h-3.5 w-3.5" />
                  </a>
                </aside>
              </div>
              <p className="border-t border-[var(--nova-border-color)] pt-3 text-[9px] leading-relaxed text-[var(--nova-text-muted)]">{copy.tmdbNote}</p>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}

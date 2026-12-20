import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowLeft, Bookmark, Check, ChevronRight, Clock3, ExternalLink, Film, LoaderCircle, Search, Send, Star, X } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { triggerHaptic } from '../lib/ui/appearance';
import { getApiBase } from '../lib/premium';

type Category = 'trending' | 'popular' | 'top_rated' | 'upcoming';
interface Genre { id: number; name: string }
export interface Movie {
  id: string;
  title: string;
  originalTitle: string;
  year: number;
  genres: string[];
  genreIds: number[];
  rating: number;
  voteCount: number;
  description: string;
  posterUrl: string | null;
  backdropUrl: string | null;
  runtime?: number | null;
  director?: string;
  cast?: string[];
}
interface TmdbMovie {
  id: number; title?: string; original_title?: string; release_date?: string;
  genre_ids?: number[]; genres?: Genre[]; vote_average?: number; vote_count?: number;
  overview?: string; poster_path?: string | null; backdrop_path?: string | null;
  runtime?: number | null; credits?: { crew?: Array<{ job: string; name: string }>; cast?: Array<{ name: string }> };
}
const LIST_KEY = 'nova.movies.watchlist.v2';
const HISTORY_KEY = 'nova.movies.history.v2';
const LANGS: Record<string, string> = { ru: 'ru-RU', en: 'en-US', uk: 'uk-UA', de: 'de-DE', fr: 'fr-FR', es: 'es-ES', it: 'it-IT', pt: 'pt-PT', pl: 'pl-PL', tr: 'tr-TR', ja: 'ja-JP', ko: 'ko-KR', zh: 'zh-CN' };

function readIds(key: string): string[] {
  try { const value = JSON.parse(localStorage.getItem(key) || '[]'); return Array.isArray(value) ? value.filter((id): id is string => typeof id === 'string') : []; }
  catch { return []; }
}
function toMovie(raw: TmdbMovie): Movie {
  const genres = Array.isArray(raw.genres) ? raw.genres.map((g) => g.name) : [];
  return {
    id: String(raw.id), title: raw.title || raw.original_title || 'Untitled',
    originalTitle: raw.original_title || raw.title || '',
    year: Number.parseInt((raw.release_date || '').slice(0, 4), 10) || 0,
    genres, genreIds: Array.isArray(raw.genre_ids) ? raw.genre_ids : (raw.genres || []).map((g) => g.id),
    rating: Number(raw.vote_average || 0), voteCount: Number(raw.vote_count || 0),
    description: raw.overview || '',
    posterUrl: raw.poster_path ? `https://image.tmdb.org/t/p/w500${raw.poster_path}` : null,
    backdropUrl: raw.backdrop_path ? `https://image.tmdb.org/t/p/w1280${raw.backdrop_path}` : null,
    runtime: raw.runtime ?? null,
    director: raw.credits?.crew?.find((person) => person.job === 'Director')?.name,
    cast: raw.credits?.cast?.slice(0, 8).map((person) => person.name),
  };
}
async function catalogFetch<T>(path: string, signal?: AbortSignal): Promise<T> {
  const response = await fetch(`${getApiBase()}${path}`, { signal, headers: { Accept: 'application/json' } });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(payload.error || `HTTP ${response.status}`);
    (error as Error & { status?: number }).status = response.status;
    throw error;
  }
  return payload as T;
}
const copy = {
  ru: { title: 'Кино', subtitle: 'Откройте для себя следующий фильм', forYou: 'Для вас', popular: 'Популярное', top: 'Лучшее', upcoming: 'Скоро', search: 'Название, актёр или фильм…', watchlist: 'Мой список', history: 'Недавно открывали', empty: 'Ничего не найдено', loading: 'Загружаем каталог…', setup: 'Каталог пока не подключён', setupText: 'На сервере не задан ключ TMDB. Добавьте TMDB_API_READ_ACCESS_TOKEN в секреты сервера.', error: 'Не удалось загрузить каталог', retry: 'Повторить', details: 'О фильме', watch: 'Открыть в Lampa', save: 'В мой список', saved: 'В списке', send: 'Поделиться в чате', votes: 'оценок', director: 'Режиссёр', cast: 'В ролях', tmdb: 'Данные и рейтинги предоставлены TMDB.', attribution: 'Этот продукт использует TMDB API, но не одобрен и не сертифицирован TMDB.', more: 'Показать ещё', noOverview: 'Описание пока отсутствует.', all: 'Все жанры' },
  en: { title: 'Cinema', subtitle: 'Find your next favourite film', forYou: 'For you', popular: 'Popular', top: 'Top rated', upcoming: 'Coming soon', search: 'Title, actor or movie…', watchlist: 'My watchlist', history: 'Recently viewed', empty: 'No movies found', loading: 'Loading catalogue…', setup: 'Catalogue is not connected yet', setupText: 'TMDB_API_READ_ACCESS_TOKEN is missing on the server.', error: 'Could not load the catalogue', retry: 'Try again', details: 'Movie details', watch: 'Open in Lampa', save: 'Add to watchlist', saved: 'In watchlist', send: 'Share in chat', votes: 'votes', director: 'Director', cast: 'Cast', tmdb: 'Movie data and ratings by TMDB.', attribution: 'This product uses the TMDB API but is not endorsed or certified by TMDB.', more: 'Load more', noOverview: 'No overview is available yet.', all: 'All genres' },
};
export interface MoviesScreenProps { onBack?: () => void; onSendToChat?: (text: string, movie: Movie) => void }
export const MoviesScreen: React.FC<MoviesScreenProps> = ({ onBack, onSendToChat }) => {
  const { language, t } = useLanguage();
  const ru = language.startsWith('ru');
  const labels = ru ? copy.ru : copy.en;
  const apiLanguage = LANGS[language.split('-')[0]] || 'en-US';
  const [category, setCategory] = useState<Category>('trending');
  const [query, setQuery] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [movies, setMovies] = useState<Movie[]>([]);
  const [genres, setGenres] = useState<Genre[]>([]);
  const [genreId, setGenreId] = useState<number | null>(null);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<'setup' | 'network' | null>(null);
  const [watchlist, setWatchlist] = useState<string[]>(() => readIds(LIST_KEY));
  const [history, setHistory] = useState<string[]>(() => readIds(HISTORY_KEY));
  const [selected, setSelected] = useState<Movie | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [showWatchlist, setShowWatchlist] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => setSearchQuery(query.trim()), query.trim() ? 280 : 0);
    return () => window.clearTimeout(timer);
  }, [query]);

  useEffect(() => {
    const controller = new AbortController();
    void catalogFetch<{ genres: Genre[] }>(`/api/movies/genres?language=${encodeURIComponent(apiLanguage)}`, controller.signal)
      .then((data) => setGenres(data.genres || []))
      .catch(() => { /* The main request shows the actionable connection error. */ });
    return () => controller.abort();
  }, [apiLanguage]);

  const load = useCallback(async (nextPage: number, append: boolean) => {
    if (append) setLoadingMore(true); else { setLoading(true); setError(null); }
    try {
      const params = new URLSearchParams({ category, language: apiLanguage, page: String(nextPage) });
      if (searchQuery) params.set('query', searchQuery);
      const data = await catalogFetch<{ results: TmdbMovie[]; totalPages: number }>(`/api/movies?${params.toString()}`);
      const incoming = (data.results || []).map(toMovie);
      setMovies((previous) => append ? [...previous, ...incoming] : incoming);
      setPage(nextPage);
      setTotalPages(data.totalPages || 1);
      setError(null);
    } catch (cause) {
      const status = (cause as Error & { status?: number }).status;
      setError(status === 503 && (cause as Error).message === 'MOVIE_CATALOG_NOT_CONFIGURED' ? 'setup' : 'network');
      if (!append) setMovies([]);
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  }, [category, apiLanguage, searchQuery]);

  useEffect(() => { void load(1, false); }, [load]);

  const visibleMovies = useMemo(() => {
    const filtered = movies.map((movie) => ({ ...movie, genres: movie.genres.length ? movie.genres : movie.genreIds.map((id) => genres.find((genre) => genre.id === id)?.name).filter((name): name is string => Boolean(name)) })).filter((movie) => genreId === null || movie.genreIds.includes(genreId));
    return showWatchlist ? filtered.filter((movie) => watchlist.includes(movie.id)) : filtered;
  }, [movies, genres, genreId, showWatchlist, watchlist]);

  const toggleWatchlist = (movie: Movie) => {
    triggerHaptic('light');
    setWatchlist((current) => {
      const next = current.includes(movie.id) ? current.filter((id) => id !== movie.id) : [movie.id, ...current];
      localStorage.setItem(LIST_KEY, JSON.stringify(next));
      return next;
    });
  };

  const openMovie = async (movie: Movie) => {
    triggerHaptic('light');
    setSelected(movie);
    setDetailLoading(true);
    const next = [movie.id, ...history.filter((id) => id !== movie.id)].slice(0, 30);
    setHistory(next);
    localStorage.setItem(HISTORY_KEY, JSON.stringify(next));
    try {
      const raw = await catalogFetch<TmdbMovie>(`/api/movies/${encodeURIComponent(movie.id)}?language=${encodeURIComponent(apiLanguage)}`);
      setSelected((current) => current?.id === movie.id ? { ...movie, ...toMovie(raw) } : current);
    } catch { /* Keep the useful list-card details if the detail endpoint is offline. */ }
    finally { setDetailLoading(false); }
  };

  const shareMovie = async (movie: Movie) => {
    const url = `https://www.themoviedb.org/movie/${movie.id}`;
    const text = `🎬 ${movie.title} (${movie.year || '—'}) · ★ ${movie.rating.toFixed(1)}\\n${movie.description}`;
    try {
      if (onSendToChat) onSendToChat(text + `\\n${url}`, movie);
      else if (typeof navigator.share === 'function') await navigator.share({ title: movie.title, text, url });
      else if (navigator.clipboard?.writeText) await navigator.clipboard.writeText(text + `\\n${url}`);
      else throw new Error('SHARE_UNAVAILABLE');
      triggerHaptic('success');
    } catch {
      triggerHaptic('error');
    }
  };

  const categories: Array<{ id: Category; label: string }> = [
    { id: 'trending', label: labels.forYou }, { id: 'popular', label: labels.popular },
    { id: 'top_rated', label: labels.top }, { id: 'upcoming', label: labels.upcoming },
  ];

  return (
    <main data-testid="movies-screen" className="flex h-full min-h-0 w-full flex-col overflow-hidden bg-[var(--nova-bg)] text-[var(--nova-text-primary)]">
      <header className="z-10 shrink-0 border-b border-[var(--nova-border)] bg-[var(--nova-surface-glass)] px-4 pb-3 pt-[max(0.8rem,var(--nova-safe-top))] backdrop-blur-xl sm:px-7">
        <div className="mx-auto flex max-w-7xl items-center gap-3">
          {onBack && <button type="button" onClick={onBack} aria-label={t('common.back')} className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[var(--nova-border)] bg-[var(--nova-surface)]"><ArrowLeft size={18}/></button>}
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[.22em] text-[var(--nova-accent)]"><Film size={13}/> MESS&ANGER · CINEMA</div>
            <h1 className="mt-0.5 truncate text-xl font-bold tracking-tight">{labels.title}</h1>
          </div>
          <button type="button" onClick={() => setShowWatchlist((v) => !v)} aria-pressed={showWatchlist} data-testid="movies-favorites-toggle" className={`flex h-9 items-center gap-2 rounded-lg border px-3 text-xs font-semibold ${showWatchlist ? 'border-[var(--nova-accent)] bg-[var(--nova-accent)]/15 text-[var(--nova-accent)]' : 'border-[var(--nova-border)] bg-[var(--nova-surface)] text-[var(--nova-text-secondary)]'}`}><Bookmark size={15}/><span className="hidden sm:inline">{labels.watchlist}</span><span>{watchlist.length}</span></button>
        </div>
        <div className="mx-auto mt-3 flex max-w-7xl items-center gap-3">
          <label className="flex h-10 min-w-0 flex-1 items-center gap-2 rounded-lg border border-[var(--nova-border)] bg-[var(--nova-surface)] px-3 focus-within:border-[var(--nova-accent)]">
            <Search size={16} className="shrink-0 text-[var(--nova-text-muted)]"/>
            <input data-testid="movies-search" type="search" value={query} onChange={(event) => { setQuery(event.target.value); setShowWatchlist(false); }} placeholder={labels.search} aria-label={labels.search} className="h-full min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-[var(--nova-text-muted)]"/>
            {query && <button type="button" onClick={() => setQuery('')} aria-label={ru ? 'Очистить поиск' : 'Clear search'}><X size={15}/></button>}
          </label>
          <a href="https://lampa.mx" target="_blank" rel="noopener noreferrer" className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-lg bg-[var(--nova-accent)] px-3 text-xs font-bold text-white"><ExternalLink size={14}/><span className="hidden min-[380px]:inline">Lampa</span></a>
        </div>
        <nav className="mx-auto mt-3 flex max-w-7xl gap-5 overflow-x-auto [scrollbar-width:none]" aria-label={ru ? 'Разделы каталога' : 'Catalog sections'}>
          {categories.map((item) => <button key={item.id} type="button" onClick={() => { setCategory(item.id); setShowWatchlist(false); setGenreId(null); }} className={`relative shrink-0 pb-1.5 text-sm font-semibold ${category === item.id && !showWatchlist ? 'text-[var(--nova-text-primary)]' : 'text-[var(--nova-text-muted)]'}`}>{item.label}{category === item.id && !showWatchlist && <span className="absolute inset-x-0 -bottom-px h-0.5 bg-[var(--nova-accent)]"/>}</button>)}
          <button type="button" onClick={() => setShowWatchlist(true)} className={`shrink-0 pb-1.5 text-sm font-semibold ${showWatchlist ? 'text-[var(--nova-text-primary)]' : 'text-[var(--nova-text-muted)]'}`}>{labels.watchlist}</button>
        </nav>
        {genres.length > 0 && <div className="mx-auto mt-3 flex max-w-7xl gap-2 overflow-x-auto [scrollbar-width:none]">{[{id: -1, name: labels.all}, ...genres].map((genre) => <button key={genre.id} type="button" onClick={() => setGenreId(genre.id === -1 ? null : genre.id)} className={`shrink-0 rounded-md px-2.5 py-1.5 text-[11px] font-medium ${(genre.id === -1 ? genreId === null : genreId === genre.id) ? 'bg-[var(--nova-accent)] text-white' : 'bg-[var(--nova-surface-elevated)] text-[var(--nova-text-secondary)]'}`}>{genre.name}</button>)}</div>}
      </header>

      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-10 pt-4 sm:px-7">
        <div className="mx-auto max-w-7xl">
          {loading && <div className="flex items-center justify-center gap-2 py-16 text-sm text-[var(--nova-text-muted)]"><LoaderCircle className="animate-spin" size={18}/>{labels.loading}</div>}
          {!loading && error && <section className="mx-auto max-w-lg rounded-xl border border-[var(--nova-border)] bg-[var(--nova-surface)] p-6 text-center"><Film className="mx-auto mb-3 text-[var(--nova-accent)]" size={28}/><h2 className="font-semibold">{error === 'setup' ? labels.setup : labels.error}</h2><p className="mt-2 text-sm text-[var(--nova-text-secondary)]">{error === 'setup' ? labels.setupText : (ru ? 'Проверьте соединение и попробуйте ещё раз.' : 'Check your connection and try again.')}</p><button type="button" onClick={() => void load(1, false)} className="mt-4 rounded-lg bg-[var(--nova-accent)] px-4 py-2 text-sm font-semibold text-white">{labels.retry}</button></section>}
          {!loading && !error && visibleMovies.length === 0 && <div className="py-16 text-center text-sm text-[var(--nova-text-muted)]">{labels.empty}</div>}
          {!loading && !error && visibleMovies.length > 0 && (
            <>
              {!searchQuery && !showWatchlist && category === 'trending' && visibleMovies[0] && (
                <button type="button" onClick={() => void openMovie(visibleMovies[0])} className="group relative mb-6 flex min-h-[230px] w-full items-end overflow-hidden rounded-xl border border-[var(--nova-border)] bg-[var(--nova-surface-elevated)] text-left sm:min-h-[300px]">
                  {visibleMovies[0].backdropUrl && <img src={visibleMovies[0].backdropUrl} alt="" className="absolute inset-0 h-full w-full object-cover transition duration-500 group-hover:scale-[1.02]"/>}
                  <div className="absolute inset-0 bg-gradient-to-t from-black via-black/55 to-black/5"/>
                  <div className="relative max-w-2xl p-5 sm:p-8"><span className="text-[10px] font-bold uppercase tracking-[.2em] text-white/70">{labels.forYou}</span><h2 className="mt-2 text-2xl font-bold text-white sm:text-4xl">{visibleMovies[0].title}</h2><div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-white/80"><span>{visibleMovies[0].year || '—'}</span><span className="inline-flex items-center gap-1 text-amber-300"><Star size={13} fill="currentColor"/>{visibleMovies[0].rating.toFixed(1)} <span className="text-white/55">TMDB</span></span><span>{visibleMovies[0].genres.join(' · ')}</span></div><p className="mt-3 line-clamp-2 max-w-xl text-sm leading-relaxed text-white/80">{visibleMovies[0].description}</p><span className="mt-4 inline-flex items-center gap-2 text-xs font-bold text-white">{labels.details}<ChevronRight size={14}/></span></div>
                </button>
              )}
              <section aria-label={labels.title}>
                <div className="mb-3 flex items-center justify-between"><h2 className="text-sm font-bold">{searchQuery ? (ru ? 'Результаты поиска' : 'Search results') : showWatchlist ? labels.watchlist : categories.find((x) => x.id === category)?.label}</h2><span className="text-[11px] text-[var(--nova-text-muted)]">{visibleMovies.length}</span></div>
                <div className="grid grid-cols-2 gap-x-3 gap-y-5 min-[520px]:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
                  {visibleMovies.map((movie) => (
                    <article key={movie.id} data-testid={`movie-card-${movie.id}`} className="min-w-0">
                      <button type="button" onClick={() => void openMovie(movie)} className="group relative block aspect-[2/3] w-full overflow-hidden rounded-md bg-[var(--nova-surface-elevated)] text-left">
                        {movie.posterUrl ? <img src={movie.posterUrl} alt={movie.title} loading="lazy" className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.035]"/> : <div className="flex h-full items-center justify-center text-[var(--nova-text-muted)]"><Film size={30}/></div>}
                        <span className="absolute bottom-2 left-2 inline-flex items-center gap-1 rounded bg-black/80 px-1.5 py-1 text-[11px] font-bold text-amber-300"><Star size={11} fill="currentColor"/>{movie.rating.toFixed(1)}</span>
                      </button>
                      <div className="mt-2 flex items-start gap-1"><button type="button" onClick={() => void openMovie(movie)} className="min-w-0 flex-1 text-left"><h3 className="line-clamp-2 text-[13px] font-semibold leading-snug">{movie.title}</h3><p className="mt-1 text-[11px] text-[var(--nova-text-muted)]">{movie.year || '—'}{movie.genres[0] ? ` · ${movie.genres[0]}` : ''}</p></button><button type="button" onClick={() => toggleWatchlist(movie)} aria-label={watchlist.includes(movie.id) ? labels.saved : labels.save} className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-md ${watchlist.includes(movie.id) ? 'text-[var(--nova-accent)]' : 'text-[var(--nova-text-muted)]'}`}><Bookmark size={15} fill={watchlist.includes(movie.id) ? 'currentColor' : 'none'}/></button></div>
                    </article>
                  ))}
                </div>
              </section>
              {page < totalPages && !showWatchlist && <div className="flex justify-center py-8"><button type="button" disabled={loadingMore} onClick={() => void load(page + 1, true)} className="inline-flex h-10 items-center gap-2 rounded-lg border border-[var(--nova-border)] bg-[var(--nova-surface)] px-4 text-sm font-semibold disabled:opacity-50">{loadingMore && <LoaderCircle size={15} className="animate-spin"/>}{labels.more}</button></div>}
            </>
          )}
          {history.length > 0 && !loading && !showWatchlist && <section className="mt-8 border-t border-[var(--nova-border)] pt-4"><h2 className="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[var(--nova-text-muted)]"><Clock3 size={13}/>{labels.history}</h2><div className="flex flex-wrap gap-2">{history.slice(0, 8).map((id) => { const movie = movies.find((item) => item.id === id); return movie ? <button key={id} type="button" onClick={() => void openMovie(movie)} className="rounded-md border border-[var(--nova-border)] bg-[var(--nova-surface)] px-2.5 py-2 text-xs">{movie.title}</button> : null; })}</div></section>}
          <footer className="mt-10 flex items-center gap-3 border-t border-[var(--nova-border)] py-4 text-[10px] text-[var(--nova-text-muted)]"><span className="flex h-8 w-8 items-center justify-center rounded bg-white"><span className="text-[10px] font-black text-[#01b4e4]">TMDB</span></span><div><p>{labels.tmdb}</p><p className="mt-1">{labels.attribution} <a href="https://www.themoviedb.org" target="_blank" rel="noopener noreferrer" className="underline">TMDB</a></p></div></footer>
        </div>
      </div>

      {selected && <div role="presentation" className="fixed inset-0 z-[90] flex items-end justify-center bg-black/75 backdrop-blur-sm sm:items-center sm:p-4" onClick={() => setSelected(null)}>
        <section role="dialog" aria-modal="true" aria-labelledby="movie-detail-title" data-testid="movie-detail" onClick={(event) => event.stopPropagation()} className="flex max-h-[94dvh] w-full max-w-3xl flex-col overflow-hidden rounded-t-xl border border-[var(--nova-border-strong)] bg-[var(--nova-surface)] shadow-2xl sm:rounded-xl">
          <div className="relative min-h-[230px] shrink-0 bg-[var(--nova-surface-elevated)] sm:min-h-[300px]">
            {selected.backdropUrl && <img src={selected.backdropUrl} alt="" className="absolute inset-0 h-full w-full object-cover"/>}
            <div className="absolute inset-0 bg-gradient-to-t from-[var(--nova-surface)] via-black/45 to-black/10"/>
            <button type="button" onClick={() => setSelected(null)} aria-label={t('common.close')} className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-md bg-black/65 text-white"><X size={17}/></button>
            <div className="absolute inset-x-0 bottom-0 flex items-end gap-4 p-4 sm:p-6">
              {selected.posterUrl && <img src={selected.posterUrl} alt="" className="hidden w-24 rounded-md shadow-xl sm:block"/>}
              <div className="min-w-0"><h2 id="movie-detail-title" className="text-2xl font-bold text-white sm:text-3xl">{selected.title}</h2><p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-white/80"><span>{selected.year || '—'}</span><span className="inline-flex items-center gap-1 text-amber-300"><Star size={13} fill="currentColor"/>{selected.rating.toFixed(1)}</span><span>{selected.voteCount.toLocaleString()} {labels.votes}</span>{selected.runtime ? <span>{selected.runtime} {ru ? 'мин' : 'min'}</span> : null}</p><p className="mt-2 text-xs text-white/75">{selected.genres.join(' · ')}</p></div>
            </div>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto p-4 sm:p-6">
            <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-[var(--nova-text-muted)]">{labels.details}</h3>
            <p className="text-sm leading-relaxed text-[var(--nova-text-secondary)]">{selected.description || labels.noOverview}</p>
            {selected.director && <p className="mt-4 text-xs"><span className="text-[var(--nova-text-muted)]">{labels.director}: </span>{selected.director}</p>}
            {selected.cast?.length ? <p className="mt-2 text-xs leading-relaxed"><span className="text-[var(--nova-text-muted)]">{labels.cast}: </span>{selected.cast.join(', ')}</p> : null}
            {detailLoading && <p className="mt-3 flex items-center gap-2 text-xs text-[var(--nova-text-muted)]"><LoaderCircle size={14} className="animate-spin"/>{labels.loading}</p>}
            <div className="mt-5 grid grid-cols-1 gap-2 sm:grid-cols-3">
              <button type="button" onClick={() => toggleWatchlist(selected)} className="inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-[var(--nova-border)] bg-[var(--nova-surface-elevated)] text-xs font-semibold">{watchlist.includes(selected.id) ? <Check size={15}/> : <Bookmark size={15}/ >}{watchlist.includes(selected.id) ? labels.saved : labels.save}</button>
              <button type="button" onClick={() => void shareMovie(selected)} className="inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-[var(--nova-border)] bg-[var(--nova-surface-elevated)] text-xs font-semibold"><Send size={15}/>{labels.send}</button>
              <a href="https://lampa.mx" target="_blank" rel="noopener noreferrer" className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-[var(--nova-accent)] text-xs font-bold text-white"><ExternalLink size={15}/>{labels.watch}</a>
            </div>
            <p className="mt-3 text-[10px] text-[var(--nova-text-muted)]">{ru ? 'Открывается внешний каталог Lampa. Доступность фильмов и условия просмотра определяются самим сервисом.' : 'Opens the external Lampa catalogue. Availability and viewing terms are determined by that service.'}</p>
          </div>
        </section>
      </div>}
    </main>
  );
};
export default MoviesScreen;

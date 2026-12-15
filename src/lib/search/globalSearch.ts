/**
 * Local, in-memory global search across chats, channels and shared media.
 * No server index is involved: callers pass the already-decrypted local data.
 */

export type GlobalSearchKind = 'message' | 'channel-post' | 'media' | 'file';

export interface GlobalSearchItem {
  id: string;
  chatId: string;
  chatName: string;
  chatAvatar?: string;
  kind: GlobalSearchKind;
  text: string;
  senderName?: string;
  time?: string;
  timestamp?: number;
}

export interface GlobalSearchResult extends GlobalSearchItem {
  score: number;
  matchedTerms: string[];
}

export interface GlobalSearchOptions {
  kinds?: GlobalSearchKind[];
  limit?: number;
  caseSensitive?: boolean;
}

function normalizeTerm(term: string, caseSensitive = false): string {
  const trimmed = term.trim();
  return caseSensitive ? trimmed : trimmed.toLowerCase();
}

/**
 * In-memory cache for search results, keyed by the items array reference
 * (WeakMap so entries are dropped when the index is GC'd) and by query +
 * options. Repeated searches with the same query against the same index hit
 * RAM instead of re-scanning every message.
 */
// Keep the cache bounded per index: a user typing a long sequence of unique
// queries must not retain an unbounded number of result arrays in memory.
const MAX_CACHED_QUERIES_PER_INDEX = 64;
const searchResultCache = new WeakMap<GlobalSearchItem[], Map<string, GlobalSearchResult[]>>();

function cacheKey(query: string, options: GlobalSearchOptions): string {
  const normalizedQuery = normalizeTerm(query, options.caseSensitive);
  return normalizedQuery + '|' + JSON.stringify(options);
}

function getCachedResults(items: GlobalSearchItem[], query: string, options: GlobalSearchOptions): GlobalSearchResult[] | null {
  const byQuery = searchResultCache.get(items);
  if (!byQuery) return null;
  const key = cacheKey(query, options);
  const cached = byQuery.get(key);
  if (!cached) return null;
  // Map insertion order doubles as a tiny LRU queue.
  byQuery.delete(key);
  byQuery.set(key, cached);
  return cached;
}

function setCachedResults(items: GlobalSearchItem[], query: string, options: GlobalSearchOptions, results: GlobalSearchResult[]): void {
  let byQuery = searchResultCache.get(items);
  if (!byQuery) {
    byQuery = new Map();
    searchResultCache.set(items, byQuery);
  }
  const key = cacheKey(query, options);
  // Refresh an existing key and evict the least recently used query when full.
  byQuery.delete(key);
  byQuery.set(key, results);
  if (byQuery.size > MAX_CACHED_QUERIES_PER_INDEX) {
    const oldestKey = byQuery.keys().next().value;
    if (oldestKey !== undefined) byQuery.delete(oldestKey);
  }
}

export function tokenizeQuery(query: string, caseSensitive = false): string[] {
  return query.split(/\s+/).map((term) => normalizeTerm(term, caseSensitive)).filter((term) => term.length > 0);
}

export function searchGlobal(
  items: GlobalSearchItem[],
  query: string,
  options: GlobalSearchOptions = {},
): GlobalSearchResult[] {
  const cached = getCachedResults(items, query, options);
  if (cached) return cached;

  const caseSensitive = options.caseSensitive ?? false;
  const terms = tokenizeQuery(query, caseSensitive);
  if (terms.length === 0) return [];

  const allowedKinds = options.kinds ? new Set(options.kinds) : null;
  const limit = options.limit ?? 50;
  const results: GlobalSearchResult[] = [];

  for (const item of items) {
    if (allowedKinds && !allowedKinds.has(item.kind)) continue;
    const text = item.text ?? '';
    // Normalize once per candidate and reuse it for scoring and match metadata.
    const haystack = caseSensitive ? text : text.toLowerCase();
    const matchedTerms: string[] = [];
    let score = 0;
    for (const term of terms) {
      const index = haystack.indexOf(term);
      if (index < 0) break;
      matchedTerms.push(term);
      score += 10 + Math.max(0, 5 - Math.floor(index / 10));
      if (haystack === term) score += 25;
    }
    // Multi-word queries require every term to match.
    if (matchedTerms.length !== terms.length) continue;
    results.push({ ...item, score, matchedTerms });
  }

  results.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return (b.timestamp ?? 0) - (a.timestamp ?? 0);
  });

  const finalResults = results.slice(0, limit);
  setCachedResults(items, query, options, finalResults);
  return finalResults;
}

export function buildSearchSnippet(text: string, query: string, radius = 40): string {
  const terms = tokenizeQuery(query);
  if (terms.length === 0) return text.slice(0, radius * 2);

  const lower = text.toLowerCase();
  let firstIndex = -1;
  for (const term of terms) {
    const index = lower.indexOf(term);
    if (index !== -1 && (firstIndex === -1 || index < firstIndex)) {
      firstIndex = index;
    }
  }

  if (firstIndex === -1) return text.slice(0, radius * 2);

  const start = Math.max(0, firstIndex - radius);
  const end = Math.min(text.length, firstIndex + radius);
  const prefix = start > 0 ? '…' : '';
  const suffix = end < text.length ? '…' : '';
  return `${prefix}${text.slice(start, end)}${suffix}`;
}

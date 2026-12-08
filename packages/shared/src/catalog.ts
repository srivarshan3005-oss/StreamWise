import type { ContentType, SearchResult } from "./types.js";
import { comparableQuery } from "./tamilSearch.js";

export type CatalogKind = "movie" | "tv" | "anime" | "documentary";
export type SortKey = "relevance" | "rating" | "newest" | "oldest" | "title";
export const SORT_KEYS: readonly SortKey[] = ["relevance", "rating", "newest", "oldest", "title"];
export const CONTENT_LANGUAGES = ["ta", "en", "hi", "ml", "te", "kn", "ja", "ko"] as const;

/** One genre list for the UI, mapped to TMDB's separate movie and TV genre ids. */
export const UNIFIED_GENRES: ReadonlyArray<{ name: string; movie?: number; tv?: number }> = [
  { name: "Action", movie: 28, tv: 10759 }, { name: "Adventure", movie: 12, tv: 10759 }, { name: "Animation", movie: 16, tv: 16 },
  { name: "Comedy", movie: 35, tv: 35 }, { name: "Crime", movie: 80, tv: 80 }, { name: "Documentary", movie: 99, tv: 99 },
  { name: "Drama", movie: 18, tv: 18 }, { name: "Family", movie: 10751, tv: 10751 }, { name: "Fantasy", movie: 14, tv: 10765 },
  { name: "History", movie: 36 }, { name: "Horror", movie: 27 }, { name: "Music", movie: 10402 }, { name: "Mystery", movie: 9648, tv: 9648 },
  { name: "Romance", movie: 10749 }, { name: "Science Fiction", movie: 878, tv: 10765 }, { name: "Thriller", movie: 53 }, { name: "War", movie: 10752, tv: 10768 }, { name: "Western", movie: 37, tv: 37 },
];
const ID_TO_NAME = new Map<number, string>();
for (const g of UNIFIED_GENRES) { if (g.movie && !ID_TO_NAME.has(g.movie)) ID_TO_NAME.set(g.movie, g.name); if (g.tv && !ID_TO_NAME.has(g.tv)) ID_TO_NAME.set(g.tv, g.name); }
ID_TO_NAME.set(10759, "Action & Adventure"); ID_TO_NAME.set(10765, "Sci-Fi & Fantasy"); ID_TO_NAME.set(10762, "Kids"); ID_TO_NAME.set(10764, "Reality"); ID_TO_NAME.set(10766, "Soap"); ID_TO_NAME.set(10767, "Talk"); ID_TO_NAME.set(10768, "War & Politics");
export const genreName = (id: number): string | undefined => ID_TO_NAME.get(id);
export const genreIdFor = (name: string, media: "movie" | "tv"): number | undefined => UNIFIED_GENRES.find(g => g.name.toLocaleLowerCase() === name.toLocaleLowerCase())?.[media];

/** Anime = animation of Japanese origin; documentary = documentary genre. Heuristic, based only on provider genre ids and language. */
export function classifyKind(media: "movie" | "tv", genreIds: readonly number[], language?: string): CatalogKind {
  if (genreIds.includes(99)) return "documentary";
  if (genreIds.includes(16) && language === "ja") return "anime";
  return media;
}

export interface ResultFilters { kind?: ContentType; language?: string; yearFrom?: number; yearTo?: number; genre?: string; minRating?: number; sort?: SortKey }
export const resultYear = (r: Pick<SearchResult, "publishedAt">): number | null => { const y = Number((r.publishedAt ?? "").slice(0, 4)); return Number.isInteger(y) && y > 1800 ? y : null; };
const isShortcut = (r: SearchResult) => /search link$|catalogue link$/i.test(r.source);
export const hasDataFilters = (f: ResultFilters) => !!(f.yearFrom || f.yearTo || f.genre || f.minRating || (f.language && f.language !== "all"));

/** Filters real result data. External search-link shortcuts carry no data, so they are hidden whenever a data filter is active. */
export function filterResults(results: SearchResult[], f: ResultFilters): SearchResult[] {
  const active = hasDataFilters(f);
  return results.filter(r => {
    if (isShortcut(r)) return !active && (!f.kind || f.kind === "all" || r.type === f.kind || r.type === "video");
    if (f.kind && f.kind !== "all" && r.type !== f.kind) return false;
    if (f.language && f.language !== "all" && r.language !== f.language) return false;
    const y = resultYear(r);
    if ((f.yearFrom || f.yearTo) && y === null) return false;
    if (f.yearFrom && y! < f.yearFrom) return false; if (f.yearTo && y! > f.yearTo) return false;
    if (f.genre && !(r.genres ?? []).some(g => g.toLocaleLowerCase() === f.genre!.toLocaleLowerCase())) return false;
    if (f.minRating && (r.rating ?? 0) < f.minRating) return false;
    return true;
  });
}
/** Stable sort; "relevance" keeps provider order. Items with no value for the sort key go last. */
export function sortResults<T extends SearchResult>(results: T[], sort: SortKey = "relevance"): T[] {
  if (sort === "relevance") return results;
  const idx = new Map<T, number>(results.map((r, i) => [r, i] as [T, number]));
  const key = (r: T): number | string | null => sort === "rating" ? r.rating ?? null : sort === "title" ? r.title : r.publishedAt?.slice(0, 10) || null;
  return [...results].sort((a, b) => {
    const ka = key(a), kb = key(b);
    if (ka === null || kb === null) return ka === kb ? idx.get(a)! - idx.get(b)! : ka === null ? 1 : -1;
    const c = sort === "title" ? comparableQuery(String(ka)).localeCompare(comparableQuery(String(kb))) : sort === "oldest" ? String(ka).localeCompare(String(kb)) : typeof ka === "number" ? (kb as number) - ka : String(kb).localeCompare(String(ka));
    return c || idx.get(a)! - idx.get(b)!;
  });
}
/** Search the user's own library with the same Tamil/English-aware matching, so search is useful offline and without a backend. */
export function suggestFromTitles(titles: readonly string[], recent: readonly string[], input: string, limit = 6): string[] {
  const q = comparableQuery(input); const seen = new Set<string>(); const out: string[] = [];
  for (const t of [...recent, ...titles]) { const k = t.toLocaleLowerCase(); if (seen.has(k)) continue; if (!q || comparableQuery(t).includes(q)) { seen.add(k); out.push(t); } if (out.length >= limit) break; }
  return out;
}

/** Stable library id for a provider title, shared by search results, details pages and the calendar. */
export const libraryIdFor = (media: "movie" | "tv", id: string | number) => `tmdb-${media}-${id}`;
/** Converts an API result/calendar id like "tv-77" to a library id. Returns null for link shortcuts and unknown shapes. */
export const libraryIdFromResultId = (id: string): string | null => /^(movie|tv)-\d{1,15}$/u.test(id) ? `tmdb-${id}` : null;

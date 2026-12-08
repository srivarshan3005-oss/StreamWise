import { classifyKind, genreIdFor, genreName, sortResults, type CatalogKind, type SearchResult, type SortKey } from "@streamwise/shared";
import { image, tmdbJson } from "./tmdb";
type Env = { TMDB_API_KEY?: string };
type Media = "movie" | "tv";
type Raw = { id: number; title?: string; name?: string; original_title?: string; original_name?: string; overview?: string; poster_path?: string | null; release_date?: string; first_air_date?: string; vote_average?: number; vote_count?: number; original_language?: string; genre_ids?: number[] };
type Page = { page?: number; total_pages?: number; results?: Raw[] };

export type CatalogKindFilter = "all" | CatalogKind;
export interface CatalogQuery { q?: string; kind: CatalogKindFilter; page: number; language?: string; year?: number; genre?: string; minRating?: number; sort: SortKey; region?: string }
const MAX_TMDB_PAGE = 500;

export function mediaFor(kind: CatalogKindFilter): Media[] { return kind === "movie" ? ["movie"] : kind === "tv" ? ["tv"] : ["movie", "tv"]; }

export function mapRaw(raw: Raw, media: Media): SearchResult & { kind: CatalogKind } {
  const ids = raw.genre_ids ?? []; const kind = classifyKind(media, ids, raw.original_language);
  const title = (media === "movie" ? raw.title : raw.name) || (media === "movie" ? "Untitled movie" : "Untitled series");
  return {
    id: `${media}-${raw.id}`, title, description: raw.overview || "No synopsis supplied by TMDB.", thumbnail: image(raw.poster_path, "w342") || undefined,
    source: "TMDB metadata", url: `https://www.themoviedb.org/${media}/${raw.id}`, type: kind, kind, language: raw.original_language,
    publishedAt: (media === "movie" ? raw.release_date : raw.first_air_date) || undefined,
    rating: typeof raw.vote_average === "number" && (raw.vote_count ?? 0) > 0 ? Math.round(raw.vote_average * 10) / 10 : undefined,
    genres: ids.map(genreName).filter((g): g is string => !!g), detailsPath: `/title/${media}/${raw.id}`,
    watchOptionsUrl: `https://www.themoviedb.org/${media}/${raw.id}/watch`,
    trailerSearchUrl: `https://www.youtube.com/results?search_query=${encodeURIComponent(`${title} official trailer`)}`,
  };
}
const interleave = <T,>(lists: T[][]): T[] => { const out: T[] = []; for (let i = 0; Math.max(...lists.map(l => l.length)) > i; i++) for (const l of lists) if (i < l.length) out.push(l[i]); return out; };

/** Text search (TMDB search endpoints) or, with no text, filtered browsing (TMDB discover). Genre/kind/rating are applied server-side on discover and on the returned page for text search. */
export async function searchCatalog(env: Env, p: CatalogQuery): Promise<{ results: Array<SearchResult & { kind: CatalogKind }>; page: number; totalPages: number; hasMore: boolean; notes: string[] }> {
  const notes: string[] = []; const medias = mediaFor(p.kind === "anime" || p.kind === "documentary" ? "all" : p.kind);
  const lang = p.kind === "anime" ? "ja" : p.language && p.language !== "all" ? p.language : undefined;
  const text = (p.q ?? "").trim();
  const pages = await Promise.all(medias.map(async (media): Promise<[Media, Page]> => {
    const params: Record<string, string> = { page: String(p.page), include_adult: "false", language: "en-US" };
    if (text) {
      params.query = text;
      if (p.year) params[media === "movie" ? "primary_release_year" : "first_air_date_year"] = String(p.year);
      return [media, await tmdbJson<Page>(env, `/search/${media}`, params)];
    }
    const genreName_ = p.kind === "anime" ? "Animation" : p.kind === "documentary" ? "Documentary" : p.genre;
    const gid = genreName_ ? genreIdFor(genreName_, media) : undefined;
    if (genreName_ && gid === undefined) return [media, { results: [], total_pages: 0 }]; // genre does not exist for this media type
    if (gid) params.with_genres = String(gid);
    if (lang) params.with_original_language = lang;
    if (p.minRating) { params["vote_average.gte"] = String(p.minRating); params["vote_count.gte"] = "100"; }
    if (p.year) params[media === "movie" ? "primary_release_year" : "first_air_date_year"] = String(p.year);
    const date = media === "movie" ? "primary_release_date" : "first_air_date";
    params.sort_by = p.sort === "rating" ? "vote_average.desc" : p.sort === "newest" ? `${date}.desc` : p.sort === "oldest" ? `${date}.asc` : "popularity.desc";
    if (p.sort === "rating" && !p.minRating) params["vote_count.gte"] = "100";
    return [media, await tmdbJson<Page>(env, `/discover/${media}`, params)];
  }));
  let results = interleave(pages.map(([m, d]) => (d.results ?? []).map(r => mapRaw(r, m))));
  if (text) { // search endpoints cannot filter: apply the same filters to this page's results
    results = results.filter(r => (p.kind === "all" || r.kind === p.kind) && (!lang || r.language === lang) && (!p.minRating || (r.rating ?? 0) >= p.minRating) && (!p.genre || (r.genres ?? []).some(g => g.toLowerCase() === p.genre!.toLowerCase())));
    if (p.kind !== "all" || p.genre || p.minRating || lang) notes.push("Filters are applied to each page of text-search results, so some pages may show fewer titles.");
  } else if (p.kind === "anime" || p.kind === "documentary") results = results.filter(r => r.kind === p.kind);
  const totalPages = Math.min(MAX_TMDB_PAGE, Math.max(0, ...pages.map(([, d]) => d.total_pages ?? 0)));
  return { results: sortResults(results, p.sort), page: p.page, totalPages, hasMore: p.page < totalPages, notes };
}

export interface CalendarItem { id: string; title: string; kind: CatalogKind; date: string; poster?: string; rating?: number; language?: string; detailsPath: string }
const MAX_CAL_PAGES = 3;
export function monthRange(month: string): { from: string; to: string } {
  const y = +month.slice(0, 4), m = +month.slice(5, 7); const last = new Date(Date.UTC(y, m, 0)).getUTCDate();
  return { from: `${month}-01`, to: `${month}-${String(last).padStart(2, "0")}` };
}
/** Releases/premieres in one month from TMDB discover. Movies: theatrical releases in the region; series: first-air dates. */
export async function calendarMonth(env: Env, month: string, region: string, kind: "all" | "movie" | "tv", language?: string) {
  const { from, to } = monthRange(month); let truncated = false;
  const run = async (media: Media): Promise<CalendarItem[]> => {
    const out: CalendarItem[] = []; const date = media === "movie" ? "primary_release_date" : "first_air_date";
    for (let page = 1; page <= MAX_CAL_PAGES; page++) {
      const params: Record<string, string> = { page: String(page), include_adult: "false", sort_by: `${date}.asc`, [`${date}.gte`]: from, [`${date}.lte`]: to };
      if (media === "movie") { params.region = region; params.with_release_type = "2|3"; }
      if (language && language !== "all") params.with_original_language = language;
      const d = await tmdbJson<Page>(env, `/discover/${media}`, params);
      for (const r of d.results ?? []) { const m = mapRaw(r, media); if (m.publishedAt) out.push({ id: m.id, title: m.title, kind: m.kind, date: m.publishedAt.slice(0, 10), poster: m.thumbnail, rating: m.rating, language: m.language, detailsPath: m.detailsPath! }); }
      if (page >= (d.total_pages ?? 1)) return out; if (page === MAX_CAL_PAGES) truncated = true;
    }
    return out;
  };
  const items = (await Promise.all((kind === "all" ? ["movie", "tv"] : [kind]).map(k => run(k as Media)))).flat().sort((a, b) => a.date.localeCompare(b.date) || a.title.localeCompare(b.title));
  return { month, region, items, truncated };
}

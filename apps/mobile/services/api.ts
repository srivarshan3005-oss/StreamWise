import Constants from "expo-constants";
import type { CatalogKind, SearchResponse, SortKey } from "@streamwise/shared";

/** Optional StreamWise API (Cloudflare Worker). Empty string = not configured: the app then works fully from the local library and honest fallbacks. */
export const API_BASE = ((Constants.expoConfig?.extra?.apiBaseUrl as string | undefined) ?? "").replace(/\/$/, "");
export const backendConfigured = API_BASE !== "";
const TIMEOUT_MS = 15000;

async function getJson<T>(path: string, fallbackMessage: string): Promise<T> {
  if (!backendConfigured) throw new Error("NO_BACKEND");
  const ctl = new AbortController(); const timer = setTimeout(() => ctl.abort(), TIMEOUT_MS);
  try {
    const r = await fetch(`${API_BASE}${path}`, { signal: ctl.signal }); const data = await r.json() as T & { error?: { message?: string } };
    if (!r.ok) throw new Error(data.error?.message || fallbackMessage); return data;
  } finally { clearTimeout(timer); }
}
export interface SearchParams { q: string; type?: string; language?: string; page?: number; year?: number; genre?: string; minRating?: number; sort?: SortKey }
export function apiSearch(p: SearchParams): Promise<SearchResponse> {
  const u = new URLSearchParams({ q: p.q, type: p.type ?? "all", language: p.language ?? "all", page: String(p.page ?? 1) });
  if (p.year) u.set("year", String(p.year)); if (p.genre) u.set("genre", p.genre); if (p.minRating) u.set("minRating", String(p.minRating)); if (p.sort && p.sort !== "relevance") u.set("sort", p.sort);
  return getJson<SearchResponse>(`/api/search?${u}`, "Search failed.");
}
export type Provider = { id: number; name: string; logo?: string | null };
export type TitleDetails = {
  mediaType: "movie" | "tv"; kind: CatalogKind; id: string; title: string; originalTitle: string; overview: string | null; poster: string | null; genres: string[]; originalLanguage?: string | null; status?: string | null;
  releaseDate?: string | null; firstAirDate?: string | null; runtime?: number | null; numberOfEpisodes?: number | null; voteAverage: number | null; voteCount: number | null;
  seasons?: Array<{ number: number; name: string; episodeCount: number; airDate: string | null }>; cast?: Array<{ name: string; character?: string }>;
  watchRegion: string; watchProvidersUrl: string; watchGroups: Array<{ label: string; providers: Provider[] }>; officialVideos: Array<{ name: string; url: string; official: boolean; type: string }>;
  related: Array<{ id: string; title: string; year: string | null; kind: CatalogKind; detailsPath: string }>; attribution: string; retrievedAt: string; runtimeMinutes?: number | null;
};
export const apiTitle = (kind: "movie" | "tv", id: string, region = "IN") => getJson<TitleDetails>(`/api/title/${kind}/${encodeURIComponent(id)}?region=${encodeURIComponent(region)}`, "Details unavailable.");
export type CalendarEntry = { id: string; title: string; kind: CatalogKind; date: string; poster?: string; language?: string; detailsPath: string };
export const apiCalendar = (month: string, region: string, kind: "all" | "movie" | "tv") => getJson<{ configured: boolean; items: CalendarEntry[]; truncated: boolean; warning?: string }>(`/api/calendar?${new URLSearchParams({ month, region, kind })}`, "The release calendar is unavailable.");
export type Release = { id: string; title: string; description: string; thumbnail?: string; releaseDate: string | null; rating: number | null; detailsUrl: string; watchOptionsUrl: string; trailerSearchUrl: string };
export const apiReleases = (windowType: "now_playing" | "upcoming", region: string, page = 1) => getJson<{ results: Release[]; configured?: boolean; warning?: string; page: number; totalPages: number }>(`/api/releases?window=${windowType}&region=${region}&page=${page}`, "New releases are unavailable.");
export const isNetworkError = (e: unknown) => e instanceof TypeError || (e instanceof Error && (e.name === "AbortError" || e.message === "Network request failed"));

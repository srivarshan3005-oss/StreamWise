import type { SearchResponse, PublicConfig, CatalogKind, SortKey } from "@streamwise/shared";
const configured = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.replace(/\/$/, "");
/** Dev defaults to the local Worker; production uses a backend only when VITE_API_BASE_URL is set (GitHub Pages has none). */
const API_BASE = configured ?? (import.meta.env.DEV ? "http://localhost:8787" : "");
export const backendConfigured = API_BASE !== "";
function requireBackend(){ if(!backendConfigured) throw new Error("No backend is configured for this deployment. Live metadata needs the optional StreamWise API (see docs/DEPLOYMENT.md)."); }
export async function getConfig(): Promise<PublicConfig> {
  requireBackend();
  const r = await fetch(`${API_BASE}/api/config`);
  if (!r.ok) throw new Error("API configuration is unavailable.");
  return r.json() as Promise<PublicConfig>;
}
export interface SearchParams { q: string; type?: string; language?: string; page?: number; year?: number; genre?: string; minRating?: number; sort?: SortKey }
export async function searchContent(q: string | SearchParams, type = "all", language = "all", page = 1): Promise<SearchResponse> {
  requireBackend();
  const p: SearchParams = typeof q === "string" ? { q, type, language, page } : q;
  const params = new URLSearchParams();
  params.set("q", p.q ?? ""); params.set("type", p.type ?? "all"); params.set("language", p.language ?? "all"); params.set("page", String(p.page ?? 1));
  if (p.year) params.set("year", String(p.year)); if (p.genre) params.set("genre", p.genre); if (p.minRating) params.set("minRating", String(p.minRating)); if (p.sort && p.sort !== "relevance") params.set("sort", p.sort);
  const r = await fetch(`${API_BASE}/api/search?${params}`);
  const data = await r.json() as SearchResponse & { error?: { message?: string } };
  if (!r.ok) throw new Error(data.error?.message || "Search failed. Please try again.");
  return data;
}
export type MovieDetails = {
 id:string; title:string; originalTitle:string; overview:string|null; poster:string|null; backdrop:string|null;
 releaseDate:string|null; runtime:number|null; status:string|null; originalLanguage:string|null; genres:string[];
 voteAverage:number|null; voteCount:number|null; budget:number|null; revenue:number|null; currency:string;
 revenueToBudgetRatio:number|null; boxOfficeAssessment:string; hitFlopSignal:string; profitabilityNote:string; productionCompanies:string[];
 director:string[]; cast:Array<{name:string;character:string}>; theatricalReleaseDates:string[]; digitalReleaseDates:string[];
 watchRegion:string; watchProvidersUrl:string; watchGroups:Array<{label:string;providers:Array<{id:number;name:string;logo:string|null;displayPriority:number}>}>;
 watchAvailabilityVerifiedByProvider:boolean; officialVideos:Array<{name:string;url:string;official:boolean;type:string}>;
 detailsUrl:string; bookTicketsUrl:string; sources:Array<{name:string;url:string}>; retrievedAt:string; attribution:string;
};
export type RelatedTitle = { id: string; title: string; poster: string | null; year: string | null; kind: CatalogKind; detailsPath: string };
export async function getMovie(id: string, region = "IN"): Promise<MovieDetails & { kind: CatalogKind; related: RelatedTitle[] }> {
  requireBackend();
  const r = await fetch(`${API_BASE}/api/title/movie/${encodeURIComponent(id)}?region=${encodeURIComponent(region)}`);
  const data = await r.json() as { error?: { message?: string } };
  if (!r.ok) throw new Error(data.error?.message || "Movie details unavailable.");
  return data as MovieDetails & { kind: CatalogKind; related: RelatedTitle[] };
}
export { API_BASE };

export type MovieRelease = {id:string;title:string;description:string;thumbnail?:string;releaseDate:string|null;rating:number|null;language:string;source:string;detailsUrl:string;externalDetailsUrl?:string;watchOptionsUrl:string;trailerSearchUrl:string;ticketSearchUrl?:string};
export async function getReleases(window: "now_playing" | "upcoming", region="IN", page=1):Promise<{results:MovieRelease[];page:number;totalPages:number;configured:boolean;warning?:string;attribution?:string}>{
 requireBackend();
 const params=new URLSearchParams({window,region,page:String(page)});const r=await fetch(`${API_BASE}/api/releases?${params}`);const data=await r.json() as {results?:MovieRelease[];page?:number;totalPages?:number;configured?:boolean;warning?:string;attribution?:string;error?:{message?:string}};if(!r.ok)throw new Error(data.error?.message||"Could not load new releases.");return {results:data.results||[],page:data.page||page,totalPages:data.totalPages||0,configured:Boolean(data.configured),warning:data.warning,attribution:data.attribution};
}

export type SeriesDetails = {
  mediaType: "tv"; kind: CatalogKind; id: string; title: string; originalTitle: string; overview: string | null; poster: string | null; backdrop: string | null;
  firstAirDate: string | null; lastAirDate: string | null; status: string | null; originalLanguage: string | null; countries: string[]; genres: string[]; episodeRuntime: number | null;
  voteAverage: number | null; voteCount: number | null; numberOfSeasons: number; numberOfEpisodes: number | null;
  seasons: Array<{ number: number; name: string; episodeCount: number; airDate: string | null }>; networks: string[]; createdBy: string[];
  nextEpisode: { airDate: string | null; season: number | null; episode: number | null; name: string | null } | null; cast: Array<{ name: string; character: string }>; director: string[];
  watchRegion: string; watchProvidersUrl: string; watchGroups: MovieDetails["watchGroups"]; watchAvailabilityVerifiedByProvider: boolean; officialVideos: MovieDetails["officialVideos"];
  detailsUrl: string; sources: Array<{ name: string; url: string }>; retrievedAt: string; attribution: string; related: RelatedTitle[];
};
export async function getSeries(id: string, region = "IN"): Promise<SeriesDetails> {
  requireBackend();
  const r = await fetch(`${API_BASE}/api/title/tv/${encodeURIComponent(id)}?region=${encodeURIComponent(region)}`);
  const data = await r.json() as { error?: { message?: string } };
  if (!r.ok) throw new Error(data.error?.message || "Series details unavailable.");
  return data as SeriesDetails;
}
export type CalendarEntry = { id: string; title: string; kind: CatalogKind; date: string; poster?: string; rating?: number; language?: string; detailsPath: string };
export async function getCalendar(month: string, region = "IN", kind: "all" | "movie" | "tv" = "all"): Promise<{ configured: boolean; items: CalendarEntry[]; truncated: boolean; warning?: string; attribution?: string }> {
  requireBackend();
  const r = await fetch(`${API_BASE}/api/calendar?${new URLSearchParams({ month, region, kind })}`);
  const data = await r.json() as { error?: { message?: string } };
  if (!r.ok) throw new Error(data.error?.message || "The release calendar is unavailable.");
  return data as { configured: boolean; items: CalendarEntry[]; truncated: boolean; warning?: string; attribution?: string };
}

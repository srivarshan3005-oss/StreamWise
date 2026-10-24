import type { SearchResponse, PublicConfig } from "@streamwise/shared";
const API_BASE = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.replace(/\/$/, "") ?? "http://localhost:8787";
export async function getConfig(): Promise<PublicConfig> {
  const r = await fetch(`${API_BASE}/api/config`);
  if (!r.ok) throw new Error("API configuration is unavailable.");
  return r.json() as Promise<PublicConfig>;
}
export async function searchContent(q: string, type = "all", language = "all", page = 1): Promise<SearchResponse> {
  const params = new URLSearchParams({ q, type, language, page: String(page) });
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
export async function getMovie(id: string, region = "IN"): Promise<MovieDetails> {
  const r = await fetch(`${API_BASE}/api/movie/${encodeURIComponent(id)}?region=${encodeURIComponent(region)}`);
  const data = await r.json() as { error?: { message?: string } };
  if (!r.ok) throw new Error(data.error?.message || "Movie details unavailable.");
  return data as MovieDetails;
}
export { API_BASE };

export type MovieRelease = {id:string;title:string;description:string;thumbnail?:string;releaseDate:string|null;rating:number|null;language:string;source:string;detailsUrl:string;externalDetailsUrl?:string;watchOptionsUrl:string;trailerSearchUrl:string;ticketSearchUrl?:string};
export async function getReleases(window: "now_playing" | "upcoming", region="IN", page=1):Promise<{results:MovieRelease[];page:number;totalPages:number;configured:boolean;warning?:string;attribution?:string}>{
 const params=new URLSearchParams({window,region,page:String(page)});const r=await fetch(`${API_BASE}/api/releases?${params}`);const data=await r.json() as {results?:MovieRelease[];page?:number;totalPages?:number;configured?:boolean;warning?:string;attribution?:string;error?:{message?:string}};if(!r.ok)throw new Error(data.error?.message||"Could not load new releases.");return {results:data.results||[],page:data.page||page,totalPages:data.totalPages||0,configured:Boolean(data.configured),warning:data.warning,attribution:data.attribution};
}

import type { ContentType } from "@streamwise/shared";
type Env = { TMDB_API_KEY?: string };
type ProviderResponse = { results?: Record<string, { link?: string; flatrate?: any[]; rent?: any[]; buy?: any[]; free?: any[]; ads?: any[] }> };
type ReleaseDateResponse = { results?: Array<{ iso_3166_1: string; release_dates?: Array<{ certification?: string; release_date?: string; type?: number; note?: string }> }> };
type CreditResponse = { cast?: Array<{ id: number; name: string; character?: string; order?: number }>; crew?: Array<{ name: string; job?: string }> };
type VideoResponse = { results?: Array<{ id: string; name?: string; key?: string; site?: string; type?: string; official?: boolean; published_at?: string }> };
const TMDB_API = "https://api.themoviedb.org/3";
export const image = (path: unknown, size = "w500") => typeof path === "string" && path ? `https://image.tmdb.org/t/p/${size}${path}` : null;
export async function tmdbJson<T>(env: Env, path: string, params: Record<string, string> = {}): Promise<T> {
  if (!env.TMDB_API_KEY) throw new Error("TMDB_NOT_CONFIGURED");
  const url = new URL(`${TMDB_API}${path}`);
  // A TMDB "API Read Access Token" (a JWT) is sent as a Bearer header so it never appears in URLs; a v3 key uses the query parameter.
  const bearer = env.TMDB_API_KEY.startsWith("eyJ");
  if (!bearer) url.searchParams.set("api_key", env.TMDB_API_KEY);
  for (const [key, value] of Object.entries(params)) url.searchParams.set(key, value);
  const response = await fetch(url, bearer ? { headers: { Authorization: `Bearer ${env.TMDB_API_KEY}`, Accept: "application/json" } } : { headers: { Accept: "application/json" } });
  if (response.status === 404) throw new Error("TMDB_NOT_FOUND");
  if (response.status === 401 || response.status === 403) throw new Error("TMDB_PERMISSION_ERROR");
  if (!response.ok) throw new Error("TMDB_UPSTREAM_ERROR");
  return response.json() as Promise<T>;
}

export async function searchMovies(env: Env, query: string) {
 const data = await tmdbJson<{results?:Array<{id:number;title?:string;overview?:string;poster_path?:string|null;release_date?:string;vote_average?:number;original_language?:string}>}>(env,"/search/movie",{query,include_adult:"false",region:"IN"});
 return (data.results||[]).map(movie=>({
  id:String(movie.id), title:movie.title||"Untitled movie", description:movie.overview||"No synopsis supplied by TMDB.",
  thumbnail:image(movie.poster_path,"w342") || undefined,
  source:"TMDB metadata", url:`https://www.themoviedb.org/movie/${movie.id}`, type:"movie" as const,
  publishedAt:movie.release_date, language:movie.original_language, rating:movie.vote_average,
  detailsPath:`/movie/${movie.id}`,
  watchOptionsUrl:`https://www.themoviedb.org/movie/${movie.id}/watch?locale=IN`,
  trailerSearchUrl:`https://www.youtube.com/results?search_query=${encodeURIComponent((movie.title||"movie")+" official trailer")}`
 }));
}

export async function movieDetails(env: Env, id: string, region = "IN") {
 const country = /^[A-Z]{2}$/.test(region) ? region : "IN";
 const [movie, providers, releaseData, credits, videos] = await Promise.all([
  tmdbJson<Record<string, any>>(env, `/movie/${encodeURIComponent(id)}`, { language: country === "IN" ? "en-US" : "en-US" }),
  tmdbJson<ProviderResponse>(env, `/movie/${encodeURIComponent(id)}/watch/providers`).catch((): ProviderResponse => ({results:{}})),
  tmdbJson<ReleaseDateResponse>(env, `/movie/${encodeURIComponent(id)}/release_dates`).catch((): ReleaseDateResponse => ({results:[]})),
  tmdbJson<CreditResponse>(env, `/movie/${encodeURIComponent(id)}/credits`).catch((): CreditResponse => ({cast:[],crew:[]})),
  tmdbJson<VideoResponse>(env, `/movie/${encodeURIComponent(id)}/videos`).catch((): VideoResponse => ({results:[]})),
 ]);
 const providerRegion = providers.results?.[country];
 const regionRelease = releaseData.results?.find(item => item.iso_3166_1 === country)?.release_dates || [];
 const theatricalTypes = new Set([2,3]); // limited theatrical and theatrical
 const theatricalReleaseDates = regionRelease.filter(item => theatricalTypes.has(Number(item.type)) && item.release_date).map(item => item.release_date as string).sort();
 const digitalReleaseDates = regionRelease.filter(item => [4,5,6].includes(Number(item.type)) && item.release_date).map(item => item.release_date as string).sort();
 const officialVideos = (videos.results || []).filter(item => item.site === "YouTube" && item.key && (item.official === true || /trailer|teaser/i.test(`${item.name||""} ${item.type||""}`))).slice(0,8).map(item => ({name:item.name||"YouTube video",url:`https://www.youtube.com/watch?v=${encodeURIComponent(item.key!)}`,official:Boolean(item.official),type:item.type||"Video"}));
 const cast = (credits.cast || []).slice(0,12).map(person => ({name:person.name,character:person.character||""}));
 const director = (credits.crew || []).filter(person => person.job === "Director").map(person => person.name);
 const watchGroups = [
  {label:"Subscription",providers:providerRegion?.flatrate||[]},
  {label:"Free / ad-supported",providers:[...(providerRegion?.free||[]),...(providerRegion?.ads||[])]},
  {label:"Rent",providers:providerRegion?.rent||[]},
  {label:"Buy",providers:providerRegion?.buy||[]},
 ].map(group=>({...group,providers:group.providers.map((provider:any)=>({id:provider.provider_id,name:provider.provider_name,logo:image(provider.logo_path,"w92"),displayPriority:provider.display_priority}))})).filter(group=>group.providers.length>0);
 const revenue = Number(movie.revenue) > 0 ? Number(movie.revenue) : null;
 const budget = Number(movie.budget) > 0 ? Number(movie.budget) : null;
 const ratio = revenue && budget ? revenue / budget : null;
 let boxOfficeAssessment = "Insufficient reported financial data to estimate hit/flop status";
 let hitFlopSignal = "Unknown / not enough data";
 if (ratio !== null) {
   if (ratio >= 2.5) { boxOfficeAssessment = "Strong gross-to-budget ratio (not proof of profit)"; hitFlopSignal = "Potential hit signal — rough gross/budget heuristic only"; }
   else if (ratio >= 1.5) { boxOfficeAssessment = "Revenue exceeds reported budget; profitability unconfirmed"; hitFlopSignal = "Mixed / uncertain — cannot confirm hit or flop"; }
   else { boxOfficeAssessment = "Revenue is below 1.5× reported budget; final profitability unconfirmed"; hitFlopSignal = "Possible underperformance signal — not a verified flop verdict"; }
 }
 return {
  id:String(movie.id), title:movie.title||"Untitled movie", originalTitle:movie.original_title||movie.title||"Untitled movie",
  overview:movie.overview||null, poster:image(movie.poster_path), backdrop:image(movie.backdrop_path,"w1280"),
  releaseDate:movie.release_date||null, runtime:typeof movie.runtime === "number" && movie.runtime > 0 ? movie.runtime : null,
  status:movie.status||null, originalLanguage:movie.original_language||null,
  genres:Array.isArray(movie.genres)?movie.genres.map((g:any)=>g.name):[],
  voteAverage:typeof movie.vote_average === "number"?movie.vote_average:null,
  voteCount:typeof movie.vote_count === "number"?movie.vote_count:null,
  budget, revenue, currency:"USD", revenueToBudgetRatio:ratio,
  boxOfficeAssessment, hitFlopSignal, profitabilityNote:"A film's reported worldwide gross is not the same as producer profit. Theatrical splits, marketing, distribution, taxes and other costs are not fully represented here.",
  productionCompanies:Array.isArray(movie.production_companies)?movie.production_companies.map((company:any)=>company.name):[],
  director, cast, theatricalReleaseDates, digitalReleaseDates,
  watchRegion:country, watchProvidersUrl:providerRegion?.link||`https://www.themoviedb.org/movie/${movie.id}/watch?locale=${country}`,
  watchGroups, watchAvailabilityVerifiedByProvider:Boolean(providerRegion),
  officialVideos, detailsUrl:`https://www.themoviedb.org/movie/${movie.id}`,
  bookTicketsUrl:`https://www.google.com/search?q=${encodeURIComponent(`${movie.title||"movie"} cinema tickets ${country}`)}`,
  sources:[{name:"TMDB",url:`https://www.themoviedb.org/movie/${movie.id}`}], retrievedAt:new Date().toISOString(),
  attribution:"Movie metadata supplied by TMDB. StreamWise is not endorsed or certified by TMDB. Ratings, dates, financial figures and provider listings can be incomplete or change.",
 };
}

export type ReleaseWindow = "now_playing" | "upcoming";
export async function movieReleases(env: Env, window: ReleaseWindow, region = "IN", page = 1) {
 const country = /^[A-Z]{2}$/.test(region) ? region : "IN";
 const data = await tmdbJson<{page?: number; total_pages?: number; results?: Array<{id:number;title?:string;overview?:string;poster_path?:string|null;release_date?:string;vote_average?:number;original_language?:string}>}>(env, `/movie/${window}`, {region:country,page:String(page)});
 return { page: data.page || page, totalPages: Math.min(data.total_pages || 1, 500), results: (data.results || []).map(movie => ({
  id: String(movie.id), title: movie.title || "Untitled movie", description: movie.overview || "No synopsis supplied by TMDB.",
  thumbnail: image(movie.poster_path,"w342") || undefined,
  releaseDate: movie.release_date || null, rating: typeof movie.vote_average === "number" ? movie.vote_average : null,
  language: movie.original_language || "unknown", source: "TMDB",
  detailsUrl: `/movie/${movie.id}`, externalDetailsUrl: `https://www.themoviedb.org/movie/${movie.id}`,
  watchOptionsUrl: `https://www.themoviedb.org/movie/${movie.id}/watch?locale=${country}`,
  trailerSearchUrl: `https://www.youtube.com/results?search_query=${encodeURIComponent((movie.title || "movie") + " official trailer")}`,
  ticketSearchUrl: `https://www.google.com/search?q=${encodeURIComponent(`${movie.title || "movie"} cinema tickets ${country}`)}`
 })) };
}

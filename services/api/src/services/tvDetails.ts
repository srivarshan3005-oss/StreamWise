import { classifyKind, genreName, type CatalogKind } from "@streamwise/shared";
import { image, tmdbJson } from "./tmdb";
import { mapRaw } from "./catalog";
type Env = { TMDB_API_KEY?: string };
type Prov = { provider_id: number; provider_name: string; logo_path?: string; display_priority?: number };
const groupProviders = (r?: { link?: string; flatrate?: Prov[]; free?: Prov[]; ads?: Prov[]; rent?: Prov[]; buy?: Prov[] }) => [
  { label: "Subscription", providers: r?.flatrate ?? [] }, { label: "Free / ad-supported", providers: [...(r?.free ?? []), ...(r?.ads ?? [])] }, { label: "Rent", providers: r?.rent ?? [] }, { label: "Buy", providers: r?.buy ?? [] },
].map(g => ({ ...g, providers: g.providers.map(p => ({ id: p.provider_id, name: p.provider_name, logo: image(p.logo_path, "w92"), displayPriority: p.display_priority ?? 0 })) })).filter(g => g.providers.length > 0);

export async function relatedTitles(env: Env, media: "movie" | "tv", id: string) {
  const d = await tmdbJson<{ results?: any[] }>(env, `/${media}/${encodeURIComponent(id)}/recommendations`).catch(() => ({ results: [] as any[] }));
  return (d.results ?? []).slice(0, 8).map(r => { const m = mapRaw(r, media); return { id: m.id, title: m.title, poster: m.thumbnail ?? null, year: m.publishedAt?.slice(0, 4) ?? null, kind: m.kind, detailsPath: m.detailsPath! }; });
}

export async function tvDetails(env: Env, id: string, region = "IN") {
  const country = /^[A-Z]{2}$/.test(region) ? region : "IN"; const enc = encodeURIComponent(id);
  const [tv, providers, credits, videos] = await Promise.all([
    tmdbJson<Record<string, any>>(env, `/tv/${enc}`, { language: "en-US" }),
    tmdbJson<{ results?: Record<string, any> }>(env, `/tv/${enc}/watch/providers`).catch(() => ({ results: {} as Record<string, any> })),
    tmdbJson<{ cast?: any[]; crew?: any[] }>(env, `/tv/${enc}/credits`).catch(() => ({ cast: [], crew: [] })),
    tmdbJson<{ results?: any[] }>(env, `/tv/${enc}/videos`).catch(() => ({ results: [] as any[] })),
  ]);
  const genreIds: number[] = Array.isArray(tv.genres) ? tv.genres.map((g: any) => g.id) : [];
  const kind: CatalogKind = classifyKind("tv", genreIds, tv.original_language);
  const reg = providers.results?.[country];
  const seasons = (Array.isArray(tv.seasons) ? tv.seasons : []).filter((s: any) => s.season_number > 0 && s.episode_count > 0)
    .map((s: any) => ({ number: s.season_number as number, name: (s.name as string) || `Season ${s.season_number}`, episodeCount: s.episode_count as number, airDate: (s.air_date as string) || null }));
  const officialVideos = (videos.results ?? []).filter((v: any) => v.site === "YouTube" && v.key && (v.official === true || /trailer|teaser/i.test(`${v.name ?? ""} ${v.type ?? ""}`)))
    .slice(0, 8).map((v: any) => ({ name: v.name || "YouTube video", url: `https://www.youtube.com/watch?v=${encodeURIComponent(v.key)}`, official: Boolean(v.official), type: v.type || "Video" }));
  const next = tv.next_episode_to_air;
  return {
    mediaType: "tv" as const, kind, id: String(tv.id), title: tv.name || "Untitled series", originalTitle: tv.original_name || tv.name || "Untitled series",
    overview: tv.overview || null, poster: image(tv.poster_path), backdrop: image(tv.backdrop_path, "w1280"), firstAirDate: tv.first_air_date || null, lastAirDate: tv.last_air_date || null,
    status: tv.status || null, originalLanguage: tv.original_language || null, countries: Array.isArray(tv.origin_country) ? tv.origin_country : [],
    genres: genreIds.map(genreName).filter(Boolean) as string[], episodeRuntime: Array.isArray(tv.episode_run_time) && tv.episode_run_time[0] > 0 ? tv.episode_run_time[0] : null,
    voteAverage: typeof tv.vote_average === "number" && tv.vote_count > 0 ? tv.vote_average : null, voteCount: typeof tv.vote_count === "number" ? tv.vote_count : null,
    numberOfSeasons: typeof tv.number_of_seasons === "number" ? tv.number_of_seasons : seasons.length, numberOfEpisodes: typeof tv.number_of_episodes === "number" ? tv.number_of_episodes : null,
    seasons, networks: Array.isArray(tv.networks) ? tv.networks.map((n: any) => n.name) : [], createdBy: Array.isArray(tv.created_by) ? tv.created_by.map((c: any) => c.name) : [],
    nextEpisode: next ? { airDate: next.air_date ?? null, season: next.season_number ?? null, episode: next.episode_number ?? null, name: next.name ?? null } : null,
    cast: (credits.cast ?? []).slice(0, 12).map((p: any) => ({ name: p.name, character: p.character || "" })),
    director: (credits.crew ?? []).filter((p: any) => p.job === "Director").map((p: any) => p.name).slice(0, 3),
    watchRegion: country, watchProvidersUrl: reg?.link || `https://www.themoviedb.org/tv/${tv.id}/watch?locale=${country}`, watchGroups: groupProviders(reg), watchAvailabilityVerifiedByProvider: Boolean(reg),
    officialVideos, detailsUrl: `https://www.themoviedb.org/tv/${tv.id}`, sources: [{ name: "TMDB", url: `https://www.themoviedb.org/tv/${tv.id}` }], retrievedAt: new Date().toISOString(),
    attribution: "Series metadata supplied by TMDB. StreamWise is not endorsed or certified by TMDB. Episode counts, dates and provider listings can be incomplete or change.",
  };
}

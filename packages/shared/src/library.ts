/** Pure, framework-free local library logic (watchlist, collections, progress, recent, preferences). Schema v2. */
import { comparableQuery } from "./tamilSearch.js";

export type MediaKind = "movie" | "tv" | "anime" | "documentary" | "video" | "other";
export type WatchStatus = "planned" | "watching" | "watched" | "paused" | "dropped";
export const MEDIA_KINDS: readonly MediaKind[] = ["movie", "tv", "anime", "documentary", "video", "other"];
export const WATCH_STATUSES: readonly WatchStatus[] = ["planned", "watching", "watched", "paused", "dropped"];
export const SCHEMA_VERSION = 2 as const;

/** Movies use `percent`; episodic content uses `episodes` keys like "s1e3" (+ optional `totalEpisodes`). */
export interface Progress { percent?: number; episodes?: string[]; totalEpisodes?: number; /** Episode count per season (index 0 = season 1). When set it defines the total. */ seasons?: number[] }
export interface LibraryItem {
  id: string; title: string; originalTitle?: string; kind: MediaKind; poster?: string; releaseDate?: string | null;
  detailsPath?: string; genres: string[]; language?: string; runtimeMinutes?: number;
  addedAt: number; updatedAt: number; watched: boolean; status: WatchStatus; note: string; rating?: number | null; progress: Progress;
}
export interface RecentEntry { id: string; title: string; kind: MediaKind; poster?: string; detailsPath?: string; viewedAt: number }
export interface Collection { id: string; name: string; itemIds: string[]; createdAt: number }
export type UiLanguage = "en" | "ta";
export interface Preferences {
  theme: "dark" | "light" | "system"; lowData: boolean; region: string; genres: string[]; kinds: MediaKind[];
  uiLanguage: UiLanguage; languages: string[]; excludedGenres: string[]; recentSearches: string[];
}
export interface LibraryState { version: 2; items: Record<string, LibraryItem>; collections: Collection[]; recent: RecentEntry[]; preferences: Preferences }

export const MAX_COLLECTION_NAME = 60;
export const MAX_RECENT = 20;
export const MAX_NOTE = 500;
export const MAX_SEARCHES = 10;
export const MAX_ITEMS = 5000;
export const MAX_COLLECTIONS = 200;
export const defaultPreferences = (): Preferences => ({ theme: "dark", lowData: false, region: "IN", genres: [], kinds: [], uiLanguage: "en", languages: [], excludedGenres: [], recentSearches: [] });
export const emptyLibrary = (): LibraryState => ({ version: SCHEMA_VERSION, items: {}, collections: [], recent: [], preferences: defaultPreferences() });

export const clean = (s: string) => s.normalize("NFC").trim().replace(/\s+/gu, " ");
const newId = (prefix: string, now: number, taken: Set<string>) => { let n = 0, id: string; do { id = `${prefix}-${now.toString(36)}${n ? `-${n}` : ""}`; n++; } while (taken.has(id)); return id; };
const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));
const safeHttps = (u: unknown) => typeof u === "string" && /^https:\/\/[^\s]+$/u.test(u) && u.length <= 500 ? u : undefined;
const safePath = (u: unknown) => typeof u === "string" && u.startsWith("/") && !u.startsWith("//") && !/[\\\s]/u.test(u) && u.length <= 200 ? u : undefined;
const epKey = (season: number, ep: number) => `s${season}e${ep}`;
const EP_RE = /^s[1-9]\d{0,2}e[1-9]\d{0,3}$/u;

export type NewItem = { id: string; title: string; kind: MediaKind } & Partial<Omit<LibraryItem, "id" | "title" | "kind">>;

/** Normalises any partial/untrusted item into a fully valid LibraryItem (never throws; returns null if unusable). */
export function sanitizeItem(v: any, now = Date.now()): LibraryItem | null {
  if (!v || typeof v !== "object" || typeof v.id !== "string" || typeof v.title !== "string") return null;
  const id = v.id.trim().slice(0, 64), title = clean(v.title).slice(0, 200);
  if (!id || !title) return null;
  let status: WatchStatus = WATCH_STATUSES.includes(v.status) ? v.status : v.watched === true ? "watched" : "planned";
  const episodes = Array.isArray(v.progress?.episodes) ? [...new Set((v.progress.episodes as unknown[]).filter((e): e is string => typeof e === "string" && EP_RE.test(e)))].slice(0, 5000) : undefined;
  const total = Number.isInteger(v.progress?.totalEpisodes) && v.progress.totalEpisodes > 0 ? Math.min(v.progress.totalEpisodes, 10000) : undefined;
  const percent = Number.isFinite(v.progress?.percent) ? clamp(Math.round(v.progress.percent), 0, 100) : undefined;
  const progress: Progress = {};
  if (percent !== undefined) progress.percent = percent;
  if (episodes?.length) progress.episodes = episodes;
  const seasons = Array.isArray(v.progress?.seasons) ? (v.progress.seasons as unknown[]).slice(0, 100).map(n => Number.isInteger(n) && (n as number) >= 0 ? Math.min(n as number, 9999) : 0) : undefined;
  if (total) progress.totalEpisodes = total;
  if (seasons?.length) progress.seasons = seasons;
  const ts = (x: unknown, d: number) => typeof x === "number" && Number.isFinite(x) && x >= 0 ? x : d;
  const addedAt = ts(v.addedAt, now);
  const rating = Number.isInteger(v.rating) && v.rating >= 1 && v.rating <= 10 ? v.rating : null;
  return {
    id, title, kind: MEDIA_KINDS.includes(v.kind) ? v.kind : "other",
    originalTitle: typeof v.originalTitle === "string" && clean(v.originalTitle) ? clean(v.originalTitle).slice(0, 200) : undefined,
    poster: safeHttps(v.poster), detailsPath: safePath(v.detailsPath),
    releaseDate: typeof v.releaseDate === "string" && /^\d{4}(-\d{2}(-\d{2})?)?$/u.test(v.releaseDate.slice(0, 10)) ? v.releaseDate.slice(0, 10) : null,
    genres: Array.isArray(v.genres) ? [...new Set((v.genres as unknown[]).filter((g): g is string => typeof g === "string").map(g => clean(g).slice(0, 40)).filter(Boolean))].slice(0, 20) : [],
    language: typeof v.language === "string" && /^[a-z]{2,3}$/iu.test(v.language) ? v.language.toLowerCase() : undefined,
    runtimeMinutes: Number.isFinite(v.runtimeMinutes) && v.runtimeMinutes > 0 && v.runtimeMinutes < 100000 ? Math.round(v.runtimeMinutes) : undefined,
    addedAt, updatedAt: ts(v.updatedAt, addedAt), watched: status === "watched", status,
    note: typeof v.note === "string" ? v.note.slice(0, MAX_NOTE) : "", rating, progress,
  };
}

export function addToWatchlist(s: LibraryState, item: NewItem, now = Date.now()): LibraryState {
  if (!item.id || !clean(item.title)) throw new Error("An id and title are required.");
  if (s.items[item.id]) return s;
  if (Object.keys(s.items).length >= MAX_ITEMS) throw new Error(`Library limit reached (${MAX_ITEMS} titles).`);
  const it = sanitizeItem({ ...item, addedAt: now, updatedAt: now }, now);
  if (!it) throw new Error("Invalid title data.");
  return { ...s, items: { ...s.items, [it.id]: it } };
}
export function removeFromWatchlist(s: LibraryState, id: string): LibraryState {
  const { [id]: _removed, ...items } = s.items;
  return { ...s, items, collections: s.collections.map(c => ({ ...c, itemIds: c.itemIds.filter(x => x !== id) })) };
}
const touch = (it: LibraryItem, patch: Partial<LibraryItem>, now: number): LibraryItem => ({ ...it, ...patch, updatedAt: now });

export function updateItem(s: LibraryState, id: string, patch: { watched?: boolean; note?: string; rating?: number | null }, now = Date.now()): LibraryState {
  const cur = s.items[id]; if (!cur) return s;
  const next: Partial<LibraryItem> = {};
  if (patch.note !== undefined) next.note = String(patch.note).slice(0, MAX_NOTE);
  if (patch.rating !== undefined) {
    if (patch.rating !== null && !(Number.isInteger(patch.rating) && patch.rating >= 1 && patch.rating <= 10)) throw new Error("Rating must be a whole number from 1 to 10.");
    next.rating = patch.rating;
  }
  let out = touch(cur, next, now);
  if (patch.watched !== undefined) return setStatus({ ...s, items: { ...s.items, [id]: out } }, id, patch.watched ? "watched" : "planned", now);
  return { ...s, items: { ...s.items, [id]: out } };
}
export function setStatus(s: LibraryState, id: string, status: WatchStatus, now = Date.now()): LibraryState {
  const cur = s.items[id]; if (!cur) return s;
  if (!WATCH_STATUSES.includes(status)) throw new Error("Unknown watch status.");
  const progress = { ...cur.progress };
  if (status === "watched" && cur.kind === "movie") progress.percent = 100;
  if (status === "planned" && cur.status === "watched") { if (progress.percent === 100) delete progress.percent; }
  return { ...s, items: { ...s.items, [id]: touch(cur, { status, watched: status === "watched", progress }, now) } };
}
export function setPercent(s: LibraryState, id: string, percent: number, now = Date.now()): LibraryState {
  const cur = s.items[id]; if (!cur) return s;
  if (!Number.isFinite(percent)) throw new Error("Progress must be a number from 0 to 100.");
  const p = clamp(Math.round(percent), 0, 100);
  const status: WatchStatus = p >= 100 ? "watched" : p > 0 ? "watching" : cur.status === "watched" || cur.status === "watching" ? "planned" : cur.status;
  return { ...s, items: { ...s.items, [id]: touch(cur, { progress: { ...cur.progress, percent: p }, status, watched: status === "watched" }, now) } };
}
export const totalEpisodesOf = (p: Progress): number | undefined => { const sum = p.seasons?.reduce((a, b) => a + b, 0); return sum ? sum : p.totalEpisodes; };
function withEpisodes(s: LibraryState, cur: LibraryItem, episodes: string[], now: number): LibraryState {
  const total = totalEpisodesOf(cur.progress);
  const status: WatchStatus = total && episodes.length >= total ? "watched" : episodes.length > 0 ? (cur.status === "paused" || cur.status === "dropped" ? cur.status : "watching") : cur.status === "watching" || cur.status === "watched" ? "planned" : cur.status;
  const progress: Progress = { ...cur.progress, episodes };
  if (!episodes.length) delete progress.episodes;
  return { ...s, items: { ...s.items, [cur.id]: touch(cur, { progress, status, watched: status === "watched" }, now) } };
}
export function toggleEpisode(s: LibraryState, id: string, season: number, episode: number, now = Date.now()): LibraryState {
  const cur = s.items[id]; if (!cur) return s;
  if (cur.kind === "movie") throw new Error("Movies do not have episodes.");
  if (!Number.isInteger(season) || !Number.isInteger(episode) || season < 1 || episode < 1 || season > 999 || episode > 9999) throw new Error("Invalid season or episode number.");
  const k = epKey(season, episode), set = new Set(cur.progress.episodes ?? []);
  set.has(k) ? set.delete(k) : set.add(k);
  return withEpisodes(s, cur, [...set], now);
}
export function markSeason(s: LibraryState, id: string, season: number, episodeCount: number, watched: boolean, now = Date.now()): LibraryState {
  const cur = s.items[id]; if (!cur) return s;
  if (cur.kind === "movie") throw new Error("Movies do not have seasons.");
  if (!Number.isInteger(season) || season < 1 || season > 999 || !Number.isInteger(episodeCount) || episodeCount < 1 || episodeCount > 9999) throw new Error("Invalid season or episode count.");
  const set = new Set(cur.progress.episodes ?? []);
  for (let e = 1; e <= episodeCount; e++) watched ? set.add(epKey(season, e)) : set.delete(epKey(season, e));
  return withEpisodes(s, cur, [...set], now);
}
export function setTotalEpisodes(s: LibraryState, id: string, total: number | null, now = Date.now()): LibraryState {
  const cur = s.items[id]; if (!cur) return s;
  if (total !== null && (!Number.isInteger(total) || total < 1 || total > 10000)) throw new Error("Total episodes must be a whole number from 1 to 10000.");
  const progress = { ...cur.progress }; total === null ? delete progress.totalEpisodes : progress.totalEpisodes = total;
  return withEpisodes({ ...s, items: { ...s.items, [id]: { ...cur, progress } } }, { ...cur, progress }, progress.episodes ?? [], now);
}
/** Defines the season layout (episodes per season). Watched episodes outside the new layout are kept but not counted as missing. */
export function setSeasons(s: LibraryState, id: string, counts: number[], now = Date.now()): LibraryState {
  const cur = s.items[id]; if (!cur) return s;
  if (cur.kind === "movie") throw new Error("Movies do not have seasons.");
  if (counts.length > 100 || counts.some(n => !Number.isInteger(n) || n < 1 || n > 9999)) throw new Error("Each season needs 1 to 9999 episodes (max 100 seasons).");
  const progress = { ...cur.progress }; counts.length ? progress.seasons = counts : delete progress.seasons;
  const next = { ...cur, progress };
  return withEpisodes({ ...s, items: { ...s.items, [id]: next } }, next, progress.episodes ?? [], now);
}
/** Honest progress summary: `total` is undefined when unknown, so no percentage is invented. */
export function progressSummary(it: LibraryItem): { done: number; total?: number; percent?: number } {
  if (it.kind === "movie") return { done: it.progress.percent ?? (it.watched ? 100 : 0), total: 100, percent: it.progress.percent ?? (it.watched ? 100 : 0) };
  const done = it.progress.episodes?.length ?? 0, total = totalEpisodesOf(it.progress);
  return total ? { done, total, percent: clamp(Math.round(done / total * 100), 0, 100) } : { done };
}

export function createCollection(s: LibraryState, name: string, now = Date.now()): LibraryState {
  const n = clean(name);
  if (!n) throw new Error("Collection name is required.");
  if (n.length > MAX_COLLECTION_NAME) throw new Error(`Collection name must be at most ${MAX_COLLECTION_NAME} characters.`);
  if (s.collections.length >= MAX_COLLECTIONS) throw new Error(`Collection limit reached (${MAX_COLLECTIONS}).`);
  if (s.collections.some(c => c.name.toLocaleLowerCase() === n.toLocaleLowerCase())) throw new Error("A collection with this name already exists.");
  const id = newId("col", now, new Set(s.collections.map(c => c.id)));
  return { ...s, collections: [...s.collections, { id, name: n, itemIds: [], createdAt: now }] };
}
export function renameCollection(s: LibraryState, id: string, name: string): LibraryState {
  const n = clean(name);
  if (!n || n.length > MAX_COLLECTION_NAME) throw new Error("Invalid collection name.");
  if (s.collections.some(c => c.id !== id && c.name.toLocaleLowerCase() === n.toLocaleLowerCase())) throw new Error("A collection with this name already exists.");
  return { ...s, collections: s.collections.map(c => c.id === id ? { ...c, name: n } : c) };
}
export const deleteCollection = (s: LibraryState, id: string): LibraryState => ({ ...s, collections: s.collections.filter(c => c.id !== id) });
export function addToCollection(s: LibraryState, colId: string, itemId: string): LibraryState {
  if (!s.items[itemId]) throw new Error("Add the title to your watchlist first.");
  return { ...s, collections: s.collections.map(c => c.id === colId && !c.itemIds.includes(itemId) ? { ...c, itemIds: [...c.itemIds, itemId] } : c) };
}
export const removeFromCollection = (s: LibraryState, colId: string, itemId: string): LibraryState =>
  ({ ...s, collections: s.collections.map(c => c.id === colId ? { ...c, itemIds: c.itemIds.filter(x => x !== itemId) } : c) });
export function moveInCollection(s: LibraryState, colId: string, itemId: string, delta: -1 | 1): LibraryState {
  return { ...s, collections: s.collections.map(c => {
    if (c.id !== colId) return c;
    const i = c.itemIds.indexOf(itemId), j = i + delta;
    if (i < 0 || j < 0 || j >= c.itemIds.length) return c;
    const ids = [...c.itemIds]; [ids[i], ids[j]] = [ids[j], ids[i]]; return { ...c, itemIds: ids };
  }) };
}

export function markRecent(s: LibraryState, e: { id: string; title: string; kind?: MediaKind; poster?: string; detailsPath?: string }, now = Date.now()): LibraryState {
  const title = clean(e.title ?? ""); if (!e.id || !title) return s;
  const entry: RecentEntry = { id: e.id.slice(0, 64), title: title.slice(0, 200), kind: e.kind && MEDIA_KINDS.includes(e.kind) ? e.kind : "other", poster: safeHttps(e.poster), detailsPath: safePath(e.detailsPath), viewedAt: now };
  return { ...s, recent: [entry, ...s.recent.filter(x => x.id !== entry.id)].slice(0, MAX_RECENT) };
}
export const removeRecent = (s: LibraryState, id: string): LibraryState => ({ ...s, recent: s.recent.filter(x => x.id !== id) });
export const clearRecent = (s: LibraryState): LibraryState => ({ ...s, recent: [] });
export const setPreferences = (s: LibraryState, p: Partial<Preferences>): LibraryState => ({ ...s, preferences: { ...s.preferences, ...p } });

export type WatchSort = "added" | "title" | "release" | "rating" | "updated";
export interface WatchFilter { query?: string; kind?: MediaKind | "all"; status?: "all" | "todo" | "watched" | WatchStatus; genre?: string; language?: string; collectionId?: string; sort?: WatchSort }
export function listWatchlist(s: LibraryState, o: WatchFilter = {}): LibraryItem[] {
  const q = comparableQuery(o.query ?? "");
  const inCol = o.collectionId ? new Set(s.collections.find(c => c.id === o.collectionId)?.itemIds ?? []) : null;
  const statusOk = (i: LibraryItem) => !o.status || o.status === "all" || (o.status === "todo" ? !i.watched : o.status === "watched" ? i.watched : i.status === o.status);
  const out = Object.values(s.items).filter(i =>
    (!q || comparableQuery(i.title).includes(q) || (i.originalTitle && comparableQuery(i.originalTitle).includes(q))) &&
    (!o.kind || o.kind === "all" || i.kind === o.kind) && statusOk(i) &&
    (!o.genre || i.genres.some(g => g.toLocaleLowerCase() === o.genre!.toLocaleLowerCase())) &&
    (!o.language || i.language === o.language) && (!inCol || inCol.has(i.id)));
  const sort = o.sort ?? "added";
  return out.sort((a, b) => sort === "title" ? a.title.localeCompare(b.title) : sort === "release" ? (b.releaseDate ?? "").localeCompare(a.releaseDate ?? "")
    : sort === "rating" ? (b.rating ?? 0) - (a.rating ?? 0) : sort === "updated" ? b.updatedAt - a.updatedAt : b.addedAt - a.addedAt);
}
export function libraryStats(s: LibraryState) {
  const items = Object.values(s.items);
  const byStatus: Record<WatchStatus, number> = { planned: 0, watching: 0, watched: 0, paused: 0, dropped: 0 };
  const byKind: Record<MediaKind, number> = { movie: 0, tv: 0, anime: 0, documentary: 0, video: 0, other: 0 };
  let watchedMinutes = 0, episodesWatched = 0, ratingSum = 0, rated = 0;
  for (const i of items) {
    byStatus[i.status]++; byKind[i.kind]++; episodesWatched += i.progress.episodes?.length ?? 0;
    if (i.watched && i.runtimeMinutes && i.kind === "movie") watchedMinutes += i.runtimeMinutes;
    if (i.rating) { ratingSum += i.rating; rated++; }
  }
  return { total: items.length, byStatus, byKind, watchedMinutes, episodesWatched, averageRating: rated ? Math.round(ratingSum / rated * 10) / 10 : null, collections: s.collections.length };
}
/** Rule-based (NOT AI): ranks candidates by overlap with preferred kinds and kinds already in the watchlist. */
export function ruleBasedRank<T extends { id: string; kind: MediaKind }>(s: LibraryState, candidates: T[]): T[] {
  const weight = new Map<MediaKind, number>();
  for (const k of s.preferences.kinds) weight.set(k, (weight.get(k) ?? 0) + 2);
  for (const i of Object.values(s.items)) weight.set(i.kind, (weight.get(i.kind) ?? 0) + 1);
  return candidates.filter(c => !s.items[c.id]).map((c, idx) => ({ c, idx, w: weight.get(c.kind) ?? 0 }))
    .sort((a, b) => b.w - a.w || a.idx - b.idx).map(x => x.c);
}

export function sanitizePreferences(raw: unknown): Preferences {
  const p = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>, d = defaultPreferences();
  const strs = (v: unknown, max: number) => Array.isArray(v) ? [...new Set(v.filter((x): x is string => typeof x === "string").map(x => clean(x).slice(0, 40)).filter(Boolean))].slice(0, max) : [];
  return {
    theme: ["dark", "light", "system"].includes(p.theme as string) ? p.theme as Preferences["theme"] : d.theme,
    lowData: p.lowData === true, region: typeof p.region === "string" && /^[A-Z]{2}$/u.test(p.region) ? p.region : d.region,
    genres: strs(p.genres, 30), excludedGenres: strs(p.excludedGenres, 30), languages: strs(p.languages, 10),
    kinds: Array.isArray(p.kinds) ? [...new Set(p.kinds.filter((k): k is MediaKind => MEDIA_KINDS.includes(k as MediaKind)))] : [],
    uiLanguage: p.uiLanguage === "ta" ? "ta" : "en", recentSearches: strs(p.recentSearches, MAX_SEARCHES),
  };
}

/** Remembers a search locally (most recent first, case-insensitive de-duplication). */
export function addRecentSearch(s: LibraryState, q: string): LibraryState {
  const v = clean(q).slice(0, 100); if (!v) return s;
  return setPreferences(s, { recentSearches: [v, ...s.preferences.recentSearches.filter(x => x.toLocaleLowerCase() !== v.toLocaleLowerCase())].slice(0, MAX_SEARCHES) });
}
export const removeRecentSearch = (s: LibraryState, q: string): LibraryState => setPreferences(s, { recentSearches: s.preferences.recentSearches.filter(x => x !== q) });
export const clearRecentSearches = (s: LibraryState): LibraryState => setPreferences(s, { recentSearches: [] });

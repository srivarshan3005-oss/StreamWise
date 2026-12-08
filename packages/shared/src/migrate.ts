import { MAX_COLLECTION_NAME, MAX_COLLECTIONS, MAX_ITEMS, MAX_RECENT, clean, emptyLibrary, markRecent, sanitizeItem, sanitizePreferences,
  type Collection, type LibraryState, type RecentEntry } from "./library.js";
import { MEDIA_KINDS } from "./library.js";

export interface MigrationResult { state: LibraryState; warnings: string[]; fromVersion: number }

/** Storage keys used by earlier StreamWise web builds. */
export const LEGACY_KEYS = { library: "sw-library-v2", smartList: "sw-smart-library-v1", partyPicks: "sw-party-picks-v1", dark: "sw-dark", lowData: "sw-low-data" } as const;

const isObj = (v: unknown): v is Record<string, any> => !!v && typeof v === "object" && !Array.isArray(v);

/**
 * Converts any supported stored/imported library (v1 or v2) into a validated v2 state.
 * Invalid records are dropped and reported in `warnings` rather than silently ignored.
 * Throws only when the data is not a library at all or comes from a newer, unknown version.
 */
export function migrateLibrary(raw: unknown, now = Date.now()): MigrationResult {
  if (!isObj(raw)) throw new Error("Not a StreamWise library.");
  const version = raw.version;
  if (version !== 1 && version !== 2) {
    if (typeof version === "number" && version > 2) throw new Error("This data was created by a newer version of StreamWise. Update the app and try again.");
    throw new Error("Unsupported or missing library version.");
  }
  const warnings: string[] = [];
  const state = emptyLibrary();
  const rawItems: unknown[] = isObj(raw.items) ? Object.values(raw.items) : Array.isArray(raw.items) ? raw.items : [];
  let dropped = 0;
  for (const v of rawItems) {
    const it = sanitizeItem(v, now);
    if (!it) { dropped++; continue; }
    if (state.items[it.id]) { warnings.push(`Duplicate title id "${it.id}" ignored.`); continue; }
    if (Object.keys(state.items).length >= MAX_ITEMS) { warnings.push(`Only the first ${MAX_ITEMS} titles were kept.`); break; }
    state.items[it.id] = it;
  }
  if (dropped) warnings.push(`${dropped} invalid title record(s) were skipped.`);

  const seenNames = new Set<string>(), seenIds = new Set<string>(); const cols: Collection[] = [];
  let colDropped = 0;
  for (const c of Array.isArray(raw.collections) ? raw.collections : []) {
    if (!isObj(c) || typeof c.id !== "string" || typeof c.name !== "string" || !clean(c.name) || !c.id) { colDropped++; continue; }
    const name = clean(c.name).slice(0, MAX_COLLECTION_NAME), id = c.id.slice(0, 64);
    if (seenNames.has(name.toLocaleLowerCase()) || seenIds.has(id)) { warnings.push(`Duplicate collection "${name}" ignored.`); continue; }
    if (cols.length >= MAX_COLLECTIONS) { warnings.push(`Only the first ${MAX_COLLECTIONS} collections were kept.`); break; }
    seenNames.add(name.toLocaleLowerCase()); seenIds.add(id);
    const ids = [...new Set((Array.isArray(c.itemIds) ? c.itemIds : []).filter((x: unknown): x is string => typeof x === "string" && x in state.items))];
    cols.push({ id, name, itemIds: ids, createdAt: Number.isFinite(c.createdAt) && c.createdAt >= 0 ? c.createdAt : 0 });
  }
  if (colDropped) warnings.push(`${colDropped} invalid collection record(s) were skipped.`);
  state.collections = cols;

  // recent: v1 stored bare ids (resolve through the library); v2 stores snapshots.
  const recent: RecentEntry[] = [];
  const rawRecent = Array.isArray(raw.recent) ? raw.recent : [];
  rawRecent.forEach((r: unknown, i: number) => {
    let e: LibraryState["recent"][number] | undefined;
    if (typeof r === "string") { const it = state.items[r]; if (it) e = { id: it.id, title: it.title, kind: it.kind, poster: it.poster, detailsPath: it.detailsPath, viewedAt: now - i }; }
    else if (isObj(r)) {
      const probe = markRecent(emptyLibrary(), { id: String(r.id ?? ""), title: String(r.title ?? ""), kind: MEDIA_KINDS.includes(r.kind) ? r.kind : "other", poster: r.poster, detailsPath: r.detailsPath }, Number.isFinite(r.viewedAt) ? r.viewedAt : now - i);
      e = probe.recent[0];
    }
    if (e && !recent.some(x => x.id === e!.id)) recent.push(e);
  });
  state.recent = recent.sort((a, b) => b.viewedAt - a.viewedAt).slice(0, MAX_RECENT);
  if (rawRecent.length > state.recent.length && rawRecent.length <= MAX_RECENT * 2) warnings.push("Some recently-viewed entries could not be restored.");
  state.preferences = sanitizePreferences(raw.preferences);
  return { state, warnings, fromVersion: version };
}

/** Strict convenience wrapper kept for callers that only want the state. */
export const parseLibrary = (raw: unknown): LibraryState => migrateLibrary(raw).state;

/** Imports the old Smart Tools list (`sw-smart-library-v1`, an array of {id,title,note,watched,addedAt}). */
export function migrateLegacySmartList(raw: unknown, now = Date.now()): MigrationResult {
  const state = emptyLibrary(); const warnings: string[] = [];
  if (!Array.isArray(raw)) return { state, warnings, fromVersion: 0 };
  let dropped = 0;
  for (const o of raw.slice(0, MAX_ITEMS)) {
    const it = isObj(o) ? sanitizeItem({ id: `legacy-${String(o.id ?? "").slice(0, 50)}`, title: o.title, kind: "other", note: o.note, watched: o.watched === true, addedAt: o.addedAt }, now) : null;
    if (!it || it.id === "legacy-") { dropped++; continue; }
    state.items[it.id] = it;
  }
  if (dropped) warnings.push(`${dropped} legacy watchlist entr${dropped === 1 ? "y was" : "ies were"} skipped.`);
  return { state, warnings, fromVersion: 0 };
}

/** Builds the best available state from old localStorage-like data; never deletes anything. */
export function migrateFromLegacyStorage(get: (key: string) => string | null, now = Date.now()): MigrationResult {
  const parse = (k: string) => { try { const v = get(k); return v ? JSON.parse(v) : undefined; } catch { return undefined; } };
  const warnings: string[] = [];
  let result: MigrationResult | undefined;
  const lib = parse(LEGACY_KEYS.library);
  if (lib !== undefined) { try { result = migrateLibrary(lib, now); } catch (e) { warnings.push(`Existing library could not be read: ${e instanceof Error ? e.message : "unknown error"}`); } }
  const smart = migrateLegacySmartList(parse(LEGACY_KEYS.smartList), now);
  if (!result) result = smart;
  else for (const [id, it] of Object.entries(smart.state.items)) if (!result.state.items[id]) result.state.items[id] = it;
  if (get(LEGACY_KEYS.library) === null) { // old theme flags only matter when there is no v1 library holding preferences
    if (get(LEGACY_KEYS.dark) === "false") result.state.preferences.theme = "light";
    if (get(LEGACY_KEYS.lowData) === "true") result.state.preferences.lowData = true;
  }
  result.warnings.unshift(...warnings);
  return result;
}

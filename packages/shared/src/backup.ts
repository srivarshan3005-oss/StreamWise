import { MAX_COLLECTIONS, MAX_ITEMS, clean, SCHEMA_VERSION, type LibraryItem, type LibraryState } from "./library.js";
import { migrateLibrary } from "./migrate.js";
import { comparableQuery } from "./tamilSearch.js";

export const BACKUP_APP = "streamwise" as const;
export const BACKUP_FORMAT = 2 as const;
export const MAX_BACKUP_BYTES = 8 * 1024 * 1024;
export interface BackupFile { app: typeof BACKUP_APP; format: typeof BACKUP_FORMAT; exportedAt: string; data: LibraryState }

export const createBackup = (state: LibraryState, now = Date.now()): BackupFile => ({ app: BACKUP_APP, format: BACKUP_FORMAT, exportedAt: new Date(now).toISOString(), data: state });
export const serializeBackup = (state: LibraryState, now = Date.now()) => JSON.stringify(createBackup(state, now), null, 2);
export const backupFileName = (now = Date.now()) => `streamwise-backup-${new Date(now).toISOString().slice(0, 10)}.json`;

/** Parses untrusted backup text (envelope, or a bare v1/v2 library). Throws a user-readable Error on failure. */
export function parseBackup(text: string): { state: LibraryState; warnings: string[]; fromVersion: number } {
  if (typeof text !== "string" || !text.trim()) throw new Error("The file is empty.");
  if (text.length > MAX_BACKUP_BYTES) throw new Error("The file is too large to be a StreamWise backup.");
  let json: unknown;
  try { json = JSON.parse(text); } catch { throw new Error("The file is not valid JSON."); }
  if (json && typeof json === "object" && !Array.isArray(json) && (json as any).app === BACKUP_APP) {
    const env = json as Record<string, any>;
    if (typeof env.format === "number" && env.format > BACKUP_FORMAT) throw new Error("This backup was created by a newer version of StreamWise. Update the app and try again.");
    return migrateLibrary(env.data);
  }
  return migrateLibrary(json);
}

export type DuplicateStrategy = "keep-existing" | "prefer-incoming";
export interface ImportPreview {
  newItems: number; duplicateItems: number; changedDuplicates: number; newCollections: number; mergedCollections: number;
  currentItems: number; incomingItems: number; currentCollections: number; incomingCollections: number;
}
const sig = (i: LibraryItem) => `${comparableQuery(i.title)}|${i.kind}|${(i.releaseDate ?? "").slice(0, 4)}`;
/** Maps each incoming item id to the existing id it duplicates (same id, or same title+kind+year), if any. */
function matchDuplicates(cur: LibraryState, inc: LibraryState): Map<string, string> {
  const bySig = new Map<string, string>(); for (const i of Object.values(cur.items)) bySig.set(sig(i), i.id);
  const m = new Map<string, string>();
  for (const i of Object.values(inc.items)) { const hit = cur.items[i.id] ? i.id : bySig.get(sig(i)); if (hit) m.set(i.id, hit); }
  return m;
}
export function previewImport(cur: LibraryState, inc: LibraryState): ImportPreview {
  const dup = matchDuplicates(cur, inc); let changed = 0;
  for (const [iid, cid] of dup) if (JSON.stringify({ ...inc.items[iid], id: 0, addedAt: 0, updatedAt: 0 }) !== JSON.stringify({ ...cur.items[cid], id: 0, addedAt: 0, updatedAt: 0 })) changed++;
  const names = new Set(cur.collections.map(c => c.name.toLocaleLowerCase()));
  const merged = inc.collections.filter(c => names.has(c.name.toLocaleLowerCase())).length;
  return { newItems: Object.keys(inc.items).length - dup.size, duplicateItems: dup.size, changedDuplicates: changed, newCollections: inc.collections.length - merged, mergedCollections: merged,
    currentItems: Object.keys(cur.items).length, incomingItems: Object.keys(inc.items).length, currentCollections: cur.collections.length, incomingCollections: inc.collections.length };
}
/** Non-destructive merge: never removes anything from `cur`. Preferences always stay as they are on this device. */
export function mergeLibraries(cur: LibraryState, inc: LibraryState, strategy: DuplicateStrategy = "keep-existing"): LibraryState {
  const dup = matchDuplicates(cur, inc); const items = { ...cur.items }; const remap = new Map<string, string>();
  for (const i of Object.values(inc.items)) {
    const target = dup.get(i.id);
    if (target) {
      remap.set(i.id, target);
      if (strategy === "prefer-incoming") items[target] = { ...i, id: target, addedAt: Math.min(i.addedAt, cur.items[target].addedAt) };
    } else if (Object.keys(items).length < MAX_ITEMS) { items[i.id] = i; remap.set(i.id, i.id); }
  }
  const collections = cur.collections.map(c => ({ ...c }));
  for (const c of inc.collections) {
    const ids = c.itemIds.map(x => remap.get(x)).filter((x): x is string => !!x);
    const existing = collections.find(x => x.name.toLocaleLowerCase() === c.name.toLocaleLowerCase());
    if (existing) existing.itemIds = [...new Set([...existing.itemIds, ...ids])];
    else if (collections.length < MAX_COLLECTIONS) { let id = c.id; while (collections.some(x => x.id === id)) id = `${c.id}-i`; collections.push({ ...c, id, name: clean(c.name), itemIds: [...new Set(ids)] }); }
  }
  const seen = new Set<string>(); const recent = [...cur.recent, ...inc.recent.flatMap(r => { const id = remap.get(r.id); return id && items[id] ? [{ ...r, id }] : []; })]
    .sort((a, b) => b.viewedAt - a.viewedAt).filter(r => !seen.has(r.id) && !!seen.add(r.id)).slice(0, 20);
  return { version: SCHEMA_VERSION, items, collections, recent, preferences: cur.preferences };
}

import { emptyLibrary, type Collection, type LibraryItem, type LibraryState } from "./library.js";
import { LEGACY_KEYS, migrateFromLegacyStorage, migrateLibrary } from "./migrate.js";

export type StorageErrorCode = "quota" | "unavailable" | "corrupt" | "blocked" | "unknown";
export class StorageError extends Error {
  constructor(public code: StorageErrorCode, message: string, public cause?: unknown) { super(message); this.name = "StorageError"; }
}
export function classifyStorageError(e: unknown): StorageError {
  if (e instanceof StorageError) return e;
  const name = (e as any)?.name ?? "", code = (e as any)?.code;
  if (name === "QuotaExceededError" || code === 22 || code === 1014) return new StorageError("quota", "Storage is full. Export a backup and free up space.", e);
  if (name === "SecurityError" || name === "InvalidStateError" || name === "NotFoundError") return new StorageError("unavailable", "Browser storage is unavailable (private mode or blocked).", e);
  return new StorageError("unknown", e instanceof Error ? e.message : "Storage failed.", e);
}

/** Persistence contract. `load` returns null when nothing has been stored yet. */
export interface LibraryStore {
  readonly kind: "indexeddb" | "localstorage" | "asyncstorage" | "memory";
  load(): Promise<{ state: LibraryState; warnings: string[] } | null>;
  save(state: LibraryState): Promise<void>;
  clear(): Promise<void>;
}

export class MemoryStore implements LibraryStore {
  readonly kind = "memory" as const; private data: string | null = null;
  constructor(public failWith?: unknown) {}
  async load() { if (this.failWith) throw classifyStorageError(this.failWith); if (!this.data) return null; const r = migrateLibrary(JSON.parse(this.data)); return { state: r.state, warnings: r.warnings }; }
  async save(state: LibraryState) { if (this.failWith) throw classifyStorageError(this.failWith); this.data = JSON.stringify(state); }
  async clear() { this.data = null; }
}

export const LOCAL_STORE_KEY = "sw-library-v3";
/** Fallback when IndexedDB is unavailable. Stores the whole library as one JSON value. */
export class LocalStorageStore implements LibraryStore {
  readonly kind = "localstorage" as const;
  constructor(private storage: { getItem(k: string): string | null; setItem(k: string, v: string): void; removeItem(k: string): void }) {}
  async load() {
    let raw: string | null; try { raw = this.storage.getItem(LOCAL_STORE_KEY); } catch (e) { throw classifyStorageError(e); }
    if (!raw) return null;
    try { const r = migrateLibrary(JSON.parse(raw)); return { state: r.state, warnings: r.warnings }; }
    catch (e) { throw new StorageError("corrupt", "Saved library data is damaged.", e); }
  }
  async save(state: LibraryState) { try { this.storage.setItem(LOCAL_STORE_KEY, JSON.stringify(state)); } catch (e) { throw classifyStorageError(e); } }
  async clear() { try { this.storage.removeItem(LOCAL_STORE_KEY); } catch (e) { throw classifyStorageError(e); } }
}

/** Whole-library JSON store over any async key-value API (React Native AsyncStorage, Expo SecureStore, ...). */
export class AsyncKeyValueStore implements LibraryStore {
  readonly kind = "asyncstorage" as const;
  constructor(private kv: { getItem(k: string): Promise<string | null>; setItem(k: string, v: string): Promise<void>; removeItem(k: string): Promise<void> }, private key = "streamwise-library-v3") {}
  async load() {
    let raw: string | null; try { raw = await this.kv.getItem(this.key); } catch (e) { throw classifyStorageError(e); }
    if (!raw) return null;
    try { const r = migrateLibrary(JSON.parse(raw)); return { state: r.state, warnings: r.warnings }; } catch (e) { throw new StorageError("corrupt", "Saved library data is damaged.", e); }
  }
  async save(state: LibraryState) { try { await this.kv.setItem(this.key, JSON.stringify(state)); } catch (e) { throw classifyStorageError(e); } }
  async clear() { try { await this.kv.removeItem(this.key); } catch (e) { throw classifyStorageError(e); } }
}

// Minimal structural types so this package compiles without DOM typings (API/mobile also import it).
type Req = { result: any; error: any; onsuccess: any; onerror: any; onupgradeneeded?: any; onblocked?: any };
export interface IDBFactoryLike { open(name: string, version?: number): Req }
export const IDB_NAME = "streamwise";
export const IDB_VERSION = 1;

/** Per-record IndexedDB store. Saves write only changed items (immutable updates keep unchanged references). */
export class IndexedDbStore implements LibraryStore {
  readonly kind = "indexeddb" as const;
  private dbp?: Promise<any>;
  private lastItems = new Map<string, LibraryItem>();
  private lastRecent: unknown; private lastPrefs: unknown; private lastCols: unknown;
  constructor(private factory: IDBFactoryLike, private name = IDB_NAME) {}
  private open(): Promise<any> {
    return this.dbp ??= new Promise((resolve, reject) => {
      let req: Req; try { req = this.factory.open(this.name, IDB_VERSION); } catch (e) { return reject(classifyStorageError(e)); }
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains("items")) db.createObjectStore("items", { keyPath: "id" });
        if (!db.objectStoreNames.contains("collections")) db.createObjectStore("collections", { keyPath: "id" });
        if (!db.objectStoreNames.contains("meta")) db.createObjectStore("meta", { keyPath: "key" });
      };
      req.onblocked = () => reject(new StorageError("blocked", "Close other StreamWise tabs to finish updating storage."));
      req.onsuccess = () => { const db = req.result; db.onversionchange = () => { db.close(); this.dbp = undefined; }; resolve(db); };
      req.onerror = () => reject(classifyStorageError(req.error));
    }).catch(e => { this.dbp = undefined; throw e; });
  }
  private async tx<T>(stores: string[], mode: "readonly" | "readwrite", fn: (t: any) => Promise<T> | T): Promise<T> {
    const db = await this.open();
    return new Promise<T>((resolve, reject) => {
      let t: any; try { t = db.transaction(stores, mode); } catch (e) { return reject(classifyStorageError(e)); }
      let out: T; let failed = false;
      t.oncomplete = () => resolve(out);
      t.onerror = () => { failed = true; reject(classifyStorageError(t.error)); };
      t.onabort = () => { if (!failed) reject(classifyStorageError(t.error ?? { name: "AbortError" })); };
      Promise.resolve(fn(t)).then(v => { out = v; }, e => { try { t.abort(); } catch { /* already finished */ } reject(classifyStorageError(e)); });
    });
  }
  private getAll(t: any, store: string): Promise<any[]> {
    return new Promise((res, rej) => { const r = t.objectStore(store).getAll(); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
  }
  async load() {
    const { items, cols, meta } = await this.tx(["items", "collections", "meta"], "readonly", async t => ({ items: await this.getAll(t, "items"), cols: await this.getAll(t, "collections"), meta: await this.getAll(t, "meta") }));
    const m = new Map<string, any>(meta.map((x: any) => [x.key, x.value]));
    if (!m.has("schema") && !items.length && !cols.length) return null;
    let r;
    try {
      r = migrateLibrary({ version: m.get("schema") ?? 2, items, collections: [...cols].sort((a, b) => (a.order ?? 0) - (b.order ?? 0)), recent: m.get("recent") ?? [], preferences: m.get("preferences") ?? {} });
    } catch (e) { throw new StorageError("corrupt", "Saved library data is damaged.", e); }
    // Re-persist anything sanitisation changed on the next save.
    this.lastItems = r.warnings.length ? new Map() : new Map(Object.entries(r.state.items));
    this.lastRecent = this.lastPrefs = this.lastCols = undefined;
    return { state: r.state, warnings: r.warnings };
  }
  async save(state: LibraryState) {
    const removed = [...this.lastItems.keys()].filter(id => !(id in state.items));
    const changed = Object.values(state.items).filter(i => this.lastItems.get(i.id) !== i);
    const colsChanged = this.lastCols !== state.collections, recentChanged = this.lastRecent !== state.recent, prefsChanged = this.lastPrefs !== state.preferences;
    if (!removed.length && !changed.length && !colsChanged && !recentChanged && !prefsChanged && this.lastItems.size) return;
    await this.tx(["items", "collections", "meta"], "readwrite", t => {
      const items = t.objectStore("items");
      for (const id of removed) items.delete(id);
      for (const i of changed) items.put(i);
      if (colsChanged) { const cs = t.objectStore("collections"); cs.clear(); state.collections.forEach((c: Collection, order: number) => cs.put({ ...c, order })); }
      const meta = t.objectStore("meta");
      meta.put({ key: "schema", value: state.version });
      if (recentChanged || !this.lastItems.size) meta.put({ key: "recent", value: state.recent });
      if (prefsChanged || !this.lastItems.size) meta.put({ key: "preferences", value: state.preferences });
    });
    this.lastItems = new Map(Object.entries(state.items)); this.lastCols = state.collections; this.lastRecent = state.recent; this.lastPrefs = state.preferences;
  }
  async clear() {
    await this.tx(["items", "collections", "meta"], "readwrite", t => { for (const s of ["items", "collections", "meta"]) t.objectStore(s).clear(); });
    this.lastItems = new Map(); this.lastCols = this.lastRecent = this.lastPrefs = undefined;
  }
}

export interface BootResult {
  state: LibraryState; warnings: string[]; storage: LibraryStore["kind"];
  /** True when stored data was loaded fine or there was nothing stored; false when saving could overwrite unreadable data. */
  canPersist: boolean; loadError?: StorageError;
  /** True only after legacy data was written to the new store AND read back successfully. Callers may then archive legacy keys. */
  migratedFromLegacy: boolean; legacyVerified: boolean;
}
const sameLibrary = (a: LibraryState, b: LibraryState) => {
  const ka = Object.keys(a.items).sort().join("\u0000"), kb = Object.keys(b.items).sort().join("\u0000");
  return ka === kb && a.collections.length === b.collections.length;
};
/** Loads the library from `store`, migrating legacy localStorage data on first run. Never deletes legacy data. */
export async function bootLibrary(store: LibraryStore, legacyGet: (key: string) => string | null): Promise<BootResult> {
  const base = { storage: store.kind, migratedFromLegacy: false, legacyVerified: false };
  let loaded: Awaited<ReturnType<LibraryStore["load"]>>;
  try { loaded = await store.load(); }
  catch (e) {
    const err = classifyStorageError(e);
    const legacy = migrateFromLegacyStorage(legacyGet);
    return { ...base, state: legacy.state, warnings: [...legacy.warnings, `${err.message} Your stored data was not modified. Export or reset from Settings.`], canPersist: false, loadError: err };
  }
  if (loaded) return { ...base, state: loaded.state, warnings: loaded.warnings, canPersist: true };
  const hasLegacy = Object.values(LEGACY_KEYS).some(k => { try { return legacyGet(k) !== null; } catch { return false; } });
  if (!hasLegacy) return { ...base, state: emptyLibrary(), warnings: [], canPersist: true };
  const legacy = migrateFromLegacyStorage(legacyGet);
  try {
    await store.save(legacy.state);
    const back = await store.load();
    const verified = !!back && sameLibrary(back.state, legacy.state);
    return { ...base, state: legacy.state, warnings: legacy.warnings, canPersist: true, migratedFromLegacy: true, legacyVerified: verified };
  } catch (e) {
    const err = classifyStorageError(e);
    return { ...base, state: legacy.state, warnings: [...legacy.warnings, `Could not save migrated data: ${err.message}`], canPersist: false, loadError: err, migratedFromLegacy: true };
  }
}

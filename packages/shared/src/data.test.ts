import "fake-indexeddb/auto";
import { describe, it, expect } from "vitest";
import { IDBFactory } from "fake-indexeddb";
import * as L from "./library.js";
import { migrateLibrary, migrateFromLegacyStorage, migrateLegacySmartList } from "./migrate.js";
import { parseBackup, serializeBackup, previewImport, mergeLibraries, MAX_BACKUP_BYTES } from "./backup.js";
import { AsyncKeyValueStore, IndexedDbStore, LocalStorageStore, MemoryStore, bootLibrary, StorageError, classifyStorageError } from "./storage.js";

const lib = () => L.addToWatchlist(L.addToWatchlist(L.emptyLibrary(), { id: "m1", title: "Vikram", kind: "movie", releaseDate: "2022-06-03", runtimeMinutes: 175, genres: ["Action"] }, 1), { id: "t1", title: "Show", kind: "tv" }, 2);
const mem = (o: Record<string, string>) => (k: string) => (k in o ? o[k] : null);

describe("progress", () => {
  it("movie percent drives status", () => {
    let s = L.setPercent(lib(), "m1", 40); expect(s.items.m1.status).toBe("watching");
    s = L.setPercent(s, "m1", 100); expect(s.items.m1.watched).toBe(true);
    s = L.setPercent(s, "m1", 0); expect(s.items.m1.status).toBe("planned"); expect(() => L.setPercent(s, "m1", NaN)).toThrow();
  });
  it("episodes toggle, season marks, total completes the show", () => {
    let s = L.toggleEpisode(lib(), "t1", 1, 1); expect(s.items.t1.status).toBe("watching");
    expect(L.progressSummary(s.items.t1)).toEqual({ done: 1 }); // no invented percentage
    s = L.setTotalEpisodes(s, "t1", 3); s = L.markSeason(s, "t1", 1, 3, true);
    expect(s.items.t1.status).toBe("watched"); expect(L.progressSummary(s.items.t1).percent).toBe(100);
    s = L.toggleEpisode(s, "t1", 1, 2); expect(s.items.t1.status).toBe("watching");
    s = L.markSeason(s, "t1", 1, 3, false); expect(s.items.t1.status).toBe("planned");
    expect(() => L.toggleEpisode(s, "m1", 1, 1)).toThrow(); expect(() => L.toggleEpisode(s, "t1", 0, 1)).toThrow();
  });
  it("status, rating validation and stats", () => {
    let s = L.setStatus(lib(), "m1", "watched"); expect(s.items.m1.progress.percent).toBe(100);
    s = L.updateItem(s, "m1", { rating: 9 }); expect(() => L.updateItem(s, "m1", { rating: 11 })).toThrow();
    const st = L.libraryStats(s); expect(st.byStatus.watched).toBe(1); expect(st.watchedMinutes).toBe(175); expect(st.averageRating).toBe(9);
    expect(L.listWatchlist(s, { genre: "action" }).map(i => i.id)).toEqual(["m1"]);
    expect(L.listWatchlist(s, { status: "planned" }).map(i => i.id)).toEqual(["t1"]);
  });
  it("recent keeps snapshots, removes and clears", () => {
    let s = L.markRecent(L.emptyLibrary(), { id: "x", title: " Foo ", kind: "tv", poster: "http://insecure" }, 5);
    expect(s.recent[0]).toMatchObject({ title: "Foo", kind: "tv", poster: undefined });
    expect(L.removeRecent(s, "x").recent).toEqual([]); expect(L.clearRecent(s).recent).toEqual([]);
  });
});

describe("migration", () => {
  it("migrates v1 (bare recent ids, missing fields) to v2 without data loss", () => {
    const v1 = { version: 1, items: { a: { id: "a", title: "Alpha", kind: "movie", watched: true, note: "n", addedAt: 10 }, b: { id: "b", title: "Beta", kind: "tv" } },
      collections: [{ id: "c", name: "Fav", itemIds: ["a", "zzz"], createdAt: 1 }], recent: ["b", "missing"], preferences: { theme: "light", region: "US" } };
    const r = migrateLibrary(v1, 1000);
    expect(r.fromVersion).toBe(1); expect(r.state.version).toBe(2);
    expect(r.state.items.a).toMatchObject({ watched: true, status: "watched", note: "n", addedAt: 10, genres: [], progress: {} });
    expect(r.state.collections[0].itemIds).toEqual(["a"]); expect(r.state.recent.map(x => x.id)).toEqual(["b"]);
    expect(r.state.preferences).toMatchObject({ theme: "light", region: "US", uiLanguage: "en" });
    expect(migrateLibrary(JSON.parse(JSON.stringify(r.state))).state).toEqual(r.state); // idempotent
  });
  it("rejects non-libraries and newer versions; reports dropped records", () => {
    expect(() => migrateLibrary(null)).toThrow(); expect(() => migrateLibrary([])).toThrow(); expect(() => migrateLibrary({ version: 9 })).toThrow(/newer/); expect(() => migrateLibrary({})).toThrow();
    const r = migrateLibrary({ version: 2, items: { a: { id: "a", title: "A" }, b: { id: 3 }, c: null }, collections: [{ id: "1", name: "X" }, { id: "2", name: "x" }, "bad"] });
    expect(r.warnings.join(" ")).toMatch(/2 invalid title/); expect(r.warnings.join(" ")).toMatch(/Duplicate collection/); expect(r.warnings.join(" ")).toMatch(/1 invalid collection/);
  });
  it("sanitises hostile field values", () => {
    const it = L.sanitizeItem({ id: "x", title: "T", kind: "tv", poster: "javascript:1", detailsPath: "//evil", rating: 99, genres: ["a", "a", 5], progress: { percent: 500, episodes: ["s1e1", "bad", "s1e1"], totalEpisodes: -1 }, language: "TAMIL!" })!;
    expect(it).toMatchObject({ poster: undefined, detailsPath: undefined, rating: null, genres: ["a"], language: undefined });
    expect(it.progress).toEqual({ percent: 100, episodes: ["s1e1"] });
  });
  it("migrates legacy localStorage keys without needing deletion", () => {
    const old = { "sw-library-v2": JSON.stringify({ version: 1, items: { a: { id: "a", title: "Alpha", kind: "movie" } }, collections: [], recent: [], preferences: {} }),
      "sw-smart-library-v1": JSON.stringify([{ id: 9, title: "Old idea", note: "x", watched: true }, { nope: 1 }]) };
    const r = migrateFromLegacyStorage(mem(old));
    expect(Object.keys(r.state.items).sort()).toEqual(["a", "legacy-9"]); expect(r.state.items["legacy-9"].watched).toBe(true);
    expect(migrateLegacySmartList("garbage").state.items).toEqual({});
    const t = migrateFromLegacyStorage(mem({ "sw-dark": "false", "sw-low-data": "true" })).state.preferences; expect(t).toMatchObject({ theme: "light", lowData: true });
    expect(migrateFromLegacyStorage(mem({ "sw-library-v2": "{not json" })).state.items).toEqual({});
  });
});

describe("backup & import", () => {
  it("round-trips an envelope and accepts bare libraries", () => {
    const s = L.createCollection(lib(), "C", 1); const r = parseBackup(serializeBackup(s, 0));
    expect(r.state.items).toEqual(s.items); expect(r.state.collections).toEqual(s.collections);
    expect(parseBackup(JSON.stringify(s)).state.items.m1.title).toBe("Vikram");
  });
  it("gives readable errors", () => {
    expect(() => parseBackup("")).toThrow(/empty/); expect(() => parseBackup("{oops")).toThrow(/valid JSON/);
    expect(() => parseBackup("x".repeat(MAX_BACKUP_BYTES + 1))).toThrow(/too large/);
    expect(() => parseBackup(JSON.stringify({ app: "streamwise", format: 9, data: {} }))).toThrow(/newer/);
    expect(() => parseBackup(JSON.stringify({ hello: 1 }))).toThrow();
  });
  it("previews and merges duplicates by id and by title+kind+year, keeping existing data", () => {
    const cur = L.addToCollection(L.createCollection(L.updateItem(lib(), "m1", { note: "mine" }), "Fav", 3), "col-3", "m1");
    let inc = L.addToWatchlist(L.emptyLibrary(), { id: "other-id", title: "vikram", kind: "movie", releaseDate: "2022-01-01" }, 1);
    inc = L.addToWatchlist(inc, { id: "n1", title: "New", kind: "anime" }, 2); inc = L.createCollection(inc, "fav", 4); inc = L.createCollection(inc, "Extra", 5);
    inc = L.addToCollection(L.addToCollection(inc, "col-4", "other-id"), "col-4", "n1");
    const p = previewImport(cur, inc); expect(p).toMatchObject({ newItems: 1, duplicateItems: 1, newCollections: 1, mergedCollections: 1 });
    const m = mergeLibraries(cur, inc);
    expect(Object.keys(m.items).sort()).toEqual(["m1", "n1", "t1"]); expect(m.items.m1.note).toBe("mine");
    expect(m.collections.find(c => c.name === "Fav")!.itemIds).toEqual(["m1", "n1"]); expect(m.collections).toHaveLength(2);
    expect(mergeLibraries(cur, inc, "prefer-incoming").items.m1.title).toBe("vikram");
    expect(mergeLibraries(cur, L.emptyLibrary())).toEqual({ ...cur, recent: [] });
  });
});

describe("IndexedDbStore", () => {
  it("persists, diffs and reloads", async () => {
    const f = new IDBFactory(); const a = new IndexedDbStore(f as any, "t1");
    expect(await a.load()).toBeNull();
    let s = L.createCollection(L.markRecent(L.updateItem(lib(), "t1", { note: "hi" }), { id: "m1", title: "Vikram", kind: "movie" }, 7), "Weekend", 3);
    s = L.addToCollection(s, "col-3", "t1"); s = L.setPreferences(s, { uiLanguage: "ta", theme: "light" });
    await a.save(s);
    const b = new IndexedDbStore(f as any, "t1"); const r = (await b.load())!;
    expect(r.state).toEqual(s);
    s = L.removeFromWatchlist(s, "m1"); await b.save(s);
    const c = (await new IndexedDbStore(f as any, "t1").load())!; expect(Object.keys(c.state.items)).toEqual(["t1"]); expect(c.state.collections[0].itemIds).toEqual(["t1"]);
    await b.clear(); expect(await new IndexedDbStore(f as any, "t1").load()).toBeNull();
  });
  it("keeps collection order and Tamil text", async () => {
    const f = new IDBFactory(); const a = new IndexedDbStore(f as any, "t2");
    let s = L.createCollection(L.createCollection(L.addToWatchlist(L.emptyLibrary(), { id: "1", title: "விக்ரம்", kind: "movie" }), "பி", 1), "அ", 2);
    await a.save(s); const r = (await new IndexedDbStore(f as any, "t2").load())!;
    expect(r.state.collections.map(c => c.name)).toEqual(["பி", "அ"]); expect(r.state.items["1"].title).toBe("விக்ரம்");
  });
  it("surfaces quota errors as StorageError", () => {
    expect(classifyStorageError({ name: "QuotaExceededError" }).code).toBe("quota"); expect(classifyStorageError(new Error("x"))).toBeInstanceOf(StorageError);
  });
});

describe("bootLibrary", () => {
  it("migrates legacy data into IndexedDB, verifies, and leaves legacy keys untouched", async () => {
    const f = new IDBFactory(); const store = new IndexedDbStore(f as any, "b1");
    const old = { "sw-library-v2": JSON.stringify({ version: 1, items: { a: { id: "a", title: "Alpha", kind: "movie" } }, collections: [], recent: [], preferences: {} }) };
    const r = await bootLibrary(store, mem(old));
    expect(r).toMatchObject({ migratedFromLegacy: true, legacyVerified: true, canPersist: true, storage: "indexeddb" }); expect(r.state.items.a.title).toBe("Alpha");
    const again = await bootLibrary(new IndexedDbStore(f as any, "b1"), mem(old)); expect(again.migratedFromLegacy).toBe(false); expect(again.state.items.a).toBeDefined();
  });
  it("starts empty with nothing stored", async () => { const r = await bootLibrary(new MemoryStore(), mem({})); expect(r.state).toEqual(L.emptyLibrary()); expect(r.canPersist).toBe(true); });
  it("refuses to overwrite when stored data cannot be read", async () => {
    const r = await bootLibrary(new MemoryStore({ name: "SecurityError" }), mem({})); expect(r.canPersist).toBe(false); expect(r.loadError?.code).toBe("unavailable"); expect(r.warnings.join()).toMatch(/not modified/);
  });
  it("reports a failed migration save instead of claiming success", async () => {
    const store = new MemoryStore(); const real = store.load.bind(store); let first = true; store.load = async () => { if (first) { first = false; return real(); } throw new Error("x"); };
    store.save = async () => { throw { name: "QuotaExceededError" }; };
    const r = await bootLibrary(store, mem({ "sw-smart-library-v1": JSON.stringify([{ id: 1, title: "T" }]) }));
    expect(r.canPersist).toBe(false); expect(r.legacyVerified).toBe(false); expect(Object.keys(r.state.items)).toEqual(["legacy-1"]);
  });
  it("LocalStorageStore fallback detects corruption", async () => {
    const data: Record<string, string> = {}; const st = { getItem: (k: string) => data[k] ?? null, setItem: (k: string, v: string) => { data[k] = v; }, removeItem: (k: string) => { delete data[k]; } };
    const s = new LocalStorageStore(st); await s.save(lib()); expect((await s.load())!.state.items.m1.title).toBe("Vikram");
    data["sw-library-v3"] = "{bad"; await expect(s.load()).rejects.toMatchObject({ code: "corrupt" });
  });
});

describe("AsyncKeyValueStore (React Native AsyncStorage shape)", () => {
  const kv = () => { const d: Record<string, string> = {}; return { d, api: { getItem: async (k: string) => d[k] ?? null, setItem: async (k: string, v: string) => { d[k] = v; }, removeItem: async (k: string) => { delete d[k]; } } }; };
  it("round-trips, detects corruption and surfaces quota errors", async () => {
    const { d, api } = kv(); const s = new AsyncKeyValueStore(api); expect(await s.load()).toBeNull(); await s.save(lib()); expect((await s.load())!.state.items.m1.title).toBe("Vikram");
    d["streamwise-library-v3"] = "{bad"; await expect(s.load()).rejects.toMatchObject({ code: "corrupt" }); await s.clear(); expect(await s.load()).toBeNull();
    const full = new AsyncKeyValueStore({ ...api, setItem: async () => { throw { name: "QuotaExceededError" }; } }); await expect(full.save(lib())).rejects.toMatchObject({ code: "quota" });
  });
  it("boots with a legacy mobile preference", async () => {
    const { api } = kv(); const r = await bootLibrary(new AsyncKeyValueStore(api), k => (k === "sw-low-data" ? "true" : null)); expect(r.state.preferences.lowData).toBe(true); expect(r.migratedFromLegacy).toBe(true); expect(r.legacyVerified).toBe(true);
  });
});

import { describe, it, expect } from "vitest";
import * as L from "./library.js";
import { parseLibrary } from "./migrate.js";
const base = () => L.addToWatchlist(L.addToWatchlist(L.emptyLibrary(), { id: "1", title: "  Alpha  ", kind: "movie" }, 1), { id: "2", title: "Beta", kind: "tv", releaseDate: "2026-01-02" }, 2);
describe("watchlist", () => {
  it("adds, normalizes and de-duplicates", () => { const s = base(); expect(s.items["1"].title).toBe("Alpha"); expect(L.addToWatchlist(s, { id: "1", title: "X", kind: "movie" })).toBe(s); });
  it("rejects empty title/id", () => expect(() => L.addToWatchlist(L.emptyLibrary(), { id: "", title: "x", kind: "movie" })).toThrow());
  it("removing an item also removes it from collections", () => {
    let s = L.createCollection(base(), "Fav", 5); const id = s.collections[0].id;
    s = L.addToCollection(s, id, "1"); s = L.removeFromWatchlist(s, "1"); expect(s.collections[0].itemIds).toEqual([]); expect(s.items["1"]).toBeUndefined();
  });
  it("filters, searches and sorts", () => {
    let s = L.updateItem(base(), "2", { watched: true });
    expect(L.listWatchlist(s, { status: "watched" }).map(i => i.id)).toEqual(["2"]);
    expect(L.listWatchlist(s, { kind: "movie" }).map(i => i.id)).toEqual(["1"]);
    expect(L.listWatchlist(s, { query: "bet" }).map(i => i.id)).toEqual(["2"]);
    expect(L.listWatchlist(s, { sort: "title" }).map(i => i.id)).toEqual(["1", "2"]);
    expect(L.listWatchlist(s).map(i => i.id)).toEqual(["2", "1"]);
  });
});
describe("collections", () => {
  it("creates, renames, rejects duplicates and long names, deletes", () => {
    let s = L.createCollection(base(), "Weekend", 1); const id = s.collections[0].id;
    expect(() => L.createCollection(s, "weekend", 2)).toThrow(/exists/); expect(() => L.createCollection(s, "x".repeat(61))).toThrow(); expect(() => L.createCollection(s, "  ")).toThrow();
    s = L.renameCollection(s, id, "Night"); expect(s.collections[0].name).toBe("Night");
    expect(L.deleteCollection(s, id).collections).toHaveLength(0);
  });
  it("requires the title to be in the watchlist, and reorders", () => {
    let s = L.createCollection(base(), "A", 1); const id = s.collections[0].id;
    expect(() => L.addToCollection(s, id, "999")).toThrow();
    s = L.addToCollection(L.addToCollection(s, id, "1"), id, "2"); s = L.moveInCollection(s, id, "2", -1);
    expect(s.collections[0].itemIds).toEqual(["2", "1"]); expect(L.moveInCollection(s, id, "2", -1)).toEqual(s);
  });
  it("generates unique ids at the same timestamp", () => { let s = L.createCollection(L.emptyLibrary(), "A", 1); s = L.createCollection(s, "B", 1); expect(new Set(s.collections.map(c => c.id)).size).toBe(2); });
});
describe("recent, prefs, ranking", () => {
  it("keeps recent unique and bounded", () => { let s = L.emptyLibrary(); for (let i = 0; i < 30; i++) s = L.markRecent(s, { id: String(i), title: `T${i}` }, i); s = L.markRecent(s, { id: "25", title: "T25" }, 99); expect(s.recent).toHaveLength(L.MAX_RECENT); expect(s.recent[0].id).toBe("25"); });
  it("rule-based rank prefers kinds in watchlist and skips saved", () => {
    const s = base(); const r = L.ruleBasedRank(s, [{ id: "a", kind: "anime" as const }, { id: "b", kind: "tv" as const }, { id: "2", kind: "tv" as const }]);
    expect(r.map(x => x.id)).toEqual(["b", "a"]);
  });
});
describe("parseLibrary", () => {
  it("round-trips valid data", () => { const s = L.createCollection(base(), "A", 1); const once = parseLibrary(JSON.parse(JSON.stringify(s))); expect(parseLibrary(JSON.parse(JSON.stringify(once)))).toEqual(once); expect(Object.keys(once.items)).toEqual(["1", "2"]); expect(once.collections[0].name).toBe("A"); });
  it("rejects bad input and sanitizes untrusted fields", () => {
    expect(() => parseLibrary(null)).toThrow(); expect(() => parseLibrary({ version: 3 })).toThrow();
    const s = parseLibrary({ version: 1, items: { x: { id: "x", title: "T", kind: "bogus", poster: "javascript:alert(1)", detailsPath: "//evil.com" }, y: { id: 5 } },
      collections: [{ id: "c", name: "N", itemIds: ["x", "zzz"] }], preferences: { region: "india", theme: "neon" } });
    expect(Object.keys(s.items)).toEqual(["x"]); expect(s.items.x.kind).toBe("other"); expect(s.items.x.poster).toBeUndefined(); expect(s.items.x.detailsPath).toBeUndefined();
    expect(s.collections[0].itemIds).toEqual(["x"]); expect(s.preferences.region).toBe("IN"); expect(s.preferences.theme).toBe("dark");
  });
});

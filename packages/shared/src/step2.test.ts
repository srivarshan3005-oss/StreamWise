import { describe, it, expect } from "vitest";
import * as L from "./library.js";
import { recommend } from "./recommend.js";
import { eligibleForPick, pickRandom, tallyVotes, secureRandom } from "./pick.js";
import { en, ta, translate } from "./i18n.js";

const base = () => {
  let s = L.emptyLibrary();
  s = L.addToWatchlist(s, { id: "a", title: "Loved Thriller", kind: "movie", genres: ["Thriller"], language: "en" }, 1);
  s = L.setStatus(L.updateItem(s, "a", { rating: 9 }), "a", "watched");
  s = L.addToWatchlist(s, { id: "b", title: "Another Thriller", kind: "movie", genres: ["Thriller", "Crime"], language: "ta", runtimeMinutes: 120 }, 2);
  s = L.addToWatchlist(s, { id: "c", title: "Rom Com", kind: "movie", genres: ["Comedy", "Romance"], language: "ta" }, 3);
  s = L.addToWatchlist(s, { id: "d", title: "Horror", kind: "movie", genres: ["Horror"] }, 4);
  s = L.addToWatchlist(s, { id: "e", title: "Series", kind: "tv", genres: ["Drama"] }, 5);
  return s;
};
describe("seasons", () => {
  it("season layout defines the total and completes the show", () => {
    let s = L.setSeasons(base(), "e", [2, 3]); expect(L.totalEpisodesOf(s.items.e.progress)).toBe(5);
    s = L.markSeason(s, "e", 1, 2, true); expect(L.progressSummary(s.items.e)).toEqual({ done: 2, total: 5, percent: 40 }); expect(s.items.e.status).toBe("watching");
    s = L.markSeason(s, "e", 2, 3, true); expect(s.items.e.status).toBe("watched");
    expect(() => L.setSeasons(s, "e", [0])).toThrow(); expect(() => L.setSeasons(s, "a", [1])).toThrow();
    expect(L.setSeasons(s, "e", []).items.e.progress.seasons).toBeUndefined();
  });
});
describe("recommend (rule-based)", () => {
  it("ranks by preferences with visible reasons and skips watched/excluded", () => {
    let s = L.setPreferences(base(), { genres: ["Comedy"], languages: ["ta"], excludedGenres: ["Horror"] });
    const r = recommend(s); const ids = r.map(x => x.item.id);
    expect(ids).not.toContain("a"); expect(ids).not.toContain("d"); expect(ids[0]).toBe("c");
    expect(r[0].reasons.map(x => x.code)).toEqual(expect.arrayContaining(["genre", "language"]));
    const b = r.find(x => x.item.id === "b")!; expect(b.reasons).toContainEqual({ code: "similar", value: "Loved Thriller" });
  });
  it("is deterministic, honours mood, kind and runtime, and continues in-progress titles first", () => {
    let s = L.setPercent(base(), "c", 30);
    expect(recommend(s)[0].item.id).toBe("c"); expect(recommend(s)[0].reasons[0].code).toBe("continue");
    expect(recommend(s)).toEqual(recommend(s));
    expect(recommend(base(), { mood: "thrill" })[0].item.id).toBe("b");
    expect(recommend(base(), { kind: "tv" }).map(x => x.item.id)).toEqual(["e"]);
    expect(recommend(base(), { maxRuntime: 90 }).map(x => x.item.id)).not.toContain("b");
    expect(recommend(L.emptyLibrary())).toEqual([]);
  });
});
describe("pick", () => {
  it("eligibility excludes watched unless included, respects collections", () => {
    let s = L.addToCollection(L.createCollection(base(), "Col", 9), "col-9", "a"); s = L.addToCollection(s, "col-9", "b");
    expect(eligibleForPick(s).map(i => i.id).sort()).toEqual(["b", "c", "d", "e"]);
    expect(eligibleForPick(s, { includeWatched: true }).length).toBe(5);
    expect(eligibleForPick(s, { collectionId: "col-9" }).map(i => i.id)).toEqual(["b"]);
    expect(eligibleForPick(s, { kind: "tv" }).map(i => i.id)).toEqual(["e"]);
  });
  it("picks uniformly across the range and handles empty", () => {
    expect(pickRandom([])).toBeNull(); expect(pickRandom(["x", "y", "z"], () => 0)).toBe("x"); expect(pickRandom(["x", "y", "z"], () => 0.999999)).toBe("z"); expect(pickRandom(["x", "y", "z"], () => 0.5)).toBe("y");
    const v = secureRandom(); expect(v).toBeGreaterThanOrEqual(0); expect(v).toBeLessThan(1);
  });
  it("tallies votes, reports ties and breaks them randomly", () => {
    const t = tallyVotes(["A", "B", "C"], { p1: "A", p2: "B", p3: "B", bad: "Z" }, () => 0); expect(t).toMatchObject({ winner: "B", tie: false, counts: { A: 1, B: 2, C: 0 } });
    const tie = tallyVotes(["A", "B"], { p1: "A", p2: "B" }, () => 0.99); expect(tie).toMatchObject({ winner: "B", tie: true, winners: ["A", "B"] });
    expect(tallyVotes(["A"], {}).winner).toBeNull();
  });
});
describe("i18n", () => {
  it("Tamil defines every English key, with matching placeholders and no empty strings", () => {
    for (const k of Object.keys(en) as (keyof typeof en)[]) {
      expect(ta[k], k).toBeTruthy();
      const ph = (s: string) => [...new Set(s.match(/\{\w+\}/g) ?? [])].sort().join(","); expect(ph(ta[k]), k).toBe(ph(en[k]));
    }
  });
  it("chooses singular/plural forms", () => { expect(translate("en", "col.items", { n: 1 })).toBe("1 title"); expect(translate("en", "col.items", { n: 2 })).toBe("2 titles"); expect(translate("en", "col.items", { n: 0 })).toBe("0 titles"); expect(translate("ta", "col.items", { n: 1 })).toContain("1"); });
  it("interpolates and falls back", () => { expect(translate("en", "lib.saved", { n: 3 })).toBe("3 saved"); expect(translate("ta", "lib.saved", { n: 3 })).toContain("3"); });
});

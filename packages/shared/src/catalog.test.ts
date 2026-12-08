import { describe, it, expect } from "vitest";
import { classifyKind, filterResults, sortResults, suggestFromTitles, genreName, genreIdFor, resultYear } from "./catalog.js";
import { addRecentSearch, emptyLibrary, clearRecentSearches, removeRecentSearch } from "./library.js";
import type { SearchResult } from "./types.js";
const r = (o: Partial<SearchResult> & { id: string }): SearchResult => ({ title: o.id, description: "", source: "TMDB metadata", url: "https://x", type: "movie", ...o });
const data = [r({ id: "a", publishedAt: "2020-05-01", rating: 7.5, language: "ta", genres: ["Drama"] }), r({ id: "b", publishedAt: "2015-01-01", rating: 8.9, language: "en", genres: ["Action"], type: "tv" }), r({ id: "c", rating: 6 }),
  r({ id: "s", source: "YouTube search link", type: "video" })];
describe("catalog", () => {
  it("classifies anime and documentary from provider data only", () => {
    expect(classifyKind("tv", [16, 18], "ja")).toBe("anime"); expect(classifyKind("tv", [16], "en")).toBe("tv"); expect(classifyKind("movie", [99, 18], "en")).toBe("documentary"); expect(classifyKind("movie", [], "ta")).toBe("movie");
  });
  it("maps genres", () => { expect(genreName(28)).toBe("Action"); expect(genreName(10759)).toBe("Action & Adventure"); expect(genreIdFor("action", "tv")).toBe(10759); expect(genreIdFor("Horror", "tv")).toBeUndefined(); });
  it("filters real data and hides unverifiable shortcuts when data filters are on", () => {
    expect(filterResults(data, {}).map(x => x.id)).toEqual(["a", "b", "c", "s"]);
    expect(filterResults(data, { yearFrom: 2018 }).map(x => x.id)).toEqual(["a"]); expect(filterResults(data, { yearTo: 2016 }).map(x => x.id)).toEqual(["b"]);
    expect(filterResults(data, { minRating: 8 }).map(x => x.id)).toEqual(["b"]); expect(filterResults(data, { language: "ta" }).map(x => x.id)).toEqual(["a"]);
    expect(filterResults(data, { genre: "action", kind: "tv" }).map(x => x.id)).toEqual(["b"]); expect(filterResults(data, { kind: "tv" }).map(x => x.id)).toEqual(["b", "s"]);
    expect(resultYear(data[2])).toBeNull();
  });
  it("sorts stably with missing values last", () => {
    expect(sortResults(data, "rating").map(x => x.id)).toEqual(["b", "a", "c", "s"]); expect(sortResults(data, "newest").map(x => x.id)).toEqual(["a", "b", "c", "s"]);
    expect(sortResults(data, "oldest").map(x => x.id)).toEqual(["b", "a", "c", "s"]); expect(sortResults(data, "relevance")).toBe(data); expect(sortResults(data, "title").map(x => x.id)[0]).toBe("a");
  });
  it("suggests from recent searches and library titles, Tamil-aware", () => {
    expect(suggestFromTitles(["Vikram", "விக்ரம்", "Leo"], ["leo 2"], "le")).toEqual(["leo 2", "Leo"]); expect(suggestFromTitles(["Vikram"], [], "")).toEqual(["Vikram"]);
  });
  it("keeps a bounded, de-duplicated recent-search list", () => {
    let s = emptyLibrary(); for (let i = 0; i < 14; i++) s = addRecentSearch(s, `q${i}`); s = addRecentSearch(s, " Q5 ");
    expect(s.preferences.recentSearches).toHaveLength(10); expect(s.preferences.recentSearches[0]).toBe("Q5"); expect(s.preferences.recentSearches.filter(x => x.toLowerCase() === "q5")).toHaveLength(1);
    expect(removeRecentSearch(s, "Q5").preferences.recentSearches).not.toContain("Q5"); expect(clearRecentSearches(s).preferences.recentSearches).toEqual([]); expect(addRecentSearch(s, "  ")).toBe(s);
  });
});

import { safeExternalHref, safeImageSrc } from "./safeUrl.js";
describe("safe URLs", () => {
  it("allows only https links to allow-listed hosts", () => {
    expect(safeExternalHref("https://www.themoviedb.org/movie/1")).toBe("https://www.themoviedb.org/movie/1"); expect(safeExternalHref("https://youtu.be/abc")).toBeTruthy();
    for (const bad of ["javascript:alert(1)", "data:text/html,x", "http://www.themoviedb.org/x", "https://evil-youtube.com/x", "https://youtube.com.evil.com/x", "https://user:pw@www.youtube.com/x", "https://www.youtube.com:8443/x", "//youtube.com", "not a url", "", null, 5])
      expect(safeExternalHref(bad as never), String(bad)).toBeUndefined();
  });
  it("allows only known https image hosts", () => {
    expect(safeImageSrc("https://image.tmdb.org/t/p/w342/a.jpg")).toBeTruthy(); expect(safeImageSrc("https://evil.example/a.jpg")).toBeUndefined(); expect(safeImageSrc("http://image.tmdb.org/a.jpg")).toBeUndefined(); expect(safeImageSrc("javascript:1")).toBeUndefined();
  });
});

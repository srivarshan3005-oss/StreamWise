import { describe, it, expect } from "vitest";
import { estimateData, normalizeQuery, queryVariants, buildFallbackSearchResponse } from "./index.js";
describe("query normalization", () => {
  it("trims and collapses whitespace without damaging Tamil", () => expect(normalizeQuery("  தமிழ்   பாடல்கள்  ")).toBe("தமிழ் பாடல்கள்"));
  it("normalizes Unicode composition", () => expect(normalizeQuery("Vikram")).toBe("Vikram"));
  it("preserves unknown queries", () => expect(queryVariants("  new title ")).toEqual(["new title"]));
});
describe("data estimator", () => {
  it("estimates 10 min at 1000 kbps as 75 MB before reserve", () => expect(estimateData(10,1000,0).estimatedMB).toBe(75));
  it("applies reserve", () => expect(estimateData(10,1000,20).estimatedMB).toBe(90));
  it("rejects invalid values", () => { expect(() => estimateData(0,1000)).toThrow(); expect(() => estimateData(10,-1)).toThrow(); expect(() => estimateData(10,1000,101)).toThrow(); });
});


describe("free search fallback", () => {
  it("creates clearly-labelled public links when a backend is unavailable", () => {
    const result = buildFallbackSearchResponse("  GOAT Tamil movie  ");
    expect(result.query).toBe("GOAT Tamil movie");
    expect(result.results.some(item => item.url.startsWith("https://www.youtube.com/results?"))).toBe(true);
    expect(result.results.some(item => item.url.startsWith("https://www.themoviedb.org/search/movie?"))).toBe(true);
    expect(result.warnings.some(warning => warning.includes("not verified live results"))).toBe(true);
  });
  it("encodes queries and only includes relevant source shortcuts", () => {
    const result = buildFallbackSearchResponse("தமிழ் & movie", "trailer", "ta");
    expect(result.results).toHaveLength(1);
    expect(result.results[0].url).toContain(encodeURIComponent("தமிழ் & movie official trailer"));
    expect(result.warnings.some(warning => warning.includes("Language filtering cannot be verified"))).toBe(true);
  });
  it("rejects blank queries", () => expect(() => buildFallbackSearchResponse("  ")).toThrow());
});

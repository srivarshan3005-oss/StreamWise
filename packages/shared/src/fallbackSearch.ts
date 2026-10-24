import type { ContentType, LanguageFilter, SearchResponse, SearchResult } from "./types.js";
import { normalizeQuery } from "./tamilSearch.js";

/**
 * Build clearly-labelled public search shortcuts when the StreamWise API is
 * unavailable or provider keys are not configured. These are not live results.
 */
export function buildFallbackSearchResponse(
  rawQuery: string,
  type: ContentType = "all",
  language: LanguageFilter = "all",
): SearchResponse {
  const query = normalizeQuery(rawQuery);
  if (!query) throw new Error("A search query is required.");

  const results: SearchResult[] = [];
  const warnings = [
    "Fallback mode: these are links to public search pages, not verified live results.",
    "StreamWise does not host movies. Check the destination for official rights, regional availability, and any subscription or rental cost.",
  ];

  if (["all", "video", "song", "trailer"].includes(type)) {
    const searchText = type === "trailer" ? `${query} official trailer` : query;
    results.push({
      id: `fallback-youtube-${encodeURIComponent(query)}`,
      title: `Search YouTube for “${searchText}”`,
      description: "Opens YouTube search. Choose official channels where possible; this link does not verify that a result is official or licensed.",
      source: "YouTube search link",
      url: `https://www.youtube.com/results?search_query=${encodeURIComponent(searchText)}`,
      type: type === "song" ? "song" : type === "trailer" ? "trailer" : "video",
    });
  }

  if (["all", "movie"].includes(type)) {
    results.push({
      id: `fallback-tmdb-${encodeURIComponent(query)}`,
      title: `Search the public movie catalogue for “${query}”`,
      description: "Opens the public TMDB catalogue in your browser. StreamWise is not fetching or verifying metadata in fallback mode; check the catalogue's current terms and attribution requirements before integrating its API.",
      source: "TMDB catalogue link",
      url: `https://www.themoviedb.org/search/movie?query=${encodeURIComponent(query)}`,
      type: "movie",
    });
    results.push({
      id: `fallback-web-${encodeURIComponent(query)}`,
      title: `Search the web for official watch options for “${query}”`,
      description: "Searches the web for information. Results are not endorsements; verify the provider, country, and whether viewing is free, paid, or subscription-only.",
      source: "Web search link",
      url: `https://www.google.com/search?q=${encodeURIComponent(`${query} movie official watch options`)}`,
      type: "movie",
    });
  }

  if (language !== "all") {
    warnings.push("Language filtering cannot be verified for external search-page links. Add a language term to your query for more targeted results.");
  }

  return { query, results, page: 1, hasMore: false, sources: [], warnings };
}

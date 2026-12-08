export type ContentType = "all" | "video" | "movie" | "tv" | "anime" | "documentary" | "song" | "trailer";
/** "all" or an ISO 639-1 language code such as ta, en, hi, ja. */
export type LanguageFilter = string;
export interface SearchResult {
  id: string; title: string; description: string; thumbnail?: string;
  source: string; url: string; type: Exclude<ContentType, "all">;
  language?: string; channel?: string; durationSeconds?: number; publishedAt?: string;
  watchOptionsUrl?: string; trailerSearchUrl?: string; detailsPath?: string; rating?: number; genres?: string[];
}
export interface SearchResponse {
  query: string; results: SearchResult[]; page: number; hasMore: boolean;
  sources: string[]; warnings: string[]; totalPages?: number;
}
export interface DataEstimate {
  baseMB: number; estimatedMB: number; estimatedGB: number;
  durationSeconds: number; bitrateKbps: number; reservePercent: number;
}
export interface PublicConfig {
  youtubeConfigured: boolean; tmdbConfigured: boolean; demoMode: boolean;
  features: { search: boolean; movieMetadata: boolean; estimator: boolean; movieDetails: boolean; regionalWatchOptions: boolean; releases: boolean };
}

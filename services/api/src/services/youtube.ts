import type { SearchResult, ContentType } from "@streamwise/shared";
import { normalizeQuery } from "@streamwise/shared";
type Env = { YOUTUBE_API_KEY?: string };
type YTItem = { id?: { videoId?: string }; snippet?: { title?: string; description?: string; channelTitle?: string; publishedAt?: string; thumbnails?: { medium?: { url?: string }; default?: { url?: string } } } };
export async function searchYouTube(env: Env, query: string, page: number, type: ContentType): Promise<{results:SearchResult[];hasMore:boolean;nextPageToken?:string}> {
 if (!env.YOUTUBE_API_KEY) throw new Error("YOUTUBE_NOT_CONFIGURED");
 const params = new URLSearchParams({ key: env.YOUTUBE_API_KEY, q: normalizeQuery(query), part: "snippet", type: "video", maxResults: "10", safeSearch: "moderate" });
 if (type === "trailer") params.set("q", `${normalizeQuery(query)} official trailer`);
 // The API page token is opaque; client-facing numeric pages are bounded to first-page support for now.
 const response = await fetch(`https://www.googleapis.com/youtube/v3/search?${params}`);
 if (response.status === 403) throw new Error("YOUTUBE_QUOTA_OR_PERMISSION");
 if (!response.ok) throw new Error("YOUTUBE_UPSTREAM_ERROR");
 const data = await response.json() as {items?:YTItem[];nextPageToken?:string};
 const results = (data.items || []).flatMap((item,index) => {
  const id = item.id?.videoId; if (!id) return [];
  const snippet = item.snippet || {};
  return [{ id, title: snippet.title || "Untitled video", description: snippet.description || "", thumbnail: snippet.thumbnails?.medium?.url || snippet.thumbnails?.default?.url, source: "YouTube", url: `https://www.youtube.com/watch?v=${encodeURIComponent(id)}`, type: type === "trailer" ? "trailer" as const : "video" as const, channel: snippet.channelTitle, publishedAt: snippet.publishedAt }];
 });
 return { results, hasMore: Boolean(data.nextPageToken), nextPageToken: data.nextPageToken };
}

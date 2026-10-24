# API documentation

Base URL locally: `http://localhost:8787`. All endpoints are GET-only in this build and return JSON.

- `GET /api/health` — `{ "status": "ok", "version": "1.0.0" }`.
- `GET /api/config` — safe booleans describing whether provider keys are configured; no secret values.
- `GET /api/search?q=Tamil%20songs&type=all&language=all&page=1` — `type`: `all|video|movie|song|trailer`; `language`: `all|ta|en`; query length 1–200. Returns query, results, page, hasMore, sources, warnings. Pagination beyond page one is not implemented; page >1 returns an explanatory warning.
- `GET /api/movie/:id` — numeric TMDB movie ID; requires TMDB key.
- `GET /api/estimate?duration=10&bitrate=1000&reserve=10` — validates input and returns baseMB, estimatedMB, estimatedGB and inputs.

Errors use `{ "error": { "code": "...", "message": "..." } }`. Search can return HTTP 200 with public external search shortcuts when providers are unconfigured or upstream search is temporarily unavailable. A best-effort per-isolate rate limit is enabled; use a shared storage-backed limiter for strict production-wide enforcement. CORS origin is controlled by `ALLOWED_ORIGIN`.


## Smart Tools

The web Smart Tools page (`/smart-tools`) uses browser-local storage for the watchlist and group picker. Mood Match generates search queries and routes into the existing search page. Subscription Value Check runs entirely client-side. No new API routes, credentials, or paid AI service are needed.


### `GET /api/releases`
Query parameters: `window=now_playing|upcoming` (default `now_playing`), `region=IN` (two-letter ISO region, default India), and `page=1` (1–20). Requires the server-side `TMDB_API_KEY`. Returns movie metadata and official discovery links, not video files or guaranteed provider availability.


## Search without provider keys

`GET /api/search?q=goat%20Tamil%20movie&type=all&language=all` remains usable without secrets. The API returns direct links to the public TMDB catalogue search, YouTube search, and a general web search for official watch options. These are external search shortcuts, not scraped Google results, verified availability, or playable movie files. Configure `TMDB_API_KEY` to return in-app movie metadata/posters; configure `YOUTUBE_API_KEY` for live video result metadata. Store both keys only as server-side secrets.


## Offline client fallback

If the backend cannot be reached, web and Android search can create public search shortcuts locally. The app labels these as fallback links and warns that they are not verified live results. These links do not scrape search results, confirm legal availability, or host video files.

## Provider terms before launch

A free API key does not grant unlimited or universal permission. In particular, review the current TMDB FAQ and API terms before enabling its API in a public Google-style movie-search product. Some uses may require separate permission. See [TMDB FAQ](https://developer.themoviedb.org/docs/faq) and [TMDB API terms](https://www.themoviedb.org/api-terms-of-use).

## Movie detail and regional availability endpoint

`GET /api/movie/:id?region=IN` returns normalized movie details from TMDB when `TMDB_API_KEY` is configured. The response can include title/original title, release date, runtime, genres, rating and vote count, budget/revenue if reported, cast/director, regional theatrical and digital release dates, provider groups (subscription/free/rent/buy) and official YouTube video records when TMDB supplies them. `region` must be a two-letter country code; the web UI currently offers IN, US, GB, CA and AU.

Provider listings and release dates are source data, not a promise that a title is currently playable. The response links to the regional provider page so users can verify. StreamWise does not host movie files or return direct movie-file download URLs.

Box-office display uses only the reported revenue-to-budget ratio as a rough signal. It does not claim audited profit or a definitive hit/flop result: marketing, distribution shares, taxes, territory differences and other costs are not represented. Data usage is estimated from runtime and assumed bitrate, not the exact offline file size.

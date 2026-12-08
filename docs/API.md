# API (optional Cloudflare Worker)

Base URL: your deployment (local: `http://localhost:8787`). JSON only, GET only. Errors: `{ "error": { "code", "message" } }`.

| Route | Purpose |
|---|---|
| `GET /api/health` | Liveness |
| `GET /api/ready` | Which providers are configured (booleans only) |
| `GET /api/config` | Public configuration |
| `GET /api/search` | `q` (≤200), `type` = all\|movie\|tv\|anime\|documentary\|video\|trailer\|song, `language` = all or ISO code, `page` 1–100, `year`, `genre`, `minRating` 0–9, `sort` = relevance\|rating\|newest\|oldest\|title. Without `q` but with a filter and TMDB configured, it browses (TMDB *discover*). Returns `results`, `page`, `totalPages`, `hasMore`, `sources`, `warnings`. Filters on text-search pages are applied per page (a warning says so). |
| `GET /api/title/{movie\|tv}/:id` | Details (+ seasons for series), regional providers (`region`), videos, cast, related titles |
| `GET /api/movie/:id` | Legacy movie details |
| `GET /api/calendar` | `month=YYYY-MM`, `region`, `kind`, `language`. Up to 3 pages per kind; `truncated` reports more data exists |
| `GET /api/releases` | Now playing / upcoming movies |
| `GET /api/estimate` | Data-usage estimate (`duration`, `bitrate`, `reserve`) |

Without a TMDB key: search returns labelled public links, details return 503 `TMDB_NOT_CONFIGURED`, calendar returns `configured:false`.

## Configuration (Worker vars / `.dev.vars`)
`TMDB_API_KEY` (v3 key or v4 read token — tokens are sent as a Bearer header, keys as `api_key`), `YOUTUBE_API_KEY` (optional), `ALLOWED_ORIGIN` — comma-separated exact origins (e.g. `https://srivarshan3005-oss.github.io,http://localhost:5173`; `*` is ignored).

## Limits
General: 90 requests/min per client IP; provider routes (`search`, `title`, `movie`, `calendar`, `releases`): 40/min. In-memory per isolate — see [SECURITY.md](SECURITY.md).

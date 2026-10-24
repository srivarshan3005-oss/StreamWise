# StreamWise

**Tamil-friendly entertainment discovery with official source links and data-use estimates.**

StreamWise is a free-first monorepo with a React/TypeScript website, a native React Native + Expo Android app, a Cloudflare Workers REST API, and shared TypeScript utilities. It does not host videos, bypass subscriptions, or claim that metadata guarantees playback availability.

## Features

- **Smart Tools** (`/smart-tools`): mood-based discovery prompts, a private watchlist with search and filters, watch progress insights, random “pick for me”, JSON backup/restore, a group watch picker, and a subscription budget calculator. These features work without paid APIs and store their lists in the current browser/device.
- Tamil Unicode and English search with safe normalization and a small explicit transliteration variant map.
- Official YouTube Data API v3 search, when configured server-side.
- Optional TMDB movie metadata integration.
- Responsive web experience, light/dark theme, persistent data-saver preference, and lazy-loaded thumbnails.
- Watchlist productivity: title/note search, All/To watch/Watched filters, completion stats, random unwatched pick, and local JSON backup/restore with validation and duplicate handling.
- Native Expo Router Android screens: home, search, estimator, settings and privacy/about.
- Data-use estimator with reserve slider/presets and input validation.
- Clear configuration warnings, API validation, safe config endpoint, CORS setting and best-effort request limiting.
- No user accounts and no embedded autoplay.

## Architecture
- `apps/web`: React, TypeScript, Vite, React Router.
- `apps/mobile`: React Native, Expo SDK 53, Expo Router.
- `services/api`: Hono on Cloudflare Workers, Zod validation, YouTube and TMDB services.
- `packages/shared`: shared types, Tamil-safe query normalization and estimator.
- `docs`: installation, API, Android, deployment and troubleshooting guides.

## Prerequisites
- Node.js 20 LTS or newer, npm, Git.
- For Android emulator: Android Studio + an Android Virtual Device.
- Live in-app YouTube video results use an optional YouTube Data API v3 key. Live movie metadata uses an optional TMDB API key. Without either key, search still returns direct public catalogue, YouTube search, and web-search links; these links are not verified search results and do not embed or host videos.
- Expo/EAS account for EAS cloud APK builds.

## Install (Windows PowerShell)
Run from the repository root:
```powershell
npm install
Copy-Item .env.example .env.local
npm run build
npm test
```
The root `.env.local` is only a reference; the Worker reads local secrets from `services/api/.dev.vars`. Copy it from `services/api/.dev.vars.example` and edit it:
```powershell
Copy-Item services/api/.dev.vars.example services/api/.dev.vars
```
Do not commit real keys. `.dev.vars` is ignored by Git.

## Run the website
Repository root, terminal 1:
```powershell
npm run dev:web
```
Visit http://localhost:5173.

## Run the backend
Repository root, terminal 2:
```powershell
npm run dev:api
```
API base URL is http://localhost:8787. Optional server-side keys add live YouTube/TMDB metadata. With no keys, the API returns public search links for the query (including a TMDB catalogue search, YouTube search, and a general web search for official watch options) plus clear warnings. This is a free fallback, not a full web crawler or live metadata feed; the data estimator remains usable. Set `VITE_API_BASE_URL` only for the public API origin, never for secrets.

## Run Android
Repository root:
```powershell
npm run dev:mobile
```
Scan the Expo QR code with Expo Go, or use an Android emulator. Emulator host API address is `http://10.0.2.2:8787`. For a physical phone, set `apps/mobile/app.json` `extra.apiBaseUrl` to your computer's LAN IP, and permit the port through Windows Firewall. Details: [docs/ANDROID.md](docs/ANDROID.md).

## Tests and builds
```powershell
npm run typecheck
npm test
npm run build
```
`npm test` runs shared estimator/query tests and API route tests. `npm run build` builds shared utilities, type-checks the API, and builds the website. `npm run typecheck` checks shared, API and web packages. Mobile type-check is available with:
```powershell
npm run typecheck --workspace @streamwise/mobile
```
A successful command is only confirmed after actually running it in your environment; this ZIP's build/test status is reported separately by the project delivery context.

## Android APK
From `apps/mobile`:
```powershell
npx eas-cli login
npx eas-cli build --platform android --profile preview
```
EAS cloud build needs an Expo account and may be subject to current service quotas/pricing. Set a reachable HTTPS API URL before sharing an APK.

## Deployment
See [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md). Build website output is `apps/web/dist`. Cloudflare Worker deployment uses `npx wrangler deploy` from `services/api`, after setting secrets and allowed origin.

## API
See [docs/API.md](docs/API.md). Endpoints: `/api/health`, `/api/config`, `/api/search`, `/api/movie/:id`, `/api/estimate`.

## Privacy and security
No account or unnecessary profile data is collected by the app. Search query text is sent to the configured API/provider. Secrets belong in Worker secrets or ignored local `.dev.vars`, never in web/mobile source. Rate limiting in this initial build is per-isolate best effort; production global enforcement needs shared storage. Review logs, CORS origin, API provider policies and current security practices before public launch.

## Licensing and attribution
Project code is MIT licensed (see [LICENSE](LICENSE)). Third-party API terms still apply. If TMDB is used, comply with its current attribution/logo requirements and terms; the metadata integration does not itself establish playback rights. YouTube Data API usage is subject to Google/YouTube policies, quotas and branding rules. Use official links and confirm availability at the provider.

## Strict $0 mode and movie discovery without hosting

You can run StreamWise locally with no API keys. In that mode, live catalogue results may be unavailable, but New Releases provides links to the public TMDB movie catalogue and YouTube trailer searches. Playback stays on the destination site; StreamWise does not upload, store, proxy, or redistribute movie files. A link or search result does not guarantee a movie is free or licensed in every region.

To minimize cost and risk, keep API keys unset until needed, avoid paid cloud build/deployment features, use only official links, and check third-party terms before enabling any integration. Free tiers have limits and can change; zero cost or zero consequences cannot be guaranteed. See [Strict $0 mode and rights checklist](docs/FREE_SERVICES.md#strict-0--no-api-key-mode).

## Free-first setup and limitations
A $0 local development path is available: Node.js, npm, Git, VS Code, the app itself, local preferences, and the data estimator do not require a paid subscription. Live provider search requires optional API registration and keys. Cloud hosting, YouTube quota, TMDB access, and EAS builds have provider-specific quotas, terms, eligibility limits, and possible future costs; do not assume unlimited free use. Without provider keys, search shows public catalogue and web-search shortcuts with setup warnings; live metadata and posters require an enabled source. The app does not scrape Google results or claim these shortcuts are verified results.

Read [docs/FREE_SERVICES.md](docs/FREE_SERVICES.md) for a practical no-cost service inventory, official links, setup choices, and cost caveats. This guide describes currently offered no-cost tiers rather than guaranteeing permanent free service.

## Documentation
- [Installation](docs/INSTALLATION.md)
- [API](docs/API.md)
- [Android](docs/ANDROID.md)
- [Deployment](docs/DEPLOYMENT.md)
- [Free services and $0-first setup](docs/FREE_SERVICES.md)
- [Ultimate free-first checklist](docs/ULTIMATE_FREE_FIRST_CHECKLIST.md)
- [Troubleshooting](docs/TROUBLESHOOTING.md)
- [ZIP build instructions](ZIP_BUILD_INSTRUCTIONS.md)


### New Releases & Coming Soon
Open **New releases** in the website navigation or the Android app home screen to browse currently playing and upcoming films by region. Each title links to TMDB's legal watch-options page and a YouTube trailer search. StreamWise does not host, upload, or play movie files. Set the existing `TMDB_API_KEY` server-side secret to enable the release catalogue. Availability is region-dependent and must be confirmed on the destination service.

## Extra free-first safeguards

- Search now falls back to clearly labelled public search links if the StreamWise API is unreachable; these are not live or verified results.
- Web Settings includes a confirmation-protected control to clear this browser's local watchlist, group picks, theme, and data-saver preferences. Exported backups are not deleted.
- Read [Ultimate free-first checklist](docs/ULTIMATE_FREE_FIRST_CHECKLIST.md) before deploying. In particular, check the current TMDB API terms carefully: a Google-style movie-search product may require permission beyond a basic free developer key.


## Movie details and legal offline viewing

The web app includes a source-backed movie detail page with regional watch-provider links, theatrical/digital release dates when reported, cast/runtime/rating, cautious box-office context, and SD/HD/4K data-usage estimates. Read [`docs/MOVIE_DETAILS_AND_WATCHING.md`](docs/MOVIE_DETAILS_AND_WATCHING.md) for setup, attribution, limitations and testing. Offline downloads remain inside official streaming apps when permitted; StreamWise does not host movie files or provide unauthorized theatre-print links.

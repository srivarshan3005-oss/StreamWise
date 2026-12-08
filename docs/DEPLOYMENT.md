# Deployment (GitHub Pages only)

Target: `https://srivarshan3005-oss.github.io/StreamWise/` (**not verified live — no deployment was performed from the build environment**).

## One-time setup
1. Repository → Settings → Pages → *Build and deployment* → Source: **GitHub Actions**.
2. Push to `main`. `.github/workflows/deploy-pages.yml` installs, type-checks, runs the tests, builds `apps/web` with `VITE_BASE=/<repo-name>/`, and deploys `apps/web/dist`.
3. Open the Pages URL once online; after that the app starts offline.

## Details
- Routing uses `HashRouter`, so refreshes and deep links work on static hosting (`…/StreamWise/#/watchlist`). No `404.html` trick is needed.
- Assets, manifest (`start_url`/`scope` are `./`), icons and the service worker are all relative to the base path.
- The default site has **no API**: search shows labelled public links + your watchlist; details/calendar explain live data needs the API; the whole personal library works.
- **Optional live data**: deploy `services/api` to Cloudflare Workers yourself (`wrangler deploy`, add `TMDB_API_KEY` with `wrangler secret put`, set `ALLOWED_ORIGIN=https://<user>.github.io`), then set the repository *variable* `STREAMWISE_API_URL` to the Worker origin. The CSP then allows exactly that origin. Never store keys in the repo or in Pages variables.
- Pages cannot set security headers; see [SECURITY.md](SECURITY.md) for what the meta-CSP can and cannot do.
- Verify after deploying: open the URL, install the PWA, go offline, reload; check Settings → Storage says IndexedDB.

Do not deploy to any other host. Cloudflare Workers is used only for the optional API.

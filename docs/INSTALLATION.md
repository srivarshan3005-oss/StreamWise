# Installation

## Requirements
- Windows 11 (macOS/Linux also work with the equivalent npm commands), **Node.js 20+** (LTS recommended), npm (bundled). Git is optional.
- Nothing else is required. No API keys, accounts or paid services.

## Windows 11 (PowerShell 5.1 or 7)
```powershell
.\check-environment.ps1   # optional: reports missing tools and busy ports (5173, 8787, 8081)
.\setup.ps1               # npm ci + creates services\api\.dev.vars from the example if missing
.\run.ps1                 # http://localhost:5173/StreamWise/
.\run.ps1 -Api            # + local API on http://localhost:8787 (web is pointed at it automatically)
.\run.ps1 -Mobile         # Expo dev server (Android app)
.\stop.ps1                # stops everything run.ps1 started
.\test.ps1 [-E2e]         # type-check, unit/component tests, optionally real-browser tests
.\build.ps1 [-Mobile]     # production build, optionally Android bundle check
```
If scripts are blocked: `Set-ExecutionPolicy -Scope Process Bypass` in that window, then run them again.

## Manual commands (any OS)
```bash
npm ci
npm run dev:web        # http://localhost:5173/StreamWise/
npm run dev:api        # optional, http://localhost:8787
npm run dev:mobile     # Expo
npm run typecheck && npm test && npm run build
npm run e2e            # builds, then runs Playwright (first run: npx playwright install chromium)
```

## Optional live data (TMDB)
1. Create a free TMDB account and API key (check TMDB's current terms and attribution rules).
2. Put it in `services/api/.dev.vars` as `TMDB_API_KEY=...` (a v3 key or a v4 read-access token). Never commit this file; it is git-ignored.
3. `.\run.ps1 -Api`. Keys stay on the API; they are never sent to the browser or the app.

## Android app
`npm run dev:mobile`, then open the project in Expo Go. For a build with an API, set `STREAMWISE_API_URL` before starting (emulator → host machine is `http://10.0.2.2:8787`). See [ANDROID.md](ANDROID.md).

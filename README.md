# StreamWise

A free, local-first entertainment companion: discover movies, series, anime and documentaries, keep your own watchlist and collections, track episodes, and see where titles are officially available. Tamil and English throughout. No account, no tracking, no AI.

- **Web app / PWA** (`apps/web`) — React + TypeScript + Vite, installable, works offline after the first visit. Intended public host: GitHub Pages.
- **Android app** (`apps/mobile`) — Expo / React Native, same library model and translations.
- **Optional API** (`services/api`) — Hono on Cloudflare Workers; the only place a TMDB/YouTube key may live.
- **Shared logic** (`packages/shared`) — library model, migration, backup, Tamil search, recommendations, i18n.

Your data lives on your device (IndexedDB on the web, AsyncStorage on Android). **There is no automatic sync between devices**; move your library with *Export backup* / *Import* in Settings.

## Quick start on Windows 11 (PowerShell)

```powershell
git clone https://github.com/srivarshan3005-oss/StreamWise.git   # or extract the ZIP
cd StreamWise
.\setup.ps1          # checks Node 20+, installs dependencies
.\run.ps1            # web app -> http://localhost:5173/StreamWise/
.\run.ps1 -Api       # also start the optional local API (add TMDB_API_KEY to services\api\.dev.vars)
.\run.ps1 -Mobile    # Expo dev server for the Android app
.\stop.ps1
.\test.ps1           # type-check + unit/component tests   (add -E2e for real-browser tests)
.\build.ps1          # production web build (add -Mobile to verify the Android bundle compiles)
```

The app is fully usable with no keys at all. See [docs/INSTALLATION.md](docs/INSTALLATION.md).

## What it does

Search (filters, sorting, pagination, search history), movie / series / anime / documentary details, legitimate provider links, release calendar, watchlist with status / rating / notes / progress, season-and-episode tracking, collections with ordering, recently viewed, *Pick for me*, a local group picker, transparent rule-based suggestions (not AI), library statistics, subscription budget calculator, data-usage estimator, backup & restore. Details and honest status per feature: [docs/IMPLEMENTED_FEATURES.md](docs/IMPLEMENTED_FEATURES.md).

## Honest limits

- Live catalogue data (search results, details, calendar) needs the **optional API with your own free TMDB key**. Without it, search shows clearly labelled public search links plus matches from your own watchlist.
- GitHub Pages is static: no database, no accounts, no sync.
- The Android app is verified by type-checking, a successful Metro/Hermes bundle, and real-browser tests of the same screens via react-native-web. **No emulator, device or APK build was run.** See [docs/ANDROID.md](docs/ANDROID.md).
- The Windows scripts were syntax-checked with PowerShell 7 on Linux; they have **not been executed on Windows 11**.
- StreamWise does not host, download, proxy or stream any video and never claims a title is free or available without provider data.

## Documentation

[Installation](docs/INSTALLATION.md) · [Features](docs/FEATURES.md) · [Implemented features & status](docs/IMPLEMENTED_FEATURES.md) · [Architecture](docs/ARCHITECTURE.md) · [API](docs/API.md) · [Database / storage](docs/DATABASE.md) · [Security](docs/SECURITY.md) · [Testing](docs/TESTING.md) · [Deployment](docs/DEPLOYMENT.md) · [Android](docs/ANDROID.md) · [Free services](docs/FREE_SERVICES.md) · [Troubleshooting](docs/TROUBLESHOOTING.md) · [Changelog](docs/CHANGELOG.md) · [Building the release ZIP](ZIP_BUILD_INSTRUCTIONS.md)

TMDB attribution: this product uses the TMDB API but is not endorsed or certified by TMDB.

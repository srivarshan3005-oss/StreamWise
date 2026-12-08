# Implemented features and verification status

Legend — **Tested**: covered by automated tests that were actually run (see [TESTING.md](TESTING.md)). **Partial**: works but with a stated gap. **Needs config**: requires the optional API/TMDB key. **Not verified**: implemented but not exercised in its real environment.

| Area | Status | Notes |
|---|---|---|
| Library model v2, migration from `sw-library-v2` and the old Smart Tools list | Tested | Unit tests + real-browser migration test |
| IndexedDB storage, localStorage/AsyncStorage fallbacks, quota/corruption handling | Tested | fake-indexeddb in unit tests; real Chromium IndexedDB in E2E |
| Backup export / import preview / merge / replace | Tested | Web (file) and Android build (copy/paste text); round-trip E2E |
| Watchlist, status, rating, notes, movie progress | Tested | Web and Android screens (browser-rendered) |
| Season/episode tracking | Tested | Layout can come from TMDB or be entered manually |
| Collections (create/rename/delete/reorder) | Tested | |
| Recently viewed UI + clear | Tested | |
| Pick for me, group picker | Tested | Local only; not an online multiplayer feature |
| Rule-based suggestions with reasons | Tested | Deterministic rules; no AI |
| Library statistics, budget calculator, data estimator | Tested | Estimates are assumptions, not measurements |
| Search: filters, sort, pagination, history, fallback | Tested (mocked API) | Live behaviour **Needs config** and is **Not verified against real TMDB** |
| Movie / series / anime / documentary details | Tested (mocked API) | Needs config; anime/doc labels are heuristics from provider data |
| Watch providers & trailers | Tested (mocked API) | Provider data may be incomplete; links are allow-listed |
| Release calendar | Tested (mocked API) | Saved titles shown even without the API |
| Tamil / English | Tested | Dictionary completeness and placeholder parity tested; E2E scan finds no untranslated UI text. **Not reviewed by a native Tamil speaker** |
| PWA: manifest, icons, service worker, offline start, update flow | Tested (Chromium) | **Not verified**: Safari/iOS install, real-device install prompts |
| Content-Security-Policy | Tested (Chromium) | Delivered via `<meta>` (GitHub Pages cannot send headers) |
| API hardening (CORS allow-list, headers, rate limit, error handling) | Tested | Rate limiting is per Worker isolate, **not global** |
| Accessibility (axe WCAG 2 A/AA), keyboard, reduced motion, 320 px–tablet layouts | Tested | Web (dark/light × EN/TA) and Android screens via react-native-web. Not a substitute for screen-reader testing on devices |
| Android app | Partial | Type-checked, Hermes bundle compiled, screens tested in a browser. **Not verified**: emulator/device, APK |
| iOS | Not verified | Use the web app/PWA in Safari; no native iOS build was made |
| Windows PowerShell scripts | Not verified on Windows | Syntax-checked with PowerShell 7 on Linux only |
| GitHub Pages deployment | Not verified | Workflow reviewed and built locally; no deployment was performed or checked |
| Cross-device sync | Not implemented | By design; use backup/restore |

## Intentionally removed or changed from earlier versions
- Smart Tools "Save idea" (mood suggestions are search ideas, not titles).
- Google Fonts import (replaced by self-hosted fonts: no third-party requests).
- Hard-coded Tamil-music product copy on the home page (replaced with accurate multi-category copy).

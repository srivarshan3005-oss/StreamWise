# Architecture

```
apps/web        React 19 + Vite PWA (HashRouter, lazy-loaded pages, service worker generated at build)
apps/mobile     Expo SDK 53 / React Native, expo-router tabs
services/api    Hono on Cloudflare Workers (optional), Zod validation, TMDB + YouTube adapters
packages/shared Pure TypeScript used by all three: library, migrate, backup, storage, catalog, recommend, pick, i18n, tamilSearch, safeUrl
e2e/            Playwright tests + tiny static servers (served like GitHub Pages)
```

**Local-first.** All user data is in `LibraryState` (schema v2) persisted by a `LibraryStore`: `IndexedDbStore` (web), `LocalStorageStore` (web fallback), `AsyncKeyValueStore` (Android; localStorage shim for the browser test build). All mutations are pure functions in `packages/shared/src/library.ts`; the UI holds the state and a debounced saver writes changes (only changed records for IndexedDB). `bootLibrary` loads, migrates legacy data, verifies the write by reading it back, and refuses to overwrite data it could not read.

**Optional API.** Web/mobile talk to the Worker only if built with `VITE_API_BASE_URL` / `STREAMWISE_API_URL`. Without it, search degrades to labelled public links + local matches, details/calendar explain that live data needs the API, and everything in the library still works.

**Providers.** TMDB (search/discover/details/calendar/providers/related) and YouTube (optional) are accessed only from the Worker. Responses are mapped to StreamWise types; missing fields stay missing (no invented values). `classifyKind` labels anime (Animation + Japanese) and documentaries (Documentary genre) from provider data.

**PWA.** `vite.config.ts` emits `sw.js` with the built file list and a content hash. The worker precaches the shell, serves it cache-first, never touches cross-origin or `/api/` requests, and waits for the user to accept updates (`SKIP_WAITING`).

**Recommendations.** `recommend()` adds up visible rule scores (continue-watching, preferred genre/language/type, mood, similarity to highly rated titles, started collections) and returns the reasons shown to the user. No machine learning.

**i18n.** `packages/shared/src/i18n.ts`: English is the source; Tamil must define every key (type + test enforced), with `singular|plural` forms.

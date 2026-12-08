# Changelog

## This release — complete personal library, discovery, PWA, mobile
**Added** — IndexedDB library (schema v2) with safe migration and validated backup/restore; statuses, ratings, notes, movie progress, season/episode tracking; collections with reordering; recently viewed UI; Pick for me, group picker, rule-based suggestions with reasons, library statistics; multi-category search (movie/series/anime/documentary) with filters, sorting, pagination, history; series details, related titles, release calendar; installable offline-first PWA with update prompt; full Tamil/English interface; CSP, API hardening, safe-link allow-list; rebuilt Expo app with watchlist, collections, calendar, progress, recent, tools, settings, backup; Playwright E2E, axe accessibility tests, component tests; rewritten Windows scripts; CI with E2E and Android-bundle check.
**Changed** — home and About copy now describe the real product; fonts self-hosted; wrangler 4.171 / workers-types 5; CORS now an exact allow-list; Smart Tools now uses the shared library instead of its own storage.
**Fixed** — mobile app could not be bundled (Metro `.js` suffixes, missing `query-string`); skip link navigated the router to a 404; phone layouts overflowed (hero glow, navigation specificity, bottom bar); service-worker update did not reload when the first install happened in the same page; low-contrast accent buttons.
**Removed** — Smart Tools "Save idea", Google Fonts import, outdated docs.
**Known gaps** — see [IMPLEMENTED_FEATURES.md](IMPLEMENTED_FEATURES.md) (no live-API, device, Windows or deployment verification; Expo toolchain audit findings).

## 1.0.0 — initial checkpoint (web, API, mobile skeleton)

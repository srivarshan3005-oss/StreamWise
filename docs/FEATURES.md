# Features

Everything here is implemented in the web app unless noted; the Android app has the same library, search, details, calendar and tools (see [IMPLEMENTED_FEATURES.md](IMPLEMENTED_FEATURES.md) for what is tested and what is not).

**Discover** — Search movies, series, anime, documentaries (and YouTube videos/trailers when a YouTube key is configured); Tamil and English, including Tamil Unicode normalisation and transliteration helpers; filters for type, language, genre, year and minimum rating; sorting; real pagination; recent searches; suggestions from your own library; honest empty, loading, error and offline states.

**Details** — Movie and series pages with overview, genres, runtime/episodes, rating and source, cast, seasons, trailers, regional watch providers (clearly separated from search shortcuts), related titles, and attribution. Anime/documentary classification is derived from provider genre and language data and labelled as such.

**Calendar & releases** — Month grid with TMDB release data for your region plus your own saved titles; "now playing / coming soon" list.

**Your library** — Watchlist (status, 1–10 rating, notes, progress), movie progress %, season/episode tracking, collections (create, rename, delete, reorder), recently viewed with privacy controls, statistics.

**Choose what to watch** — *Pick for me* (skips watched titles unless you include them), local group picker with fair tie-breaks, rule-based suggestions that show their reasons, mood presets, subscription budget calculator, data-usage estimator.

**Data you control** — IndexedDB storage with safe migration from earlier versions, versioned JSON backup, import preview (merge or replace), full local delete.

**Platform** — Installable PWA with offline start, update prompt, light/dark/system themes, data-saver mode, reduced-motion support, keyboard navigation, Tamil/English interface, phone/tablet/desktop layouts.

**Not included by design** — AI features, accounts, ads/tracking, video hosting or streaming, piracy links, paid dependencies.

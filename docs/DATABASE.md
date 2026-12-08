# Data storage

There is no server database. `LibraryState` (version 2): `items` (id → title record), `collections`, `recent` (snapshots), `preferences`.

**Title record** — id, title, kind (`movie|tv|anime|documentary|video|other`), poster (https only), releaseDate, detailsPath (internal only), genres, language, runtimeMinutes, status (`planned|watching|watched|paused|dropped`), rating (1–10), note (≤500), progress `{ percent?, seasons?: number[], episodes?: ["s1e3"…], totalEpisodes? }`, timestamps. IDs for provider titles are `tmdb-movie-<id>` / `tmdb-tv-<id>`.

**Web (IndexedDB `streamwise` v1)**: stores `items`, `collections` (with `order`), `meta` (`schema`, `recent`, `preferences`). Saves write only changed items. Fallback: `localStorage["sw-library-v3"]`. **Android**: AsyncStorage key `streamwise-library-v3` (whole library as JSON).

**Migration.** Reads `sw-library-v2` (v1 schema), `sw-smart-library-v1` (old Smart Tools list), `sw-dark`, `sw-low-data`, and the old Android `lowData` flag. Invalid records are skipped with warnings; nothing is deleted before the new store is written *and read back*; the old library is then archived under `sw-legacy-archive-v1`. If storage cannot be read, saving is paused rather than overwriting.

**Backup file** — `{ "app": "streamwise", "format": 2, "exportedAt", "data": <LibraryState> }`. Imports are size-limited (8 MB), schema-validated and sanitised; duplicates are matched by id or title+type+year; merge never removes data; replace needs confirmation. Newer-version files are refused.

**Limits** 5000 titles, 200 collections, 20 recent items, 10 recent searches.

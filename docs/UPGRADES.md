# StreamWise Smart Tools upgrades

## Added in this update

- **Watchlist insights:** total saved, remaining to watch, watched count, and completion percentage.
- **Search and filters:** search both title and note, then filter to all titles, unwatched titles, or watched titles.
- **Pick for me:** randomly selects from unwatched titles, helping decide what to watch next.
- **JSON backup:** exports the local watchlist and group-pick options to a JSON file on the user's device.
- **Restore backup:** imports a StreamWise-style JSON backup, validates the input shape, limits the upload size, caps imported records, ignores malformed entries, and avoids adding duplicate titles.
- **Responsive controls:** compact actions and summary cards for smaller screens.

## Privacy and limitations

- Watchlist and group-pick data remain in the current browser's local storage unless the user exports a backup.
- Importing a backup merges new titles into the existing list; it does not delete current entries.
- This does not synchronize the website with the Android app or another browser/device.
- A JSON backup may contain personal notes. Store it somewhere private and only import files you trust.
- No paid API, account, AI provider, or cloud database is required for these features.

## Manual smoke-test checklist

1. Add two titles, including a note on one title.
2. Search by title and by note; clear the search.
3. Filter to “To watch”, mark a title watched, then filter to “Watched”.
4. Confirm summary counts and completion percentage change correctly.
5. Use “Pick for me” and verify the chosen title is unwatched.
6. Export a backup, clear the watchlist, and restore the downloaded backup.
7. Import the same backup again and verify existing titles are not duplicated.
8. Try an invalid JSON file and verify an error message appears without replacing existing data.
9. Check the page at mobile and desktop widths.


## New release discovery (added)
- Web route: `/releases`, with Now Playing / Coming Soon, regional selection, posters, ratings, pagination, official watch-options links, and YouTube trailer search links.
- Mobile screen: `apps/mobile/app/releases.tsx`, available from the home screen.
- API: `GET /api/releases?window=now_playing&region=IN&page=1` or `window=upcoming`.
- Uses the existing server-side `TMDB_API_KEY`; the key is never returned to clients.
- This is a discovery guide, not a movie player or hosting service. It does not upload, copy, or stream movie files. Legal watch options are provided through TMDB's watch page; confirm availability and licensing on the destination service.
- TMDB metadata attribution and region-dependent availability notice are shown in the interface.

## Google-style search fallback (no API keys)

The search page now includes example queries such as `GOAT Tamil movie`, and the backend returns public search shortcuts when live providers are not configured. These shortcuts point to TMDB's public movie search, YouTube search, and a general web search for official watch options. They are not scraped Google results or verified availability results. If a TMDB key is configured, individual movie cards also include TMDB watch-options and trailer-search links. The app does not host or upload video files.

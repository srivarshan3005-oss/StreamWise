# Implemented in the current StreamWise upgrade

- Web movie detail route: `/movie/:id`.
- Search cards show source rating/year when available and open full details for live TMDB results.
- API movie details aggregate the TMDB core record, regional watch providers, regional theatrical/digital release dates, credits and video records.
- Region selection in the web movie page: IN, US, GB, CA, AU.
- Watch-provider categories are grouped by subscription, free/ad-supported, rent and buy; missing results remain clearly missing.
- Theatrical release date panel, cinema-ticket search shortcut, digital release information, and official-video links when supplied by the source.
- Box-office budget/gross context, gross-to-budget ratio and a cautiously worded hit/flop signal. Profit is not claimed as fact.
- SD / 720p / 1080p / 4K stream-data estimates for a known runtime, including a reserve setting and a clear warning that estimated streaming usage is not exact offline file size.
- Equivalent basic details, source links, release/box-office context and data estimates in a mobile movie detail route.
- API documentation and setup/accuracy limitations in `docs/MOVIE_DETAILS_AND_WATCHING.md` and `docs/API.md`.

## Known limits

- Live details require a server-side `TMDB_API_KEY`; public search shortcuts remain available without it, but they are not live verified results.
- Provider lists, dates, ratings, budget and revenue can be incomplete, stale or wrong at the source. The UI shows missing values rather than inventing them and displays retrieval time.
- Ticket links are search shortcuts, not live showtime guarantees.
- StreamWise does not host or provide unauthorized theatre-print downloads. Authorized offline downloads remain within the official provider app when that service supports the title.
- Full automated typecheck/test/build could not be run in the editing environment because npm package downloads failed with a registry DNS/network error. All 36 TypeScript/TSX source files were syntax-parsed successfully; run the full checks locally after `npm install`.

# Movie details, release status and legal offline viewing

## Features in this build

- Search results from configured providers include a **Full details** link to `/movie/:id`.
- Movie details show title/original title, synopsis, poster/backdrop, release date, runtime, genres, language, source rating/vote count, cast and director when supplied.
- Region selector: India, United States, United Kingdom, Canada and Australia.
- Regional watch-provider categories: subscription, free/ad-supported, rent and buy when TMDB reports them. A link to the source/provider listing is always available; no provider result is not treated as proof of availability.
- Theatrical release dates, digital/home release dates, a cinema-ticket search shortcut, and official YouTube video records when available.
- Reported production budget and worldwide gross with an explicit gross-to-budget ratio. A cautious heuristic signal is shown, never an asserted or audited profit result.
- SD, 720p, 1080p and 4K estimated data usage based on runtime and assumed bitrate, with a configurable reserve. This is not the actual download size.
- Clear source attribution and warnings for missing data.

## Configure metadata

1. Obtain a TMDB API key using TMDB's current official developer instructions.
2. Put `TMDB_API_KEY` in the API server's secret configuration (`services/api/.dev.vars` for local Wrangler development). Do not put it in frontend `.env` files or commit the secret.
3. Restart the API and check `/api/config`; `tmdbConfigured` should be `true`.
4. Search for a movie and open **Full details**. The browser requests the API; the API calls TMDB.

TMDB's API use and images are subject to its current terms, attribution rules, and non-commercial/commercial use restrictions. Review the current official terms and get any permission needed for your use case before a public or commercial launch.

## Accuracy and download policy

- No source guarantees 100% accuracy or completeness. StreamWise shows missing data as unavailable instead of inventing it.
- Ratings are from the source and can change. Financial values can be absent, estimated, incomplete or disputed.
- Worldwide box-office gross is not studio profit. A gross-to-budget multiple is only a rough comparison; do not use it as an audited hit/flop verdict.
- Theatrical and digital dates can differ by territory and may be updated after a page loads.
- Provider listings can change, and a listing does not guarantee the title is included in every plan. Confirm availability, rental/purchase price and download support in the official service.
- Offline viewing is controlled by the rights holder/provider. StreamWise does not host, proxy or offer unauthorized theatre-print files or direct movie downloads. Use official provider apps and their built-in download features when offered.
- The data estimator calculates an approximate stream-data budget from duration and assumed bitrate. It cannot force an official app to create a 1–5 GB file, and actual downloaded file sizes vary.
- Ticket buttons open a search shortcut, not a guaranteed live showtime. Confirm showtimes and seat availability with the cinema/ticketing provider.

## Local checks

From the project root, run `npm install`, then `npm run typecheck`, `npm test`, and `npm run build`. Run the API and web app in separate terminals. Check `/api/health`, `/api/config`, and a movie details page. Test once with `TMDB_API_KEY` configured and once without it; without a key the app should explain that live metadata needs configuration rather than inventing movie facts.

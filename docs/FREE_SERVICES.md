# StreamWise: $0-first services and operating guide

This guide prioritizes services that can be used without paying upfront. “Free” means a provider currently offers a no-cost tier or the software itself is open source; it does **not** mean unlimited use, permanent free access, or that every integration works without registration. Re-check provider terms before publishing.

## What works without paying or API credentials

- **Local development:** Node.js LTS, npm, Git, VS Code, React, TypeScript, Vite, React Router, Expo, Hono, Zod and Vitest are free/open-source tools.
- **StreamWise locally:** the website, Expo app, backend health/config endpoints and data estimator can be developed locally. The estimator requires no provider key.
- **Preferences:** low-data and theme preferences are stored locally on the device/browser; no account is needed.
- **Official video links:** users can open official provider websites/players. StreamWise does not proxy or rehost video.
- **Search without keys:** the API intentionally returns a clear configuration warning and empty live results. This is honest fallback behaviour, not live search.

## Optional no-cost provider choices

| Need | Option | Cost caveat / setup |
|---|---|---|
| Video discovery | YouTube Data API v3 | API key and Google Cloud project required. API quota is limited and subject to current Google/YouTube terms. Never ship the key to web/mobile clients. |
| Movie metadata | TMDB API | API key and account/approval as required by current terms. Follow attribution, branding, and non-commercial/commercial-use requirements. Metadata is not a streaming license. |
| API hosting | Cloudflare Workers Free | No-cost tier with usage/CPU limits; limits and terms can change. This project is designed for Workers. |
| Static website hosting | Cloudflare Pages, GitHub Pages, or another static host with a free tier | Free plans have differing build, bandwidth, custom-domain, and usage limits. React Router SPA fallback may need configuration. |
| Android development | Android Studio, Android SDK, Expo tooling | Local development tools are free. A local Android build needs Android tooling and disk space. Expo Go can help test compatible development builds. |
| Android cloud build | Expo Application Services (EAS) | Account and service quotas/terms apply; do not assume unlimited free builds. For avoiding cloud-build charges, investigate a local Android build. |
| Version control | Git and GitHub | Git is free/open source; GitHub plans and limits may vary. Never commit secrets. |
| Tests | Vitest and TypeScript checks | Free local tooling; tests still need to be run on your machine/CI. |

Provider references (official pages; details can change):
- Cloudflare Workers pricing: https://developers.cloudflare.com/workers/platform/pricing/
- YouTube Data API: https://developers.google.com/youtube/v3
- TMDB API documentation: https://developer.themoviedb.org/docs
- Expo EAS pricing: https://expo.dev/pricing
- Android Studio: https://developer.android.com/studio
- GitHub Pages: https://pages.github.com/

## Suggested zero-budget setup

1. Install Node.js LTS, Git and VS Code.
2. Run the app locally before creating any cloud accounts.
3. Use the estimator, local settings and interface without API keys.
4. If live video search is needed, create a YouTube Data API key and store it only as a Worker secret or in ignored `services/api/.dev.vars` for local development.
5. Add TMDB only if movie metadata is needed and the intended use complies with TMDB terms.
6. Deploy the static website and Worker on eligible free tiers, monitor quotas, and disable integrations that exceed limits rather than silently incurring charges.
7. Test Android locally first. Before using any cloud build service, review its current quota and billing page.

## Free does not mean rights-free

StreamWise only discovers and links to content. Do not download, rehost, proxy, or embed content unless the source's terms and rights allow it. A public video, poster, trailer, or metadata record is not automatically licensed for redistribution. Show provider links and clearly separate metadata from verified playback availability.

## Data privacy and security

- Keep API keys out of `apps/web`, `apps/mobile`, committed files and screenshots.
- For local Worker development, copy `services/api/.dev.vars.example` to `services/api/.dev.vars`; this file is ignored by Git.
- For deployment, use the hosting provider's secret-management mechanism.
- Do not collect accounts or personal data unless a future feature truly requires it.
- The current request limiter is best-effort per Worker isolate, not a guaranteed global abuse-prevention system.


## Free built-in Smart Tools

The web app's `/smart-tools` page adds features that do not require a paid service or API key:

- **Mood Match:** curated search prompts for feel-good, mind-bending, comedy, thriller, music and short-watch moods. Selecting a prompt searches the configured official content provider.
- **My Watchlist:** add titles and notes, mark titles watched, search a saved title, and remove entries. Data is stored in browser local storage on that device.
- **Group Watch Picker:** add candidates and collect votes locally on one device. It is not a live multi-device room; real-time shared rooms would need a backend or hosted database.
- **Subscription Value Check:** calculate user-entered monthly costs, approximate cost per planned title, and remaining budget. It does not access provider accounts or verify catalogue availability.

These features are intentionally local-first. Clearing browser storage or using another browser/device will not sync or recover local lists. The app does not promise that a search result is included in a subscription or available in a particular region.

## Extra free-first productivity features

The Smart Tools page also supports watchlist search and status filters, completion statistics, a random pick from unwatched titles, and JSON backup/restore. These run in the browser and do not require an API key, account, cloud database, or paid AI service. Backups are downloaded to the user's device; the user chooses where to keep them. Restoring merges new titles and preserves existing entries with matching titles.



## New movie releases without hosting movie files
StreamWise includes a **New Releases** catalogue backed by TMDB metadata. It lists films currently playing and upcoming by region, and links out to the title's TMDB watch-options page and YouTube trailer search. It does **not** upload, store, embed, or stream copyrighted movie files. This is the intended free-first approach: metadata and official links stay in StreamWise; playback happens on a licensed destination when available.

To enable the catalogue, request a TMDB API key under TMDB's current developer terms and configure `TMDB_API_KEY` as a server-side secret. Never put the key in web or mobile source code. A free key does not guarantee unlimited quota or that every movie is legally available to stream in every region. Always confirm the provider and rights on the destination service.


## Strict $0 / no-API-key mode

StreamWise can be used as a local project without buying an API, hosting videos, or signing up for a paid plan. In this mode, live in-app release metadata and provider availability are not guaranteed: the New Releases screens offer links to public movie-catalogue and trailer-search pages instead. Those destination sites have their own terms, cookies, account requirements, ads, and availability rules.

To minimize unexpected costs and legal exposure:

1. **Keep development local first.** Run the web app and API on your own computer; do not deploy until needed.
2. **Leave provider keys unset** if you do not want third-party API use. Never paste a secret into React, mobile source, public repositories, screenshots, or chat.
3. **Do not host or redistribute films.** Do not scrape, download, proxy, embed, or re-upload movies, posters, subtitles, or trailers unless the rights and source terms explicitly allow that use. Link to the official destination instead.
4. **Treat external links as discovery, not endorsements.** A search result is not proof that a film is legally free to watch. Users must confirm rights, region, subscription, rental, and age restrictions at the destination.
5. **Use original branding and attribution.** Do not imply StreamWise is endorsed by TMDB, YouTube, or any streaming provider. Follow current API and trademark terms if integrations are enabled.
6. **Avoid automatic paid services.** Do not enable billing, paid cloud builds, paid domains, paid databases, or paid AI features unless the owner explicitly chooses them after checking the current terms.
7. **Understand free-tier limits.** Free plans and API quotas can change; hosting providers may suspend excessive traffic or require payment for some uses. A $0 setup is a goal, not a lifetime guarantee.
8. **Privacy-first defaults.** Keep watchlists on-device, do not collect account details without a real need, and provide a way to clear local data if adding further storage features.

No software setup can guarantee zero legal, security, availability, or financial consequences. These safeguards reduce avoidable risk but do not replace checking the current terms of each service or getting professional advice for a commercial launch.


## No-key Google-style search fallback

The search endpoint now returns free external search shortcuts even if no API keys are configured. For a query such as `GOAT Tamil movie`, it links to TMDB's public movie catalogue search, YouTube search, and a web search for official watch options. This does not scrape Google, guarantee live movie metadata, or verify that a title is legally available. Optional TMDB/YouTube keys can add in-app metadata, subject to their current terms, attribution rules, quotas, and policies.


## Important terms note for Google-style search
A free API key does not grant unlimited rights for every application design. TMDB's official FAQ describes free API use for non-commercial purposes with attribution, and its current API terms contain additional restrictions, including some search-engine/destination-site and commercial uses that may require a separate written agreement. Before enabling TMDB API calls in a public Google-style movie-search product, review the current terms and confirm that your intended use is permitted. The public TMDB website link can remain an optional external shortcut without claiming API-powered results. See [TMDB FAQ](https://developer.themoviedb.org/docs/faq), [TMDB API terms](https://www.themoviedb.org/api-terms-of-use), and [the full free-first checklist](ULTIMATE_FREE_FIRST_CHECKLIST.md).

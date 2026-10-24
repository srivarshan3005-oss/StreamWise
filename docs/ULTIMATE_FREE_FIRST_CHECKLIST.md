# StreamWise Free-First Upgrade Pack

This checklist is a practical attempt to keep the project at ₹0 while reducing avoidable privacy, security, copyright, and surprise-billing risks. It cannot guarantee zero cost, zero consequences, permanent availability, or legal approval.

## New safeguards in this edition

- **Search fallback:** if the StreamWise API cannot be reached, the website and Android app can still offer explicitly labelled public search links. They are shortcuts, not live results, and they do not prove a result is official or free.
- **Clear local data:** web Settings can remove the local watchlist, group picks, theme, and data-saver preference after a confirmation prompt. Downloaded backup files and information already sent to an external provider are not deleted.
- **No hosted movies:** the project does not upload, proxy, or store full movie files. Playback remains on the destination service unless the project owner later obtains the rights and infrastructure to provide playback.
- **No embedded secret in the UI:** provider keys must stay server-side or in ignored local secret files.
- **Clear warnings:** search fallback labels make it clear that public links are not verified live results and users must confirm regional availability and costs.

## Strict local ₹0 mode

1. Run the project locally with Node.js and npm; do not deploy unless you actually need a public site.
2. Leave `TMDB_API_KEY` and `YOUTUBE_API_KEY` unset if you do not want provider API calls. The app can still open public search pages.
3. Do not enable cloud billing, paid domains, paid AI, hosted databases, or cloud APK builds unless you explicitly review and accept their current costs.
4. Use local watchlist and group-pick storage. Export a backup if you want a copy outside the browser.
5. For Android, prefer local Android Studio builds when you have the tools and device available. EAS cloud builds can have plan-specific limits or charges.
6. If deploying on a free tier, review quotas and account billing settings first. Configure usage alerts where the provider offers them and keep the app functional if a quota is reached.

## Critical provider-terms warning

A service being free to register for does not automatically mean every use is permitted for free. TMDB's official FAQ says its API is free for non-commercial use with attribution, while its API terms describe additional restrictions and state that some search-engine/destination-site and commercial uses may require a separate written agreement. A Google-style movie-search product can raise questions under those terms. **Do not enable TMDB API access in a public or revenue-generating launch until you have checked the current terms and obtained any permission that applies to your intended use.** Public links to the TMDB website are distinct from integrating its API or republishing its images/data.

Official references:
- TMDB FAQ: https://developer.themoviedb.org/docs/faq
- TMDB API Terms: https://www.themoviedb.org/api-terms-of-use
- TMDB getting started: https://developer.themoviedb.org/docs/getting-started
- Cloudflare Workers pricing: https://developers.cloudflare.com/workers/platform/pricing/

## Copyright and official watch links

- Do not download, scrape, proxy, re-upload, or embed a film unless the rights and source terms clearly allow it.
- Link to official provider pages and clearly label search links as unverified.
- Do not say a film is “free to watch” unless the linked provider confirms that for the user's region and circumstances.
- Posters, trailers, subtitles, ratings, and metadata can each have separate terms. A publicly visible URL is not an automatic redistribution license.
- Do not use provider names/logos in a way that implies sponsorship or endorsement.

## Privacy and account safety

- Search text is sent to the configured backend. If a user opens an external search link, the query is sent to that provider.
- Local watchlist data stays in the browser unless the user exports it; it does not sync automatically across devices.
- Clearing local data cannot erase exports, screenshots, browser backups, or data already received by external services.
- Keep `.env`, `.dev.vars`, API keys, access tokens, and private credentials out of source control and screenshots.
- Before a public launch, review CORS, abuse controls, accessibility, dependency advisories, privacy notices, and the provider terms. The included rate limiter is best-effort and should not be treated as enterprise-grade global protection.

## Verification checklist

Run from the repository root after dependencies are installed:

```sh
npm install
npm run typecheck
npm test
npm run build
```

Also test the website and Android app manually with the backend running, with provider keys unset, and with the API intentionally stopped. The offline fallback should show public links with warnings rather than claiming it found verified live results.

## What “free” can and cannot mean

The source code and local development path can be used without paying for a third-party API. Public web links do not require StreamWise to host movie files. However, network access, hardware, app-store publishing, third-party service policies, quotas, and future pricing are outside the project's control. No project can promise zero cost or zero consequences forever.

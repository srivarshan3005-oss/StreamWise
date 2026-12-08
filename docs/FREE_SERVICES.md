# Free services and dependencies

StreamWise needs **no paid service**. Everything below is optional unless stated.

| Service | Used for | Required? | Notes |
|---|---|---|---|
| GitHub Pages | Hosting the web app | Intended host | Free for public repositories; terms and limits can change. Static only |
| TMDB API | Live search, details, providers, calendar | No | Free key for non-commercial use under TMDB's terms; **attribution required** (shown in the app). Terms and quotas can change; check them before enabling publicly |
| YouTube Data API | In-app video/trailer results | No | Free quota; without a key the app shows a search link and official-trailer search shortcuts |
| Cloudflare Workers | Running the optional API | No | Free plan has request limits; not needed for the website |
| Expo Go | Running the Android app in development | For mobile dev | Free. EAS cloud builds are not used |

No paid AI, database, hosting, domain or analytics is used. Free tiers are not guaranteed to stay free: the app keeps working with every provider disabled.

Open-source components: React, Vite, React Router, Hono, Zod, Expo/React Native, Lucide icons; fonts DM Sans, Space Grotesk and Noto Sans Tamil (SIL Open Font License, files and licences in `apps/web/src/assets/fonts`). Test tooling: Vitest, Testing Library, Playwright, axe-core.

Not provided and never claimed: free movies, downloads, streaming, subscription bypass, DRM circumvention. Provider links go to official services or are labelled search shortcuts.

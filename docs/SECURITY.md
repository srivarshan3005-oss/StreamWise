# Security

## Measures (all covered by automated tests unless marked)
- **Secrets**: TMDB/YouTube keys exist only as Worker variables. Frontend/mobile bundles contain no keys (the only build-time value is the optional API *URL*). `.env`, `.dev.vars` are git-ignored; a repository scan found no credentials.
- **Web CSP** (production build, `<meta>` because GitHub Pages cannot set headers): `default-src 'self'`; scripts/styles from self only (no inline script, no `unsafe-eval`); images only from self, `data:`, `image.tmdb.org`, `i.ytimg.com`; `connect-src` self + the configured API origin; `object-src 'none'`; `base-uri 'self'`; `form-action 'self'`. Verified in Chromium: inline scripts, foreign images and foreign network requests are blocked, and normal use of every page produces no violations. *Not expressible in a meta tag*: `frame-ancestors`, reporting — host-level headers would be needed.
- **API**: exact-match CORS allow-list (wildcard ignored), GET/OPTIONS only; `Content-Security-Policy: default-src 'none'`, `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy: no-referrer`, `Permissions-Policy`, `Cache-Control: no-store`, HSTS on HTTPS; Zod-validated queries; generic 404/500 bodies (internal errors are never echoed); provider keys never appear in responses; TMDB v4 tokens go in a Bearer header, not URLs.
- **Rate limiting**: 90/min per client IP, 40/min on provider routes, `Retry-After` on 429. **This is best-effort and per Worker isolate. It is not a global or strict limit** (isolates/locations keep separate counters). A strict limit needs a shared store (Durable Objects or Cloudflare rate-limiting rules), which this free-first project does not require.
- **Links/images**: external links come only from an allow-list (`themoviedb.org`, `youtube.com`, `youtu.be`, `google.com`, `justwatch.com`), https only, no credentials/ports, `rel="noopener noreferrer"`. Hostile titles/URLs from an API are rendered as text and never as markup or links (E2E-tested). No `dangerouslySetInnerHTML`.
- **Imports**: backups are size-limited, schema-validated, sanitised field by field (https-only posters, internal-only paths, bounded strings/arrays).
- **Privacy**: no analytics, no cookies, no third-party fonts (self-hosted), images sent with `no-referrer`. The service worker never caches cross-origin or `/api/` responses.

## Dependency audit (`npm audit`, run at release)
**31 findings (0 critical, 2 high, 29 moderate). None is in a package shipped in the website bundle, the Worker, or the shared library** (`npm audit --workspace` for web, api and shared reports 0). All 31 are in the Expo/React Native *build toolchain* (Metro, `@expo/cli`, and their transitive packages) used on a developer machine.

| Package | Severity | Where | Why it remains | Safe path |
|---|---|---|---|---|
| `image-size` ≤ 2.0.2 | high | Metro (reads sizes of the developer's own bundled images) | Fix is a new major that Metro 0.82 (Expo SDK 53) does not accept | Upgrade Expo (SDK that bundles a fixed Metro) with device testing |
| `tar` ≤ 8.0.1 | high | `@expo/cli` (project-template/package extraction on the developer machine) | Fix is a new major; `@expo/cli` 0.24 pins the old one | Same Expo upgrade |
| 29 moderate | moderate | Expo/React Native tooling | Same toolchain pins | Same Expo upgrade |

Already resolved: wrangler/miniflare/undici/ws (upgraded wrangler 4.171 + workers-types 5), `postcss` (override), `query-string` (v9). `npm audit fix --force` was **not** used (it proposes a multi-version Expo jump). Re-run `npm audit` after any upgrade; numbers go stale.

## Reporting
Open an issue in the repository for non-sensitive problems.

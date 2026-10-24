# Deployment

## Cloudflare Workers API
1. Create a Cloudflare account and install dependencies.
2. From `services/api`, run `npx wrangler login`.
3. Set secrets with `npx wrangler secret put YOUTUBE_API_KEY` and optional `TMDB_API_KEY`.
4. Update `ALLOWED_ORIGIN` in `wrangler.toml` to the deployed web origin.
5. Deploy with `npx wrangler deploy`.

The current limiter is per-isolate best effort, not a globally coordinated limit. Add a Durable Object/KV-backed strategy before relying on strict production limits. Review Cloudflare's current free-tier terms.

## Website
Build from repository root using `npm run build`; deploy `apps/web/dist` to a static host. Set `VITE_API_BASE_URL` at build time to the deployed API origin (e.g. `https://api.example.com`). Configure the static host to serve `index.html` for React Router routes. The example value is illustrative; replace it with your real deployment URL.

## Costs and quotas
Local development tools are free. Cloudflare, static hosts, YouTube Data API and TMDB may offer free access subject to current terms, quotas and eligibility; no unlimited free use is promised. EAS cloud builds may require account access and can have changing limits. API registration/keys are required for live search; metadata and videos remain subject to source licensing and availability.


## $0-first deployment checklist
- Develop locally first; no hosting account or provider key is needed for the estimator.
- Host the static web build on a currently eligible free static-hosting plan. Configure SPA fallback to `index.html` and set `VITE_API_BASE_URL` only to the public Worker URL.
- Deploy the API to Cloudflare Workers Free only while your workload fits its current quotas and CPU limits. Check current limits before launch.
- Keep provider API keys in Worker secrets; never place them in client code.
- Use YouTube Data API and TMDB only when their current terms and quotas fit your use. Neither is an unlimited or guaranteed-free content feed.
- Android Studio and local tooling are free; EAS cloud builds may have quotas or charges. Review current terms, or build locally if you need to avoid cloud-build charges.
- See [FREE_SERVICES.md](FREE_SERVICES.md) for official provider documentation and a more complete cost caveat list.

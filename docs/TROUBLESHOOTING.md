# Troubleshooting

- `npm install` fails: use Node.js 20 LTS or newer and a current npm; remove `node_modules` and `package-lock.json` only if necessary, then retry.
- Website cannot reach API: start `npm run dev:api`; check browser console and `VITE_API_BASE_URL` if configured.
- Search shows provider configuration warnings: copy `services/api/.dev.vars.example` to `services/api/.dev.vars` and set keys. Restart Wrangler after changing local vars.
- YouTube 403: check YouTube Data API v3 enablement, key restrictions and daily quota in Google Cloud.
- TMDB unavailable: verify API key, network, and current TMDB access policy.
- Android emulator cannot reach API: use `10.0.2.2`, not `localhost`.
- Physical Android phone cannot reach API: use PC LAN IP, same Wi-Fi, and check Windows Firewall.
- Expo dependency warning: run `npx expo install --check` from `apps/mobile` and follow compatibility recommendations for the installed Expo SDK.
- Movie provider availability is not verified by this app; always check the provider's official website.

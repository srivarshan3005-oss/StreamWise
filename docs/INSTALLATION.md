# Installation (Windows PowerShell)

## Prerequisites
Install Node.js 20 LTS or newer, Git, and Android Studio if using an emulator. From the StreamWise repository root:

```powershell
npm install
npm run build
npm test
```

## Website
Terminal 1, repository root:
```powershell
npm run dev:web
```
Open http://localhost:5173.

## Backend
Terminal 2, repository root:
```powershell
Copy-Item services/api/.dev.vars.example services/api/.dev.vars
# Edit services/api/.dev.vars and add your API keys if available.
npm run dev:api
```
API runs at http://localhost:8787. Without keys it returns empty results and clear warnings; the estimator works.

## Mobile
Terminal 3, repository root:
```powershell
npm run dev:mobile
```
Install Expo Go on an Android phone and scan the QR code. A physical phone cannot use `10.0.2.2`; edit `apps/mobile/app.json` extra.apiBaseUrl to your computer's LAN IP, e.g. `http://192.168.1.25:8787`, and ensure phone and PC share a network. Permit the dev server through Windows Firewall if needed.

## API secrets
For local development use `services/api/.dev.vars` (ignored by Git). For deployment use `npx wrangler secret put YOUTUBE_API_KEY` and/or `TMDB_API_KEY` from `services/api`. Never add secrets to Vite environment variables or mobile config.


## Running with no paid services
You can install dependencies and run the website, API, and mobile app locally without purchasing a subscription. The data estimator works without external credentials. Live search remains unavailable until you configure the optional YouTube API key and/or TMDB key. Do not use an API key from the browser/mobile app. Review [FREE_SERVICES.md](FREE_SERVICES.md) for no-cost tiers and their limits.

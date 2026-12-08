# Troubleshooting

**Scripts are blocked** — `Set-ExecutionPolicy -Scope Process Bypass`, then rerun.
**"Node.js 20 or newer is required"** — install the LTS from nodejs.org, reopen PowerShell.
**Port 5173 / 8787 / 8081 in use** — close the other program, or `.\stop.ps1` if StreamWise started it. If `.streamwise.pids` is stale, delete that file.
**Search says live data is unavailable** — expected without the optional API. Start it with `.\run.ps1 -Api` and add `TMDB_API_KEY` to `services\api\.dev.vars`, or use the shortcuts/watchlist matches shown.
**"This browser's storage is unavailable / Saving is paused"** — private/blocked storage or unreadable stored data. Your stored data was not modified. Export what you can from Settings, or use *Clear local data* to start fresh.
**"Storage is full"** — export a backup, remove old items, retry.
**Old watchlist missing after updating** — the previous library is archived in `localStorage["sw-legacy-archive-v1"]` of the same browser; open Settings and import a backup if you have one. Do not clear site data before exporting.
**PWA does not update** — a banner offers "Reload to update"; close other StreamWise tabs if it does not appear. DevTools → Application → Service Workers → *Unregister* resets it.
**Install button missing** — browsers only offer it after a first successful load over HTTPS/localhost. On iPhone/iPad: Share → *Add to Home Screen* (Safari). iOS may clear storage for sites unused for weeks; keep backups.
**Offline start fails the very first time** — the app must be opened online once so the shell can be cached.
**Tamil text looks wrong** — fonts are bundled; if you see boxes, hard-reload once online. Report the page and browser.
**Expo cannot reach the API** — emulator: `http://10.0.2.2:8787`; phone: use your PC's LAN IP and add that origin to `ALLOWED_ORIGIN`.
**`npm audit` shows findings** — see the table in [SECURITY.md](SECURITY.md); they are Expo toolchain advisories.
**E2E cannot download Chromium** — set `PW_CHROMIUM_PATH` to an existing Chromium/Chrome.

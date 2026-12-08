# Building the release ZIP

The release archive is `STREAMWISE-ULTIMATE-COMPLETE-FINAL.zip`: source, configuration examples, scripts, docs and tests — **not** `node_modules`, build output, caches, test results or any `.env`/`.dev.vars` file.

## From a git checkout (recommended)
```powershell
git archive --format=zip --prefix=StreamWise/ -o STREAMWISE-ULTIMATE-COMPLETE-FINAL.zip HEAD
Get-FileHash STREAMWISE-ULTIMATE-COMPLETE-FINAL.zip -Algorithm SHA256
```
`.gitignore` already excludes: `node_modules/`, `dist/`, `.expo/`, `.wrangler/`, `.env*` (except `.env.example`), `.dev.vars`, `coverage/`, `*.log`, `android/`, `ios/`, `dist-export/`, `e2e/.dist/`, `test-results/`, `apps/mobile/dist-web/`.

## Verify before publishing
1. `npm ci && npm run typecheck && npm test && npm run build` (and `npm run e2e` if Chromium is available).
2. Test the archive: `Expand-Archive` it into a new folder, then `.\setup.ps1`, `.\test.ps1`.
3. Confirm no secrets: search the extracted tree for `API_KEY=` values and `.dev.vars` files (only `.env.example` and `.dev.vars.example` should exist, with empty values).
4. Record the file size and SHA-256 next to the release.

# Testing

Numbers below are from the release verification run (Linux). Re-run to confirm on your machine.

| Suite | Command | Result |
|---|---|---|
| Type-check (4 workspaces) | `npm run typecheck` | 0 errors |
| Shared unit tests | `npm test` (shared) | 58 passed (5 files) |
| API tests | `npm test` (api) | 23 passed (TMDB mocked) |
| Web component/UI tests (jsdom + fake IndexedDB) | `npm test` (web) | 30 passed |
| Real-browser E2E (Chromium) | `npm run e2e` | 40 passed: web desktop 23 (PWA/offline/update 6, CSP 3, Tamil scan 1, UI/keyboard/library journeys 9, axe 4), phone/tablet layouts 5, Expo app via react-native-web 12 |
| Production web build | `npm run build` | OK |
| Android JS bundle | `npx expo export --platform android` (apps/mobile) | OK (Hermes bytecode). **No APK/emulator/device run** |
| PowerShell scripts | parsed with PowerShell 7.7 (Linux) | Syntax OK. **Not executed on Windows** |

**What the E2E suite really covers**: offline start and offline IndexedDB persistence, the service-worker update prompt, manifest/icons, CSP enforcement, hostile-data rendering, legacy-data migration, backup export/import round trip, Tamil-mode completeness, WCAG 2 A/AA axe scans (10 routes × dark/light × EN/TA, plus every Android-app tab), keyboard-only journey, reduced motion, 320 px/phone/tablet overflow checks.

**Limits of the evidence**: TMDB/YouTube responses are mocked (no live key was used). Chromium only (no Safari/Firefox/iOS). The Expo tests run the same React Native screens through react-native-web, so native-only behaviour (gestures, Android back button, TalkBack, notches) is untested.

## Running
```powershell
.\test.ps1            # type-check + unit/component
.\test.ps1 -E2e       # + installs Chromium (Playwright) and runs E2E
```
Sandboxes without a downloadable browser can set `PW_CHROMIUM_PATH` (and optionally `PW_CHROMIUM_ARGS`) to an existing Chromium. E2E builds the web app against a mock API host (`http://api.test:8787`, intercepted by Playwright) and the Expo app for web, then serves both like GitHub Pages.

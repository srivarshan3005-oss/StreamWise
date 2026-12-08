# Android app (Expo / React Native)

Screens: Home, Search, Title details, Watchlist, Collections, Calendar, Smart tools, Releases, Estimator, Settings (language, theme, region, preferences, backup), About. The library is stored in AsyncStorage using the same model, migration and backup code as the web app.

## Run
```powershell
.\run.ps1 -Mobile                       # or: npm run dev:mobile
```
Open with **Expo Go** on an Android phone (same Wi-Fi) or an emulator. For live data run the API (`.\run.ps1 -Api -Mobile`; the emulator reaches the host at `10.0.2.2:8787`) or set `STREAMWISE_API_URL` to a deployed API. With no API the app is offline-first like the website.

## Backups
Settings → *Prepare backup* shows the JSON text; use *Share* (or copy it). To restore, paste the text under *Paste a backup here* → *Check backup* → choose merge or replace. (No file-picker native module is used, to keep the app dependency-light.)

## Building an APK/AAB (not done here)
EAS cloud builds are **not** required and not configured. Local builds need the Android SDK + Java: `npx expo prebuild --platform android` then Gradle, or `npx expo run:android`. `android/` is git-ignored.

## What was and was not verified
Verified: type-check; `expo export --platform android` compiles a Hermes bundle; the same screens were exercised in a real browser (react-native-web) including axe checks. **Not verified**: emulator/device runtime, TalkBack, APK/AAB build, iOS. Do not treat the Android app as device-tested.

Known build note: `expo-router` 5 needs `query-string`; it is declared in `apps/mobile/package.json`, and `metro.config.js` resolves the shared package's `.js` import suffixes.

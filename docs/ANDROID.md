# Android guide

The mobile app is a native React Native / Expo Router application, not a WebView.

## Run on emulator
1. Install Android Studio and create/start an Android Virtual Device.
2. Start the API with `npm run dev:api` from the repository root.
3. Confirm `apps/mobile/app.json` has `extra.apiBaseUrl` set to `http://10.0.2.2:8787` (Android emulator's host loopback alias).
4. From repository root run `npm run dev:mobile`, then press `a` in Expo CLI.

## Run on a physical Android device
Use the same Wi-Fi network for PC and phone. Set `extra.apiBaseUrl` in `apps/mobile/app.json` to the PC's LAN IP and port 8787, e.g. `http://192.168.1.25:8787`. Allow inbound connections in Windows Firewall. Avoid exposing the development API to public networks.

## Build APK with EAS
An Expo account and EAS build service are needed for cloud builds; they may have changing quotas/pricing. From `apps/mobile`:
```powershell
npx eas-cli login
npx eas-cli build --platform android --profile preview
```
The `preview` profile requests an installable APK. Set `extra.apiBaseUrl` to a deployed HTTPS API before producing a build for other devices. Cloud builds are not run automatically by this repository. For local native builds, see current Expo prebuild and Android Studio requirements.

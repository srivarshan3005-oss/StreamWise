// Builds the web app pointing at a mock API host (requests are intercepted by Playwright; no real backend is used).
import { spawnSync } from "node:child_process";
const r = spawnSync("npm", ["run", "build", "--workspace", "@streamwise/web"], { stdio: "inherit", shell: true, env: { ...process.env, VITE_API_BASE_URL: "http://api.test:8787" } });
if (r.status) process.exit(r.status);

// Mobile (Expo) app exported for the web, so its screens can be driven in a real browser. This is the same React Native code that ships to Android,
// rendered through react-native-web: it verifies screen logic and layout, NOT Android-specific native behaviour.
const m = spawnSync("npx", ["expo", "export", "--platform", "web", "--output-dir", "dist-web", "--clear"], { stdio: "inherit", shell: true, cwd: "apps/mobile", env: { ...process.env, STREAMWISE_API_URL: "http://api.test:8787", CI: "1" } });
process.exit(m.status ?? 1);

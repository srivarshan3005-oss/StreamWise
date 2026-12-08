import { defineConfig, devices } from "@playwright/test";
// PW_CHROMIUM_PATH lets constrained environments supply a Chromium binary; normally `npx playwright install chromium` is enough.
const exe = process.env.PW_CHROMIUM_PATH; const args = process.env.PW_CHROMIUM_ARGS ? process.env.PW_CHROMIUM_ARGS.split(" ") : [];
const launchOptions = exe ? { executablePath: exe, args } : {};
export default defineConfig({
  testDir: ".", testMatch: /.*\.spec\.ts/, fullyParallel: false, workers: 1, retries: 0, timeout: 45_000, reporter: [["list"]],
  use: { baseURL: "http://127.0.0.1:4173/StreamWise/", trace: "off", serviceWorkers: "allow" },
  webServer: [
    { command: "node e2e/serve.mjs", url: "http://127.0.0.1:4173/StreamWise/", reuseExistingServer: false, timeout: 20_000, cwd: ".." },
    { command: "node e2e/serve.mjs", url: "http://127.0.0.1:4174/", reuseExistingServer: false, timeout: 20_000, cwd: "..", env: { E2E_PORT: "4174", E2E_BASE: "/", E2E_SPA: "1", E2E_DIST: "apps/mobile/dist-web" } },
  ],
  projects: [
    { name: "desktop", testIgnore: /(mobile|app)\.spec/, use: { ...devices["Desktop Chrome"], launchOptions, viewport: { width: 1280, height: 800 } } },
    { name: "mobile", testMatch: /mobile\.spec\.ts/, use: { ...devices["Pixel 5"], launchOptions } },
    { name: "app-web", testMatch: /app\.spec\.ts/, use: { ...devices["Pixel 5"], launchOptions, baseURL: "http://127.0.0.1:4174/" } },
  ],
});

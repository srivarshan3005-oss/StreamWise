import { test, expect } from "@playwright/test";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { boot, waitForSw } from "./helpers";

const DIST = join(process.cwd(), "e2e", ".dist");

test.describe("PWA", () => {
  test("manifest is valid and icons load", async ({ page, request }) => {
    await boot(page);
    const href = await page.locator('link[rel="manifest"]').getAttribute("href"); expect(href).toContain("manifest.webmanifest");
    const m = await (await request.get("./manifest.webmanifest")).json();
    expect(m).toMatchObject({ name: expect.any(String), short_name: "StreamWise", display: "standalone", start_url: "./", scope: "./" });
    const purposes = m.icons.map((i: any) => `${i.sizes}:${i.purpose}`); expect(purposes).toEqual(expect.arrayContaining(["192x192:any", "512x512:any", "512x512:maskable"]));
    for (const i of m.icons) { const r = await request.get(i.src); expect(r.status()).toBe(200); expect(r.headers()["content-type"]).toBe("image/png"); }
    expect(await page.locator('link[rel="apple-touch-icon"]').count()).toBe(1);
  });

  test("service worker precaches the shell and only same-origin assets", async ({ page }) => {
    await boot(page); await waitForSw(page);
    const keys = await page.evaluate(async () => { const out: Record<string, string[]> = {}; for (const n of await caches.keys()) out[n] = (await (await caches.open(n)).keys()).map(r => r.url); return out; });
    const names = Object.keys(keys); expect(names).toHaveLength(1); expect(names[0]).toMatch(/^streamwise-shell-[0-9a-f]{12}$/);
    const urls = keys[names[0]]; expect(urls.every(u => u.startsWith("http://127.0.0.1:4173/StreamWise/"))).toBe(true);
    expect(urls.some(u => u.endsWith("/index.html"))).toBe(true); expect(urls.some(u => /assets\/index-.*\.js$/.test(u))).toBe(true); expect(urls.some(u => u.endsWith("manifest.webmanifest"))).toBe(true);
    expect(urls.some(u => u.includes("/api/") || u.includes("api.test"))).toBe(false);
  });

  test("starts offline after first load, shows the offline banner, and keeps working", async ({ page, context }) => {
    await boot(page); await waitForSw(page);
    await context.setOffline(true);
    await page.reload(); await expect(page.getByRole("navigation").first()).toBeVisible();
    await expect(page.getByText("You are offline")).toBeVisible();
    await page.goto("./#/watchlist"); await expect(page.getByRole("heading", { name: "Watchlist", level: 1 })).toBeVisible();
    await page.goto("./#/collections"); await expect(page.getByRole("heading", { name: "Collections", level: 1 })).toBeVisible();
    await context.setOffline(false); await expect(page.getByText("You are offline")).toBeHidden();
  });

  test("library data created offline survives an offline reload (IndexedDB)", async ({ page, context }) => {
    await boot(page, "#/watchlist"); await waitForSw(page); await context.setOffline(true);
    await page.getByPlaceholder("Title").fill("Offline Film"); await page.getByRole("button", { name: "Add to watchlist" }).click();
    await expect(page.getByRole("heading", { name: "Offline Film" })).toBeVisible(); await page.waitForTimeout(500);
    await page.reload(); await expect(page.getByRole("heading", { name: "Offline Film" })).toBeVisible();
    await context.setOffline(false);
  });

  test("search degrades honestly when offline (no fake results)", async ({ page, context }) => {
    await boot(page, "#/search?q=leo"); await waitForSw(page); await context.setOffline(true);
    await page.reload(); await expect(page.getByText(/not verified results/)).toBeVisible();
  });

  test("a new deployment shows an update prompt; accepting it activates the new version", async ({ page }) => {
    const swPath = join(DIST, "sw.js"), original = readFileSync(swPath, "utf8");
    try {
      await boot(page); await waitForSw(page);
      const v1 = await page.evaluate(async () => { const keys = await caches.keys(); return keys[0]; });
      writeFileSync(swPath, original.replace(/const VERSION = "[0-9a-f]+"/, 'const VERSION = "aaaaaaaaaaaa"'));
      await page.evaluate(async () => { const r = await navigator.serviceWorker.getRegistration(); await r?.update(); });
      await expect(page.getByText("A new version of StreamWise is ready.")).toBeVisible({ timeout: 15_000 });
      const before = await page.evaluate(() => navigator.serviceWorker.controller?.scriptURL);
      await Promise.all([page.waitForEvent("load"), page.getByRole("button", { name: "Reload to update" }).click()]);
      await waitForSw(page);
      await expect.poll(async () => page.evaluate(async () => (await caches.keys()).sort())).toEqual(["streamwise-shell-aaaaaaaaaaaa"]);
      expect(v1).not.toBe("streamwise-shell-aaaaaaaaaaaa"); expect(before).toContain("sw.js");
      await expect(page.getByText("A new version of StreamWise is ready.")).toBeHidden();
    } finally { writeFileSync(swPath, original); }
  });
});

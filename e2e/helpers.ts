import { expect, type Page } from "@playwright/test";
export const API = "http://api.test:8787";
/** Waits until the service worker is fully activated, controls the page, and the shell is precached (needed before testing offline behaviour). */
export async function waitForSw(page: Page) {
  await expect.poll(() => page.evaluate(async () => {
    const r = await navigator.serviceWorker?.getRegistration(); if (r?.active?.state !== "activated" || !navigator.serviceWorker.controller) return false;
    const names = await caches.keys(); if (!names.length) return false;
    return (await (await caches.open(names[0])).keys()).some(q => q.url.endsWith("/index.html"));
  }), { timeout: 20_000, message: "service worker should be active with the shell precached" }).toBe(true);
}
export async function boot(page: Page, hash = "") { await page.goto("./" + hash); await expect(page.getByRole("navigation").first()).toBeVisible(); }
/** Mocks the optional StreamWise API so no real network or provider key is needed. */
export async function mockApi(page: Page, handler: (url: URL) => unknown | { status: number; body: unknown }) {
  await page.route(`${API}/**`, async route => {
    const url = new URL(route.request().url()); const out = handler(url) as any;
    const status = out && typeof out === "object" && "status" in out ? out.status : 200; const body = out && typeof out === "object" && "status" in out ? out.body : out;
    await route.fulfill({ status, contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: JSON.stringify(body) });
  });
}

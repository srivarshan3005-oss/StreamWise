import { test, expect } from "@playwright/test";
import { boot } from "./helpers";
/** Elements wider than the real device viewport. (Comparing against innerWidth is wrong on phones: overflow makes Chrome enlarge the layout viewport.) */
const overflow = (page: import("@playwright/test").Page) => page.evaluate((vw: number) => {
  const bad: string[] = []; for (const el of Array.from(document.body.querySelectorAll("*"))) { const r = el.getBoundingClientRect(); if (r.width > 0 && r.right > vw + 1 && getComputedStyle(el).position !== "fixed") { let sc = false; for (let a = el.parentElement; a && a !== document.body; a = a.parentElement) { const ox = getComputedStyle(a).overflowX; if (ox === "auto" || ox === "scroll" || ox === "hidden") { sc = true; break; } } if (!sc) bad.push(`${el.tagName.toLowerCase()}.${(el.getAttribute("class") ?? "").split(" ")[0]}(${Math.round(r.right)})`); } }
  return { scroll: document.documentElement.scrollWidth - vw, bad: [...new Set(bad)].slice(0, 6) };
}, page.viewportSize()!.width);
const ROUTES = ["", "#/search?q=x", "#/watchlist", "#/collections", "#/calendar", "#/tools", "#/settings", "#/estimator", "#/about", "#/releases"];

test.describe("Phone layout (Pixel 5 viewport)", () => {
  test("every page fits the screen width with no horizontal scrolling", async ({ page }) => {
    await boot(page); const bad: string[] = [];
    for (const r of ROUTES) { await page.goto("./" + r); await page.waitForTimeout(350); const o = await overflow(page); if (o.scroll > 1) bad.push(`${r || "home"}: +${o.scroll}px ${o.bad.join(" ")}`); }
    expect(bad).toEqual([]);
  });
  test("bottom navigation is visible, reachable, and large enough to tap", async ({ page }) => {
    await boot(page); const nav = page.getByRole("navigation", { name: "Mobile navigation" }); await expect(nav).toBeVisible(); await expect(page.getByRole("navigation", { name: "Main navigation" })).toBeHidden();
    for (const l of await nav.getByRole("link").all()) { const b = await l.boundingBox(); expect(b!.height).toBeGreaterThanOrEqual(40); expect(b!.width).toBeGreaterThanOrEqual(40); }
    await nav.getByRole("link", { name: "Watchlist" }).click(); await expect(page.getByRole("heading", { name: "Watchlist", level: 1 })).toBeVisible();
    await nav.getByRole("link", { name: "Search" }).click(); await expect(page.getByRole("heading", { name: "Search", level: 1 })).toBeVisible();
  });
  test("content is not hidden behind the bottom bar (last element can be scrolled into view)", async ({ page }) => {
    await boot(page, "#/about"); const last = page.locator("footer small"); await last.scrollIntoViewIfNeeded();
    const [fb, nb] = await Promise.all([last.boundingBox(), page.getByRole("navigation", { name: "Mobile navigation" }).boundingBox()]); expect(fb!.y + fb!.height).toBeLessThanOrEqual(nb!.y + 1);
  });
  test("tablet portrait (820×1180) also fits without horizontal scrolling", async ({ page }) => {
    await page.setViewportSize({ width: 820, height: 1180 }); await boot(page); const bad: string[] = [];
    for (const r of ROUTES) { await page.goto("./" + r); await page.waitForTimeout(300); { const o = await overflow(page); if (o.scroll > 1) bad.push(`${r || "home"}: +${o.scroll}px ${o.bad.join(" ")}`); } }
    expect(bad).toEqual([]);
  });
  test("small phone (320px wide) still fits", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 }); await boot(page); const bad: string[] = [];
    for (const r of ROUTES) { await page.goto("./" + r); await page.waitForTimeout(300); { const o = await overflow(page); if (o.scroll > 1) bad.push(`${r || "home"}: +${o.scroll}px ${o.bad.join(" ")}`); } }
    expect(bad).toEqual([]);
  });
});

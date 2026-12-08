import { test, expect, type Page } from "@playwright/test";
import { mockApi } from "./helpers";

// These tests drive the Expo (React Native) app through react-native-web in a real browser.
const tab = (page: Page, name: string) => page.getByTestId(`tab-${name}`);
async function open(page: Page, path = "/") { await page.goto(path); await expect(page.getByTestId("tab-home")).toBeVisible({ timeout: 20_000 }); }

test.describe("Expo app (react-native-web, real browser)", () => {
  test("starts, shows the tab bar, and navigates every tab", async ({ page }) => {
    await open(page);
    for (const [name, heading] of [["search", "Search"], ["watchlist", "Watchlist"], ["collections", "Collections"], ["calendar", "Release calendar"], ["settings", "Settings"]] as const) {
      await tab(page, name).click(); await expect(page.getByRole("heading", { name: heading, exact: true }).first()).toBeVisible();
    }
  });

  test("watchlist: add, status, progress, rating, note, collection, and persistence across reload", async ({ page }) => {
    await open(page); await tab(page, "watchlist").click();
    await page.getByLabel("Add a title").fill("Mobile Film"); await page.getByRole("button", { name: "Add to watchlist" }).click();
    await expect(page.getByText("Mobile Film", { exact: true }).first()).toBeVisible();
    await page.getByRole("button", { name: "Watching: Mobile Film" }).click(); await page.getByRole("button", { name: "50% — Mobile Film" }).click();
    await expect(page.getByText("50% watched")).toBeVisible();
    await page.getByRole("button", { name: /Rating · Note · Collections — Mobile Film/ }).click(); await page.getByLabel("Note: Mobile Film").fill("saved note"); await page.getByRole("button", { name: "More: Rating" }).click();
    await expect(page.getByText("1/10")).toBeVisible();
    await tab(page, "collections").click(); await page.getByLabel("New collection").fill("Friday"); await page.getByRole("button", { name: "Create" }).click(); await expect(page.getByRole("button", { name: /Friday/ }).first()).toBeVisible();
   
    await page.waitForTimeout(600); await page.reload(); await expect(page.getByTestId("tab-home")).toBeVisible({ timeout: 20_000 }); await tab(page, "watchlist").click();
    await expect(page.getByText("Mobile Film", { exact: true }).first()).toBeVisible(); await expect(page.getByText("50% watched")).toBeVisible();
  });

  test("series: seasons and episodes tracked, status becomes watched when complete", async ({ page }) => {
    await open(page); await tab(page, "watchlist").click();
    await page.getByLabel("Add a title").fill("Mobile Show"); await page.getByRole("button", { name: "Series", exact: true }).first().click(); await page.getByRole("button", { name: "Add to watchlist" }).click();
    await page.getByRole("button", { name: /Episodes watched: 0 — Mobile Show/ }).click(); await page.getByLabel("Episodes in season 1").fill("3"); await page.getByRole("button", { name: "Add season" }).click();
    await page.getByRole("button", { name: "Season 1, Episode 1" }).click(); await expect(page.getByRole("button", { name: /1 of 3 episodes/ })).toBeVisible();
    await page.getByRole("button", { name: /Mark season watched/ }).click(); await expect(page.getByRole("button", { name: /3 of 3 episodes/ })).toBeVisible();
    await page.getByRole("button", { name: "Watched", exact: true }).click(); await expect(page.getByText("Mobile Show", { exact: true }).first()).toBeVisible();
    await page.getByRole("button", { name: "Watching", exact: true }).click(); await expect(page.getByText("Mobile Show", { exact: true })).toHaveCount(0);
  });

  test("collections: create, add, reorder, delete keeps titles", async ({ page }) => {
    await open(page); await tab(page, "watchlist").click();
    for (const n of ["Alpha", "Beta"]) { await page.getByLabel("Add a title").fill(n); await page.getByRole("button", { name: "Add to watchlist" }).click(); }
    await tab(page, "collections").click(); await page.getByLabel("New collection").fill("Weekend"); await page.getByRole("button", { name: "Create" }).click();
    await page.getByRole("button", { name: /^Weekend/ }).first().click(); await page.getByRole("button", { name: "Add: Alpha" }).click(); await page.getByRole("button", { name: "Add: Beta" }).click();
    await page.getByRole("button", { name: "Move up: Beta" }).click(); await expect(page.getByRole("button", { name: "Move up: Beta" })).toBeDisabled();
    page.once("dialog", d => void d.accept()); await page.getByRole("button", { name: "Delete: Weekend" }).click(); await expect(page.getByText("No collections yet")).toBeVisible();
    await tab(page, "watchlist").click(); await expect(page.getByText("Alpha", { exact: true }).first()).toBeVisible();
  });

  test("language switch to Tamil updates tabs and screens; settings persist", async ({ page }) => {
    await open(page); await tab(page, "settings").click(); await page.getByRole("button", { name: "தமிழ்" }).click();
    await expect(page.getByRole("heading", { name: "அமைப்புகள்", exact: true }).first()).toBeVisible(); await expect(tab(page, "watchlist")).toContainText("பார்வைப்பட்டியல்");
    await page.waitForTimeout(600); await page.reload(); await expect(tab(page, "watchlist")).toContainText("பார்வைப்பட்டியல்", { timeout: 20_000 });
  });

  test("search uses the API, saves a result, and falls back honestly when the API fails", async ({ page }) => {
    await mockApi(page, u => u.pathname === "/api/search" ? { query: "leo", results: [{ id: "movie-9", title: "Leo", description: "d", source: "TMDB metadata", url: "https://www.themoviedb.org/movie/9", type: "movie", publishedAt: "2023-10-19", rating: 7.1, language: "ta", genres: ["Action"], detailsPath: "/title/movie/9" }], page: 1, hasMore: false, totalPages: 1, sources: ["TMDB"], warnings: [] } : { status: 500, body: { error: { message: "boom" } } });
    await open(page); await tab(page, "search").click(); await page.getByLabel("Search by title (Tamil or English)", { exact: true }).fill("leo"); await page.getByRole("button", { name: "Search", exact: true }).click();
    await expect(page.getByText("Leo", { exact: true }).first()).toBeVisible(); await page.getByRole("button", { name: "Save: Leo" }).click(); await expect(page.getByRole("button", { name: "Saved ✓: Leo" })).toBeVisible();
    await tab(page, "watchlist").click(); await expect(page.getByText("Leo", { exact: true }).first()).toBeVisible();
    await page.unroute("http://api.test:8787/**"); await page.route("http://api.test:8787/**", r => r.abort());
    await tab(page, "search").click(); await page.getByLabel("Search by title (Tamil or English)", { exact: true }).fill("vikram"); await page.getByRole("button", { name: "Search", exact: true }).click();
    await expect(page.getByText(/not verified results/)).toBeVisible();
  });

  test("calendar shows a month grid with saved titles and selectable days", async ({ page }) => {
    await mockApi(page, u => u.pathname === "/api/calendar" ? { configured: true, truncated: false, items: [{ id: "movie-1", title: "Dec Film", kind: "movie", date: new Date().toISOString().slice(0, 8) + "15", detailsPath: "/title/movie/1" }] } : { status: 404, body: { error: { message: "nf" } } });
    await open(page); await tab(page, "calendar").click(); await page.getByRole("button", { name: /^15 .*1 release/ }).click(); await expect(page.getByText("Dec Film", { exact: false }).first()).toBeVisible();
    await page.getByRole("button", { name: "Next month" }).click(); await expect(page.getByRole("button", { name: "Today" })).toBeVisible();
  });

  test("backup: prepare, then import via paste with preview and merge", async ({ page }) => {
    await open(page); await tab(page, "watchlist").click(); await page.getByLabel("Add a title").fill("Backup Me"); await page.getByRole("button", { name: "Add to watchlist" }).click();
    await tab(page, "settings").click(); await page.getByRole("button", { name: "Prepare backup" }).click(); const text = await page.getByLabel("Backup text").inputValue(); expect(JSON.parse(text)).toMatchObject({ app: "streamwise", format: 2 });
    page.once("dialog", d => void d.accept()); await page.getByRole("button", { name: "Clear local data" }).click(); await expect(page.getByText("Local data cleared.")).toBeVisible();
    await page.getByLabel("Paste a backup here").fill(text); await page.getByRole("button", { name: "Check backup" }).click(); await expect(page.getByText(/1 new title/)).toBeVisible(); await page.getByRole("button", { name: /Merge \(keep my versions\)/ }).click();
    await tab(page, "watchlist").click(); await expect(page.getByText("Backup Me", { exact: true }).first()).toBeVisible();
    await tab(page, "settings").click(); await page.getByLabel("Paste a backup here").fill("{not json"); await page.getByRole("button", { name: "Check backup" }).click(); await expect(page.getByText(/not valid JSON/)).toBeVisible();
  });

  test("legacy mobile lowData preference is migrated into the new library", async ({ page }) => {
    await page.addInitScript(() => { if (!sessionStorage.getItem("seeded")) { sessionStorage.setItem("seeded", "1"); localStorage.setItem("lowData", "true"); } });
    await open(page); await tab(page, "settings").click(); await expect(page.getByRole("switch", { name: "Data-saver mode" })).toBeChecked();
  });

  test("smart tools: pick for me skips watched titles; recommendations explain themselves", async ({ page }) => {
    await open(page); await tab(page, "watchlist").click(); await page.getByLabel("Add a title").fill("Only Unwatched"); await page.getByRole("button", { name: "Add to watchlist" }).click();
    await page.waitForTimeout(700); await page.goto("/tools"); await expect(page.getByRole("button", { name: /^Pick for me \(1\)/ })).toBeVisible({ timeout: 20_000 }); await page.getByRole("button", { name: /^Pick for me/ }).click(); await expect(page.getByText(/Only Unwatched/).first()).toBeVisible();
    await expect(page.getByText(/An unwatched title in your library/)).toBeVisible();
  });
});

import AxeBuilder from "@axe-core/playwright";
test.describe("Expo app accessibility (axe, WCAG 2 A/AA)", () => {
  for (const theme of ["dark", "light"] as const) {
    test(`no serious/critical violations on every tab — ${theme}`, async ({ page }) => {
      await page.addInitScript((th: string) => { localStorage.setItem("streamwise-library-v3", JSON.stringify({ version: 2, items: { a: { id: "a", title: "Seed Show", kind: "tv", progress: { seasons: [3] } }, b: { id: "b", title: "Seed Film", kind: "movie" } }, collections: [{ id: "c", name: "Seed", itemIds: ["a"], createdAt: 1 }], recent: [], preferences: { theme: th } })); }, theme);
      await open(page); const failures: Record<string, string[]> = {};
      for (const name of ["home", "search", "watchlist", "collections", "calendar", "settings"]) {
        await tab(page, name).click(); await page.waitForTimeout(500);
        const res = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
        const bad = res.violations.filter(v => v.impact === "serious" || v.impact === "critical").map(v => `${v.id} (${v.nodes.length}): ${v.nodes.slice(0, 2).map(n => n.target.join(" ")).join(" | ")}`); if (bad.length) failures[name] = bad;
      }
      expect(failures).toEqual({});
    });
  }
});

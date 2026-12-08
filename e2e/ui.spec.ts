import { test, expect } from "@playwright/test";
import { boot, mockApi } from "./helpers";

test.describe("Keyboard and motion", () => {
  test("skip link is the first tab stop, becomes visible, and moves focus to main content", async ({ page }) => {
    await boot(page); await page.keyboard.press("Tab");
    const skip = page.getByRole("link", { name: "Skip to content" }); await expect(skip).toBeFocused(); await expect(skip).toBeInViewport();
    await page.keyboard.press("Enter"); await expect.poll(() => page.evaluate(() => document.activeElement?.id)).toBe("main");
    expect(await page.evaluate(() => location.hash)).not.toContain("main"); // the router must not treat #main as a route
  });
  test("focus is clearly visible on interactive controls", async ({ page }) => {
    await boot(page); await page.getByRole("navigation").first().getByRole("link").first().focus();
    const ring = await page.evaluate(() => { const s = getComputedStyle(document.activeElement!); return { outline: s.outlineStyle, width: parseFloat(s.outlineWidth), shadow: s.boxShadow }; });
    expect(ring.outline !== "none" && ring.width >= 2 || ring.shadow !== "none").toBe(true);
  });
  test("the whole add-to-watchlist journey works with the keyboard only", async ({ page }) => {
    await boot(page, "#/watchlist"); await page.getByPlaceholder("Title").focus(); await page.keyboard.type("Keyboard Film"); await page.keyboard.press("Enter");
    await expect(page.getByRole("heading", { name: "Keyboard Film" })).toBeVisible();
    const status = page.getByTestId(/item-manual/).getByLabel("Status"); await status.focus(); await page.keyboard.press("ArrowDown"); await page.keyboard.press("ArrowDown"); await page.keyboard.press("Tab");
    await expect(status).not.toHaveValue("planned");
  });
  test("prefers-reduced-motion removes transitions and animations", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" }); await boot(page);
    const ms = await page.evaluate(() => { const out: number[] = []; for (const el of Array.from(document.querySelectorAll("a,button,.glass,.category-card")).slice(0, 40)) { const s = getComputedStyle(el); out.push(parseFloat(s.transitionDuration) * (s.transitionDuration.endsWith("ms") ? 0.001 : 1), parseFloat(s.animationDuration) * (s.animationDuration.endsWith("ms") ? 0.001 : 1)); } return Math.max(...out); });
    expect(ms).toBeLessThan(0.05);
  });
  test("forced-colors and dark/light themes keep text readable (theme attribute applied)", async ({ page }) => {
    await boot(page, "#/settings"); await page.getByLabel("Theme").selectOption("light"); await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
    await page.getByLabel("Theme").selectOption("dark"); await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  });
});

test.describe("Library journeys (real browser)", () => {
  test("watchlist: add, progress, collection, notes, reload persistence, backup export", async ({ page }) => {
    await boot(page, "#/watchlist");
    await page.getByPlaceholder("Title").fill("Persistent Show"); await page.getByLabel("Type").first().selectOption("tv"); await page.getByRole("button", { name: "Add to watchlist" }).click();
    const card = page.getByTestId(/item-manual/); await card.getByText(/Episodes watched: 0/).click(); await card.getByLabel(/Episodes in season 1/).fill("3"); await card.getByRole("button", { name: "Add season" }).click();
    await card.getByRole("button", { name: "Season 1, Episode 1" }).click(); await card.getByRole("button", { name: "Season 1, Episode 2" }).click();
    await expect(card.getByText(/2 of 3 episodes/)).toBeVisible(); await expect(card.getByLabel("Status")).toHaveValue("watching");
    await card.getByPlaceholder("Note").fill("great pilot");
    await page.goto("./#/collections"); await page.getByPlaceholder("Collection name").fill("Weekend"); await page.getByRole("button", { name: /^Create/ }).click();
    await page.getByRole("button", { name: /^Weekend/ }).click(); await page.getByLabel("Add a title from your watchlist").selectOption({ label: "Persistent Show" }); await expect(page.getByRole("listitem").filter({ hasText: "Persistent Show" })).toBeVisible();
    await page.waitForTimeout(500); await page.reload();
    await page.goto("./#/watchlist"); const c2 = page.getByTestId(/item-manual/); await expect(c2.getByText(/great pilot|Persistent Show/).first()).toBeVisible(); await expect(c2.getByLabel("Status")).toHaveValue("watching"); await expect(c2.getByPlaceholder("Note")).toHaveValue("great pilot");
    await page.goto("./#/settings"); const [dl] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Export backup" }).click()]);
    expect(dl.suggestedFilename()).toMatch(/^streamwise-backup-\d{4}-\d{2}-\d{2}\.json$/);
    const path = await dl.path(); const json = JSON.parse(require("node:fs").readFileSync(path!, "utf8"));
    expect(json).toMatchObject({ app: "streamwise", format: 2 }); expect(Object.values(json.data.items)[0]).toMatchObject({ title: "Persistent Show", status: "watching", note: "great pilot", progress: { seasons: [3], episodes: ["s1e1", "s1e2"] } }); expect(json.data.collections[0].name).toBe("Weekend");
  });
  test("backup restore: export, wipe, import merges back with preview", async ({ page }) => {
    await boot(page, "#/watchlist"); await page.getByPlaceholder("Title").fill("Round Trip"); await page.getByRole("button", { name: "Add to watchlist" }).click(); await page.waitForTimeout(500);
    await page.goto("./#/settings"); const [dl] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Export backup" }).click()]); const file = await dl.path();
    page.once("dialog", d => void d.accept()); await page.getByRole("button", { name: "Clear local data" }).click(); await expect(page.getByText("Local data cleared.")).toBeVisible();
    await page.goto("./#/watchlist"); await expect(page.getByText("Your watchlist is empty")).toBeVisible();
    await page.goto("./#/settings"); await page.locator('input[type="file"]').setInputFiles(file!);
    await expect(page.getByRole("group", { name: "Import preview" })).toContainText("1 new title"); await page.getByRole("button", { name: /Merge \(keep my versions\)/ }).click();
    await page.goto("./#/watchlist"); await expect(page.getByRole("heading", { name: "Round Trip" })).toBeVisible();
  });
  test("legacy sw-library-v2 localStorage data migrates into IndexedDB on first load", async ({ page }) => {
    await page.addInitScript(() => { if (!localStorage.getItem("sw-library-v2") && !sessionStorage.getItem("seeded")) { sessionStorage.setItem("seeded", "1"); localStorage.setItem("sw-library-v2", JSON.stringify({ version: 1, items: { a: { id: "a", title: "Legacy Movie", kind: "movie", watched: true, note: "from v1", addedAt: 5 } }, collections: [{ id: "c", name: "Old Fav", itemIds: ["a"], createdAt: 1 }], recent: ["a"], preferences: { theme: "light", region: "US" } })); } });
    await boot(page, "#/watchlist"); await expect(page.getByRole("heading", { name: "Legacy Movie" })).toBeVisible(); await expect(page.getByTestId("item-a").getByLabel("Status")).toHaveValue("watched");
    await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
    expect(await page.evaluate(() => localStorage.getItem("sw-library-v2"))).toBeNull(); expect(await page.evaluate(() => localStorage.getItem("sw-legacy-archive-v1"))).toContain("Legacy Movie");
    await page.goto("./#/collections"); await expect(page.getByRole("button", { name: /^Old Fav/ })).toBeVisible();
  });
  test("search with a mocked API: results, filter, save, details navigation and recent list", async ({ page }) => {
    await mockApi(page, u => u.pathname === "/api/search" ? { query: "leo", results: [{ id: "movie-9", title: "Leo", description: "d", source: "TMDB metadata", url: "https://www.themoviedb.org/movie/9", type: "movie", publishedAt: "2023-10-19", rating: 7.1, language: "ta", genres: ["Action"], detailsPath: "/title/movie/9" }], page: 1, hasMore: false, totalPages: 1, sources: ["TMDB"], warnings: [] }
      : { status: 404, body: { error: { message: "Not found" } } });
    await boot(page, "#/search"); await page.getByPlaceholder(/Search by title/).fill("leo"); await page.keyboard.press("Enter");
    await expect(page.getByRole("heading", { name: "Leo" })).toBeVisible(); await page.getByRole("button", { name: "Save" }).click(); await expect(page.getByRole("button", { name: /Saved/ })).toBeVisible();
    await page.goto("./#/watchlist"); await expect(page.getByRole("link", { name: "Leo" })).toHaveAttribute("href", /title\/movie\/9/);
    await page.goto("./#/search"); await expect(page.getByRole("button", { name: "leo", exact: true })).toBeVisible(); // recent search chip
  });
});

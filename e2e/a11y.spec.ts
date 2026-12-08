import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { boot, mockApi } from "./helpers";

const ROUTES = ["", "#/search?q=leo", "#/watchlist", "#/collections", "#/calendar", "#/tools", "#/settings", "#/estimator", "#/about", "#/releases"];
const result = { query: "leo", results: [{ id: "movie-1", title: "Leo", description: "A film.", source: "TMDB metadata", url: "https://www.themoviedb.org/movie/1", type: "movie", publishedAt: "2023-10-19", rating: 7.1, language: "ta", genres: ["Action"], detailsPath: "/title/movie/1" }], page: 1, hasMore: false, totalPages: 1, sources: ["TMDB"], warnings: [] };

for (const theme of ["dark", "light"] as const) {
  for (const lang of ["en", "ta"] as const) {
    test(`axe: no serious/critical violations — ${theme} theme, ${lang}`, async ({ page }) => {
      await mockApi(page, u => u.pathname === "/api/search" ? result : u.pathname === "/api/calendar" ? { configured: true, truncated: false, items: [{ id: "movie-1", title: "Leo", kind: "movie", date: new Date().toISOString().slice(0, 8) + "15", detailsPath: "/title/movie/1" }] } : { status: 404, body: { error: { message: "nf" } } });
      await boot(page, "#/settings");
      await page.getByLabel("Interface language").selectOption(lang);
      await page.getByLabel(lang === "ta" ? "தீம்" : "Theme").selectOption(theme); await page.waitForTimeout(400);
      // give the library some content so list UIs are exercised
      await page.goto("./#/watchlist"); await page.getByPlaceholder(lang === "ta" ? "தலைப்பு" : "Title").fill("Seed Show"); await page.getByRole("button", { name: lang === "ta" ? "பட்டியலில் சேர்" : "Add to watchlist" }).click();
      const failures: Record<string, unknown> = {};
      for (const r of ROUTES) {
        await page.goto("./" + r); await page.waitForTimeout(450);
        const res = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
        const bad = res.violations.filter(v => v.impact === "serious" || v.impact === "critical").map(v => `${v.id} (${v.nodes.length}): ${v.nodes.slice(0, 2).map(n => n.target.join(" ")).join(" | ")}`);
        if (bad.length) failures[r || "home"] = bad;
      }
      expect(failures).toEqual({});
    });
  }
}

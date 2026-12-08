import { test, expect } from "@playwright/test";
import { boot, mockApi } from "./helpers";

test.describe("Content Security Policy (real browser)", () => {
  test("is present and blocks inline scripts and foreign images/connections", async ({ page }) => {
    await boot(page);
    const policy = await page.locator('meta[http-equiv="Content-Security-Policy"]').getAttribute("content");
    expect(policy).toContain("script-src 'self'"); expect(policy).toContain("object-src 'none'"); expect(policy).not.toContain("'unsafe-eval'"); expect(policy).not.toMatch(/script-src[^;]*unsafe-inline/);
    const results = await page.evaluate(async () => {
      const violations: string[] = []; document.addEventListener("securitypolicyviolation", e => violations.push(e.violatedDirective));
      const s = document.createElement("script"); s.textContent = "window.__inline = true"; document.head.appendChild(s);
      const img = new Image(); img.src = "https://example.com/tracker.png"; document.body.appendChild(img);
      let fetchBlocked = false; try { await fetch("https://example.com/collect"); } catch { fetchBlocked = true; }
      await new Promise(r => setTimeout(r, 300));
      return { inlineRan: (window as any).__inline === true, fetchBlocked, violations };
    });
    expect(results.inlineRan).toBe(false); expect(results.fetchBlocked).toBe(true);
    expect(results.violations).toEqual(expect.arrayContaining(["script-src-elem", "img-src", "connect-src"]));
  });

  test("normal use across pages triggers no CSP violations", async ({ page }) => {
    const bad: string[] = []; page.on("console", m => { if (/Content Security Policy|Refused to/i.test(m.text())) bad.push(m.text()); });
    await mockApi(page, u => u.pathname === "/api/search" ? { query: "x", results: [{ id: "movie-1", title: "Film", description: "d", source: "TMDB metadata", url: "https://www.themoviedb.org/movie/1", type: "movie", thumbnail: "https://image.tmdb.org/t/p/w342/x.jpg", detailsPath: "/title/movie/1" }], page: 1, hasMore: false, totalPages: 1, sources: ["TMDB"], warnings: [] } : { status: 404, body: { error: { message: "nf" } } });
    for (const h of ["", "#/search?q=x", "#/watchlist", "#/collections", "#/calendar", "#/tools", "#/settings", "#/estimator"]) { await page.goto("./" + h); await page.waitForTimeout(400); }
    expect(bad).toEqual([]);
  });

  test("hostile data cannot inject markup or unsafe links", async ({ page }) => {
    await mockApi(page, () => ({ query: "x", results: [{ id: "movie-9", title: "<img src=x onerror=window.__pwned=1>", description: "<script>window.__pwned=1</script>", source: "TMDB metadata", url: "javascript:window.__pwned=1", type: "movie", detailsPath: "/title/movie/9" },
      { id: "movie-10", title: "Evil host", description: "d", source: "TMDB metadata", url: "https://evil.example/phish", type: "movie" }], page: 1, hasMore: false, totalPages: 1, sources: ["TMDB"], warnings: [] }));
    await page.goto("./#/search?q=x");
    await expect(page.getByRole("heading", { name: "<img src=x onerror=window.__pwned=1>" })).toBeVisible(); // rendered as text
    expect(await page.evaluate(() => (window as any).__pwned)).toBeUndefined();
    expect(await page.locator('a[href^="javascript:"]').count()).toBe(0); expect(await page.locator('a[href*="evil.example"]').count()).toBe(0);
    for (const a of await page.locator('a[target="_blank"]').all()) expect(await a.getAttribute("rel")).toContain("noopener");
  });
});

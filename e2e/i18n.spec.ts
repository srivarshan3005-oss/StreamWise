import { test, expect } from "@playwright/test";
import { boot } from "./helpers";

// Words that legitimately stay in Latin script in the Tamil UI (brands, units, technical terms, language names).
const ALLOWED = new Set(["streamwise", "tmdb", "youtube", "indexeddb", "localstorage", "english", "tamil", "kbps", "gb", "mb", "ai", "json", "sd", "hd", "dm", "sans", "space", "grotesk", "noto", "sil", "open", "font", "license", "mp4", "drm", "api", "issue", "hindi", "malayalam", "telugu", "kannada", "japanese", "korean", "anime", "ta", "en", "hi", "ml", "te", "kn", "ja", "ko", "in", "us", "gb", "ca", "au", "v2", "kb", "stream", "wise", "data"]);
const ROUTES = ["", "#/search", "#/watchlist", "#/collections", "#/calendar", "#/tools", "#/settings", "#/estimator", "#/about", "#/releases"];

test("Tamil mode leaves no untranslated English UI text on any page", async ({ page }) => {
  await boot(page, "#/settings");
  await page.getByLabel("Interface language").selectOption("ta"); await page.waitForTimeout(500);
  const leftovers: Record<string, string[]> = {};
  for (const r of ROUTES) {
    await page.goto("./" + r); await page.waitForTimeout(500);
    const words = await page.evaluate(() => {
      const out: string[] = []; const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      for (let n = w.nextNode(); n; n = w.nextNode()) { const el = n.parentElement; if (!el || ["SCRIPT", "STYLE", "OPTION"].includes(el.tagName)) continue; out.push(n.textContent ?? ""); }
      for (const el of Array.from(document.querySelectorAll("[aria-label],[placeholder],[title]"))) out.push(el.getAttribute("aria-label") ?? "", el.getAttribute("placeholder") ?? "", el.getAttribute("title") ?? "");
      return out.join(" ").match(/[A-Za-z][A-Za-z'’]{2,}/g) ?? [];
    });
    const bad = [...new Set(words.filter(x => !ALLOWED.has(x.toLowerCase())))]; if (bad.length) leftovers[r || "home"] = bad;
  }
  expect(leftovers).toEqual({});
});

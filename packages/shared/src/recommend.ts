/** Deterministic, rule-based recommendations. NOT AI: every score is a sum of visible, explainable rules. */
import type { LibraryItem, LibraryState, MediaKind } from "./library.js";

export type ReasonCode = "continue" | "genre" | "language" | "kind" | "similar" | "collection" | "mood" | "unwatched" | "newer";
export interface Reason { code: ReasonCode; value?: string }
export interface Recommendation { item: LibraryItem; score: number; reasons: Reason[] }

/** Mood → genre names (matched case-insensitively against item genres). Editable, transparent mapping. */
export const MOOD_GENRES: Record<string, string[]> = {
  "feel-good": ["comedy", "family", "romance", "animation", "music"], "mind-bending": ["mystery", "science fiction", "sci-fi", "thriller"],
  laugh: ["comedy"], thrill: ["thriller", "crime", "action", "horror"], music: ["music", "musical"],
};
const lc = (s: string) => s.toLocaleLowerCase();

export interface RecommendOptions { mood?: string; kind?: MediaKind | "all"; maxRuntime?: number; limit?: number; includeWatched?: boolean }
export function recommend(s: LibraryState, o: RecommendOptions = {}): Recommendation[] {
  const p = s.preferences;
  const prefGenres = new Set(p.genres.map(lc)), excluded = new Set(p.excludedGenres.map(lc)), prefLang = new Set(p.languages.map(lc));
  const moodGenres = new Set((o.mood ? MOOD_GENRES[lc(o.mood)] ?? [] : []).map(lc));
  const items = Object.values(s.items);
  const loved = items.filter(i => i.watched && (i.rating ?? 0) >= 8); // titles the user rated highly
  const startedCollections = s.collections.filter(c => c.itemIds.some(id => s.items[id]?.status === "watched" || s.items[id]?.status === "watching"));
  const out: Recommendation[] = [];
  for (const it of items) {
    if (!o.includeWatched && (it.status === "watched" || it.status === "dropped")) continue;
    if (o.kind && o.kind !== "all" && it.kind !== o.kind) continue;
    if (o.maxRuntime && it.runtimeMinutes && it.runtimeMinutes > o.maxRuntime) continue;
    const g = it.genres.map(lc);
    if (g.some(x => excluded.has(x))) continue;
    let score = 0; const reasons: Reason[] = [];
    if (it.status === "watching") { score += 5; reasons.push({ code: "continue" }); }
    const gm = it.genres.filter(x => prefGenres.has(lc(x))); if (gm.length) { score += 3 * Math.min(gm.length, 2); reasons.push({ code: "genre", value: gm.slice(0, 2).join(", ") }); }
    const mm = it.genres.filter(x => moodGenres.has(lc(x))); if (mm.length) { score += 3; reasons.push({ code: "mood", value: o.mood }); }
    if (it.language && prefLang.has(it.language)) { score += 2; reasons.push({ code: "language", value: it.language }); }
    if (p.kinds.includes(it.kind)) { score += 2; reasons.push({ code: "kind", value: it.kind }); }
    const sim = loved.find(l => l.id !== it.id && l.genres.some(x => g.includes(lc(x))));
    if (sim) { score += 2; reasons.push({ code: "similar", value: sim.title }); }
    const col = startedCollections.find(c => c.itemIds.includes(it.id)); if (col) { score += 1; reasons.push({ code: "collection", value: col.name }); }
    if (!reasons.length) reasons.push({ code: "unwatched" });
    if (it.releaseDate && it.releaseDate.slice(0, 4) >= String(new Date().getFullYear() - 2)) { score += 0.5; reasons.push({ code: "newer" }); }
    out.push({ item: it, score, reasons });
  }
  return out.sort((a, b) => b.score - a.score || a.item.addedAt - b.item.addedAt || a.item.id.localeCompare(b.item.id)).slice(0, o.limit ?? 12);
}

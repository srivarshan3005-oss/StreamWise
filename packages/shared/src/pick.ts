import type { LibraryItem, LibraryState, MediaKind } from "./library.js";

export type Rng = () => number;
/** Uniform random in [0,1) using the platform CSPRNG when available (no modulo bias for our small ranges). */
export const secureRandom: Rng = () => {
  const c = (globalThis as any).crypto;
  if (c?.getRandomValues) { const a = new Uint32Array(2); c.getRandomValues(a); return (a[0] * 2 ** 21 + (a[1] >>> 11)) / 2 ** 53; }
  return Math.random();
};
export interface PickOptions { collectionId?: string; kind?: MediaKind | "all"; includeWatched?: boolean; maxRuntime?: number }
export function eligibleForPick(s: LibraryState, o: PickOptions = {}): LibraryItem[] {
  const ids = o.collectionId ? new Set(s.collections.find(c => c.id === o.collectionId)?.itemIds ?? []) : null;
  return Object.values(s.items).filter(i => (!ids || ids.has(i.id)) && (o.includeWatched || (i.status !== "watched" && i.status !== "dropped"))
    && (!o.kind || o.kind === "all" || i.kind === o.kind) && (!o.maxRuntime || !i.runtimeMinutes || i.runtimeMinutes <= o.maxRuntime));
}
export function pickRandom<T>(list: readonly T[], rng: Rng = secureRandom): T | null { return list.length ? list[Math.min(list.length - 1, Math.floor(rng() * list.length))] : null; }
export interface Tally { winners: string[]; winner: string | null; counts: Record<string, number>; tie: boolean }
/** One vote per voter. Ties are broken by an unbiased random draw among the leaders (and reported as a tie). */
export function tallyVotes(candidates: readonly string[], votes: Record<string, string>, rng: Rng = secureRandom): Tally {
  const counts: Record<string, number> = Object.fromEntries(candidates.map(c => [c, 0]));
  for (const c of Object.values(votes)) if (c in counts) counts[c]++;
  const max = Math.max(0, ...Object.values(counts));
  const winners = max === 0 ? [] : candidates.filter(c => counts[c] === max);
  return { winners, winner: pickRandom(winners, rng), counts, tie: winners.length > 1 };
}

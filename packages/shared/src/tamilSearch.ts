/** Safe whitespace normalization; Tamil Unicode code points are preserved. */
export function normalizeQuery(query: string): string {
  return query.normalize("NFC").trim().replace(/\s+/gu, " ");
}
/** Case-folding is useful for Latin text and leaves Tamil characters intact. */
export function comparableQuery(query: string): string {
  return normalizeQuery(query).toLocaleLowerCase("en-US");
}
const variants: Record<string, string[]> = {
  "விக்ரம்": ["vikram", "vikram tamil movie"],
  "தமிழ் பாடல்கள்": ["tamil songs", "tamil paadalgal"],
  "அனிருத்": ["anirudh", "anirudh ravichander"],
};
/** Returns reliable, explicitly configured equivalents; otherwise preserves input. */
export function queryVariants(query: string): string[] {
  const normalized = normalizeQuery(query);
  if (!normalized) return [];
  const match = Object.entries(variants).find(([ta, forms]) =>
    comparableQuery(ta) === comparableQuery(normalized) ||
    forms.some(form => comparableQuery(form) === comparableQuery(normalized)));
  return match ? [...new Set([normalized, match[0], ...match[1]])] : [normalized];
}

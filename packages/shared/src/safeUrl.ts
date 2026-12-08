/** Hosts StreamWise may link out to. Matching is exact or on a dot boundary (so "evil-youtube.com" never matches "youtube.com"). */
export const ALLOWED_LINK_HOSTS = ["themoviedb.org", "youtube.com", "youtu.be", "google.com", "justwatch.com"] as const;
const hostAllowed = (h: string) => ALLOWED_LINK_HOSTS.some(a => h === a || h.endsWith(`.${a}`));
/** Returns a normalised https URL for an allowed host, or undefined. Rejects other schemes, credentials, ports and unknown hosts. */
export function safeExternalHref(url: unknown): string | undefined {
  if (typeof url !== "string" || url.length > 2000) return undefined;
  try {
    const u = new URL(url);
    if (u.protocol !== "https:" || u.username || u.password || (u.port && u.port !== "443") || !hostAllowed(u.hostname.toLowerCase())) return undefined;
    return u.href;
  } catch { return undefined; }
}
/** Image hosts allowed for posters/logos (also mirrored in the page's Content-Security-Policy). */
export const ALLOWED_IMAGE_HOSTS = ["image.tmdb.org", "i.ytimg.com"] as const;
export function safeImageSrc(url: unknown): string | undefined {
  if (typeof url !== "string") return undefined;
  try { const u = new URL(url); return u.protocol === "https:" && !u.username && !u.password && (ALLOWED_IMAGE_HOSTS as readonly string[]).includes(u.hostname) ? u.href : undefined; } catch { return undefined; }
}

import type { Context } from "hono";
export function jsonError(c: Context, status: number, code: string, message: string) {
  return c.json({ error: { code, message } }, status as 400);
}
export function safeExternalUrl(url: string): boolean {
  try { const parsed = new URL(url); return parsed.protocol === "https:" && ["www.youtube.com","youtube.com","youtu.be","www.themoviedb.org","www.justwatch.com"].includes(parsed.hostname); }
  catch { return false; }
}

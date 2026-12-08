/* StreamWise service worker (generated into dist/sw.js at build time; placeholders are replaced by the Vite plugin).
 * Strategy: precache the app shell; serve it cache-first so the app starts offline. Only same-origin GET requests inside the
 * scope are handled. Cross-origin requests (TMDB, YouTube, images) and anything under /api/ are never intercepted or cached. */
const VERSION = "__SW_VERSION__";
const FILES = __SW_FILES__;
const PREFIX = "streamwise-shell-";
const CACHE = PREFIX + VERSION;
const scopeUrl = () => new URL(self.registration.scope);

self.addEventListener("install", event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(FILES.map(f => new Request(new URL(f, self.registration.scope), { cache: "reload" })))));
  // No skipWaiting() here: the page shows an "update available" prompt and sends SKIP_WAITING so users are never switched mid-task.
});
self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) if (key.startsWith(PREFIX) && key !== CACHE) await caches.delete(key);
    await self.clients.claim();
  })());
});
self.addEventListener("message", event => { if (event.data && event.data.type === "SKIP_WAITING") self.skipWaiting(); if (event.data && event.data.type === "GET_VERSION" && event.ports[0]) event.ports[0].postMessage(VERSION); });

self.addEventListener("fetch", event => {
  const req = event.request, url = new URL(req.url);
  if (req.method !== "GET" || url.origin !== self.location.origin || !url.pathname.startsWith(scopeUrl().pathname) || url.pathname.includes("/api/")) return;
  if (req.mode === "navigate") {
    event.respondWith((async () => (await caches.match(new URL("index.html", self.registration.scope), { cacheName: CACHE })) || fetch(req))());
    return;
  }
  event.respondWith((async () => {
    const cached = await caches.match(req, { cacheName: CACHE, ignoreSearch: true });
    if (cached) return cached;
    try { return await fetch(req); } catch { return new Response("Offline and not cached.", { status: 503, statusText: "Offline", headers: { "Content-Type": "text/plain; charset=utf-8" } }); }
  })());
});

// Tiny static server for E2E: serves E2E_DIST (default e2e/.dist) under /StreamWise/ exactly like GitHub Pages (no SPA fallback, no custom headers).
import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import { extname, join, normalize, resolve } from "node:path";
import { fileURLToPath } from "node:url";
const root = resolve(process.env.E2E_DIST ?? join(fileURLToPath(new URL(".", import.meta.url)), ".dist"));
const port = Number(process.env.E2E_PORT ?? 4173), base = process.env.E2E_BASE ?? "/StreamWise/", spa = process.env.E2E_SPA === "1";
const types = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".json": "application/json", ".webmanifest": "application/manifest+json", ".png": "image/png", ".svg": "image/svg+xml", ".ico": "image/x-icon" };
createServer(async (req, res) => {
  try {
    const url = new URL(req.url ?? "/", "http://x"); let p = decodeURIComponent(url.pathname);
    if (p === "/" && base !== "/") { res.writeHead(302, { Location: base }); return res.end(); }
    if (!p.startsWith(base)) { res.writeHead(404); return res.end("Not found"); }
    p = p.slice(base.length) || "index.html"; if (p.endsWith("/")) p += "index.html";
    const file = normalize(join(root, p)); if (!file.startsWith(root)) { res.writeHead(403); return res.end(); }
    let s = await stat(file).catch(() => null); let target = file; if ((!s || !s.isFile()) && spa && !extname(p)) { target = join(root, "index.html"); s = await stat(target); } if (!s || !s.isFile()) throw new Error("nf");
    res.writeHead(200, { "Content-Type": types[extname(target)] ?? "application/octet-stream", "Cache-Control": file.endsWith("sw.js") ? "no-cache" : "max-age=0" });
    res.end(await readFile(target));
  } catch { res.writeHead(404, { "Content-Type": "text/plain" }); res.end("Not found"); }
}).listen(port, "127.0.0.1", () => console.log(`E2E server on http://127.0.0.1:${port}${base}`));

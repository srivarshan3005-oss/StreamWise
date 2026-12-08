import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import { createHash } from "node:crypto";
import { readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join, relative, sep } from "node:path";

/** Emits dist/sw.js from src/sw/sw.js with the list of built files and a content hash, so every deploy gets a new cache version. */
function serviceWorker(): Plugin {
  let outDir = "dist", root = process.cwd();
  const walk = (dir: string): string[] => readdirSync(dir).flatMap(n => { const p = join(dir, n); return statSync(p).isDirectory() ? walk(p) : [p]; });
  return {
    name: "streamwise-sw", apply: "build",
    configResolved(c) { outDir = join(c.root, c.build.outDir); root = c.root; },
    closeBundle() {
      const files = walk(outDir).map(p => relative(outDir, p).split(sep).join("/")).filter(f => f !== "sw.js" && !f.endsWith(".map")).sort();
      const hash = createHash("sha256"); for (const f of files) { hash.update(f); hash.update(readFileSync(join(outDir, f))); }
      const version = hash.digest("hex").slice(0, 12);
      const list = ["./", ...files];
      writeFileSync(join(outDir, "sw.js"), readFileSync(join(root, "src/sw/sw.js"), "utf8").replace("__SW_VERSION__", version).replace("__SW_FILES__", JSON.stringify(list)));
    },
  };
}
/** GitHub Pages cannot send response headers, so the production build embeds a Content-Security-Policy <meta>. (Dev server is left unrestricted for HMR.)
 *  Not expressible in a meta tag: frame-ancestors / report-uri — documented in docs/SECURITY.md. */
function csp(): Plugin {
  return {
    name: "streamwise-csp",
    transformIndexHtml: { order: "post", handler(html, ctx) {
      if (!ctx.bundle) return html;
      let api = ""; try { if (process.env.VITE_API_BASE_URL) api = new URL(process.env.VITE_API_BASE_URL).origin; } catch { /* invalid URL: no API origin allowed */ }
      const policy = ["default-src 'self'", "script-src 'self'", "style-src 'self'", "style-src-attr 'unsafe-inline'", "img-src 'self' data: https://image.tmdb.org https://i.ytimg.com",
        `connect-src 'self'${api ? ` ${api}` : ""}`, "font-src 'self'", "manifest-src 'self'", "worker-src 'self'", "object-src 'none'", "base-uri 'self'", "form-action 'self'"].join("; ");
      return html.replace("<head>", `<head><meta http-equiv="Content-Security-Policy" content="${policy}"/><meta name="referrer" content="no-referrer"/>`);
    } },
  };
}
// GitHub Pages serves the project at /StreamWise/. Override with VITE_BASE for other hosts.
export default defineConfig({ base: process.env.VITE_BASE ?? "/StreamWise/", build: { rollupOptions: { output: { manualChunks: { react: ["react", "react-dom", "react-router-dom"] } } } },
  plugins: [react(), csp(), serviceWorker()], server: { port: 5173 }, preview: { port: 4173 } });

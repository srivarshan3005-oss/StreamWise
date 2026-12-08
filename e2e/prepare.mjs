// Copies the built web app into e2e/.dist so tests can modify it (update-flow test) without touching apps/web/dist.
import { cpSync, existsSync, rmSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
const here = fileURLToPath(new URL(".", import.meta.url)), src = join(here, "..", "apps", "web", "dist"), dst = join(here, ".dist");
if (!existsSync(join(src, "index.html"))) { console.error("apps/web/dist is missing. Run the e2e build first (npm run e2e)."); process.exit(1); }
rmSync(dst, { recursive: true, force: true }); cpSync(src, dst, { recursive: true }); console.log("Prepared e2e/.dist");

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { IndexedDbStore, LEGACY_KEYS, LocalStorageStore, bootLibrary, classifyStorageError, emptyLibrary, type BootResult, type LibraryState, type LibraryStore } from "@streamwise/shared";

const ARCHIVE_KEY = "sw-legacy-archive-v1";
const SAVE_DELAY_MS = 200;

type Ctx = {
  lib: LibraryState;
  /** Applies a pure transition. Returns an error message if the transition threw, otherwise null. */
  update: (fn: (s: LibraryState) => LibraryState) => string | null;
  replace: (s: LibraryState) => void;
  /** Deletes everything this app stored in the browser (IndexedDB, fallback storage and legacy keys). */
  resetAll: () => Promise<void>;
  saveError: string; warnings: string[]; storage: LibraryStore["kind"]; canPersist: boolean;
};
const C = createContext<Ctx | null>(null);

export function applyPreferences(p: LibraryState["preferences"]) {
  const dark = p.theme === "system" ? matchMedia("(prefers-color-scheme: dark)").matches : p.theme === "dark";
  const root = document.documentElement;
  root.dataset.theme = dark ? "dark" : "light"; root.dataset.lowData = String(p.lowData); root.lang = p.uiLanguage;
  try { localStorage.setItem("sw-low-data", String(p.lowData)); } catch { /* storage blocked */ } // read by a few components
}

const legacyGet = (k: string) => { try { return localStorage.getItem(k); } catch { return null; } };

async function openStore(): Promise<{ store: LibraryStore; boot: BootResult }> {
  if (typeof indexedDB !== "undefined") {
    const store = new IndexedDbStore(indexedDB);
    const boot = await bootLibrary(store, legacyGet);
    if (boot.loadError?.code !== "unavailable") return { store, boot };
  }
  const store = new LocalStorageStore(localStorage);
  return { store, boot: await bootLibrary(store, legacyGet) };
}

/** After migrated data has been written AND read back, keep a copy of the old library under an archive key (never silently deleted). */
function archiveLegacy() {
  try {
    const old = localStorage.getItem(LEGACY_KEYS.library); if (old === null) return;
    localStorage.setItem(ARCHIVE_KEY, JSON.stringify({ archivedAt: new Date().toISOString(), library: old }));
    localStorage.removeItem(LEGACY_KEYS.library);
  } catch { /* leave legacy data where it is */ }
}

export function LibraryProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState<null | { store: LibraryStore; boot: BootResult }>(null);
  useEffect(() => { let alive = true; void openStore().then(r => { if (alive) { if (r.boot.legacyVerified) archiveLegacy(); setReady(r); } }); return () => { alive = false; }; }, []);
  if (!ready) return <div className="boot-loading" role="status" aria-live="polite">Loading your library…</div>;
  return <Loaded store={ready.store} boot={ready.boot}>{children}</Loaded>;
}

function Loaded({ store, boot, children }: { store: LibraryStore; boot: BootResult; children: ReactNode }) {
  const [lib, setLib] = useState<LibraryState>(boot.state);
  const [saveError, setSaveError] = useState(boot.loadError ? boot.loadError.message : "");
  const [canPersist, setCanPersist] = useState(boot.canPersist);
  const latest = useRef(lib); const saved = useRef<LibraryState | null>(boot.canPersist ? boot.state : null);
  const chain = useRef<Promise<void>>(Promise.resolve());

  const flush = useCallback(() => {
    const target = latest.current;
    chain.current = chain.current.then(async () => {
      if (saved.current === target) return;
      try { await store.save(target); saved.current = target; setSaveError(""); }
      catch (e) { setSaveError(classifyStorageError(e).message + " Recent changes may be lost on reload — export a backup."); }
    });
    return chain.current;
  }, [store]);

  useEffect(() => {
    applyPreferences(lib.preferences);
    if (!canPersist) return;
    const t = setTimeout(() => void flush(), SAVE_DELAY_MS);
    return () => clearTimeout(t);
  }, [lib, canPersist, flush]);
  useEffect(() => {
    const onHide = () => { if (document.visibilityState === "hidden" && canPersist) void flush(); };
    document.addEventListener("visibilitychange", onHide); window.addEventListener("pagehide", onHide as () => void);
    return () => { document.removeEventListener("visibilitychange", onHide); window.removeEventListener("pagehide", onHide as () => void); };
  }, [canPersist, flush]);

  const update = useCallback((fn: (s: LibraryState) => LibraryState) => {
    try { const next = fn(latest.current); if (next !== latest.current) { latest.current = next; setLib(next); } return null; }
    catch (e) { return e instanceof Error ? e.message : "Action failed."; }
  }, []);
  const replace = useCallback((s: LibraryState) => { latest.current = s; setLib(s); }, []);
  const resetAll = useCallback(async () => {
    await chain.current.catch(() => undefined);
    await store.clear();
    for (const k of [...Object.values(LEGACY_KEYS), ARCHIVE_KEY, "sw-recent-searches-v1"]) { try { localStorage.removeItem(k); } catch { /* ignore */ } }
    const fresh = emptyLibrary(); latest.current = fresh; saved.current = null; setLib(fresh); setCanPersist(true); setSaveError("");
  }, [store]);

  const value = useMemo<Ctx>(() => ({ lib, update, replace, resetAll, saveError, warnings: boot.warnings, storage: store.kind, canPersist }),
    [lib, update, replace, resetAll, saveError, boot.warnings, store.kind, canPersist]);
  return <C.Provider value={value}>{children}</C.Provider>;
}
export function useLibrary() { const c = useContext(C); if (!c) throw new Error("LibraryProvider missing"); return c; }

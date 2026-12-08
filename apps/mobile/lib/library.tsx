import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Appearance } from "react-native";
import { storage as AsyncStorage } from "./storage";
import { AsyncKeyValueStore, LEGACY_KEYS, bootLibrary, classifyStorageError, emptyLibrary, translatorFor, type BootResult, type LibraryState, type Translator } from "@streamwise/shared";

const SAVE_DELAY_MS = 250;
type Ctx = { lib: LibraryState; update: (fn: (s: LibraryState) => LibraryState) => string | null; replace: (s: LibraryState) => void; resetAll: () => Promise<void>; saveError: string; warnings: string[]; canPersist: boolean; t: Translator; dark: boolean };
const C = createContext<Ctx | null>(null);
const store = new AsyncKeyValueStore(AsyncStorage);

async function boot(): Promise<BootResult> {
  // The previous mobile build stored only a "lowData" flag; bootLibrary migrates it through the shared legacy-key map.
  const legacy: Record<string, string | null> = {};
  try { legacy[LEGACY_KEYS.lowData] = await AsyncStorage.getItem("lowData"); } catch { /* ignore */ }
  return bootLibrary(store, k => legacy[k] ?? null);
}

export function LibraryProvider({ children }: { children: ReactNode }) {
  const [b, setB] = useState<BootResult | null>(null);
  useEffect(() => { let alive = true; void boot().then(r => { if (alive) setB(r); }); return () => { alive = false; }; }, []);
  if (!b) return null; // splash screen stays visible; the library loads in a few milliseconds
  return <Loaded boot={b}>{children}</Loaded>;
}

function Loaded({ boot: b, children }: { boot: BootResult; children: ReactNode }) {
  const [lib, setLib] = useState<LibraryState>(b.state); const [saveError, setSaveError] = useState(b.loadError?.message ?? ""); const [canPersist, setCanPersist] = useState(b.canPersist);
  const latest = useRef(lib); const saved = useRef<LibraryState | null>(b.canPersist ? b.state : null); const chain = useRef<Promise<void>>(Promise.resolve());
  const [scheme, setScheme] = useState(Appearance.getColorScheme());
  useEffect(() => { const sub = Appearance.addChangeListener(({ colorScheme }) => setScheme(colorScheme)); return () => sub.remove(); }, []);
  const flush = useCallback(() => { const target = latest.current; chain.current = chain.current.then(async () => { if (saved.current === target) return;
    try { await store.save(target); saved.current = target; setSaveError(""); } catch (e) { setSaveError(classifyStorageError(e).message); } }); return chain.current; }, []);
  useEffect(() => { if (!canPersist) return; const t = setTimeout(() => void flush(), SAVE_DELAY_MS); return () => clearTimeout(t); }, [lib, canPersist, flush]);
  const update = useCallback((fn: (s: LibraryState) => LibraryState) => { try { const next = fn(latest.current); if (next !== latest.current) { latest.current = next; setLib(next); } return null; } catch (e) { return e instanceof Error ? e.message : "Action failed."; } }, []);
  const replace = useCallback((s: LibraryState) => { latest.current = s; setLib(s); }, []);
  const resetAll = useCallback(async () => { await chain.current.catch(() => undefined); await store.clear(); try { await AsyncStorage.removeItem("lowData"); } catch { /* ignore */ } const f = emptyLibrary(); latest.current = f; saved.current = null; setLib(f); setCanPersist(true); setSaveError(""); }, []);
  const t = useMemo(() => translatorFor(lib.preferences.uiLanguage), [lib.preferences.uiLanguage]);
  const p = lib.preferences.theme; const dark = p === "system" ? scheme !== "light" : p === "dark";
  const value = useMemo<Ctx>(() => ({ lib, update, replace, resetAll, saveError, warnings: b.warnings, canPersist, t, dark }), [lib, update, replace, resetAll, saveError, b.warnings, canPersist, t, dark]);
  return <C.Provider value={value}>{children}</C.Provider>;
}
export function useLibrary() { const c = useContext(C); if (!c) throw new Error("LibraryProvider missing"); return c; }
export const useT = () => useLibrary().t;

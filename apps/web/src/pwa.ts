import { useEffect, useState } from "react";

type BeforeInstallPromptEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: "accepted" | "dismissed" }> };
interface PwaState { online: boolean; updateReady: boolean; offlineReady: boolean; canInstall: boolean; iosHint: boolean }
let state: PwaState = { online: typeof navigator === "undefined" ? true : navigator.onLine, updateReady: false, offlineReady: false, canInstall: false, iosHint: false };
let waiting: ServiceWorker | null = null; let userRequestedUpdate = false; let deferred: BeforeInstallPromptEvent | null = null; let started = false;
const listeners = new Set<() => void>();
const set = (p: Partial<PwaState>) => { state = { ...state, ...p }; listeners.forEach(l => l()); };

const isStandalone = () => window.matchMedia?.("(display-mode: standalone)").matches || (navigator as unknown as { standalone?: boolean }).standalone === true;
const isIos = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);

/** Registers the service worker (production only) and wires online/offline, update and install signals. Safe to call more than once. */
export function startPwa(baseUrl: string = import.meta.env.BASE_URL, prod: boolean = import.meta.env.PROD) {
  if (started || typeof window === "undefined") return; started = true;
  window.addEventListener("online", () => set({ online: true })); window.addEventListener("offline", () => set({ online: false }));
  window.addEventListener("beforeinstallprompt", e => { e.preventDefault(); deferred = e as BeforeInstallPromptEvent; if (!isStandalone()) set({ canInstall: true }); });
  window.addEventListener("appinstalled", () => { deferred = null; set({ canInstall: false, iosHint: false }); });
  if (isIos() && !isStandalone()) set({ iosHint: true });
  if (!prod || !("serviceWorker" in navigator)) return;
  // Reload only when the user accepted an update. (The first install also fires controllerchange via clients.claim(); that must not reload.)
  let reloading = false;
  navigator.serviceWorker.addEventListener("controllerchange", () => { if (userRequestedUpdate && !reloading) { reloading = true; location.reload(); } });
  navigator.serviceWorker.register(`${baseUrl}sw.js`, { scope: baseUrl }).then(reg => {
    const flagWaiting = (w: ServiceWorker) => { waiting = w; set({ updateReady: true }); };
    if (reg.waiting && navigator.serviceWorker.controller) flagWaiting(reg.waiting);
    reg.addEventListener("updatefound", () => { const w = reg.installing; w?.addEventListener("statechange", () => {
      if (w.state === "installed") { if (navigator.serviceWorker.controller) flagWaiting(w); else set({ offlineReady: true }); } }); });
    const check = () => { if (navigator.onLine) void reg.update().catch(() => undefined); };
    document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") check(); }); setInterval(check, 60 * 60 * 1000);
  }).catch(() => undefined); // registration failure is non-fatal: the app still works online
}
export const applyUpdate = () => { userRequestedUpdate = true; waiting?.postMessage({ type: "SKIP_WAITING" }); };
export const promptInstall = async () => { if (!deferred) return; const d = deferred; deferred = null; set({ canInstall: false }); await d.prompt(); await d.userChoice.catch(() => undefined); };
export const dismiss = (what: "offlineReady" | "iosHint" | "canInstall") => set({ [what]: false } as Partial<PwaState>);
export function usePwa(): PwaState { const [, force] = useState(0); useEffect(() => { const l = () => force(n => n + 1); listeners.add(l); return () => { listeners.delete(l); }; }, []); return state; }
/** Test helper. */
export const __resetPwaForTests = () => { started = false; userRequestedUpdate = false; waiting = null; deferred = null; state = { online: true, updateReady: false, offlineReady: false, canInstall: false, iosHint: false }; };

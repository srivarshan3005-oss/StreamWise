import { useState } from "react";
import { Globe, Moon, ShieldCheck, Trash2, Wifi } from "lucide-react";
import { setPreferences, type MediaKind } from "@streamwise/shared";
import { useT } from "../hooks/useT";
import BackupPanel from "../components/BackupPanel";
import { useLibrary } from "../state/library";
const REGIONS: Array<[string, string]> = [["IN", "India"], ["US", "United States"], ["GB", "United Kingdom"], ["CA", "Canada"], ["AU", "Australia"]];
const KINDS: MediaKind[] = ["movie", "tv", "anime", "documentary", "video"];
export default function Settings() {
  const { lib, update, resetAll, saveError, warnings, storage, canPersist } = useLibrary(); const p = lib.preferences; const [notice, setNotice] = useState(""); const t = useT();
  const csv = (v: string, n = 30) => [...new Set(v.split(",").map(x => x.trim().normalize("NFC").slice(0, 40)).filter(Boolean))].slice(0, n);
  return <main className="content-page">
    <div className="page-intro"><p className="eyebrow">{t("set.eyebrow")}</p><h1>{t("set.title")}</h1><p>{t("set.sub")}</p></div>
    {saveError && <div className="notice error-state" role="alert">{saveError}</div>}
    {warnings.length > 0 && <div className="notice" role="status"><strong>{t("set.notes")}</strong> {warnings.slice(0, 5).join(" ")}</div>}
    {!canPersist && <div className="notice error-state" role="alert">{t("set.paused")}</div>}
    <div className="settings-list">
      <div className="setting-row glass"><span className="setting-icon"><Globe /></span><div><strong>{t("set.language")}</strong><p>{t("set.languageHint")}</p>
        <select aria-label={t("set.language")} value={p.uiLanguage} onChange={e => update(s => setPreferences(s, { uiLanguage: e.target.value === "ta" ? "ta" : "en" }))}><option value="en">English</option><option value="ta">தமிழ்</option></select></div></div>
      <div className="setting-row glass"><span className="setting-icon"><ShieldCheck /></span><div><strong>{t("set.genres")}</strong><p>{t("set.genresHint")}</p>
        <input aria-label={t("set.genres")} defaultValue={p.genres.join(", ")} key={"g" + p.genres.join()} onBlur={e => update(s => setPreferences(s, { genres: csv(e.target.value) }))} />
        <p>{t("set.excluded")}</p><input aria-label={t("set.excluded")} defaultValue={p.excludedGenres.join(", ")} key={"x" + p.excludedGenres.join()} onBlur={e => update(s => setPreferences(s, { excludedGenres: csv(e.target.value) }))} />
        <p>{t("set.languages")} — {t("set.languagesHint")}</p><input aria-label={t("set.languages")} defaultValue={p.languages.join(", ")} key={"l" + p.languages.join()} onBlur={e => update(s => setPreferences(s, { languages: csv(e.target.value, 10).map(x => x.toLowerCase()).filter(x => /^[a-z]{2,3}$/.test(x)) }))} /></div></div>
      <div className="setting-row glass"><span className="setting-icon"><Moon /></span><div><strong>{t("set.theme")}</strong><p>{t("set.themeHint")}</p>
        <select aria-label={t("set.theme")} value={p.theme} onChange={e => update(s => setPreferences(s, { theme: e.target.value as typeof p.theme }))}><option value="dark">{t("set.dark")}</option><option value="light">{t("set.light")}</option><option value="system">{t("set.system")}</option></select></div></div>
      <div className="setting-row glass"><span className="setting-icon"><Wifi /></span><div><strong>{t("set.lowData")}</strong><p>{t("set.lowDataHint")}</p></div>
        <button role="switch" aria-checked={p.lowData} aria-label={t("set.lowData")} className={`toggle ${p.lowData ? "on" : ""}`} onClick={() => update(s => setPreferences(s, { lowData: !p.lowData }))}><span /></button></div>
      <div className="setting-row glass"><span className="setting-icon"><Globe /></span><div><strong>{t("set.region")}</strong><p>{t("set.regionHint")}</p>
        <select aria-label={t("set.region")} value={p.region} onChange={e => update(s => setPreferences(s, { region: e.target.value }))}>{REGIONS.map(([c, n]) => <option key={c} value={c}>{n}</option>)}</select></div></div>
      <div className="setting-row glass"><span className="setting-icon"><ShieldCheck /></span><div><strong>{t("set.kinds")}</strong><p>{t("set.kindsHint")}</p>
        <div className="chips">{KINDS.map(k => { const on = p.kinds.includes(k); return <button key={k} type="button" aria-pressed={on} className={on ? "chip-on" : ""} onClick={() => update(s => setPreferences(s, { kinds: on ? p.kinds.filter(x => x !== k) : [...p.kinds, k] }))}>{t(`kind.${k}` as "kind.movie")}</button>; })}</div></div></div>
      <div className="setting-row glass"><span className="setting-icon"><ShieldCheck /></span><div><strong>{t("set.privacy")}</strong><p>{t("set.privacyText")}</p></div></div>
      <div className="setting-row glass"><span className="setting-icon"><Trash2 /></span><div><strong>{t("set.clear")}</strong><p>{t("set.clearHint")}</p>
        <button className="button small secondary-button" type="button" onClick={() => { if (!window.confirm(t("set.clearConfirm"))) return; resetAll().then(() => setNotice(t("set.cleared")), () => setNotice(t("set.clearFail"))); }}>{t("set.clear")}</button></div></div>
      <BackupPanel />
      <div className="setting-row glass"><div><strong>{t("set.storage")}</strong><p>{t(storage === "indexeddb" ? "set.storageIdb" : storage === "localstorage" ? "set.storageLs" : "set.storageMem", { a: Object.keys(lib.items).length, b: lib.collections.length })}</p></div></div>
    </div>
    {notice && <div className="notice" role="status">{notice}</div>}
  </main>;
}

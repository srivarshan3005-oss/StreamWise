import { useState } from "react";
import { Download, Upload } from "lucide-react";
import { backupFileName, mergeLibraries, parseBackup, previewImport, serializeBackup, type ImportPreview, type LibraryState } from "@streamwise/shared";
import { useLibrary } from "../state/library";
import { useT } from "../hooks/useT";

type Pending = { state: LibraryState; warnings: string[]; preview: ImportPreview; fromVersion: number; fileName: string };
const MAX_FILE = 8 * 1024 * 1024;

export default function BackupPanel() {
  const { lib, replace } = useLibrary(); const t = useT();
  const [pending, setPending] = useState<Pending | null>(null);
  const [msg, setMsg] = useState<{ kind: "ok" | "error"; text: string } | null>(null);

  function exportBackup() {
    const url = URL.createObjectURL(new Blob([serializeBackup(lib)], { type: "application/json" }));
    const a = document.createElement("a"); a.href = url; a.download = backupFileName(); a.rel = "noopener"; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setMsg({ kind: "ok", text: t("bk.exported") });
  }
  async function choose(f: File | undefined) {
    setPending(null); setMsg(null); if (!f) return;
    if (f.size > MAX_FILE) return setMsg({ kind: "error", text: t("bk.tooLarge") });
    try { const r = await parseBackup(await f.text()); setPending({ ...r, preview: previewImport(lib, r.state), fileName: f.name }); }
    catch (e) { setMsg({ kind: "error", text: e instanceof Error ? e.message : "Import failed." }); }
  }
  function apply(mode: "keep-existing" | "prefer-incoming" | "replace") {
    if (!pending) return;
    if (mode === "replace") {
      if (!window.confirm(t("bk.confirmReplace", { a: pending.preview.currentItems, b: pending.preview.incomingItems }))) return;
      replace({ ...pending.state, preferences: pending.state.preferences });
    } else replace(mergeLibraries(lib, pending.state, mode));
    setMsg({ kind: "ok", text: mode === "replace" ? t("bk.replaced") : t("bk.merged") }); setPending(null);
  }
  const p = pending?.preview;
  return <section className="setting-row glass" aria-labelledby="backup-h"><div style={{ width: "100%" }}>
    <strong id="backup-h">{t("bk.title")}</strong>
    <p>{t("bk.intro")}</p>
    <div className="toolbar"><button type="button" className="button small secondary-button" onClick={exportBackup}><Download size={14} /> {t("bk.export")}</button>
      <label className="button small secondary-button file-btn"><Upload size={14} /> {t("bk.choose")}<input type="file" accept="application/json,.json" hidden onChange={e => { void choose(e.target.files?.[0]); e.target.value = ""; }} /></label></div>
    {msg && <div className={`notice ${msg.kind === "error" ? "error-state" : ""}`} role={msg.kind === "error" ? "alert" : "status"}>{msg.text}</div>}
    {pending && p && <div className="import-preview" role="group" aria-label={t("bk.preview")}>
      <p><strong>{pending.fileName}</strong> — {t("bk.contains", { f: "", v: pending.fromVersion, a: p.incomingItems, b: p.incomingCollections }).trim()}</p>
      <ul><li>{t("bk.newTitles", { n: p.newItems })}</li><li>{t("bk.dupTitles", { n: p.duplicateItems })}{p.changedDuplicates ? ` (${t("bk.differ", { n: p.changedDuplicates })})` : ""}</li>
        <li>{t("bk.newCols", { n: p.newCollections })}, {t("bk.sameCols", { n: p.mergedCollections })}</li></ul>
      {pending.warnings.length > 0 && <details><summary>{t("bk.warnings", { n: pending.warnings.length })}</summary><ul>{pending.warnings.slice(0, 20).map((w, i) => <li key={i}>{w}</li>)}</ul></details>}
      <div className="toolbar"><button type="button" className="button small" onClick={() => apply("keep-existing")}>{t("bk.mergeKeep")}</button>
        <button type="button" className="button small secondary-button" onClick={() => apply("prefer-incoming")}>{t("bk.mergeNew")}</button>
        <button type="button" className="button small secondary-button" onClick={() => apply("replace")}>{t("bk.replace")}</button>
        <button type="button" className="button small secondary-button" onClick={() => setPending(null)}>{t("common.cancel")}</button></div></div>}
  </div></section>;
}

import { useState } from "react";
import { ArrowDown, ArrowUp, FolderPlus, Pencil, Trash2, X } from "lucide-react";
import { Link } from "react-router-dom";
import { addToCollection, comparableQuery, createCollection, deleteCollection, moveInCollection, removeFromCollection, renameCollection } from "@streamwise/shared";
import { useLibrary } from "../state/library";
import { useT } from "../hooks/useT";

export default function Collections() {
  const { lib, update } = useLibrary(); const t = useT();
  const [name, setName] = useState(""), [err, setErr] = useState(""), [sel, setSel] = useState(""), [q, setQ] = useState(""), [renaming, setRenaming] = useState<string | null>(null), [rename, setRename] = useState("");
  const run = (fn: Parameters<typeof update>[0]) => { const e = update(fn); setErr(e ?? ""); return !e; };
  const col = lib.collections.find(c => c.id === sel) ?? null;
  const items = col ? col.itemIds.map(id => lib.items[id]).filter(Boolean) : [];
  const shown = items.filter(i => !q || comparableQuery(i.title).includes(comparableQuery(q)));
  const addable = col ? Object.values(lib.items).filter(i => !col.itemIds.includes(i.id)).sort((a, b) => a.title.localeCompare(b.title)) : [];
  return <main className="content-page">
    <div className="page-intro"><p className="eyebrow">{t("col.title").toUpperCase()}</p><h1>{t("col.title")}</h1><p>{t("col.intro")}</p></div>
    <form className="glass filters" onSubmit={e => { e.preventDefault(); if (run(s => createCollection(s, name))) setName(""); }}>
      <label>{t("col.new")}<input value={name} maxLength={60} onChange={e => setName(e.target.value)} placeholder={t("col.namePh")} /></label>
      <button className="button small" type="submit"><FolderPlus size={14} /> {t("common.create")}</button></form>
    {err && <div className="notice error-state" role="alert">{err}</div>}
    {lib.collections.length === 0 && <div className="state glass"><strong>{t("col.empty")}</strong><p>{t("col.emptyHint")}</p></div>}
    <ul className="collection-list">{lib.collections.map(c => <li key={c.id} className={`glass collection-card ${c.id === sel ? "selected" : ""}`}>
      {renaming === c.id
        ? <form onSubmit={e => { e.preventDefault(); if (run(s => renameCollection(s, c.id, rename))) setRenaming(null); }}><input aria-label={t("common.rename")} value={rename} maxLength={60} onChange={e => setRename(e.target.value)} autoFocus /><button className="button small" type="submit">{t("common.save")}</button><button type="button" className="button small secondary-button" onClick={() => setRenaming(null)}>{t("common.cancel")}</button></form>
        : <><button type="button" className="collection-open" aria-pressed={c.id === sel} onClick={() => { setSel(c.id === sel ? "" : c.id); setQ(""); }}><strong>{c.name}</strong><span>{t("col.items", { n: c.itemIds.length })}</span></button>
          <button type="button" className="icon-action" aria-label={`${t("common.rename")}: ${c.name}`} onClick={() => { setRenaming(c.id); setRename(c.name); }}><Pencil size={14} /></button>
          <button type="button" className="icon-action" aria-label={`${t("common.delete")}: ${c.name}`} onClick={() => { if (window.confirm(t("col.deleteConfirm", { n: c.name }))) { if (sel === c.id) setSel(""); run(s => deleteCollection(s, c.id)); } }}><Trash2 size={14} /></button></>}
    </li>)}</ul>
    {col && <section className="glass collection-detail" aria-label={col.name}><h2>{col.name}</h2>
      {addable.length > 0 ? <label>{t("col.addTitle")}<select value="" onChange={e => { const id = e.target.value; if (id) run(s => addToCollection(s, col.id, id)); }}><option value="">{t("lib.addToCollection")}</option>{addable.map(i => <option key={i.id} value={i.id}>{i.title}</option>)}</select></label> : Object.keys(lib.items).length > 0 && <p className="fine-print">{t("col.noneToAdd")}</p>}
      {items.length > 3 && <label>{t("col.search")}<input value={q} onChange={e => setQ(e.target.value)} /></label>}
      {items.length === 0 ? <p>{t("col.emptyCollection")}</p> : <ol className="collection-items">{shown.map(i => { const idx = col.itemIds.indexOf(i.id); const canMove = !q;
        return <li key={i.id}><span>{i.detailsPath ? <Link to={i.detailsPath}>{i.title}</Link> : i.title} <small>({t(`status.${i.status}` as const)})</small></span>
          <span className="row-actions"><button type="button" className="icon-action" disabled={!canMove || idx === 0} aria-label={`${t("common.moveUp")}: ${i.title}`} onClick={() => run(s => moveInCollection(s, col.id, i.id, -1))}><ArrowUp size={14} /></button>
            <button type="button" className="icon-action" disabled={!canMove || idx === col.itemIds.length - 1} aria-label={`${t("common.moveDown")}: ${i.title}`} onClick={() => run(s => moveInCollection(s, col.id, i.id, 1))}><ArrowDown size={14} /></button>
            <button type="button" className="icon-action" aria-label={`${t("common.remove")}: ${i.title}`} onClick={() => run(s => removeFromCollection(s, col.id, i.id))}><X size={14} /></button></span></li>; })}</ol>}
    </section>}
  </main>;
}

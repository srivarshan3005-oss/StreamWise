import { useState } from "react";
import { Link } from "react-router-dom";
import { Bookmark, Download, Plus } from "lucide-react";
import { MEDIA_KINDS, WATCH_STATUSES, addToWatchlist, backupFileName, listWatchlist, serializeBackup, type MediaKind, type WatchFilter, type WatchSort } from "@streamwise/shared";
import { useLibrary } from "../state/library";
import { useT } from "../hooks/useT";
import LibraryItemCard from "../components/LibraryItemCard";
import StatsPanel from "../components/StatsPanel";
import RecentlyViewed from "../components/RecentlyViewed";

const SORTS: WatchSort[] = ["added", "updated", "title", "release", "rating"];
export default function Watchlist() {
  const { lib, update } = useLibrary(); const t = useT();
  const [f, setF] = useState<WatchFilter>({ query: "", kind: "all", status: "all", sort: "added", genre: "", collectionId: "" });
  const [newTitle, setNewTitle] = useState(""), [newKind, setNewKind] = useState<MediaKind>("movie"), [msg, setMsg] = useState("");
  const items = listWatchlist(lib, { ...f, genre: f.genre || undefined, collectionId: f.collectionId || undefined }); const total = Object.keys(lib.items).length;
  const genres = [...new Set(Object.values(lib.items).flatMap(i => i.genres))].sort();
  const set = <K extends keyof WatchFilter>(k: K, v: WatchFilter[K]) => setF(x => ({ ...x, [k]: v }));
  function add(e: React.FormEvent) {
    e.preventDefault(); const title = newTitle.trim(); if (!title) return;
    const dup = Object.values(lib.items).some(i => i.title.toLocaleLowerCase() === title.toLocaleLowerCase() && i.kind === newKind);
    if (dup) return setMsg(t("lib.duplicate"));
    const id = `manual-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
    const err = update(s => addToWatchlist(s, { id, title, kind: newKind })); setMsg(err ?? ""); if (!err) setNewTitle("");
  }
  function exportBackup() { const url = URL.createObjectURL(new Blob([serializeBackup(lib)], { type: "application/json" })); const a = document.createElement("a"); a.href = url; a.download = backupFileName(); a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000); }
  return <main className="content-page">
    <div className="page-intro"><p className="eyebrow"><Bookmark size={15} /> {t("lib.title").toUpperCase()}</p><h1>{t("lib.title")}</h1><p>{t("lib.intro")} {t("lib.saved", { n: total })}</p></div>
    <StatsPanel />
    <form className="glass filters add-form" onSubmit={add} aria-label={t("lib.addTitle")}>
      <label>{t("lib.addTitle")}<input value={newTitle} maxLength={200} onChange={e => setNewTitle(e.target.value)} placeholder={t("lib.titlePh")} /></label>
      <label>{t("common.type")}<select value={newKind} onChange={e => setNewKind(e.target.value as MediaKind)}>{MEDIA_KINDS.map(k => <option key={k} value={k}>{t(`kind.${k}` as const)}</option>)}</select></label>
      <button className="button small" type="submit"><Plus size={14} /> {t("lib.addManual")}</button></form>
    <div className="glass filters">
      <label>{t("common.search")}<input aria-label={t("common.search")} value={f.query} onChange={e => set("query", e.target.value)} /></label>
      <label>{t("common.type")}<select value={f.kind} onChange={e => set("kind", e.target.value as MediaKind | "all")}><option value="all">{t("common.all")}</option>{MEDIA_KINDS.map(k => <option key={k} value={k}>{t(`kind.${k}` as const)}</option>)}</select></label>
      <label>{t("common.status")}<select value={f.status} onChange={e => set("status", e.target.value as WatchFilter["status"])}><option value="all">{t("common.all")}</option>{WATCH_STATUSES.map(s => <option key={s} value={s}>{t(`status.${s}` as const)}</option>)}</select></label>
      {genres.length > 0 && <label>{t("common.genre")}<select value={f.genre} onChange={e => set("genre", e.target.value)}><option value="">{t("common.all")}</option>{genres.map(g => <option key={g}>{g}</option>)}</select></label>}
      {lib.collections.length > 0 && <label>{t("nav.collections")}<select value={f.collectionId} onChange={e => set("collectionId", e.target.value)}><option value="">{t("common.all")}</option>{lib.collections.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>}
      <label>{t("common.sort")}<select value={f.sort} onChange={e => set("sort", e.target.value as WatchSort)}>{SORTS.map(s => <option key={s} value={s}>{t(`sort.${s}` as const)}</option>)}</select></label></div>
    <div className="toolbar"><button type="button" className="button small secondary-button" onClick={exportBackup}><Download size={14} /> {t("lib.exportBackup")}</button><Link className="button small secondary-button" to="/settings">{t("lib.importBackup")}</Link></div>
    {msg && <div className="notice" role="status">{msg}</div>}
    {total === 0 && <div className="state glass"><Bookmark size={30} /><strong>{t("lib.empty")}</strong><p>{t("lib.emptyHint")} <Link to="/search">{t("nav.search")}</Link></p></div>}
    {total > 0 && items.length === 0 && <div className="state glass"><strong>{t("lib.noMatch")}</strong></div>}
    <ul className="library-list">{items.map(i => <LibraryItemCard key={i.id} item={i} />)}</ul>
    <RecentlyViewed />
  </main>;
}

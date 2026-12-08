import { useState } from "react";
import { Link } from "react-router-dom";
import { Trash2 } from "lucide-react";
import { WATCH_STATUSES, addToCollection, progressSummary, removeFromWatchlist, setPercent, setStatus, updateItem, type LibraryItem, type WatchStatus } from "@streamwise/shared";
import { useLibrary } from "../state/library";
import { useT } from "../hooks/useT";
import EpisodeTracker from "./EpisodeTracker";

const EPISODIC = new Set(["tv", "anime"]);
export default function LibraryItemCard({ item: i }: { item: LibraryItem }) {
  const { lib, update } = useLibrary(); const t = useT(); const [err, setErr] = useState("");
  const run = (fn: Parameters<typeof update>[0]) => setErr(update(fn) ?? "");
  const inCols = lib.collections.filter(c => c.itemIds.includes(i.id)); const free = lib.collections.filter(c => !c.itemIds.includes(i.id));
  const sum = progressSummary(i);
  return <li className="glass library-item" data-testid={`item-${i.id}`}>
    {i.poster ? <img src={i.poster} alt="" loading="lazy" referrerPolicy="no-referrer" /> : <div className="poster-placeholder" aria-hidden="true">{[...i.title][0]}</div>}
    <div className="library-body">
      <h3>{i.detailsPath ? <Link to={i.detailsPath}>{i.title}</Link> : i.title}</h3>
      <span className="chip-static">{t(`kind.${i.kind}` as const)}{i.releaseDate ? ` · ${i.releaseDate.slice(0, 4)}` : ""}{i.genres.length ? ` · ${i.genres.slice(0, 2).join(", ")}` : ""}</span>
      {inCols.length > 0 && <span className="fine-print"> {inCols.map(c => c.name).join(", ")}</span>}
      <div className="item-controls">
        <label>{t("common.status")}<select value={i.status} onChange={e => run(s => setStatus(s, i.id, e.target.value as WatchStatus))}>{WATCH_STATUSES.map(st => <option key={st} value={st}>{t(`status.${st}` as const)}</option>)}</select></label>
        <label>{t("common.rating")}<select value={i.rating ?? ""} onChange={e => run(s => updateItem(s, i.id, { rating: e.target.value ? Number(e.target.value) : null }))}><option value="">{t("common.unrated")}</option>{Array.from({ length: 10 }, (_, k) => k + 1).map(n => <option key={n} value={n}>{n}/10</option>)}</select></label>
      </div>
      {EPISODIC.has(i.kind) ? <EpisodeTracker item={i} /> : <label className="progress-row">{t("lib.progress")}: {t("lib.percentWatched", { n: sum.percent ?? 0 })}
        <input type="range" min={0} max={100} step={5} value={sum.percent ?? 0} onChange={e => run(s => setPercent(s, i.id, Number(e.target.value)))} /></label>}
      <input aria-label={`${t("common.notes")}: ${i.title}`} className="note-input" maxLength={500} placeholder={t("common.notes")} value={i.note} onChange={e => run(s => updateItem(s, i.id, { note: e.target.value }))} />
      {err && <p role="alert" className="error-text">{err}</p>}
    </div>
    <div className="library-actions">
      {free.length > 0 && <select aria-label={`${t("lib.addToCollection")} — ${i.title}`} value="" onChange={e => { const id = e.target.value; if (id) run(s => addToCollection(s, id, i.id)); }}><option value="">{t("lib.addToCollection")}</option>{free.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select>}
      <button type="button" className="button small secondary-button" aria-label={`${t("common.remove")} ${i.title}`} onClick={() => { if (window.confirm(t("lib.removeConfirm", { t: i.title }))) run(s => removeFromWatchlist(s, i.id)); }}><Trash2 size={14} /></button>
    </div></li>;
}

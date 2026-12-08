import { useState } from "react";
import { markSeason, setSeasons, toggleEpisode, progressSummary, type LibraryItem } from "@streamwise/shared";
import { useLibrary } from "../state/library";
import { useT } from "../hooks/useT";

export default function EpisodeTracker({ item }: { item: LibraryItem }) {
  const { update } = useLibrary(); const t = useT();
  const [count, setCount] = useState(10); const [err, setErr] = useState("");
  const seasons = item.progress.seasons ?? []; const watched = new Set(item.progress.episodes ?? []);
  const run = (fn: Parameters<typeof update>[0]) => setErr(update(fn) ?? "");
  const sum = progressSummary(item);
  return <details className="episode-tracker"><summary>{sum.total ? t("lib.episodesDone", { done: sum.done, total: sum.total }) : t("lib.episodesDoneUnknown", { done: sum.done })}</summary>
    {seasons.length === 0 && <p className="fine-print">{t("lib.setupSeasons")}</p>}
    {seasons.map((n, si) => { const s = si + 1; const all = Array.from({ length: n }, (_, e) => watched.has(`s${s}e${e + 1}`)).every(Boolean);
      return <fieldset key={s} className="season"><legend>{t("lib.season", { n: s })}</legend>
        <div className="season-actions"><button type="button" className="button small secondary-button" onClick={() => run(st => markSeason(st, item.id, s, n, !all))}>{all ? t("lib.unmarkSeason") : t("lib.markSeason")}</button></div>
        <div className="episode-grid">{Array.from({ length: n }, (_, e) => { const k = `s${s}e${e + 1}`, on = watched.has(k);
          return <button key={k} type="button" aria-pressed={on} aria-label={`${t("lib.season", { n: s })}, ${t("lib.episode", { n: e + 1 })}`} className={`episode ${on ? "on" : ""}`} onClick={() => run(st => toggleEpisode(st, item.id, s, e + 1))}>{e + 1}</button>; })}</div></fieldset>; })}
    <div className="season-add"><label>{t("lib.episodesInSeason", { n: seasons.length + 1 })}<input type="number" min={1} max={9999} value={count} onChange={e => setCount(Math.min(9999, Math.max(1, Math.floor(Number(e.target.value)) || 1)))} /></label>
      <button type="button" className="button small" onClick={() => run(st => setSeasons(st, item.id, [...seasons, count]))}>{t("lib.addSeason")}</button>
      {seasons.length > 0 && <button type="button" className="button small secondary-button" onClick={() => run(st => setSeasons(st, item.id, seasons.slice(0, -1)))}>{t("lib.removeSeason")}</button>}</div>
    {err && <p role="alert" className="error-text">{err}</p>}
  </details>;
}

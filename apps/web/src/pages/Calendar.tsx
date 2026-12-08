import { useCallback, useEffect, useMemo, useState } from "react";
import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react";
import { Link } from "react-router-dom";
import { libraryIdFromResultId, setPreferences, type CatalogKind, type MediaKind } from "@streamwise/shared";
import { backendConfigured, getCalendar, type CalendarEntry } from "../services/api";
import { useLibrary } from "../state/library";
import { useT } from "../hooks/useT";
import SaveButton from "../components/SaveButton";

type Entry = CalendarEntry & { libId: string | null; local: boolean };
const REGIONS: Array<[string, string]> = [["IN", "India"], ["US", "United States"], ["GB", "United Kingdom"], ["CA", "Canada"], ["AU", "Australia"]];
/** Calendar dates are plain YYYY-MM-DD strings and are never parsed through the local time zone. */
const monthOf = (d: string) => d.slice(0, 7);
const shift = (key: string, n: number) => new Date(Date.UTC(+key.slice(0, 4), +key.slice(5, 7) - 1 + n, 1)).toISOString().slice(0, 7);
const todayKey = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
const daysIn = (m: string) => new Date(Date.UTC(+m.slice(0, 4), +m.slice(5, 7), 0)).getUTCDate();
const firstWeekday = (m: string) => new Date(Date.UTC(+m.slice(0, 4), +m.slice(5, 7) - 1, 1)).getUTCDay();
const group = (k: MediaKind | CatalogKind): "movie" | "tv" => k === "tv" || k === "anime" ? "tv" : "movie";

export default function CalendarPage() {
  const { lib, update } = useLibrary(); const t = useT(); const region = lib.preferences.region; const loc = lib.preferences.uiLanguage === "ta" ? "ta-IN" : "en-IN";
  const [month, setMonth] = useState(monthOf(todayKey())); const [kind, setKind] = useState<"all" | "movie" | "tv">("all"); const [sel, setSel] = useState<string>(todayKey());
  const [remote, setRemote] = useState<CalendarEntry[]>([]); const [loading, setLoading] = useState(false); const [err, setErr] = useState(""); const [note, setNote] = useState(""); const [truncated, setTruncated] = useState(false); const [tick, setTick] = useState(0);

  useEffect(() => {
    if (!backendConfigured) { setRemote([]); setNote(t("cal.needsApi")); return; }
    let alive = true; setLoading(true); setErr(""); setNote("");
    getCalendar(month, region, kind).then(d => { if (!alive) return; setRemote(d.items); setTruncated(d.truncated); if (!d.configured && d.warning) setNote(d.warning); })
      .catch(e => { if (alive) { setRemote([]); setErr(e instanceof TypeError ? t("net.error") : e instanceof Error ? e.message : "The release calendar is unavailable."); } }).finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, [month, region, kind, tick, t]);

  const entries = useMemo<Entry[]>(() => {
    const out = new Map<string, Entry>();
    for (const r of remote) out.set(r.id, { ...r, libId: libraryIdFromResultId(r.id), local: false });
    for (const i of Object.values(lib.items)) {
      if (!i.releaseDate || i.releaseDate.length < 10 || monthOf(i.releaseDate) !== month) continue;
      if (kind !== "all" && group(i.kind) !== kind) continue;
      const dup = [...out.values()].some(e => e.libId === i.id); if (dup) continue;
      out.set(i.id, { id: i.id, title: i.title, kind: i.kind as CatalogKind, date: i.releaseDate.slice(0, 10), poster: i.poster, detailsPath: i.detailsPath ?? "", libId: i.id, local: true });
    }
    return [...out.values()].sort((a, b) => a.date.localeCompare(b.date) || a.title.localeCompare(b.title));
  }, [remote, lib.items, month, kind]);
  const byDay = useMemo(() => { const m = new Map<string, Entry[]>(); for (const e of entries) (m.get(e.date) ?? m.set(e.date, []).get(e.date)!).push(e); return m; }, [entries]);

  useEffect(() => { if (monthOf(sel) !== month) { const today = todayKey(); setSel(monthOf(today) === month ? today : `${month}-01`); } }, [month, sel]);
  const label = (m: string) => new Date(Date.UTC(+m.slice(0, 4), +m.slice(5, 7) - 1, 1)).toLocaleDateString(loc, { month: "long", year: "numeric", timeZone: "UTC" });
  const dayLabel = (d: string) => new Date(Date.UTC(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8, 10))).toLocaleDateString(loc, { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
  const weekdays = Array.from({ length: 7 }, (_, i) => new Date(Date.UTC(2023, 0, 1 + i)).toLocaleDateString(loc, { weekday: "short", timeZone: "UTC" }));
  const cells: Array<string | null> = [...Array(firstWeekday(month)).fill(null), ...Array.from({ length: daysIn(month) }, (_, i) => `${month}-${String(i + 1).padStart(2, "0")}`)];
  const onDay = byDay.get(sel) ?? []; const today = todayKey();
  const goToday = useCallback(() => { setMonth(monthOf(todayKey())); setSel(todayKey()); }, []);

  return <main className="content-page calendar-page">
    <div className="page-intro"><p className="eyebrow"><CalendarDays size={15} /> {t("cal.title").toUpperCase()}</p><h1>{t("cal.title")}</h1><p>{t("cal.intro", { r: region })}</p></div>
    <div className="glass filters month-nav">
      <button type="button" className="button small secondary-button" aria-label={t("cal.prev")} onClick={() => setMonth(shift(month, -1))}><ChevronLeft size={16} /></button>
      <strong aria-live="polite">{label(month)}</strong>
      <button type="button" className="button small secondary-button" aria-label={t("cal.next")} onClick={() => setMonth(shift(month, 1))}><ChevronRight size={16} /></button>
      <button type="button" className="button small secondary-button" onClick={goToday}>{t("cal.today")}</button>
      <label>{t("cal.kind")}<select value={kind} onChange={e => setKind(e.target.value as "all" | "movie" | "tv")}><option value="all">{t("common.all")}</option><option value="movie">{t("cal.movie")}</option><option value="tv">{t("cal.tv")}</option></select></label>
      <label>{t("cal.region")}<select value={region} onChange={e => update(s => setPreferences(s, { region: e.target.value }))}>{REGIONS.map(([c, n]) => <option key={c} value={c}>{n}</option>)}</select></label></div>
    <div aria-live="polite">{loading && <div className="state"><span className="spinner" /> {t("common.loading")}</div>}
      {err && <div className="notice error-state" role="alert">{err} <button type="button" className="button small" onClick={() => setTick(n => n + 1)}>{t("common.retry")}</button></div>}
      {note && <div className="notice">{note}</div>}{truncated && <div className="notice">{t("cal.truncated")}</div>}</div>
    <div className="calendar-grid" role="group" aria-label={label(month)}>
      <div className="calendar-head" aria-hidden="true">{weekdays.map(w => <span key={w}>{w}</span>)}</div>
      <div className="calendar-body">{cells.map((d, i) => d === null ? <span key={`b${i}`} className="calendar-blank" aria-hidden="true" /> : (() => { const n = byDay.get(d)?.length ?? 0;
        return <button key={d} type="button" className={`calendar-day ${d === sel ? "selected" : ""} ${n ? "has-items" : ""}`} data-count={n || undefined} aria-pressed={d === sel} aria-current={d === today ? "date" : undefined}
          aria-label={`${+d.slice(8)} ${dayLabel(d).replace(/^\D+/, "").replace(/^\d+\s*/, "")}${n ? `, ${t("cal.count", { n })}` : ""}`} onClick={() => setSel(d)}><span>{+d.slice(8)}</span></button>; })())}</div></div>
    <section className="glass day-card" aria-labelledby="day-h"><h2 id="day-h">{t("cal.onDay", { d: dayLabel(sel) })}</h2>
      {onDay.length === 0 ? <p>{!loading && !err && entries.length === 0 ? t("cal.monthEmpty") : t("cal.noReleases", { d: dayLabel(sel) })}</p> :
        <ul className="calendar-list">{onDay.map(e => <li key={e.id}>{e.poster && <img src={e.poster} alt="" loading="lazy" referrerPolicy="no-referrer" />}
          <span>{e.detailsPath ? <Link to={e.detailsPath}>{e.title}</Link> : e.title} <small>({t(`kind.${e.kind}` as "kind.movie")}{e.language ? `, ${e.language.toUpperCase()}` : ""}{e.local ? ` · ${t("cal.saved")}` : ""})</small></span>
          {e.libId && !e.local && <SaveButton item={{ id: e.libId, title: e.title, kind: e.kind as MediaKind, poster: e.poster, releaseDate: e.date, detailsPath: e.detailsPath, language: e.language }} />}</li>)}</ul>}</section>
    <p className="fine-print">{t("cal.attr")}</p>
  </main>;
}

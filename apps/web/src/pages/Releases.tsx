import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { CalendarDays, Clapperboard, ExternalLink, Film, PlayCircle, RefreshCw, Star, Ticket } from "lucide-react";
import { safeExternalHref, safeImageSrc, type Translator } from "@streamwise/shared";
import { backendConfigured, getReleases, type MovieRelease } from "../services/api";
import { useT } from "../hooks/useT";
import { useLibrary } from "../state/library";

type WindowType = "now_playing" | "upcoming";
const REGIONS = ["IN", "US", "GB", "CA", "AU"] as const;
const fmt = (date: string | null, t: Translator, loc: string) => { if (!date) return t("rel.notAnnounced"); const [y, m, d] = date.slice(0, 10).split("-").map(Number); return Number.isNaN(y) ? date : new Date(Date.UTC(y, m - 1, d)).toLocaleDateString(loc, { year: "numeric", month: "short", day: "numeric", timeZone: "UTC" }); };

export default function Releases() {
  const t = useT(); const { lib } = useLibrary(); const loc = lib.preferences.uiLanguage === "ta" ? "ta-IN" : "en-IN";
  const [windowType, setWindowType] = useState<WindowType>("now_playing"); const [region, setRegion] = useState(lib.preferences.region);
  const [items, setItems] = useState<MovieRelease[]>([]); const [loading, setLoading] = useState(backendConfigured); const [error, setError] = useState(""); const [unconfigured, setUnconfigured] = useState(!backendConfigured);
  const [note, setNote] = useState(""); const [page, setPage] = useState(1); const [totalPages, setTotalPages] = useState(1);
  const load = useCallback(async (next = 1, replace = true) => {
    if (!backendConfigured) { setUnconfigured(true); setLoading(false); return; }
    setLoading(true); setError("");
    try {
      const d = await getReleases(windowType, region, next);
      setItems(old => replace ? d.results : [...old, ...d.results]); setNote(d.configured === false ? "" : d.warning || d.attribution || ""); setUnconfigured(d.configured === false); setPage(d.page); setTotalPages(d.totalPages);
    } catch (e) { setError(e instanceof TypeError ? t("net.error") : e instanceof Error ? e.message : t("rel.loadFail")); if (replace) setItems([]); } finally { setLoading(false); }
  }, [windowType, region, t]);
  useEffect(() => { void load(1, true); }, [load]);
  const trailerQuery = windowType === "upcoming" ? "upcoming movie trailers" : "new movie trailers";
  return <main className="content-page releases-page">
    <div className="page-intro"><p className="eyebrow"><Clapperboard size={15} /> {t("rel.eyebrow")}</p><h1>{t("rel.title")}</h1><p>{t("rel.intro")}</p></div>
    <div className="release-controls"><div className="release-tabs" role="group" aria-label={t("rel.category")}>
      <button type="button" aria-pressed={windowType === "now_playing"} className={windowType === "now_playing" ? "selected" : ""} onClick={() => setWindowType("now_playing")}>{t("rel.nowPlaying")}</button>
      <button type="button" aria-pressed={windowType === "upcoming"} className={windowType === "upcoming" ? "selected" : ""} onClick={() => setWindowType("upcoming")}>{t("rel.soon")}</button></div>
      <label>{t("rel.region")} <select value={region} onChange={e => setRegion(e.target.value)}>{REGIONS.map(c => <option key={c} value={c}>{t(`rg.${c}` as "rg.IN")}</option>)}</select></label>
      <button type="button" className="button small" onClick={() => void load(1, true)} disabled={loading || !backendConfigured}><RefreshCw size={14} /> {t("rel.refresh")}</button></div>
    <div aria-live="polite">{note && <div className="notice">{note}</div>}{error && <div className="notice error-state" role="alert">{error} <button type="button" className="button small" onClick={() => void load(1, true)}>{t("common.retry")}</button></div>}
      {loading && items.length === 0 && <div className="state"><span className="spinner" /> {t("rel.loading")}</div>}</div>
    {!loading && items.length === 0 && !error && <div className="state"><Clapperboard size={30} /><strong>{unconfigured ? t("rel.browse") : t("rel.none")}</strong><p>{unconfigured ? t("rel.noKey") : t("rel.tryLater")}</p>
      <div className="release-actions"><a className="button small" href="https://www.themoviedb.org/movie" target="_blank" rel="noopener noreferrer"><ExternalLink size={14} /> {t("rel.browseCat")}</a>
        <a className="release-trailer" href={`https://www.youtube.com/results?search_query=${encodeURIComponent(trailerQuery)}`} target="_blank" rel="noopener noreferrer"><PlayCircle size={15} /> {t("rel.searchTrailers")}</a><Link className="button small secondary-button" to="/calendar"><CalendarDays size={14} /> {t("nav.calendar")}</Link></div></div>}
    <div className="release-grid">{items.map(m => { const watch = safeExternalHref(m.watchOptionsUrl), trailer = safeExternalHref(m.trailerSearchUrl), poster = safeImageSrc(m.thumbnail);
      const tickets = safeExternalHref(m.ticketSearchUrl) ?? `https://www.google.com/search?q=${encodeURIComponent(`${m.title} cinema tickets ${region}`)}`;
      return <article className="release-card" key={`${region}-${m.id}`}><div className="release-poster">{poster ? <img loading="lazy" referrerPolicy="no-referrer" src={poster} alt={t("rel.posterAlt", { t: m.title })} /> : <div className="poster-placeholder"><Clapperboard size={30} /></div>}<span className="release-rating"><Star size={13} />{m.rating == null ? "—" : m.rating.toFixed(1)}</span></div>
        <div className="release-info"><div className="release-date"><CalendarDays size={13} />{fmt(m.releaseDate, t, loc)}</div><h2>{m.title}</h2><p>{m.description}</p>
          <div className="release-actions"><Link className="button small" to={m.detailsUrl}><Film size={14} /> {t("rel.details")}</Link>
            {watch && <a className="button small" href={watch} target="_blank" rel="noopener noreferrer"><ExternalLink size={14} /> {t("rel.watchOptions")}</a>}
            <a className="release-trailer" href={tickets} target="_blank" rel="noopener noreferrer"><Ticket size={15} /> {t("rel.tickets")}</a>
            {trailer && <a className="release-trailer" href={trailer} target="_blank" rel="noopener noreferrer"><PlayCircle size={15} /> {t("rel.findTrailer")}</a>}</div></div></article>; })}</div>
    {loading && items.length > 0 && <p className="subtle">{t("rel.moreLoading")}</p>}{!loading && page < totalPages && <button type="button" className="button load-more" onClick={() => void load(page + 1, false)}>{t("rel.more")}</button>}
    <p className="fine-print release-attribution">{t("rel.attr")}</p></main>;
}

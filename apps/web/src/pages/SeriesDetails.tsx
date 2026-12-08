import { safeExternalHref } from "@streamwise/shared";
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, ExternalLink, MapPin, PlayCircle, Star, Tv } from "lucide-react";
import { libraryIdFor, markRecent, setSeasons, type MediaKind } from "@streamwise/shared";
import { getSeries, type SeriesDetails as Series } from "../services/api";
import { useLibrary } from "../state/library";
import { useT } from "../hooks/useT";
import SaveButton from "../components/SaveButton";
import RelatedTitles from "../components/RelatedTitles";

const REGIONS: Array<[string, string]> = [["IN", "India"], ["US", "United States"], ["GB", "United Kingdom"], ["CA", "Canada"], ["AU", "Australia"]];
const dateText = (v: string | null, empty: string) => { if (!v) return empty; const [y, m, d] = v.slice(0, 10).split("-").map(Number); return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString(undefined, { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }); };

export default function SeriesDetails() {
  const { id = "" } = useParams(); const t = useT(); const { lib, update } = useLibrary();
  const [region, setRegion] = useState(lib.preferences.region || "IN"); const [tv, setTv] = useState<Series | null>(null); const [loading, setLoading] = useState(true); const [error, setError] = useState(""); const [reload, setReload] = useState(0);
  useEffect(() => { let alive = true; setLoading(true); setError(""); setTv(null);
    getSeries(id, region).then(d => { if (alive) setTv(d); }).catch(e => { if (alive) setError(e instanceof TypeError ? t("net.error") : e instanceof Error ? e.message : t("det.unavailable")); }).finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; }; }, [id, region, reload]); // eslint-disable-line react-hooks/exhaustive-deps
  const libId = libraryIdFor("tv", id);
  useEffect(() => { if (tv) update(s => markRecent(s, { id: libId, title: tv.title, kind: tv.kind as MediaKind, poster: tv.poster ?? undefined, detailsPath: `/title/tv/${id}` })); }, [tv, libId, id, update]);

  if (loading) return <main className="content-page"><div className="state" role="status"><span className="spinner" /> {t("det.loading")}</div></main>;
  if (error || !tv) return <main className="content-page"><Link className="back-link" to="/search"><ArrowLeft size={16} /> {t("det.back")}</Link>
    <div className="state error-state" role="alert"><strong>{t("det.unavailable")}</strong><p>{error}</p><p>{t("det.needsApi")}</p>
      <div className="toolbar"><button type="button" className="button small" onClick={() => setReload(n => n + 1)}>{t("common.retry")}</button><a className="button small secondary-button" href={`https://www.themoviedb.org/tv/${encodeURIComponent(id)}`} target="_blank" rel="noopener noreferrer">{t("det.openCatalogue")} <ExternalLink size={14} /></a></div></div></main>;

  const saved = lib.items[libId]; const layout = tv.seasons.map(s => s.episodeCount);
  const saveItem = { id: libId, title: tv.title, kind: tv.kind as MediaKind, poster: tv.poster ?? undefined, releaseDate: tv.firstAirDate, detailsPath: `/title/tv/${id}`, genres: tv.genres, language: tv.originalLanguage ?? undefined, progress: { seasons: layout.length ? layout : undefined } };
  const na = t("det.notProvided");
  return <main className="content-page movie-detail-page">
    <Link className="back-link" to="/search"><ArrowLeft size={16} /> {t("det.back")}</Link>
    <section className="movie-hero">{tv.backdrop && <img className="movie-backdrop" src={tv.backdrop} alt="" aria-hidden="true" />}
      <div className="movie-hero-content">{tv.poster && <img className="movie-detail-poster" src={tv.poster} alt="" />}
        <div className="movie-hero-copy"><p className="eyebrow"><Tv size={15} /> {t(`kind.${tv.kind}` as "kind.tv").toUpperCase()}</p><h1>{tv.title}</h1>{tv.originalTitle !== tv.title && <p className="original-title">{tv.originalTitle}</p>}
          <div className="movie-pills">{tv.firstAirDate && <span>{tv.firstAirDate.slice(0, 4)}</span>}{tv.numberOfSeasons > 0 && <span>{t("det.seasons")}: {tv.numberOfSeasons}</span>}{tv.numberOfEpisodes && <span>{t("det.episodesN", { n: tv.numberOfEpisodes })}</span>}
            {tv.voteAverage !== null && <span><Star size={14} /> {tv.voteAverage.toFixed(1)}/10 · {tv.voteCount}</span>}</div>
          <p>{tv.overview ?? na}</p>
          <div className="toolbar"><SaveButton small={false} item={saveItem} />
            {saved && layout.length > 0 && !saved.progress.seasons?.length && <button type="button" className="button secondary-button" onClick={() => update(s => setSeasons(s, libId, layout))}>{t("det.saveTrack")}</button>}
            {saved && <Link className="button secondary-button" to="/watchlist">{t("det.saved")}</Link>}</div>
          {tv.kind === "anime" && <p className="fine-print">{t("det.animeNote")}</p>}{tv.kind === "documentary" && <p className="fine-print">{t("det.docNote")}</p>}</div></div></section>
    <div className="movie-region-bar"><label><MapPin size={16} /> {t("det.region")} <select value={region} onChange={e => setRegion(e.target.value)}>{REGIONS.map(([c, n]) => <option key={c} value={c}>{n}</option>)}</select></label></div>
    <div className="movie-detail-grid">
      <section className="detail-panel"><h2>{t("det.status")}</h2><dl className="detail-list">
        <div><dt>{t("det.status")}</dt><dd>{tv.status ?? na}</dd></div><div><dt>{t("det.firstAired")}</dt><dd>{dateText(tv.firstAirDate, na)}</dd></div><div><dt>{t("det.lastAired")}</dt><dd>{dateText(tv.lastAirDate, na)}</dd></div>
        <div><dt>{t("det.language")}</dt><dd>{tv.originalLanguage?.toUpperCase() ?? na}</dd></div><div><dt>{t("det.genres")}</dt><dd>{tv.genres.join(", ") || na}</dd></div>
        <div><dt>{t("det.networks")}</dt><dd>{tv.networks.join(", ") || na}</dd></div><div><dt>{t("det.createdBy")}</dt><dd>{tv.createdBy.join(", ") || na}</dd></div>
        {tv.nextEpisode && <div><dt>{t("det.nextEpisode")}</dt><dd>{tv.nextEpisode.season && tv.nextEpisode.episode ? `S${tv.nextEpisode.season}E${tv.nextEpisode.episode} · ` : ""}{dateText(tv.nextEpisode.airDate, na)}</dd></div>}</dl></section>
      <section className="detail-panel"><h2>{t("det.seasons")}</h2>{tv.seasons.length === 0 ? <p>{na}</p> : <ul className="season-list">{tv.seasons.map(s => <li key={s.number}><strong>{s.name}</strong> — {t("det.episodesN", { n: s.episodeCount })}{s.airDate ? ` · ${dateText(s.airDate, "")}` : ""}</li>)}</ul>}</section>
      <section className="detail-panel"><div className="detail-heading"><PlayCircle /><h2>{t("det.where")}</h2></div><p className="muted-note">{t("det.providerNote", { r: region })}</p>
        {tv.watchGroups.length ? tv.watchGroups.map(g => <div className="provider-group" key={g.label}><h3>{g.label}</h3><div className="provider-list">{g.providers.map(p => <div className="provider-item" key={`${g.label}-${p.id}`}>{p.logo && <img src={p.logo} alt="" loading="lazy" />}<span>{p.name}</span></div>)}</div></div>) : <p className="muted-note">{t("det.noProviders")}</p>}
        <a className="button small secondary-button" href={safeExternalHref(tv.watchProvidersUrl) ?? "https://www.themoviedb.org/"} target="_blank" rel="noopener noreferrer">TMDB <ExternalLink size={14} /></a></section>
      <section className="detail-panel"><h2>{t("det.trailers")}</h2>{tv.officialVideos.length ? <ul>{tv.officialVideos.map(v => <li key={v.url}><a href={safeExternalHref(v.url)} target="_blank" rel="noopener noreferrer">{v.name} <ExternalLink size={12} /></a> <small>({v.type}{v.official ? ", official" : ""})</small></li>)}</ul> : <p className="muted-note">{t("det.noTrailers")}</p>}
        <a className="button small secondary-button" href={`https://www.youtube.com/results?search_query=${encodeURIComponent(`${tv.title} official trailer`)}`} target="_blank" rel="noopener noreferrer">{t("det.openOnYouTube")} <ExternalLink size={14} /></a></section>
    </div>
    <section className="detail-panel cast-panel"><h2>{t("det.cast")}</h2><p>{tv.cast.map(p => p.character ? `${p.name} (${p.character})` : p.name).join(" · ") || na}</p></section>
    <RelatedTitles items={tv.related} />
    <p className="fine-print movie-attribution">{tv.attribution} {t("det.attribution", { t: new Date(tv.retrievedAt).toLocaleString() })}</p>
  </main>;
}

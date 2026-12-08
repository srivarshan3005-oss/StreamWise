import { useT } from "../hooks/useT";
import type { Translator } from "@streamwise/shared";
import { safeExternalHref } from "@streamwise/shared";
import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, CalendarDays, Clapperboard, Download, ExternalLink, Film, HardDrive, Info, MapPin, PlayCircle, Star, Ticket, TrendingUp } from "lucide-react";
import { estimateData } from "@streamwise/shared";
import SaveButton from "../components/SaveButton";
import RelatedTitles from "../components/RelatedTitles";
import { useLibrary } from "../state/library";
import { markRecent } from "@streamwise/shared";
import { getMovie } from "../services/api";
type MovieDetailsType = Awaited<ReturnType<typeof getMovie>>;

const formatDate = (value: string | null, t: Translator) => {
 if (!value) return t("md.notProvidedBy");
 const date = new Date(`${value.slice(0,10)}T00:00:00`);
 return Number.isNaN(date.getTime()) ? value : date.toLocaleDateString("en-IN", { day:"numeric", month:"long", year:"numeric" });
};
const money = (value: number | null, t: Translator) => value == null ? t("md.notReported") : new Intl.NumberFormat("en-US", {style:"currency",currency:"USD",maximumFractionDigits:0}).format(value);
const quality = [{name:"SD",bitrate:1000},{name:"720p HD",bitrate:2500},{name:"1080p Full HD",bitrate:5000},{name:"4K",bitrate:15000}];
export default function MovieDetails() {
 const t=useT();
 const { id = "" } = useParams();
 const [region,setRegion]=useState("IN");
 const [movie,setMovie]=useState<MovieDetailsType|null>(null);
 const [loading,setLoading]=useState(true);
 const [error,setError]=useState("");
 const [qualityName,setQualityName]=useState("1080p Full HD");
 const [reserve,setReserve]=useState(10);
 const {update}=useLibrary();
 useEffect(()=>{if(id&&movie)update(s=>markRecent(s,{id:`tmdb-movie-${id}`,title:movie.title,kind:movie.kind??"movie",poster:movie.poster??undefined,detailsPath:`/title/movie/${id}`}));},[id,movie,update]);
 useEffect(()=>{let alive=true;setLoading(true);setError("");setMovie(null);getMovie(id,region).then(data=>{if(alive)setMovie(data)}).catch(e=>{if(alive)setError(e instanceof Error?e.message:t("md.unavailableMsg"))}).finally(()=>{if(alive)setLoading(false)});return()=>{alive=false}},[id,region]);
 const bitrate=quality.find(item=>item.name===qualityName)?.bitrate||5000;
 const estimate=useMemo(()=>movie?.runtime?estimateData(movie.runtime,bitrate,reserve):null,[movie?.runtime,bitrate,reserve]);
 const gbText=(mb:number)=>mb<1000?`${Math.ceil(mb)} MB`:`${(mb/1000).toFixed(2)} GB`;
 if(loading)return <main className="content-page"><div className="state"><span className="spinner"/> Loading movie details and regional availability…</div></main>;
 if(error||!movie)return <main className="content-page"><Link className="back-link" to="/search"><ArrowLeft size={16}/> Back to search</Link><div className="state error-state"><strong>{t("md.unavailableH")}</strong><p>{error||t("md.noneReturned")}</p><p>{t("md.needsKey")}</p><a className="button" href={`https://www.themoviedb.org/search/movie?query=${encodeURIComponent(id)}`} target="_blank" rel="noreferrer">{t("md.openCatalogue")} <ExternalLink size={15}/></a></div></main>;
 const ratio=movie.revenueToBudgetRatio;
 return <main className="content-page movie-detail-page">
  <Link className="back-link" to="/search"><ArrowLeft size={16}/> Back to search</Link>
  <section className="movie-hero">
   {movie.backdrop&&<img className="movie-backdrop" src={movie.backdrop} alt="" aria-hidden="true"/>}
   <div className="movie-hero-content">{movie.poster&&<img className="movie-detail-poster" src={movie.poster} alt={`${movie.title} poster`}/>}<div className="movie-hero-copy"><p className="eyebrow"><Film size={15}/> VERIFIED-SOURCE MOVIE DETAILS</p><h1>{movie.title}</h1>{movie.originalTitle!==movie.title&&<p className="original-title">Original title: {movie.originalTitle}</p>}<div className="movie-pills">{movie.releaseDate&&<span><CalendarDays size={14}/>{movie.releaseDate.slice(0,4)}</span>}{movie.runtime&&<span><Clapperboard size={14}/>{Math.floor(movie.runtime/60)}h {movie.runtime%60}m</span>}{movie.voteAverage!==null&&<span><Star size={14}/>{movie.voteAverage.toFixed(1)}/10 · {movie.voteCount?.toLocaleString()||0} votes</span>}</div><p>{movie.overview||t("md.noSynopsis")}</p><div className="movie-actions"><a className="button" href={safeExternalHref(movie.detailsUrl)} target="_blank" rel="noreferrer"><ExternalLink size={15}/> Source record</a><SaveButton small={false} item={{id:`tmdb-movie-${movie.id}`,title:movie.title,kind:movie.kind??"movie",poster:movie.poster??undefined,releaseDate:movie.releaseDate,detailsPath:`/title/movie/${movie.id}`,genres:movie.genres,language:movie.originalLanguage??undefined}}/><a className="button secondary-button" href={safeExternalHref(movie.bookTicketsUrl)} target="_blank" rel="noreferrer"><Ticket size={15}/> Find cinema tickets</a></div></div></div>
  </section>
  <div className="movie-region-bar"><label><MapPin size={16}/> {t("det.region")} <select value={region} onChange={e=>setRegion(e.target.value)}><option value="IN">{t("rg.IN")}</option><option value="US">{t("rg.US")}</option><option value="GB">{t("rg.GB")}</option><option value="CA">{t("rg.CA")}</option><option value="AU">{t("rg.AU")}</option></select></label><span>{t("md.confirm")}</span></div>
  <div className="movie-detail-grid">
   <section className="detail-panel"><div className="detail-heading"><Clapperboard/><h2>{t("md.releaseInfo")}</h2></div><dl className="detail-list"><div><dt>{t("md.releaseDate")}</dt><dd>{formatDate(movie.releaseDate,t)}</dd></div><div><dt>{t("md.status")}</dt><dd>{movie.status||t("md.notProvided")}</dd></div><div><dt>{t("md.runtime")}</dt><dd>{movie.runtime?`${movie.runtime} minutes`:t("md.notProvided")}</dd></div><div><dt>{t("md.language")}</dt><dd>{movie.originalLanguage?.toUpperCase()||t("md.notProvided")}</dd></div><div><dt>{t("md.genres")}</dt><dd>{movie.genres.join(", ")||t("md.notProvided")}</dd></div><div><dt>{t("md.director")}</dt><dd>{movie.director.join(", ")||t("md.notProvided")}</dd></div></dl><h3>{t("md.theatrical")}</h3>{movie.theatricalReleaseDates.length?<ul className="date-list">{movie.theatricalReleaseDates.map(date=><li key={date}>{formatDate(date,t)}</li>)}</ul>:<p className="muted-note">{t("md.noTheatrical")}</p>}<a className="button small" href={safeExternalHref(movie.bookTicketsUrl)} target="_blank" rel="noreferrer"><Ticket size={14}/> Check cinema listings</a><h3>{t("md.digital")}</h3>{movie.digitalReleaseDates.length?<ul className="date-list">{movie.digitalReleaseDates.map(date=><li key={date}>{formatDate(date,t)}</li>)}</ul>:<p className="muted-note">{t("md.noDigital")}</p>}<p className="muted-note">{t("md.noPrints")}</p></section>
   <section className="detail-panel"><div className="detail-heading"><PlayCircle/><h2>{t("md.where")}</h2></div><p className="muted-note">Region: {region}. Provider data is supplied by TMDB and may not include every service.</p>{movie.watchGroups.length?movie.watchGroups.map(group=><div className="provider-group" key={group.label}><h3>{group.label}</h3><div className="provider-list">{group.providers.map(provider=><div className="provider-item" key={`${group.label}-${provider.id}`}>{provider.logo&&<img src={provider.logo} alt="" loading="lazy"/>}<span>{provider.name}</span></div>)}</div></div>):<p className="muted-note">{t("md.noProviders")}</p>}<a className="button small" href={safeExternalHref(movie.watchProvidersUrl)} target="_blank" rel="noreferrer"><ExternalLink size={14}/> Check regional watch options</a><div className="offline-note"><Download size={18}/><div><strong>{t("md.offline")}</strong><p>{t("md.dlAvail")}</p></div></div>{movie.officialVideos.length>0&&<><h3>{t("md.trailers")}</h3><ul className="video-list">{movie.officialVideos.map(video=><li key={video.url}><a href={safeExternalHref(video.url)} target="_blank" rel="noreferrer"><PlayCircle size={15}/>{video.name}</a>{video.official&&<span>{t("md.official")}</span>}</li>)}</ul></>}</section>
   <section className="detail-panel"><div className="detail-heading"><TrendingUp/><h2>{t("md.boxOffice")}</h2></div><div className="finance-grid"><div><span>{t("md.budget")}</span><strong>{money(movie.budget,t)}</strong></div><div><span>{t("md.gross")}</span><strong>{money(movie.revenue,t)}</strong></div></div><div className="box-office-result"><strong>{movie.hitFlopSignal}</strong><p>{movie.boxOfficeAssessment}</p>{ratio!==null&&<p>Worldwide gross / reported production budget: {ratio.toFixed(2)}×</p>}</div><p className="muted-note">{movie.profitabilityNote}</p><p className="muted-note">“Hit” or “flop” is not asserted as a fact here: budget and gross may be missing or disputed, and box-office gross is not studio profit. Values are as reported by the source, not independently audited.</p><p className="muted-note">{t("md.source")} <a href={safeExternalHref(movie.detailsUrl)} target="_blank" rel="noreferrer">{t("md.tmdbRecord")}</a>.</p></section>
   <section className="detail-panel"><div className="detail-heading"><HardDrive/><h2>{t("md.estSize")}</h2></div><p className="muted-note">{t("md.estNote")}</p>{movie.runtime?<><label className="estimator-control">{t("md.quality")} <select value={qualityName} onChange={e=>setQualityName(e.target.value)}>{quality.map(item=><option key={item.name} value={item.name}>{item.name} · assumed {item.bitrate.toLocaleString()} kbps</option>)}</select></label><label className="estimator-control">{t("md.reserve")} <select value={reserve} onChange={e=>setReserve(Number(e.target.value))}><option value={0}>0%</option><option value={10}>10%</option><option value={20}>20%</option></select></label><div className="download-estimate-number">{estimate?gbText(estimate.estimatedMB):t("md.notAvailable")}</div><p className="muted-note">For {movie.runtime} minutes at assumed {bitrate.toLocaleString()} kbps. Estimate includes {reserve}% reserve.</p><div className="quality-estimates">{quality.map(item=>{const result=estimateData(movie.runtime!,item.bitrate,10);return <div key={item.name}><span>{item.name}</span><strong>{gbText(result.estimatedMB)}</strong></div>})}</div><div className="offline-note"><Info size={18}/><div><strong>{t("md.target")}</strong><p>{t("md.canEstimate")}</p></div></div></>:<p className="muted-note">{t("md.noRuntime")}</p>}</section>
  </div>
  <section className="detail-panel cast-panel"><div className="detail-heading"><Star/><h2>{t("md.castProd")}</h2></div><p><strong>{t("md.cast")}</strong> {movie.cast.map(person=>person.character?`${person.name} (${person.character})`:person.name).join(" · ")||t("md.notProvidedBy")}</p><p><strong>{t("md.prodCompanies")}</strong> {movie.productionCompanies.join(", ")||t("md.notProvidedBy")}</p></section>
  <RelatedTitles items={movie.related}/>
  {movie.kind==="anime"&&<p className="fine-print">Classified as anime from provider genre and original-language data (Animation + Japanese).</p>}{movie.kind==="documentary"&&<p className="fine-print">Classified as a documentary from the provider’s genre data.</p>}
  <p className="fine-print movie-attribution">{movie.attribution} Retrieved from source: {new Date(movie.retrievedAt).toLocaleString()}. This is the retrieval time, not a guarantee that the provider itself has recently updated every field.</p>
 </main>;
}

import { ExternalLink, PlayCircle, Film, Star, CalendarDays } from "lucide-react";
import { Link } from "react-router-dom";
import { libraryIdFromResultId, safeExternalHref, safeImageSrc, type MediaKind, type SearchResult } from "@streamwise/shared";
import SaveButton from "./SaveButton";
import { useT } from "../hooks/useT";

const MEDIA = new Set(["movie", "tv", "anime", "documentary"]);
export default function ResultCard({ item, compact = false }: { item: SearchResult; compact?: boolean }) {
  const t = useT();
  const primaryLabel = item.source === "YouTube search link" ? "Find videos" : item.source === "TMDB catalogue link" ? "Search catalogue" : item.source === "Web search link" ? "Search the web" : "Open source";
  const libId = libraryIdFromResultId(item.id);
  const href = safeExternalHref(item.url), thumb = safeImageSrc(item.thumbnail);
  const kindLabel = MEDIA.has(item.type) ? t(`kind.${item.type}` as "kind.movie") : item.type;
  return <article className={`result-card ${compact ? "compact" : ""}`}>
    {thumb ? <img className="result-image" loading="lazy" decoding="async" src={thumb} alt="" referrerPolicy="no-referrer" /> : <div className="result-image placeholder" aria-hidden="true"><PlayCircle size={30} /></div>}
    <div className="result-body"><div className="result-meta"><span>{kindLabel}</span>{item.language && <span>{item.language.toUpperCase()}</span>}{item.source && <span>{item.source}</span>}
      {item.publishedAt && <span><CalendarDays size={12} /> {item.publishedAt.slice(0, 4)}</span>}{typeof item.rating === "number" && <span><Star size={12} /> {item.rating.toFixed(1)}/10</span>}</div>
      <h3>{item.title}</h3>{item.genres && item.genres.length > 0 && <p className="fine-print">{item.genres.slice(0, 3).join(" · ")}</p>}
      <p>{item.description || "No description supplied by the source."}</p>
      <div className="card-actions">{href && <a className="button small" href={href} target="_blank" rel="noopener noreferrer"><ExternalLink size={15} /> {primaryLabel}</a>}
        {item.detailsPath && <Link className="button small secondary-button" to={item.detailsPath}><Film size={15} /> {t("search.details")}</Link>}
        {libId && MEDIA.has(item.type) && <SaveButton item={{ id: libId, title: item.title, kind: item.type as MediaKind, poster: item.thumbnail, releaseDate: item.publishedAt?.slice(0, 10) ?? null, detailsPath: item.detailsPath, genres: item.genres, language: item.language }} />}
      </div></div></article>;
}

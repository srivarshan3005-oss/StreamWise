import { Link } from "react-router-dom";
import type { RelatedTitle } from "../services/api";
import { useT } from "../hooks/useT";
export default function RelatedTitles({ items }: { items: RelatedTitle[] }) {
  const t = useT(); if (!items?.length) return null;
  return <section className="detail-panel" aria-labelledby="related-h"><h2 id="related-h">{t("det.related")}</h2>
    <ul className="related-list">{items.map(r => <li key={r.id}><Link to={r.detailsPath}>{r.poster ? <img src={r.poster} alt="" loading="lazy" referrerPolicy="no-referrer" /> : <span className="poster-placeholder" aria-hidden="true">{[...r.title][0]}</span>}<span>{r.title}{r.year ? ` (${r.year})` : ""}</span></Link></li>)}</ul></section>;
}

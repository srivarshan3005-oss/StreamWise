import { Link } from "react-router-dom";
import { Clock, X } from "lucide-react";
import { clearRecent, removeRecent } from "@streamwise/shared";
import { useLibrary } from "../state/library";
import { useT } from "../hooks/useT";
export default function RecentlyViewed({ limit = 10, hideWhenEmpty = false }: { limit?: number; hideWhenEmpty?: boolean }) {
  const { lib, update } = useLibrary(); const t = useT(); const list = lib.recent.slice(0, limit);
  if (hideWhenEmpty && !list.length) return null;
  return <section className="section recent-section" aria-labelledby="recent-h">
    <div className="section-head"><h2 id="recent-h"><Clock size={18} /> {t("recent.title")}</h2>
      {list.length > 0 && <button type="button" className="text-action" onClick={() => { if (window.confirm(t("recent.clearConfirm"))) update(clearRecent); }}>{t("recent.clear")}</button>}</div>
    {list.length === 0 ? <p className="fine-print">{t("recent.empty")}</p> : <ul className="recent-list">{list.map(r => <li key={r.id} className="glass recent-item">
      {r.poster ? <img src={r.poster} alt="" loading="lazy" referrerPolicy="no-referrer" /> : <span className="poster-placeholder" aria-hidden="true">{[...r.title][0]}</span>}
      {r.detailsPath ? <Link to={r.detailsPath}>{r.title}</Link> : <span>{r.title}</span>}
      <button type="button" className="icon-action" aria-label={`${t("recent.remove")}: ${r.title}`} onClick={() => update(s => removeRecent(s, r.id))}><X size={14} /></button></li>)}</ul>}
    <p className="fine-print">{t("recent.privacy")}</p></section>;
}

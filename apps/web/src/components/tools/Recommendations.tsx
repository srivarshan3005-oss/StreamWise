import { useState } from "react";
import { Link } from "react-router-dom";
import { Sparkles } from "lucide-react";
import { recommend, type Reason } from "@streamwise/shared";
import { useLibrary } from "../../state/library";
import { useT } from "../../hooks/useT";
export const MOODS = ["Feel-good", "Mind-bending", "Laugh", "Thrill", "Music"] as const;
export default function Recommendations() {
  const { lib } = useLibrary(); const t = useT(); const [mood, setMood] = useState("");
  const recs = recommend(lib, { mood: mood || undefined, limit: 8 });
  const why = (r: Reason) => t(`reason.${r.code}` as const, { v: r.code === "kind" && r.value ? t(`kind.${r.value}` as "kind.movie") : r.value ?? "" });
  return <section className="smart-section" aria-labelledby="rec-h"><div className="smart-heading"><span className="smart-icon"><Sparkles size={20} /></span><div><h2 id="rec-h">{t("rec.title")}</h2><p>{t("rec.intro")}</p></div></div>
    <label>{t("rec.mood")}<select value={mood} onChange={e => setMood(e.target.value)}><option value="">{t("common.all")}</option>{MOODS.map(m => <option key={m}>{m}</option>)}</select></label>
    {recs.length === 0 ? <p className="state glass">{t("rec.empty")}</p> : <ol className="rec-list">{recs.map(r => <li key={r.item.id} className="glass rec-item">
      <strong>{r.item.detailsPath ? <Link to={r.item.detailsPath}>{r.item.title}</Link> : r.item.title}</strong>
      <span className="chip-static">{t(`kind.${r.item.kind}` as const)}</span>
      <details><summary>{t("rec.why")}</summary><ul>{r.reasons.map((x, i) => <li key={i}>{why(x)}</li>)}</ul></details></li>)}</ol>}</section>;
}

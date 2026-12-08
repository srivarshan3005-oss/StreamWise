import { useState } from "react";
import { Dices } from "lucide-react";
import { Link } from "react-router-dom";
import { eligibleForPick, pickRandom, type LibraryItem } from "@streamwise/shared";
import { useLibrary } from "../../state/library";
import { useT } from "../../hooks/useT";
export default function PickForMe() {
  const { lib } = useLibrary(); const t = useT();
  const [col, setCol] = useState(""), [inc, setInc] = useState(false), [res, setRes] = useState<LibraryItem | null | undefined>(undefined);
  const pool = eligibleForPick(lib, { collectionId: col || undefined, includeWatched: inc });
  return <section className="smart-section" aria-labelledby="pick-h"><div className="smart-heading"><span className="smart-icon"><Dices size={20} /></span><div><h2 id="pick-h">{t("pick.title")}</h2><p>{t("pick.intro")}</p></div></div>
    <div className="filters glass">
      <label>{t("pick.from")}<select value={col} onChange={e => { setCol(e.target.value); setRes(undefined); }}><option value="">{t("pick.fromAll")}</option>{lib.collections.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
      <label className="check"><input type="checkbox" checked={inc} onChange={e => { setInc(e.target.checked); setRes(undefined); }} /> {t("pick.includeWatched")}</label>
      <button type="button" className="button small" onClick={() => setRes(pickRandom(pool))}>{res === undefined ? t("pick.button") : t("pick.again")} ({pool.length})</button></div>
    <div aria-live="polite">{res === null && <p className="notice">{t("pick.none")}</p>}
      {res && <p className="winner-note">{t("pick.result")}: <strong>{res.detailsPath ? <Link to={res.detailsPath}>{res.title}</Link> : res.title}</strong></p>}</div></section>;
}

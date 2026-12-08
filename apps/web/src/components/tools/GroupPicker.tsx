import { useState } from "react";
import { Users } from "lucide-react";
import { eligibleForPick, pickRandom, tallyVotes, type Tally } from "@streamwise/shared";
import { useLibrary } from "../../state/library";
import { useT } from "../../hooks/useT";
/** Entirely local: voters take turns on this device. Nothing is sent anywhere. */
export default function GroupPicker() {
  const { lib } = useLibrary(); const t = useT();
  const [cands, setCands] = useState<string[]>([]), [cand, setCand] = useState(""), [voters, setVoters] = useState<string[]>([]), [voter, setVoter] = useState("");
  const [votes, setVotes] = useState<Record<string, string>>({}), [result, setResult] = useState<Tally | null>(null), [drawn, setDrawn] = useState<string | null>(null), [col, setCol] = useState("");
  const addCand = (v: string) => { const c = v.trim().slice(0, 200); if (c && !cands.some(x => x.toLocaleLowerCase() === c.toLocaleLowerCase()) && cands.length < 30) setCands(x => [...x, c]); };
  const reset = () => { setVotes({}); setResult(null); setDrawn(null); };
  const waiting = voters.filter(v => !votes[v]);
  const ready = cands.length >= 2 && voters.length >= 1;
  return <section className="smart-section" aria-labelledby="group-h"><div className="smart-heading"><span className="smart-icon"><Users size={20} /></span><div><h2 id="group-h">{t("group.title")}</h2><p>{t("group.intro")}</p></div></div>
    <div className="group-grid">
      <div><h3>{t("group.candidates")}</h3>
        <form className="watchlist-form" onSubmit={e => { e.preventDefault(); addCand(cand); setCand(""); reset(); }}><input aria-label={t("group.candidates")} value={cand} onChange={e => setCand(e.target.value)} placeholder={t("lib.titlePh")} /><button className="button small" type="submit">{t("common.add")}</button></form>
        <div className="toolbar"><select aria-label={t("group.fromCollection")} value={col} onChange={e => { const id = e.target.value; setCol(id); if (id) { const names = eligibleForPick(lib, { collectionId: id }).map(i => i.title); setCands([...new Set([...cands, ...names])].slice(0, 30)); reset(); } }}><option value="">{t("group.fromCollection")}</option>{lib.collections.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
          <button type="button" className="button small secondary-button" onClick={() => { setCands([...new Set([...cands, ...eligibleForPick(lib).map(i => i.title)])].slice(0, 30)); reset(); }}>{t("group.useWatchlist")}</button></div>
        <ul className="chips">{cands.map(c => <li key={c} className="chip-static">{c} <button type="button" className="icon-action" aria-label={`${t("common.remove")}: ${c}`} onClick={() => { setCands(x => x.filter(y => y !== c)); reset(); }}>×</button></li>)}</ul></div>
      <div><h3>{t("group.voters")}</h3>
        <form className="watchlist-form" onSubmit={e => { e.preventDefault(); const v = voter.trim().slice(0, 40); if (v && !voters.includes(v) && voters.length < 20) { setVoters(x => [...x, v]); reset(); } setVoter(""); }}><input aria-label={t("group.voters")} value={voter} onChange={e => setVoter(e.target.value)} placeholder={t("group.voterPh")} /><button className="button small" type="submit">{t("group.addVoter")}</button></form>
        <ul className="chips">{voters.map(v => <li key={v} className="chip-static">{v} <button type="button" className="icon-action" aria-label={`${t("common.remove")}: ${v}`} onClick={() => { setVoters(x => x.filter(y => y !== v)); setVotes(({ [v]: _x, ...r }) => r); setResult(null); }}>×</button></li>)}</ul></div></div>
    {!ready ? <p className="fine-print">{t("group.needTwo")}</p> : <>
      {voters.map(v => <label key={v} className="vote-row">{t("group.vote", { v })}<select value={votes[v] ?? ""} onChange={e => { setVotes(x => ({ ...x, [v]: e.target.value })); setResult(null); }}><option value="" disabled>—</option>{cands.map(c => <option key={c}>{c}</option>)}</select></label>)}
      {waiting.length > 0 && <p className="fine-print">{t("group.notVoted", { v: waiting.join(", ") })}</p>}
      <div className="toolbar"><button type="button" className="button small" disabled={waiting.length > 0} onClick={() => { setDrawn(null); setResult(tallyVotes(cands, votes)); }}>{t("group.reveal")}</button>
        <button type="button" className="button small secondary-button" onClick={() => { setResult(null); setDrawn(pickRandom(cands)); }}>{t("group.randomDraw")}</button>
        <button type="button" className="button small secondary-button" onClick={() => { setVotes({}); setResult(null); setDrawn(null); }}>{t("group.reset")}</button></div></>}
    <div aria-live="polite">{result?.winner && <div className="winner-note"><p>{t("group.winner")}: <strong>{result.winner}</strong></p>{result.tie && <p>{t("group.tie", { n: result.winners.length })}</p>}
      <ul>{cands.map(c => <li key={c}>{c}: {t("group.votes", { n: result.counts[c] })}</li>)}</ul></div>}
      {drawn && <p className="winner-note">{t("group.winner")}: <strong>{drawn}</strong></p>}</div></section>;
}

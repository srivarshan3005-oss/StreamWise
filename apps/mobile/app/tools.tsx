import React, { useState } from "react";
import { eligibleForPick, pickRandom, recommend, tallyVotes, type LibraryItem, type Reason, type Tally } from "@streamwise/shared";
import { useLibrary } from "../lib/library";
import { go } from "../lib/nav";
import { Btn, Chip, Field, H1, H2, Muted, Notice, Panel, Row, Screen } from "../components/UI";
import Stats from "../components/Stats";

const MOODS = ["Feel-good", "Mind-bending", "Laugh", "Thrill", "Music"];
export default function Tools() {
  const { lib, t } = useLibrary();
  const [mood, setMood] = useState(""); const recs = recommend(lib, { mood: mood || undefined, limit: 8 });
  const why = (r: Reason) => t(`reason.${r.code}` as "reason.genre", { v: r.code === "kind" && r.value ? t(`kind.${r.value}` as "kind.movie") : r.value ?? "" });
  const [col, setCol] = useState(""); const [inc, setInc] = useState(false); const [pick, setPick] = useState<LibraryItem | null | undefined>(undefined); const pool = eligibleForPick(lib, { collectionId: col || undefined, includeWatched: inc });
  const [cands, setCands] = useState<string[]>([]); const [cand, setCand] = useState(""); const [voters, setVoters] = useState<string[]>([]); const [voter, setVoter] = useState(""); const [votes, setVotes] = useState<Record<string, string>>({}); const [res, setRes] = useState<Tally | null>(null); const [drawn, setDrawn] = useState<string | null>(null);
  const addCand = (v: string) => { const x = v.trim().slice(0, 200); if (x && !cands.some(c => c.toLocaleLowerCase() === x.toLocaleLowerCase()) && cands.length < 30) setCands(c => [...c, x]); setRes(null); setDrawn(null); };
  const waiting = voters.filter(v => !votes[v]); const ready = cands.length >= 2 && voters.length >= 1;
  return <Screen>
    <H1>{t("nav.tools")}</H1><Stats />
    <Panel><H2>{t("rec.title")}</H2><Muted>{t("rec.intro")}</Muted><Row><Chip title={t("common.all")} on={!mood} onPress={() => setMood("")} />{MOODS.map(m => <Chip key={m} title={m} on={mood === m} onPress={() => setMood(m)} />)}</Row>
      {recs.length === 0 ? <Notice>{t("rec.empty")}</Notice> : recs.map(r => <Panel key={r.item.id}><H2>{r.item.title}</H2><Muted>{t("rec.why")}:</Muted>{r.reasons.map((x, i) => <Muted key={i}>• {why(x)}</Muted>)}{r.item.detailsPath ? <Btn variant="secondary" title={t("common.open")} label={`${t("common.open")}: ${r.item.title}`} onPress={() => go(r.item.detailsPath!)} /> : null}</Panel>)}</Panel>
    <Panel><H2>{t("pick.title")}</H2><Muted>{t("pick.intro")}</Muted><Muted>{t("pick.from")}</Muted>
      <Row><Chip title={t("pick.fromAll")} on={!col} onPress={() => { setCol(""); setPick(undefined); }} />{lib.collections.map(c => <Chip key={c.id} title={c.name} on={col === c.id} onPress={() => { setCol(c.id); setPick(undefined); }} />)}</Row>
      <Chip title={t("pick.includeWatched")} on={inc} onPress={() => { setInc(!inc); setPick(undefined); }} /><Btn title={`${pick === undefined ? t("pick.button") : t("pick.again")} (${pool.length})`} onPress={() => setPick(pickRandom(pool))} />
      {pick === null ? <Notice>{t("pick.none")}</Notice> : pick ? <Notice>{t("pick.result")}: {pick.title}</Notice> : null}</Panel>
    <Panel><H2>{t("group.title")}</H2><Muted>{t("group.intro")}</Muted><H2>{t("group.candidates")}</H2>
      <Field label={t("group.candidates")} placeholder={t("lib.titlePh")} value={cand} onChangeText={setCand} onSubmitEditing={() => { addCand(cand); setCand(""); }} /><Row><Btn title={t("common.add")} onPress={() => { addCand(cand); setCand(""); }} /><Btn variant="secondary" title={t("group.useWatchlist")} onPress={() => { setCands([...new Set([...cands, ...eligibleForPick(lib).map(i => i.title)])].slice(0, 30)); setRes(null); }} /></Row>
      <Row>{cands.map(c => <Chip key={c} title={`${c} ✕`} label={`${t("common.remove")}: ${c}`} onPress={() => { setCands(x => x.filter(y => y !== c)); setRes(null); }} />)}</Row>
      <H2>{t("group.voters")}</H2><Field label={t("group.voters")} placeholder={t("group.voterPh")} value={voter} onChangeText={setVoter} onSubmitEditing={() => { const v = voter.trim().slice(0, 40); if (v && !voters.includes(v) && voters.length < 20) { setVoters(x => [...x, v]); setRes(null); } setVoter(""); }} />
      <Btn title={t("group.addVoter")} onPress={() => { const v = voter.trim().slice(0, 40); if (v && !voters.includes(v) && voters.length < 20) { setVoters(x => [...x, v]); setRes(null); } setVoter(""); }} />
      <Row>{voters.map(v => <Chip key={v} title={`${v} ✕`} label={`${t("common.remove")}: ${v}`} onPress={() => { setVoters(x => x.filter(y => y !== v)); setVotes(({ [v]: _x, ...r }) => r); setRes(null); }} />)}</Row>
      {!ready ? <Muted>{t("group.needTwo")}</Muted> : <>{voters.map(v => <React.Fragment key={v}><Muted>{t("group.vote", { v })}</Muted><Row>{cands.map(c => <Chip key={c} title={c} label={`${v}: ${c}`} on={votes[v] === c} onPress={() => { setVotes(x => ({ ...x, [v]: c })); setRes(null); }} />)}</Row></React.Fragment>)}
        {waiting.length ? <Muted>{t("group.notVoted", { v: waiting.join(", ") })}</Muted> : null}
        <Row><Btn title={t("group.reveal")} disabled={waiting.length > 0} onPress={() => { setDrawn(null); setRes(tallyVotes(cands, votes)); }} /><Btn variant="secondary" title={t("group.randomDraw")} onPress={() => { setRes(null); setDrawn(pickRandom(cands)); }} /><Btn variant="secondary" title={t("group.reset")} onPress={() => { setVotes({}); setRes(null); setDrawn(null); }} /></Row></>}
      {res?.winner ? <Notice>{t("group.winner")}: {res.winner}{res.tie ? `\n${t("group.tie", { n: res.winners.length })}` : ""}{"\n"}{cands.map(c => `${c}: ${t("group.votes", { n: res.counts[c] })}`).join("\n")}</Notice> : null}{drawn ? <Notice>{t("group.winner")}: {drawn}</Notice> : null}</Panel>
  </Screen>;
}

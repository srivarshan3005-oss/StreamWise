import React, { useState } from "react";
import { TouchableOpacity, Text } from "react-native";
import { markSeason, progressSummary, setSeasons, toggleEpisode, type LibraryItem } from "@streamwise/shared";
import { useLibrary } from "../lib/library";
import { Btn, ErrorText, Field, Muted, Row, useUI } from "./UI";

export default function EpisodeTracker({ item }: { item: LibraryItem }) {
  const { update, t } = useLibrary(); const { s } = useUI(); const [open, setOpen] = useState(false); const [count, setCount] = useState("10"); const [err, setErr] = useState("");
  const seasons = item.progress.seasons ?? []; const watched = new Set(item.progress.episodes ?? []); const sum = progressSummary(item);
  const run = (fn: Parameters<typeof update>[0]) => setErr(update(fn) ?? "");
  const n = Math.min(9999, Math.max(1, parseInt(count, 10) || 1));
  return <>
    <Btn variant="secondary" title={`${sum.total ? t("lib.episodesDone", { done: sum.done, total: sum.total }) : t("lib.episodesDoneUnknown", { done: sum.done })} ${open ? "▲" : "▼"}`} label={`${sum.total ? t("lib.episodesDone", { done: sum.done, total: sum.total }) : t("lib.episodesDoneUnknown", { done: sum.done })} — ${item.title}`} onPress={() => setOpen(o => !o)} />
    {open ? <>
      {seasons.length === 0 ? <Muted>{t("lib.setupSeasons")}</Muted> : <Muted>{t("m.addEpisode")}</Muted>}
      {seasons.map((cnt, si) => { const sn = si + 1; const all = Array.from({ length: cnt }, (_, e) => watched.has(`s${sn}e${e + 1}`)).every(Boolean);
        return <React.Fragment key={sn}><Muted>{t("lib.season", { n: sn })}</Muted>
          <Row>{Array.from({ length: cnt }, (_, e) => { const k = `s${sn}e${e + 1}`, on = watched.has(k);
            return <TouchableOpacity key={k} accessibilityRole="button" accessibilityState={{ selected: on }} accessibilityLabel={`${t("lib.season", { n: sn })}, ${t("lib.episode", { n: e + 1 })}`} onPress={() => run(st => toggleEpisode(st, item.id, sn, e + 1))} style={[s.chip, { minWidth: 44, alignItems: "center" }, on && s.chipOn]}><Text style={[s.chipText, on && s.chipTextOn]}>{e + 1}</Text></TouchableOpacity>; })}</Row>
          <Btn variant="secondary" title={all ? t("lib.unmarkSeason") : t("lib.markSeason")} label={`${all ? t("lib.unmarkSeason") : t("lib.markSeason")}: ${t("lib.season", { n: sn })}`} onPress={() => run(st => markSeason(st, item.id, sn, cnt, !all))} /></React.Fragment>; })}
      <Muted>{t("lib.episodesInSeason", { n: seasons.length + 1 })}</Muted>
      <Field label={t("lib.episodesInSeason", { n: seasons.length + 1 })} keyboardType="number-pad" value={count} onChangeText={setCount} />
      <Row><Btn title={t("lib.addSeason")} onPress={() => run(st => setSeasons(st, item.id, [...seasons, n]))} />{seasons.length ? <Btn variant="secondary" title={t("lib.removeSeason")} onPress={() => run(st => setSeasons(st, item.id, seasons.slice(0, -1)))} /> : null}</Row>
      {err ? <ErrorText>{err}</ErrorText> : null}</> : null}
  </>;
}

import React, { useState } from "react";
import { Image, View } from "react-native";
import { WATCH_STATUSES, addToCollection, progressSummary, removeFromWatchlist, setPercent, setStatus, updateItem, type LibraryItem, type WatchStatus } from "@streamwise/shared";
import { useLibrary } from "../lib/library";
import { confirmAction } from "../lib/confirm";
import { go } from "../lib/nav";
import { Btn, Chip, ErrorText, Field, H2, Muted, Panel, Row } from "./UI";
import EpisodeTracker from "./EpisodeTracker";

const EPISODIC = new Set(["tv", "anime"]);
export default function ItemCard({ item: i }: { item: LibraryItem }) {
  const { lib, update, t } = useLibrary(); const [err, setErr] = useState(""); const [more, setMore] = useState(false);
  const run = (fn: Parameters<typeof update>[0]) => setErr(update(fn) ?? "");
  const sum = progressSummary(i); const free = lib.collections.filter(c => !c.itemIds.includes(i.id)); const inCols = lib.collections.filter(c => c.itemIds.includes(i.id));
  return <Panel>
    <View style={{ flexDirection: "row", gap: 12 }}>{i.poster ? <Image accessibilityIgnoresInvertColors source={{ uri: i.poster }} style={{ width: 56, height: 84, borderRadius: 8 }} /> : null}
      <View style={{ flex: 1, gap: 2 }}><H2>{i.title}</H2><Muted>{[t(`kind.${i.kind}` as "kind.movie"), i.releaseDate?.slice(0, 4), i.genres.slice(0, 2).join(", ")].filter(Boolean).join(" · ")}</Muted>{inCols.length ? <Muted>{inCols.map(c => c.name).join(", ")}</Muted> : null}
        {i.detailsPath ? <Btn variant="secondary" title={t("common.open")} label={`${t("common.open")}: ${i.title}`} onPress={() => go(i.detailsPath!)} /> : null}</View></View>
    <Muted>{t("common.status")}</Muted>
    <Row>{WATCH_STATUSES.map(st => <Chip key={st} title={t(`status.${st}` as "status.planned")} label={`${t(`status.${st}` as "status.planned")}: ${i.title}`} on={i.status === st} onPress={() => run(s => setStatus(s, i.id, st as WatchStatus))} />)}</Row>
    {EPISODIC.has(i.kind) ? <EpisodeTracker item={i} /> : <>
      <Muted>{t("lib.progress")}: {t("lib.percentWatched", { n: sum.percent ?? 0 })}</Muted>
      <Row>{[0, 25, 50, 75, 100].map(p => <Chip key={p} title={`${p}%`} label={`${p}% — ${i.title}`} on={(sum.percent ?? 0) === p} onPress={() => run(s => setPercent(s, i.id, p))} />)}</Row></>}
    <Btn variant="secondary" title={more ? "▲" : `${t("common.rating")} · ${t("common.notes")} · ${t("nav.collections")} ▼`} label={`${t("common.rating")} · ${t("common.notes")} · ${t("nav.collections")} — ${i.title}`} onPress={() => setMore(m => !m)} />
    {more ? <>
      <Muted>{t("common.rating")}: {i.rating ? `${i.rating}/10` : t("common.unrated")}</Muted>
      <Row><Btn variant="secondary" title="−" label={`${t("m.minus")}: ${t("common.rating")}`} onPress={() => run(s => updateItem(s, i.id, { rating: i.rating && i.rating > 1 ? i.rating - 1 : null }))} />
        <Btn variant="secondary" title="+" label={`${t("m.plus")}: ${t("common.rating")}`} onPress={() => run(s => updateItem(s, i.id, { rating: Math.min(10, (i.rating ?? 0) + 1) }))} /></Row>
      <Field label={`${t("common.notes")}: ${i.title}`} placeholder={t("common.notes")} maxLength={500} value={i.note} onChangeText={v => run(s => updateItem(s, i.id, { note: v }))} multiline />
      {free.length ? <><Muted>{t("lib.addToCollection")}</Muted><Row>{free.map(c => <Chip key={c.id} title={c.name} label={`${t("lib.addToCollection")} ${c.name}: ${i.title}`} onPress={() => run(s => addToCollection(s, c.id, i.id))} />)}</Row></> : null}
      <Btn variant="danger" title={t("common.remove")} label={`${t("common.remove")}: ${i.title}`} onPress={() => confirmAction(t("common.remove"), t("lib.removeConfirm", { t: i.title }), t("common.remove"), t("common.cancel"), () => run(s => removeFromWatchlist(s, i.id)))} /></> : null}
    {err ? <ErrorText>{err}</ErrorText> : null}</Panel>;
}

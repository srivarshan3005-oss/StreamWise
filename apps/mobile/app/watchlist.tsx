import React, { useState } from "react";
import { MEDIA_KINDS, WATCH_STATUSES, addToWatchlist, listWatchlist, type MediaKind, type WatchFilter, type WatchSort } from "@streamwise/shared";
import { useLibrary } from "../lib/library";
import { Btn, Chip, ErrorText, Field, H1, Muted, Notice, Row, Screen } from "../components/UI";
import ItemCard from "../components/ItemCard";
import Stats from "../components/Stats";
import Recent from "../components/Recent";

const SORTS: WatchSort[] = ["added", "updated", "title", "release", "rating"];
export default function Watchlist() {
  const { lib, update, t } = useLibrary(); const [f, setF] = useState<WatchFilter>({ query: "", kind: "all", status: "all", sort: "added" }); const [title, setTitle] = useState(""); const [kind, setKind] = useState<MediaKind>("movie"); const [msg, setMsg] = useState("");
  const total = Object.keys(lib.items).length; const items = listWatchlist(lib, f);
  const add = () => { const v = title.trim(); if (!v) return; if (Object.values(lib.items).some(i => i.title.toLocaleLowerCase() === v.toLocaleLowerCase() && i.kind === kind)) return setMsg(t("lib.duplicate"));
    const id = `manual-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`; const err = update(s => addToWatchlist(s, { id, title: v, kind })); setMsg(err ?? ""); if (!err) setTitle(""); };
  return <Screen>
    <H1>{t("lib.title")}</H1><Muted>{t("lib.intro")} {t("lib.saved", { n: total })}</Muted><Stats />
    <Muted>{t("lib.addTitle")}</Muted><Field label={t("lib.addTitle")} placeholder={t("lib.titlePh")} value={title} onChangeText={setTitle} onSubmitEditing={add} maxLength={200} />
    <Row>{MEDIA_KINDS.map(k => <Chip key={k} title={t(`kind.${k}` as "kind.movie")} on={kind === k} onPress={() => setKind(k)} />)}</Row>
    <Btn title={t("lib.addManual")} onPress={add} />{msg ? <ErrorText>{msg}</ErrorText> : null}
    <Field label={t("common.search")} placeholder={t("common.search")} value={f.query} onChangeText={v => setF(x => ({ ...x, query: v }))} />
    <Row><Chip title={t("common.all")} on={f.status === "all"} onPress={() => setF(x => ({ ...x, status: "all" }))} />{WATCH_STATUSES.map(s => <Chip key={s} title={t(`status.${s}` as "status.planned")} on={f.status === s} onPress={() => setF(x => ({ ...x, status: s }))} />)}</Row>
    <Row><Chip title={t("common.all")} on={f.kind === "all"} onPress={() => setF(x => ({ ...x, kind: "all" }))} />{MEDIA_KINDS.map(k => <Chip key={k} title={t(`kind.${k}` as "kind.movie")} on={f.kind === k} onPress={() => setF(x => ({ ...x, kind: k }))} />)}</Row>
    <Row>{SORTS.map(s => <Chip key={s} title={t(`sort.${s}` as "sort.added")} on={f.sort === s} onPress={() => setF(x => ({ ...x, sort: s }))} />)}</Row>
    {total === 0 ? <Notice>{t("lib.empty")} — {t("lib.emptyHint")}</Notice> : items.length === 0 ? <Notice>{t("lib.noMatch")}</Notice> : null}
    {items.map(i => <ItemCard key={i.id} item={i} />)}<Recent />
  </Screen>;
}

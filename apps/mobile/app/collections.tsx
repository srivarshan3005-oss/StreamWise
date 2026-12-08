import React, { useState } from "react";
import { addToCollection, comparableQuery, createCollection, deleteCollection, moveInCollection, removeFromCollection, renameCollection } from "@streamwise/shared";
import { useLibrary } from "../lib/library";
import { confirmAction } from "../lib/confirm";
import { go } from "../lib/nav";
import { Btn, Chip, ErrorText, Field, H1, H2, Muted, Notice, Panel, Row, Screen } from "../components/UI";

export default function Collections() {
  const { lib, update, t } = useLibrary(); const [name, setName] = useState(""); const [err, setErr] = useState(""); const [sel, setSel] = useState(""); const [q, setQ] = useState(""); const [renaming, setRenaming] = useState<string | null>(null); const [rename, setRename] = useState("");
  const run = (fn: Parameters<typeof update>[0]) => { const e = update(fn); setErr(e ?? ""); return !e; };
  const col = lib.collections.find(c => c.id === sel) ?? null; const items = col ? col.itemIds.map(id => lib.items[id]).filter(Boolean) : [];
  const shown = items.filter(i => !q || comparableQuery(i.title).includes(comparableQuery(q))); const addable = col ? Object.values(lib.items).filter(i => !col.itemIds.includes(i.id)).sort((a, b) => a.title.localeCompare(b.title)) : [];
  return <Screen>
    <H1>{t("col.title")}</H1><Muted>{t("col.intro")}</Muted>
    <Field label={t("col.new")} placeholder={t("col.namePh")} value={name} onChangeText={setName} maxLength={60} onSubmitEditing={() => { if (run(s => createCollection(s, name))) setName(""); }} />
    <Btn title={t("common.create")} onPress={() => { if (run(s => createCollection(s, name))) setName(""); }} />{err ? <ErrorText>{err}</ErrorText> : null}
    {lib.collections.length === 0 ? <Notice>{t("col.empty")} — {t("col.emptyHint")}</Notice> : null}
    {lib.collections.map(c => <Panel key={c.id}>
      {renaming === c.id ? <><Field label={t("common.rename")} value={rename} onChangeText={setRename} maxLength={60} autoFocus /><Row><Btn title={t("common.save")} onPress={() => { if (run(s => renameCollection(s, c.id, rename))) setRenaming(null); }} /><Btn variant="secondary" title={t("common.cancel")} onPress={() => setRenaming(null)} /></Row></>
        : <><Chip title={`${c.name} · ${t("col.items", { n: c.itemIds.length })}`} on={c.id === sel} onPress={() => { setSel(c.id === sel ? "" : c.id); setQ(""); }} />
          <Row><Btn variant="secondary" title={t("common.rename")} label={`${t("common.rename")}: ${c.name}`} onPress={() => { setRenaming(c.id); setRename(c.name); }} />
            <Btn variant="danger" title={t("common.delete")} label={`${t("common.delete")}: ${c.name}`} onPress={() => confirmAction(t("common.delete"), t("col.deleteConfirm", { n: c.name }), t("common.delete"), t("common.cancel"), () => { if (sel === c.id) setSel(""); run(s => deleteCollection(s, c.id)); })} /></Row></>}
    </Panel>)}
    {col ? <Panel><H2>{col.name}</H2>
      {addable.length ? <><Muted>{t("col.addTitle")}</Muted><Row>{addable.map(i => <Chip key={i.id} title={i.title} label={`${t("common.add")}: ${i.title}`} onPress={() => run(s => addToCollection(s, col.id, i.id))} />)}</Row></> : Object.keys(lib.items).length ? <Muted>{t("col.noneToAdd")}</Muted> : null}
      {items.length > 3 ? <Field label={t("col.search")} placeholder={t("col.search")} value={q} onChangeText={setQ} /> : null}
      {items.length === 0 ? <Muted>{t("col.emptyCollection")}</Muted> : shown.map(i => { const idx = col.itemIds.indexOf(i.id); return <Row key={i.id}>
        <Btn variant="secondary" title={`${i.title} (${t(`status.${i.status}` as "status.planned")})`} label={`${t("common.open")}: ${i.title}`} onPress={() => i.detailsPath && go(i.detailsPath)} />
        <Btn variant="secondary" title="↑" label={`${t("common.moveUp")}: ${i.title}`} disabled={!!q || idx === 0} onPress={() => run(s => moveInCollection(s, col.id, i.id, -1))} />
        <Btn variant="secondary" title="↓" label={`${t("common.moveDown")}: ${i.title}`} disabled={!!q || idx === col.itemIds.length - 1} onPress={() => run(s => moveInCollection(s, col.id, i.id, 1))} />
        <Btn variant="secondary" title="✕" label={`${t("common.remove")}: ${i.title}`} onPress={() => run(s => removeFromCollection(s, col.id, i.id))} /></Row>; })}</Panel> : null}
  </Screen>;
}

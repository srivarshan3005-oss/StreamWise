import React from "react";
import { clearRecent, removeRecent } from "@streamwise/shared";
import { useLibrary } from "../lib/library";
import { confirmAction } from "../lib/confirm";
import { go } from "../lib/nav";
import { Btn, H2, Muted, Panel, Row } from "./UI";
export default function Recent({ limit = 8, hideWhenEmpty = false }: { limit?: number; hideWhenEmpty?: boolean }) {
  const { lib, update, t } = useLibrary(); const list = lib.recent.slice(0, limit); if (hideWhenEmpty && !list.length) return null;
  return <Panel><H2>{t("recent.title")}</H2>{list.length === 0 ? <Muted>{t("recent.empty")}</Muted> : list.map(r => <Row key={r.id}>
    <Btn variant="secondary" title={r.title} label={`${t("common.open")}: ${r.title}`} onPress={() => r.detailsPath && go(r.detailsPath)} /><Btn variant="secondary" title="✕" label={`${t("recent.remove")}: ${r.title}`} onPress={() => update(s => removeRecent(s, r.id))} /></Row>)}
    {list.length ? <Btn variant="danger" title={t("recent.clear")} onPress={() => confirmAction(t("recent.clear"), t("recent.clearConfirm"), t("recent.clear"), t("common.cancel"), () => update(clearRecent))} /> : null}<Muted>{t("recent.privacy")}</Muted></Panel>;
}

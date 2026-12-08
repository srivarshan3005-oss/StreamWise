import React from "react";
import { removeFromWatchlist, addToWatchlist, type NewItem } from "@streamwise/shared";
import { useLibrary } from "../lib/library";
import { confirmAction } from "../lib/confirm";
import { Btn, ErrorText } from "./UI";
export default function SaveToggle({ item }: { item: NewItem }) {
  const { lib, update, t } = useLibrary(); const [err, setErr] = React.useState(""); const cur = lib.items[item.id]; const saved = !!cur;
  const toggle = () => {
    if (!saved) return setErr(update(s => addToWatchlist(s, item)) ?? "");
    const risky = !!(cur.note || cur.rating || cur.status !== "planned" || cur.progress.percent || cur.progress.episodes?.length);
    const doIt = () => setErr(update(s => removeFromWatchlist(s, item.id)) ?? "");
    if (risky) confirmAction(t("common.remove"), t("lib.removeConfirm", { t: cur.title }), t("common.remove"), t("common.cancel"), doIt); else doIt();
  };
  return <><Btn title={saved ? t("m.savedBtn") : t("m.saveBtn")} label={`${saved ? t("m.savedBtn") : t("m.saveBtn")}: ${item.title}`} variant={saved ? "secondary" : "primary"} onPress={toggle} />{err ? <ErrorText>{err}</ErrorText> : null}</>;
}

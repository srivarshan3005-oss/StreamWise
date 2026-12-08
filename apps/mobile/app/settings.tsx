import React, { useState } from "react";
import { Share, Switch, View } from "react-native";
import Constants from "expo-constants";
import { mergeLibraries, parseBackup, previewImport, serializeBackup, setPreferences, MEDIA_KINDS, type ImportPreview, type LibraryState, type MediaKind } from "@streamwise/shared";
import { useLibrary } from "../lib/library";
import { confirmAction } from "../lib/confirm";
import { API_BASE, backendConfigured } from "../services/api";
import { Btn, Chip, ErrorText, Field, H1, H2, Label, Muted, Notice, Panel, Row, Screen, useColors } from "../components/UI";

const REGIONS = ["IN", "US", "GB", "CA", "AU"] as const;
const csv = (v: string, n = 30) => [...new Set(v.split(",").map(x => x.trim().normalize("NFC").slice(0, 40)).filter(Boolean))].slice(0, n);
type Pending = { state: LibraryState; warnings: string[]; preview: ImportPreview; fromVersion: number };

export default function Settings() {
  const { lib, update, replace, resetAll, saveError, warnings, canPersist, t } = useLibrary(); const c = useColors(); const p = lib.preferences;
  const [notice, setNotice] = useState(""); const [exportText, setExportText] = useState(""); const [importText, setImportText] = useState(""); const [pending, setPending] = useState<Pending | null>(null); const [importErr, setImportErr] = useState("");
  const [genres, setGenres] = useState(p.genres.join(", ")); const [excluded, setExcluded] = useState(p.excludedGenres.join(", ")); const [langs, setLangs] = useState(p.languages.join(", "));
  const check = () => { setImportErr(""); setPending(null); try { const r = parseBackup(importText); setPending({ ...r, preview: previewImport(lib, r.state) }); } catch (e) { setImportErr(e instanceof Error ? e.message : "Import failed."); } };
  const apply = (mode: "keep-existing" | "prefer-incoming" | "replace") => {
    if (!pending) return;
    const done = () => { setNotice(mode === "replace" ? t("bk.replaced") : t("bk.merged")); setPending(null); setImportText(""); };
    if (mode === "replace") confirmAction(t("bk.replace"), t("bk.confirmReplace", { a: pending.preview.currentItems, b: pending.preview.incomingItems }), t("bk.replace"), t("common.cancel"), () => { replace(pending.state); done(); });
    else { replace(mergeLibraries(lib, pending.state, mode)); done(); }
  };
  const pv = pending?.preview;
  return <Screen>
    <Label>{t("set.eyebrow")}</Label><H1>{t("set.title")}</H1><Muted>{t("set.sub")}</Muted>
    {saveError ? <ErrorText>{saveError}</ErrorText> : null}{!canPersist ? <ErrorText>{t("set.paused")}</ErrorText> : null}{warnings.length ? <Notice>{t("set.notes")} {warnings.slice(0, 5).join(" ")}</Notice> : null}
    <Panel><H2>{t("set.language")}</H2><Muted>{t("set.languageHint")}</Muted><Row><Chip title="English" on={p.uiLanguage === "en"} onPress={() => { update(s => setPreferences(s, { uiLanguage: "en" })); }} /><Chip title="தமிழ்" on={p.uiLanguage === "ta"} onPress={() => { update(s => setPreferences(s, { uiLanguage: "ta" })); }} /></Row></Panel>
    <Panel><H2>{t("set.theme")}</H2><Muted>{t("set.themeHint")}</Muted><Row>{(["dark", "light", "system"] as const).map(m => <Chip key={m} title={t(`set.${m}` as "set.dark")} on={p.theme === m} onPress={() => { update(s => setPreferences(s, { theme: m })); }} />)}</Row></Panel>
    <Panel><View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12 }}><View style={{ flex: 1 }}><H2>{t("set.lowData")}</H2><Muted>{t("set.lowDataHint")}</Muted></View>
      <Switch accessibilityLabel={t("set.lowData")} value={p.lowData} onValueChange={v => { update(s => setPreferences(s, { lowData: v })); }} trackColor={{ true: c.accent, false: c.line }} /></View></Panel>
    <Panel><H2>{t("set.region")}</H2><Muted>{t("set.regionHint")}</Muted><Row>{REGIONS.map(r => <Chip key={r} title={t(`rg.${r}` as "rg.IN")} on={p.region === r} onPress={() => { update(s => setPreferences(s, { region: r })); }} />)}</Row></Panel>
    <Panel><H2>{t("set.kinds")}</H2><Muted>{t("set.kindsHint")}</Muted><Row>{MEDIA_KINDS.filter(k => k !== "other").map(k => <Chip key={k} title={t(`kind.${k}` as "kind.movie")} on={p.kinds.includes(k as MediaKind)} onPress={() => { update(s => setPreferences(s, { kinds: s.preferences.kinds.includes(k) ? s.preferences.kinds.filter(x => x !== k) : [...s.preferences.kinds, k] })); }} />)}</Row>
      <Muted>{t("set.genresHint")}</Muted><Field label={t("set.genres")} placeholder={t("set.genres")} value={genres} onChangeText={setGenres} onEndEditing={() => { update(s => setPreferences(s, { genres: csv(genres) })); }} />
      <Field label={t("set.excluded")} placeholder={t("set.excluded")} value={excluded} onChangeText={setExcluded} onEndEditing={() => { update(s => setPreferences(s, { excludedGenres: csv(excluded) })); }} />
      <Muted>{t("set.languagesHint")}</Muted><Field label={t("set.languages")} placeholder={t("set.languages")} value={langs} onChangeText={setLangs} autoCapitalize="none" onEndEditing={() => { update(s => setPreferences(s, { languages: csv(langs, 10).map(x => x.toLowerCase()).filter(x => /^[a-z]{2,3}$/.test(x)) })); }} /></Panel>
    <Panel><H2>{t("bk.title")}</H2><Muted>{t("bk.intro")}</Muted>
      <Row><Btn title={t("m.prepare")} onPress={() => { setExportText(serializeBackup(lib)); setNotice(t("bk.exported")); }} />{exportText ? <Btn variant="secondary" title={t("m.share")} onPress={() => { void Share.share({ message: exportText, title: "streamwise-backup.json" }).catch(() => undefined); }} /> : null}</Row>
      {exportText ? <><Field label={t("m.exportText")} value={exportText} multiline editable={false} style={{ maxHeight: 140 }} /><Muted>{t("m.copyHint")}</Muted></> : null}
      <Muted>{t("m.importIntro")}</Muted><Field label={t("m.pasteHere")} placeholder={t("m.pasteHere")} value={importText} onChangeText={setImportText} multiline autoCapitalize="none" autoCorrect={false} style={{ maxHeight: 120 }} />
      <Btn variant="secondary" title={t("m.checkImport")} disabled={!importText.trim()} onPress={check} />{importErr ? <ErrorText>{importErr}</ErrorText> : null}
      {pending && pv ? <Notice><H2>{t("bk.preview")}</H2><Muted>{t("bk.contains", { f: "", v: pending.fromVersion, a: pv.incomingItems, b: pv.incomingCollections }).trim()}</Muted>
        <Muted>• {t("bk.newTitles", { n: pv.newItems })}{"\n"}• {t("bk.dupTitles", { n: pv.duplicateItems })}{pv.changedDuplicates ? ` (${t("bk.differ", { n: pv.changedDuplicates })})` : ""}{"\n"}• {t("bk.newCols", { n: pv.newCollections })}, {t("bk.sameCols", { n: pv.mergedCollections })}</Muted>
        {pending.warnings.length ? <Muted>{t("bk.warnings", { n: pending.warnings.length })}: {pending.warnings.slice(0, 3).join(" ")}</Muted> : null}
        <Row><Btn title={t("bk.mergeKeep")} onPress={() => apply("keep-existing")} /><Btn variant="secondary" title={t("bk.mergeNew")} onPress={() => apply("prefer-incoming")} /><Btn variant="secondary" title={t("bk.replace")} onPress={() => apply("replace")} /><Btn variant="secondary" title={t("common.cancel")} onPress={() => setPending(null)} /></Row></Notice> : null}</Panel>
    <Panel><H2>{t("set.storage")}</H2><Muted>{t("set.storageLs", { a: Object.keys(lib.items).length, b: lib.collections.length }).replace("localStorage", "AsyncStorage").replace(/\(IndexedDB[^)]*\)/, "")}</Muted>
      <H2>{t("m.apiNote")}</H2><Muted>{backendConfigured ? t("m.apiOn", { u: API_BASE }) : t("m.apiOff")}</Muted><Muted>v{Constants.expoConfig?.version ?? "1.0.0"}</Muted></Panel>
    <Panel><H2>{t("set.privacy")}</H2><Muted>{t("set.privacyText")}</Muted><H2>{t("set.clear")}</H2><Muted>{t("set.clearHint")}</Muted>
      <Btn variant="danger" title={t("set.clear")} onPress={() => confirmAction(t("set.clear"), t("set.clearConfirm"), t("set.clear"), t("common.cancel"), () => { resetAll().then(() => setNotice(t("set.cleared")), () => setNotice(t("set.clearFail"))); })} /></Panel>
    {notice ? <Notice>{notice}</Notice> : null}
  </Screen>;
}

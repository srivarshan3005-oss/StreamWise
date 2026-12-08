import React, { useState } from "react";
import { setPreferences } from "@streamwise/shared";
import { Switch, View } from "react-native";
import { useLibrary } from "../lib/library";
import { go } from "../lib/nav";
import { Btn, Chip, Field, H1, H2, Label, Muted, Notice, Panel, Row, Screen, useColors } from "../components/UI";
import Recent from "../components/Recent";

const IDEAS_EN = ["Vikram", "Tamil comedy movies", "Anime series", "Space documentaries", "Korean thrillers"];
const IDEAS_TA = ["விக்ரம்", "தமிழ் நகைச்சுவை படங்கள்", "அனிமே தொடர்", "விண்வெளி ஆவணப்படங்கள்", "கொரிய திரில்லர்"];
export default function Home() {
  const { lib, update, t } = useLibrary(); const c = useColors(); const [q, setQ] = useState(""); const ideas = lib.preferences.uiLanguage === "ta" ? IDEAS_TA : IDEAS_EN;
  const search = (v = q) => { const x = v.trim(); if (x) go(`/search?q=${encodeURIComponent(x)}`); };
  return <Screen>
    <Label>{t("home.eyebrow")}</Label><H1>{t("home.h1a")} {t("home.h1b")}</H1><Muted>{t("home.copy")}</Muted>
    <Field label={t("home.placeholder")} placeholder={t("home.placeholder")} value={q} onChangeText={setQ} onSubmitEditing={() => search()} returnKeyType="search" maxLength={200} />
    <Btn title={t("search.button")} onPress={() => search()} />
    <Muted>{t("home.tryTitle")}</Muted><Row>{ideas.map(i => <Chip key={i} title={i} onPress={() => search(i)} />)}</Row>
    <Panel><Label>{t("home.moodEyebrow")}</Label><H2>{t("home.exploreTitle")}</H2><Row>
      {([["movie", "home.movies"], ["tv", "home.series"], ["anime", "home.anime"], ["documentary", "home.docs"]] as const).map(([k, key]) => <Chip key={k} title={t(key)} onPress={() => go(`/search?type=${k}`)} />)}</Row></Panel>
    <Panel><Label>{t("home.promoEyebrow")}</Label><H2>{t("home.promoTitle")}</H2><Muted>{t("home.promoText")}</Muted><Btn title={t("home.promoBtn")} onPress={() => go("/calendar")} /></Panel>
    <Row><Btn variant="secondary" title={t("nav.tools")} onPress={() => go("/tools")} /><Btn variant="secondary" title={t("nav.releases")} onPress={() => go("/releases")} /><Btn variant="secondary" title={t("nav.estimator")} onPress={() => go("/estimator")} /><Btn variant="secondary" title={t("layout.privacyAbout")} onPress={() => go("/about")} /></Row>
    <Panel><View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12 }}><View style={{ flex: 1 }}><H2>{t("home.lowData")}</H2><Muted>{t("home.lowDataText")}</Muted></View>
      <Switch accessibilityLabel={t("home.lowData")} value={lib.preferences.lowData} onValueChange={v => { update(s => setPreferences(s, { lowData: v })); }} trackColor={{ true: c.accent, false: c.line }} /></View></Panel>
    <Recent limit={6} hideWhenEmpty />
    <Notice>{t("home.tagLocal")} · {t("home.tagOffline")}</Notice>
  </Screen>;
}

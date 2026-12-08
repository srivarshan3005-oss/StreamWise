import React from "react";
import { useLibrary } from "../lib/library";
import { H1, H2, Label, Muted, Panel, Screen } from "../components/UI";
export default function About() {
  const { t } = useLibrary();
  return <Screen><Label>{t("about.eyebrow")}</Label><H1>{t("about.title")}</H1><Muted>{t("about.intro")}</Muted>
    <Panel>{(["privacy", "sync", "legal", "rec", "attr", "contact"] as const).map(k => <React.Fragment key={k}><H2>{t(`about.${k}H` as "about.privacyH")}</H2><Muted>{t(`about.${k}P` as "about.privacyP")}</Muted></React.Fragment>)}</Panel></Screen>;
}

import React, { useState } from "react";
import { estimateData } from "@streamwise/shared";
import { useLibrary } from "../lib/library";
import { Chip, ErrorText, Field, H1, H2, Label, Muted, Notice, Panel, Row, Screen } from "../components/UI";

export default function Estimator() {
  const { t } = useLibrary(); const [minutes, setMinutes] = useState("120"); const [bitrate, setBitrate] = useState("3000"); const [reserve, setReserve] = useState(10);
  const m = Number(minutes), b = Number(bitrate); let result: ReturnType<typeof estimateData> | null = null; try { result = estimateData(m, b, reserve); } catch { result = null; }
  return <Screen>
    <Label>{t("est.eyebrow")}</Label><H1>{t("est.title")}</H1><Muted>{t("est.intro")}</Muted>
    <Panel><H2>{t("est.settings")}</H2><Muted>{t("est.duration")}</Muted><Field label={t("est.duration")} keyboardType="number-pad" value={minutes} onChangeText={setMinutes} /><Muted>{t("est.bitrate")}</Muted><Field label={t("est.bitrate")} keyboardType="number-pad" value={bitrate} onChangeText={setBitrate} />
      <Muted>{t("est.presets")}</Muted><Row>{[["est.low", 500], ["est.sd", 1000], ["est.hd", 3000], ["est.high", 5000]].map(([k, v]) => <Chip key={String(k)} title={`${t(k as "est.low")} · ${v}`} on={Number(bitrate) === v} onPress={() => setBitrate(String(v))} />)}</Row>
      <Muted>{t("est.reserve")}: {reserve}%</Muted><Row>{[0, 10, 20, 30].map(r => <Chip key={r} title={`${r}%`} on={reserve === r} onPress={() => setReserve(r)} />)}</Row><Muted>{t("est.assumption")}</Muted></Panel>
    {result ? <Panel><Label>{t("est.estimated")}</Label><H1>{result.estimatedGB >= 1 ? `${result.estimatedGB.toFixed(2)} GB` : `${result.estimatedMB.toFixed(0)} MB`}</H1><Muted>{t("est.incl", { n: result.estimatedMB.toFixed(1) })}</Muted>
      <Muted>{t("est.base")}: {result.baseMB.toFixed(1)} MB · {t("est.added")}: {(result.estimatedMB - result.baseMB).toFixed(1)} MB · {t("est.dur")}: {m} {t("est.min")} · {t("est.assumed")}: {b} kbps</Muted></Panel> : <ErrorText>{t("est.invalid")}</ErrorText>}
    <Notice>{t("est.disclaimer")}</Notice>
  </Screen>;
}

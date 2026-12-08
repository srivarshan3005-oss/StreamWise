import React from "react";
import { View, Text } from "react-native";
import { libraryStats } from "@streamwise/shared";
import { useLibrary } from "../lib/library";
import { Panel, useUI } from "./UI";
export default function Stats() {
  const { lib, t } = useLibrary(); const { s } = useUI(); const st = libraryStats(lib);
  const cells: Array<[string, string | number]> = [[t("stats.total"), st.total], [t("stats.planned"), st.byStatus.planned], [t("stats.watching"), st.byStatus.watching], [t("stats.watched"), st.byStatus.watched], [t("stats.episodes"), st.episodesWatched], [t("stats.hours"), st.watchedMinutes ? (st.watchedMinutes / 60).toFixed(1) : "0"], [t("stats.avg"), st.averageRating ?? "—"], [t("stats.collections"), st.collections]];
  return <Panel><View accessibilityLabel={t("stats.title")} style={{ flexDirection: "row", flexWrap: "wrap", gap: 12 }}>{cells.map(([l, v]) => <View key={l} style={{ width: "22%", minWidth: 70 }}><Text style={s.h2}>{v}</Text><Text style={s.muted}>{l}</Text></View>)}</View></Panel>;
}

import React from "react";
import { Image, View } from "react-native";
import { libraryIdFromResultId, safeImageSrc, type MediaKind, type SearchResult } from "@streamwise/shared";
import { go } from "../lib/nav";
import { openSafe } from "../lib/links";
import { useLibrary } from "../lib/library";
import { Btn, H2, Muted, Panel, Row, ErrorText } from "./UI";
import SaveToggle from "./SaveToggle";

const MEDIA = new Set(["movie", "tv", "anime", "documentary"]);
export default function ResultItem({ item }: { item: SearchResult }) {
  const { t } = useLibrary(); const [err, setErr] = React.useState(""); const libId = libraryIdFromResultId(item.id); const thumb = safeImageSrc(item.thumbnail);
  const label = item.source === "YouTube search link" ? "YouTube" : item.source === "TMDB catalogue link" ? "TMDB" : item.source === "Web search link" ? "Web" : t("m.openLink");
  return <Panel>
    <View style={{ flexDirection: "row", gap: 12 }}>{thumb ? <Image accessibilityIgnoresInvertColors source={{ uri: thumb }} style={{ width: 70, height: 105, borderRadius: 8 }} /> : null}
      <View style={{ flex: 1, gap: 4 }}><Muted>{[MEDIA.has(item.type) ? t(`kind.${item.type}` as "kind.movie") : item.type, item.publishedAt?.slice(0, 4), typeof item.rating === "number" ? `★ ${item.rating.toFixed(1)}` : null, item.language?.toUpperCase()].filter(Boolean).join(" · ")}</Muted>
        <H2>{item.title}</H2>{item.genres?.length ? <Muted>{item.genres.slice(0, 3).join(" · ")}</Muted> : null}</View></View>
    <Muted>{item.description}</Muted>
    <Row>{item.detailsPath ? <Btn title={t("search.details")} variant="secondary" onPress={() => go(item.detailsPath!.replace(/^\/title\//, "/title/"))} /> : null}
      <Btn title={label} variant="secondary" onPress={async () => { if (!(await openSafe(item.url))) setErr(t("m.linkFailed")); }} />
      {libId && MEDIA.has(item.type) ? <SaveToggle item={{ id: libId, title: item.title, kind: item.type as MediaKind, poster: thumb, releaseDate: item.publishedAt?.slice(0, 10) ?? null, detailsPath: item.detailsPath, genres: item.genres, language: item.language }} /> : null}</Row>
    {err ? <ErrorText>{err}</ErrorText> : null}</Panel>;
}

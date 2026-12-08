import React, { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, Image, View } from "react-native";
import { safeExternalHref, safeImageSrc } from "@streamwise/shared";
import { apiReleases, backendConfigured, isNetworkError, type Release } from "../services/api";
import { useLibrary } from "../lib/library";
import { go } from "../lib/nav";
import { openSafe } from "../lib/links";
import { Btn, Chip, ErrorText, H1, H2, Label, Muted, Notice, Panel, Row, Screen, useColors } from "../components/UI";

export default function Releases() {
  const { lib, t } = useLibrary(); const c = useColors(); const region = lib.preferences.region; const loc = lib.preferences.uiLanguage === "ta" ? "ta-IN" : "en-IN";
  const [win, setWin] = useState<"now_playing" | "upcoming">("now_playing"); const [items, setItems] = useState<Release[]>([]); const [loading, setLoading] = useState(backendConfigured); const [err, setErr] = useState(""); const [unconfigured, setUnconfigured] = useState(!backendConfigured); const [page, setPage] = useState(1); const [total, setTotal] = useState(1); const [linkErr, setLinkErr] = useState("");
  const load = useCallback(async (p = 1, replace = true) => {
    if (!backendConfigured) { setUnconfigured(true); setLoading(false); return; } setLoading(true); setErr("");
    try { const d = await apiReleases(win, region, p); setItems(o => replace ? d.results : [...o, ...d.results]); setUnconfigured(d.configured === false); setPage(d.page); setTotal(d.totalPages); } catch (e) { setErr(isNetworkError(e) ? t("net.error") : e instanceof Error ? e.message : t("rel.loadFail")); if (replace) setItems([]); } finally { setLoading(false); }
  }, [win, region, t]);
  useEffect(() => { void load(1, true); }, [load]);
  const open = async (u: unknown) => setLinkErr((await openSafe(u)) ? "" : t("m.linkFailed"));
  const date = (d: string | null) => { if (!d) return t("rel.notAnnounced"); const [y, m, dd] = d.slice(0, 10).split("-").map(Number); return new Date(Date.UTC(y, m - 1, dd)).toLocaleDateString(loc, { year: "numeric", month: "short", day: "numeric", timeZone: "UTC" }); };
  return <Screen>
    <Label>{t("rel.eyebrow")}</Label><H1>{t("rel.title")}</H1><Muted>{t("rel.intro")}</Muted>
    <Row><Chip title={t("rel.nowPlaying")} on={win === "now_playing"} onPress={() => setWin("now_playing")} /><Chip title={t("rel.soon")} on={win === "upcoming"} onPress={() => setWin("upcoming")} /></Row>
    {loading && !items.length ? <ActivityIndicator accessibilityLabel={t("rel.loading")} color={c.accent} /> : null}
    {err ? <><ErrorText>{err}</ErrorText><Btn title={t("common.retry")} onPress={() => void load(1, true)} /></> : null}
    {!loading && !items.length && !err ? <Panel><H2>{unconfigured ? t("rel.browse") : t("rel.none")}</H2><Muted>{unconfigured ? t("rel.noKey") : t("rel.tryLater")}</Muted>
      <Row><Btn title={t("rel.browseCat")} onPress={() => void open("https://www.themoviedb.org/movie")} /><Btn variant="secondary" title={t("rel.searchTrailers")} onPress={() => void open(`https://www.youtube.com/results?search_query=${encodeURIComponent("upcoming movie trailers")}`)} /><Btn variant="secondary" title={t("nav.calendar")} onPress={() => go("/calendar")} /></Row></Panel> : null}
    {items.map(m => { const poster = safeImageSrc(m.thumbnail); return <Panel key={`${region}-${m.id}`}><View style={{ flexDirection: "row", gap: 12 }}>{poster ? <Image accessibilityIgnoresInvertColors source={{ uri: poster }} style={{ width: 80, height: 120, borderRadius: 8 }} /> : null}
      <View style={{ flex: 1, gap: 4 }}><Muted>{date(m.releaseDate)}{m.rating != null ? ` · ★ ${m.rating.toFixed(1)}` : ""}</Muted><H2>{m.title}</H2><Muted>{m.description}</Muted></View></View>
      <Row><Btn variant="secondary" title={t("rel.details")} label={`${t("rel.details")}: ${m.title}`} onPress={() => go(m.detailsUrl)} />{safeExternalHref(m.watchOptionsUrl) ? <Btn variant="secondary" title={t("rel.watchOptions")} onPress={() => void open(m.watchOptionsUrl)} /> : null}{safeExternalHref(m.trailerSearchUrl) ? <Btn variant="secondary" title={t("rel.findTrailer")} onPress={() => void open(m.trailerSearchUrl)} /> : null}</Row></Panel>; })}
    {!loading && page < total ? <Btn title={t("rel.more")} onPress={() => void load(page + 1, false)} /> : null}{linkErr ? <ErrorText>{linkErr}</ErrorText> : null}
    <Notice>{t("rel.attr")}</Notice>
  </Screen>;
}

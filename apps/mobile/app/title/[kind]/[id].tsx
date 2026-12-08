import React, { useEffect, useState } from "react";
import { ActivityIndicator, Image } from "react-native";
import { useLocalSearchParams } from "expo-router";
import { libraryIdFor, markRecent, safeExternalHref, safeImageSrc, setSeasons, type MediaKind } from "@streamwise/shared";
import { apiTitle, isNetworkError, type TitleDetails } from "../../../services/api";
import { useLibrary } from "../../../lib/library";
import { openSafe } from "../../../lib/links";
import { go } from "../../../lib/nav";
import { Btn, ErrorText, H1, H2, Label, Muted, Body, Panel, Row, Screen, useColors } from "../../../components/UI";
import SaveToggle from "../../../components/SaveToggle";

export default function TitleScreen() {
  const { kind: k, id: rawId } = useLocalSearchParams<{ kind: string; id: string }>(); const kind = k === "tv" ? "tv" : "movie"; const id = String(rawId ?? "");
  const { lib, update, t } = useLibrary(); const c = useColors(); const [d, setD] = useState<TitleDetails | null>(null); const [loading, setLoading] = useState(true); const [err, setErr] = useState(""); const [linkErr, setLinkErr] = useState(""); const [tick, setTick] = useState(0);
  const region = lib.preferences.region;
  useEffect(() => { let alive = true; setLoading(true); setErr(""); setD(null);
    apiTitle(kind, id, region).then(x => { if (alive) setD(x); }).catch(e => { if (alive) setErr(e instanceof Error && e.message === "NO_BACKEND" ? t("det.needsApi") : isNetworkError(e) ? t("net.error") : e instanceof Error ? e.message : t("det.unavailable")); }).finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; }; }, [kind, id, region, tick]); // eslint-disable-line react-hooks/exhaustive-deps
  const libId = libraryIdFor(kind, id);
  useEffect(() => { if (d) update(s => markRecent(s, { id: libId, title: d.title, kind: d.kind as MediaKind, poster: safeImageSrc(d.poster), detailsPath: `/title/${kind}/${id}` })); }, [d, libId, kind, id, update]);
  if (loading) return <Screen><ActivityIndicator accessibilityLabel={t("det.loading")} color={c.accent} /></Screen>;
  if (!d) return <Screen><H1>{t("det.unavailable")}</H1><ErrorText>{err}</ErrorText><Row><Btn title={t("common.retry")} onPress={() => setTick(n => n + 1)} />
    <Btn variant="secondary" title={t("det.openCatalogue")} onPress={async () => { if (!(await openSafe(`https://www.themoviedb.org/${kind}/${encodeURIComponent(id)}`))) setLinkErr(t("m.linkFailed")); }} /></Row>{linkErr ? <ErrorText>{linkErr}</ErrorText> : null}</Screen>;
  const saved = lib.items[libId]; const layout = (d.seasons ?? []).map(s => s.episodeCount); const na = t("det.notProvided"); const poster = safeImageSrc(d.poster);
  const open = async (u: unknown) => setLinkErr((await openSafe(u)) ? "" : t("m.linkFailed"));
  return <Screen>
    <Label>{t(`kind.${d.kind}` as "kind.movie").toUpperCase()}</Label><H1>{d.title}</H1>{d.originalTitle !== d.title ? <Muted>{d.originalTitle}</Muted> : null}
    {poster ? <Image accessibilityIgnoresInvertColors source={{ uri: poster }} style={{ width: 140, height: 210, borderRadius: 12 }} /> : null}
    <Muted>{[(d.firstAirDate ?? d.releaseDate)?.slice(0, 4), d.runtime ? `${d.runtime} min` : null, d.numberOfEpisodes ? t("det.episodesN", { n: d.numberOfEpisodes }) : null, d.voteAverage != null ? `★ ${d.voteAverage.toFixed(1)}/10` : null].filter(Boolean).join(" · ")}</Muted>
    <Body>{d.overview ?? na}</Body><Muted>{t("det.genres")}: {d.genres.join(", ") || na} · {t("det.language")}: {d.originalLanguage?.toUpperCase() ?? na} · {t("det.status")}: {d.status ?? na}</Muted>
    {d.kind === "anime" ? <Muted>{t("det.animeNote")}</Muted> : null}{d.kind === "documentary" ? <Muted>{t("det.docNote")}</Muted> : null}
    <SaveToggle item={{ id: libId, title: d.title, kind: d.kind as MediaKind, poster: poster ?? undefined, releaseDate: (d.firstAirDate ?? d.releaseDate) ?? null, detailsPath: `/title/${kind}/${id}`, genres: d.genres, language: d.originalLanguage ?? undefined, runtimeMinutes: d.runtime ?? undefined, progress: { seasons: layout.length ? layout : undefined } }} />
    {saved && layout.length > 0 && !saved.progress.seasons?.length ? <Btn variant="secondary" title={t("det.saveTrack")} onPress={() => update(s => setSeasons(s, libId, layout))} /> : null}
    {d.seasons?.length ? <Panel><H2>{t("det.seasons")}</H2>{d.seasons.map(s => <Muted key={s.number}>{s.name} — {t("det.episodesN", { n: s.episodeCount })}{s.airDate ? ` · ${s.airDate}` : ""}</Muted>)}</Panel> : null}
    <Panel><H2>{t("det.where")}</H2><Muted>{t("det.providerNote", { r: region })}</Muted>
      {d.watchGroups.length ? d.watchGroups.map(g => <Muted key={g.label}>{g.label}: {g.providers.map(p => p.name).join(", ")}</Muted>) : <Muted>{t("det.noProviders")}</Muted>}{safeExternalHref(d.watchProvidersUrl) ? <Btn variant="secondary" title="TMDB" onPress={() => void open(d.watchProvidersUrl)} /> : null}</Panel>
    <Panel><H2>{t("det.trailers")}</H2>{d.officialVideos.length ? d.officialVideos.map(v => safeExternalHref(v.url) ? <Btn key={v.url} variant="secondary" title={`${v.name} (${v.type}${v.official ? ", official" : ""})`} onPress={() => void open(v.url)} /> : null) : <Muted>{t("det.noTrailers")}</Muted>}
      <Btn variant="secondary" title={t("det.openOnYouTube")} onPress={() => void open(`https://www.youtube.com/results?search_query=${encodeURIComponent(`${d.title} official trailer`)}`)} /></Panel>
    {d.cast?.length ? <Panel><H2>{t("det.cast")}</H2><Muted>{d.cast.slice(0, 12).map(p => p.character ? `${p.name} (${p.character})` : p.name).join(" · ")}</Muted></Panel> : null}
    {d.related?.length ? <Panel><H2>{t("det.related")}</H2>{d.related.map(r => <Btn key={r.id} variant="secondary" title={`${r.title}${r.year ? ` (${r.year})` : ""}`} onPress={() => go(r.detailsPath)} />)}</Panel> : null}
    {linkErr ? <ErrorText>{linkErr}</ErrorText> : null}<Muted>{d.attribution} {t("det.attribution", { t: new Date(d.retrievedAt).toLocaleString() })}</Muted>
  </Screen>;
}

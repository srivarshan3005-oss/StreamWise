import React, { useEffect, useMemo, useState } from "react";
import { ActivityIndicator, Text, TouchableOpacity, View } from "react-native";
import { libraryIdFromResultId, setPreferences, type CatalogKind, type MediaKind } from "@streamwise/shared";
import { apiCalendar, backendConfigured, isNetworkError, type CalendarEntry } from "../services/api";
import { useLibrary } from "../lib/library";
import { go } from "../lib/nav";
import { Btn, Chip, ErrorText, H1, H2, Muted, Notice, Panel, Row, Screen, useColors, useUI } from "../components/UI";
import SaveToggle from "../components/SaveToggle";

type Entry = CalendarEntry & { libId: string | null; local: boolean };
const REGIONS = ["IN", "US", "GB", "CA", "AU"] as const;
const monthOf = (d: string) => d.slice(0, 7);
const shift = (k: string, n: number) => new Date(Date.UTC(+k.slice(0, 4), +k.slice(5, 7) - 1 + n, 1)).toISOString().slice(0, 7);
const todayKey = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
const daysIn = (m: string) => new Date(Date.UTC(+m.slice(0, 4), +m.slice(5, 7), 0)).getUTCDate();
const firstWd = (m: string) => new Date(Date.UTC(+m.slice(0, 4), +m.slice(5, 7) - 1, 1)).getUTCDay();
const grp = (k: string): "movie" | "tv" => (k === "tv" || k === "anime" ? "tv" : "movie");

export default function CalendarScreen() {
  const { lib, update, t } = useLibrary(); const c = useColors(); const { s } = useUI(); const region = lib.preferences.region; const loc = lib.preferences.uiLanguage === "ta" ? "ta-IN" : "en-IN";
  const [month, setMonth] = useState(monthOf(todayKey())); const [kind, setKind] = useState<"all" | "movie" | "tv">("all"); const [sel, setSel] = useState(todayKey());
  const [remote, setRemote] = useState<CalendarEntry[]>([]); const [loading, setLoading] = useState(false); const [err, setErr] = useState(""); const [note, setNote] = useState(""); const [truncated, setTruncated] = useState(false); const [tick, setTick] = useState(0);
  useEffect(() => {
    if (!backendConfigured) { setRemote([]); setNote(t("cal.needsApi")); return; }
    let alive = true; setLoading(true); setErr(""); setNote("");
    apiCalendar(month, region, kind).then(d => { if (!alive) return; setRemote(d.items); setTruncated(d.truncated); if (!d.configured && d.warning) setNote(d.warning); })
      .catch(e => { if (alive) { setRemote([]); setErr(isNetworkError(e) ? t("net.error") : e instanceof Error ? e.message : ""); } }).finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, [month, region, kind, tick, t]);
  const entries = useMemo<Entry[]>(() => {
    const out = new Map<string, Entry>(); for (const r of remote) out.set(r.id, { ...r, libId: libraryIdFromResultId(r.id), local: false });
    for (const i of Object.values(lib.items)) { if (!i.releaseDate || i.releaseDate.length < 10 || monthOf(i.releaseDate) !== month) continue; if (kind !== "all" && grp(i.kind) !== kind) continue; if ([...out.values()].some(e => e.libId === i.id)) continue;
      out.set(i.id, { id: i.id, title: i.title, kind: i.kind as CatalogKind, date: i.releaseDate.slice(0, 10), poster: i.poster, detailsPath: i.detailsPath ?? "", libId: i.id, local: true }); }
    return [...out.values()].sort((a, b) => a.date.localeCompare(b.date) || a.title.localeCompare(b.title));
  }, [remote, lib.items, month, kind]);
  const byDay = useMemo(() => { const m = new Map<string, Entry[]>(); for (const e of entries) (m.get(e.date) ?? m.set(e.date, []).get(e.date)!).push(e); return m; }, [entries]);
  useEffect(() => { if (monthOf(sel) !== month) { const td = todayKey(); setSel(monthOf(td) === month ? td : `${month}-01`); } }, [month, sel]);
  const dateLabel = (d: string) => new Date(Date.UTC(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8, 10))).toLocaleDateString(loc, { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
  const monthLabel = new Date(Date.UTC(+month.slice(0, 4), +month.slice(5, 7) - 1, 1)).toLocaleDateString(loc, { month: "long", year: "numeric", timeZone: "UTC" });
  const wd = Array.from({ length: 7 }, (_, i) => new Date(Date.UTC(2023, 0, 1 + i)).toLocaleDateString(loc, { weekday: "short", timeZone: "UTC" }));
  const cells: Array<string | null> = [...Array(firstWd(month)).fill(null), ...Array.from({ length: daysIn(month) }, (_, i) => `${month}-${String(i + 1).padStart(2, "0")}`)];
  const onDay = byDay.get(sel) ?? []; const td = todayKey();
  return <Screen>
    <H1>{t("cal.title")}</H1><Muted>{t("cal.intro", { r: region })}</Muted>
    <Row><Btn variant="secondary" title="‹" label={t("cal.prev")} onPress={() => setMonth(shift(month, -1))} /><Text accessibilityRole="header" accessibilityLiveRegion="polite" style={s.h2}>{monthLabel}</Text><Btn variant="secondary" title="›" label={t("cal.next")} onPress={() => setMonth(shift(month, 1))} /><Btn variant="secondary" title={t("cal.today")} onPress={() => { setMonth(monthOf(todayKey())); setSel(todayKey()); }} /></Row>
    <Row><Chip title={t("common.all")} on={kind === "all"} onPress={() => setKind("all")} /><Chip title={t("cal.movie")} on={kind === "movie"} onPress={() => setKind("movie")} /><Chip title={t("cal.tv")} on={kind === "tv"} onPress={() => setKind("tv")} /></Row>
    <Row>{REGIONS.map(r => <Chip key={r} title={r} label={`${r} — ${t(`rg.${r}` as "rg.IN")}`} on={region === r} onPress={() => { update(st => setPreferences(st, { region: r })); }} />)}</Row>
    {loading ? <ActivityIndicator accessibilityLabel={t("common.loading")} color={c.accent} /> : null}
    {err ? <><ErrorText>{err}</ErrorText><Btn title={t("common.retry")} onPress={() => setTick(n => n + 1)} /></> : null}{note ? <Notice>{note}</Notice> : null}{truncated ? <Notice>{t("cal.truncated")}</Notice> : null}
    <View style={{ flexDirection: "row", flexWrap: "wrap" }} accessibilityLabel={monthLabel}>
      {wd.map(w => <View key={w} style={{ width: "14.2857%", alignItems: "center", paddingVertical: 4 }} importantForAccessibility="no"><Text style={s.muted}>{w}</Text></View>)}
      {cells.map((d, i) => { if (d === null) return <View key={`b${i}`} style={{ width: "14.2857%", height: 52 }} importantForAccessibility="no" />; const n = byDay.get(d)?.length ?? 0; const on = d === sel;
        return <View key={d} style={{ width: "14.2857%", padding: 2 }}><TouchableOpacity accessibilityRole="button" accessibilityState={{ selected: on }} accessibilityLabel={`${+d.slice(8)} ${dateLabel(d).replace(/^\D+/, "").replace(/^\d+\s*/, "")}${n ? `, ${t("cal.count", { n })}` : ""}`} onPress={() => setSel(d)}
          style={{ minHeight: 48, borderRadius: 10, borderWidth: d === td ? 2 : 1, borderColor: d === td ? c.teal : c.line, backgroundColor: on ? c.accent : n ? c.panel2 : c.panel, alignItems: "center", justifyContent: "center" }}>
          <Text style={{ color: on ? c.onAccent : c.text, fontWeight: "700" }}>{+d.slice(8)}</Text>{n ? <Text style={{ fontSize: 10, color: on ? c.onAccent : c.muted }}>{n}</Text> : null}</TouchableOpacity></View>; })}
    </View>
    <Panel><H2>{t("cal.onDay", { d: dateLabel(sel) })}</H2>
      {onDay.length === 0 ? <Muted>{!loading && !err && entries.length === 0 ? t("cal.monthEmpty") : t("cal.noReleases", { d: dateLabel(sel) })}</Muted> : onDay.map(e => <View key={e.id} style={{ gap: 6 }}>
        <Muted>{t(`kind.${e.kind}` as "kind.movie")}{e.language ? ` · ${e.language.toUpperCase()}` : ""}{e.local ? ` · ${t("cal.saved")}` : ""}</Muted>
        <Btn variant="secondary" title={e.title} label={`${t("common.open")}: ${e.title}`} onPress={() => e.detailsPath && go(e.detailsPath)} />
        {e.libId && !e.local ? <SaveToggle item={{ id: e.libId, title: e.title, kind: e.kind as MediaKind, poster: e.poster, releaseDate: e.date, detailsPath: e.detailsPath, language: e.language }} /> : null}</View>)}</Panel>
    <Muted>{t("cal.attr")}</Muted>
  </Screen>;
}

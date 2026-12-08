import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ActivityIndicator } from "react-native";
import { useLocalSearchParams } from "expo-router";
import { CONTENT_LANGUAGES, SORT_KEYS, UNIFIED_GENRES, addRecentSearch, buildFallbackSearchResponse, clearRecentSearches, filterResults, hasDataFilters, listWatchlist, removeRecentSearch, sortResults, type SearchResult, type SortKey } from "@streamwise/shared";
import { apiSearch, backendConfigured, isNetworkError } from "../services/api";
import { useLibrary } from "../lib/library";
import { Btn, Chip, ErrorText, Field, H1, H2, Muted, Notice, Row, Screen, useColors } from "../components/UI";
import ResultItem from "../components/ResultItem";
import ItemCard from "../components/ItemCard";

const TYPES = ["all", "movie", "tv", "anime", "documentary", "video", "trailer"] as const;
export default function Search() {
  const params = useLocalSearchParams<{ q?: string; type?: string }>(); const { lib, update, t } = useLibrary(); const c = useColors();
  const [q, setQ] = useState(params.q ?? ""); const [active, setActive] = useState(params.q ?? ""); const [type, setType] = useState<string>((TYPES as readonly string[]).includes(params.type ?? "") ? params.type! : "all");
  const [language, setLanguage] = useState("all"); const [genre, setGenre] = useState(""); const [year, setYear] = useState(""); const [minRating, setMinRating] = useState(0); const [sort, setSort] = useState<SortKey>("relevance"); const [showFilters, setShowFilters] = useState(false);
  const [items, setItems] = useState<SearchResult[]>([]); const [page, setPage] = useState(1); const [hasMore, setHasMore] = useState(false); const [loading, setLoading] = useState(false); const [error, setError] = useState(""); const [warnings, setWarnings] = useState<string[]>([]); const [fallback, setFallback] = useState(false); const [searched, setSearched] = useState(false);
  const run = useRef(0);
  useEffect(() => { if (params.q) { setQ(params.q); setActive(params.q); } if (params.type && (TYPES as readonly string[]).includes(params.type)) setType(params.type); }, [params.q, params.type]);
  const yearN = /^\d{4}$/.test(year) ? Number(year) : undefined;
  const fetchPage = useCallback(async (p: number, append: boolean) => {
    const id = ++run.current; const browse = !active && (genre || yearN || minRating || type !== "all" || language !== "all");
    if (!active && !browse) { setItems([]); setSearched(false); setFallback(false); setWarnings([]); return; }
    setSearched(true); setLoading(true); setError("");
    try {
      if (!backendConfigured) throw new Error("NO_BACKEND");
      const d = await apiSearch({ q: active, type, language, page: p, year: yearN, genre: genre || undefined, minRating: minRating || undefined, sort });
      if (id !== run.current) return; setItems(prev => append ? [...prev, ...d.results.filter(r => !prev.some(x => x.id === r.id))] : d.results); setPage(d.page); setHasMore(d.hasMore); setWarnings(d.warnings); setFallback(false);
    } catch (e) {
      if (id !== run.current) return; const noApi = e instanceof Error && e.message === "NO_BACKEND";
      if (active && (noApi || !append)) { const fb = buildFallbackSearchResponse(active, type as "all", language); setItems(fb.results); setWarnings(noApi ? [] : [isNetworkError(e) ? t("net.error") : (e as Error).message]); setFallback(true); setHasMore(false); }
      else { setError(noApi ? t("search.browseHint") : isNetworkError(e) ? t("net.error") : e instanceof Error ? e.message : t("search.error")); if (!append) setItems([]); }
    } finally { if (id === run.current) setLoading(false); }
  }, [active, type, language, genre, yearN, minRating, sort, t]);
  useEffect(() => { void fetchPage(1, false); }, [fetchPage]);
  const submit = () => { const v = q.trim(); setActive(v); if (v) update(s => addRecentSearch(s, v)); };
  const filters = { kind: type as never, language, yearFrom: yearN, yearTo: yearN, genre: genre || undefined, minRating: minRating || undefined, sort };
  const shown = useMemo(() => sortResults(filterResults(items, filters), sort), [items, type, language, yearN, genre, minRating, sort]); // eslint-disable-line react-hooks/exhaustive-deps
  const local = useMemo(() => active ? listWatchlist(lib, { query: active, sort: "title" }).slice(0, 5) : [], [lib, active]);
  const reset = () => { setType("all"); setLanguage("all"); setGenre(""); setYear(""); setMinRating(0); setSort("relevance"); };
  return <Screen>
    <H1>{t("search.title")}</H1><Muted>{t("search.intro")}</Muted>
    <Field label={t("search.placeholder")} placeholder={t("search.placeholder")} value={q} onChangeText={setQ} onSubmitEditing={submit} returnKeyType="search" maxLength={200} />
    <Row><Btn title={t("search.button")} onPress={submit} /><Btn variant="secondary" title={`${t("search.filters")} ${showFilters ? "▲" : "▼"}`} onPress={() => setShowFilters(v => !v)} /></Row>
    {showFilters ? <>
      <Muted>{t("common.type")}</Muted><Row>{TYPES.map(k => <Chip key={k} title={k === "all" ? t("common.all") : k === "video" || k === "trailer" ? k : t(`kind.${k}` as "kind.movie")} on={type === k} onPress={() => setType(k)} />)}</Row>
      <Muted>{t("common.language")}</Muted><Row><Chip title={t("common.all")} on={language === "all"} onPress={() => setLanguage("all")} />{CONTENT_LANGUAGES.map(l => <Chip key={l} title={l.toUpperCase()} on={language === l} onPress={() => setLanguage(l)} />)}</Row>
      <Muted>{t("common.genre")}</Muted><Row><Chip title={t("common.all")} on={!genre} onPress={() => setGenre("")} />{UNIFIED_GENRES.map(g => <Chip key={g.name} title={g.name} on={genre === g.name} onPress={() => setGenre(g.name)} />)}</Row>
      <Muted>{t("search.minRating")}</Muted><Row>{[0, 5, 6, 7, 8].map(n => <Chip key={n} title={n ? `${n}+` : t("search.anyRating")} on={minRating === n} onPress={() => setMinRating(n)} />)}</Row>
      <Field label={t("search.year")} placeholder={t("search.anyYear")} keyboardType="number-pad" maxLength={4} value={year} onChangeText={setYear} />
      <Muted>{t("common.sort")}</Muted><Row>{SORT_KEYS.map(k => <Chip key={k} title={t(`ssort.${k}` as "ssort.title")} on={sort === k} onPress={() => setSort(k)} />)}</Row>
      <Btn variant="secondary" title={t("search.reset")} onPress={reset} /></> : null}
    {!active && lib.preferences.recentSearches.length ? <><H2>{t("search.recent")}</H2><Row>{lib.preferences.recentSearches.map(r => <Row key={r}><Chip title={r} onPress={() => { setQ(r); setActive(r); update(s => addRecentSearch(s, r)); }} /><Chip title="✕" label={t("search.removeRecent", { q: r })} onPress={() => update(s => removeRecentSearch(s, r))} /></Row>)}</Row><Btn variant="secondary" title={t("search.clearRecent")} onPress={() => update(clearRecentSearches)} /></> : null}
    {loading && !items.length ? <ActivityIndicator accessibilityLabel={t("search.loading")} color={c.accent} /> : null}
    {error ? <><ErrorText>{error}</ErrorText><Btn title={t("common.retry")} onPress={() => void (items.length ? fetchPage(page + 1, true) : fetchPage(1, false))} /></> : null}
    {fallback ? <Notice>{t("search.fallback")}</Notice> : null}{!backendConfigured && !fallback && searched ? <Notice>{t("m.noApi")}</Notice> : null}
    {warnings.map(w => <Notice key={w}>{w}</Notice>)}
    {searched && hasDataFilters(filters) && items.some(r => /link$/i.test(r.source)) ? <Muted>{t("search.shortcutNote")}</Muted> : null}
    {local.length ? <><H2>{t("search.local")}</H2>{local.map(i => <ItemCard key={i.id} item={i} />)}</> : null}
    {!searched && !loading ? <Notice>{t("search.browseHint")}</Notice> : null}
    {searched && !loading && !error && shown.length === 0 ? <Notice>{t("search.noResults")} — {t("search.noResultsHint")}</Notice> : null}
    {shown.map(item => <ResultItem key={item.id} item={item} />)}
    {hasMore && !fallback ? <Btn title={loading ? t("search.loading") : t("search.loadMore")} disabled={loading} onPress={() => void fetchPage(page + 1, true)} /> : null}
  </Screen>;
}

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Search as SearchIcon, SlidersHorizontal, X } from "lucide-react";
import { CONTENT_LANGUAGES, SORT_KEYS, UNIFIED_GENRES, addRecentSearch, buildFallbackSearchResponse, clearRecentSearches, filterResults, hasDataFilters, listWatchlist, removeRecentSearch, sortResults, suggestFromTitles,
  type ResultFilters, type SearchResult, type SortKey } from "@streamwise/shared";
import { backendConfigured, searchContent } from "../services/api";
import ResultCard from "../components/ResultCard";
import LibraryItemCard from "../components/LibraryItemCard";
import { useLibrary } from "../state/library";
import { useT } from "../hooks/useT";

const TYPES = ["all", "movie", "tv", "anime", "documentary", "video", "trailer"] as const;
const LANG_NAMES: Record<string, string> = { ta: "தமிழ் / Tamil", en: "English", hi: "हिन्दी / Hindi", ml: "മലയാളം / Malayalam", te: "తెలుగు / Telugu", kn: "ಕನ್ನಡ / Kannada", ja: "日本語 / Japanese", ko: "한국어 / Korean" };
const int = (v: string | null) => { const n = Number(v); return v && Number.isInteger(n) && n > 0 ? n : undefined; };

export default function SearchPage() {
  const { lib, update } = useLibrary(); const t = useT();
  const [params, setParams] = useSearchParams();
  const q = params.get("q") ?? "", type = (TYPES as readonly string[]).includes(params.get("type") ?? "") ? params.get("type")! : "all";
  const language = /^[a-z]{2,3}$/.test(params.get("language") ?? "") ? params.get("language")! : "all";
  const genre = params.get("genre") ?? "", year = int(params.get("year")), minRating = int(params.get("minRating"));
  const sort: SortKey = (SORT_KEYS as readonly string[]).includes(params.get("sort") ?? "") ? params.get("sort") as SortKey : "relevance";
  const [draft, setDraft] = useState(q);
  const [items, setItems] = useState<SearchResult[]>([]); const [page, setPage] = useState(1); const [totalPages, setTotalPages] = useState(1); const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(false); const [error, setError] = useState(""); const [warnings, setWarnings] = useState<string[]>([]); const [fallback, setFallback] = useState(false); const [searched, setSearched] = useState(false);
  const [showFilters, setShowFilters] = useState(hasDataFilters({ genre, yearFrom: year, minRating, language }));
  const run = useRef(0);
  useEffect(() => setDraft(q), [q]);

  const set = useCallback((patch: Record<string, string | undefined>) => {
    const next = new URLSearchParams(params); for (const [k, v] of Object.entries(patch)) v ? next.set(k, v) : next.delete(k); setParams(next, { replace: true });
  }, [params, setParams]);

  const fetchPage = useCallback(async (p: number, append: boolean) => {
    const id = ++run.current; setLoading(true); setError("");
    const wantsBrowse = !q && (genre || year || minRating || type !== "all" || language !== "all");
    if (!q && !wantsBrowse) { setItems([]); setSearched(false); setLoading(false); setFallback(false); setWarnings([]); return; }
    setSearched(true);
    try {
      if (!backendConfigured) throw new Error("NO_BACKEND");
      const d = await searchContent({ q, type, language, page: p, year, genre: genre || undefined, minRating, sort });
      if (id !== run.current) return;
      setItems(prev => append ? [...prev, ...d.results.filter(r => !prev.some(x => x.id === r.id))] : d.results);
      setPage(d.page); setTotalPages(d.totalPages ?? 1); setHasMore(d.hasMore); setWarnings(d.warnings); setFallback(false);
    } catch (e) {
      if (id !== run.current) return;
      const noBackend = e instanceof Error && e.message === "NO_BACKEND";
      if (q && (noBackend || !append)) { const fb = buildFallbackSearchResponse(q, type as "all", language); setItems(fb.results); setWarnings(noBackend ? [] : [`${e instanceof Error ? e.message : "Search failed."}`]); setFallback(true); setHasMore(false); }
      else if (!q) { setError(noBackend ? t("search.browseHint") : e instanceof TypeError ? t("net.error") : e instanceof Error ? e.message : t("search.error")); setItems([]); }
      else setError(e instanceof TypeError ? t("net.error") : e instanceof Error ? e.message : t("search.error"));
    } finally { if (id === run.current) setLoading(false); }
  }, [q, type, language, genre, year, minRating, sort, t]);

  useEffect(() => { void fetchPage(1, false); }, [fetchPage]);

  function submit(e: React.FormEvent) { e.preventDefault(); const v = draft.trim(); set({ q: v || undefined }); if (v) update(s => addRecentSearch(s, v)); }
  const filters: ResultFilters = { kind: type as ResultFilters["kind"], language, yearFrom: year, yearTo: year, genre: genre || undefined, minRating, sort };
  const shown = useMemo(() => sortResults(filterResults(items, filters), sort), [items, type, language, year, genre, minRating, sort]); // eslint-disable-line react-hooks/exhaustive-deps
  const local = useMemo(() => q ? listWatchlist(lib, { query: q, sort: "title" }).slice(0, 6) : [], [lib, q]);
  const suggestions = useMemo(() => suggestFromTitles(Object.values(lib.items).map(i => i.title), lib.preferences.recentSearches, draft), [lib.items, lib.preferences.recentSearches, draft]);
  const filtersActive = hasDataFilters(filters) || type !== "all" || sort !== "relevance";
  const reset = () => set({ type: undefined, language: undefined, genre: undefined, year: undefined, minRating: undefined, sort: undefined });

  return <main className="content-page search-page">
    <div className="page-intro"><p className="eyebrow"><SearchIcon size={15} /> {t("search.title").toUpperCase()}</p><h1>{t("search.title")}</h1><p>{t("search.intro")}</p></div>
    <form className="glass search-form" role="search" onSubmit={submit}>
      <input aria-label={t("search.placeholder")} placeholder={t("search.placeholder")} value={draft} maxLength={200} list="search-suggestions" onChange={e => setDraft(e.target.value)} />
      <datalist id="search-suggestions">{suggestions.map(s => <option key={s} value={s} />)}</datalist>
      <button className="button" type="submit">{t("search.button")}</button>
      <button type="button" className="button secondary-button" aria-expanded={showFilters} aria-controls="search-filters" onClick={() => setShowFilters(v => !v)}><SlidersHorizontal size={16} /> {t("search.filters")}{filtersActive ? " •" : ""}</button>
    </form>
    <div id="search-filters" className="glass filters" hidden={!showFilters}>
      <label>{t("common.type")}<select value={type} onChange={e => set({ type: e.target.value === "all" ? undefined : e.target.value })}>{TYPES.map(k => <option key={k} value={k}>{k === "all" ? t("common.all") : k === "video" || k === "trailer" ? k[0].toUpperCase() + k.slice(1) : t(`kind.${k}` as "kind.movie")}</option>)}</select></label>
      <label>{t("common.language")}<select value={language} onChange={e => set({ language: e.target.value === "all" ? undefined : e.target.value })}><option value="all">{t("common.all")}</option>{CONTENT_LANGUAGES.map(l => <option key={l} value={l}>{LANG_NAMES[l]}</option>)}</select></label>
      <label>{t("common.genre")}<select value={genre} onChange={e => set({ genre: e.target.value || undefined })}><option value="">{t("common.all")}</option>{UNIFIED_GENRES.map(g => <option key={g.name}>{g.name}</option>)}</select></label>
      <label>{t("search.year")}<input type="number" inputMode="numeric" min={1888} max={2100} placeholder={t("search.anyYear")} value={year ?? ""} onChange={e => { const v = e.target.value; set({ year: /^\d{4}$/.test(v) ? v : undefined }); }} /></label>
      <label>{t("search.minRating")}<select value={minRating ?? ""} onChange={e => set({ minRating: e.target.value || undefined })}><option value="">{t("search.anyRating")}</option>{[5, 6, 7, 8].map(n => <option key={n} value={n}>{n}+</option>)}</select></label>
      <label>{t("common.sort")}<select value={sort} onChange={e => set({ sort: e.target.value === "relevance" ? undefined : e.target.value })}>{SORT_KEYS.map(k => <option key={k} value={k}>{t(`ssort.${k}` as "ssort.title")}</option>)}</select></label>
      {filtersActive && <button type="button" className="button small secondary-button" onClick={reset}>{t("search.reset")}</button>}
    </div>

    {!q && lib.preferences.recentSearches.length > 0 && <section aria-labelledby="rs-h" className="recent-searches"><div className="section-head"><h2 id="rs-h">{t("search.recent")}</h2><button type="button" className="text-action" onClick={() => update(clearRecentSearches)}>{t("search.clearRecent")}</button></div>
      <ul className="chips">{lib.preferences.recentSearches.map(r => <li key={r} className="chip-static"><button type="button" className="chip-link" onClick={() => { set({ q: r }); update(s => addRecentSearch(s, r)); }}>{r}</button>
        <button type="button" className="icon-action" aria-label={t("search.removeRecent", { q: r })} onClick={() => update(s => removeRecentSearch(s, r))}><X size={12} /></button></li>)}</ul></section>}

    <div aria-live="polite" className="search-status">
      {loading && items.length === 0 && <div className="state"><span className="spinner" /> {t("search.loading")}</div>}
      {error && <div className="state error-state" role="alert"><strong>{t("search.error")}</strong><p>{error}</p><button type="button" className="button small" onClick={() => void (items.length > 0 ? fetchPage(page + 1, true) : fetchPage(1, false))}>{t("common.retry")}</button></div>}
      {fallback && <div className="notice">{t("search.fallback")}</div>}
      {warnings.map(w => <div key={w} className="notice">{w}</div>)}
      {searched && hasDataFilters(filters) && items.some(r => /link$/i.test(r.source)) && <p className="fine-print">{t("search.shortcutNote")}</p>}
    </div>

    {local.length > 0 && <section aria-labelledby="local-h" className="section"><h2 id="local-h">{t("search.local")}</h2><ul className="library-list">{local.map(i => <LibraryItemCard key={i.id} item={i} />)}</ul></section>}
    {!searched && !loading && <div className="state glass"><SearchIcon size={28} /><p>{t("search.browseHint")}</p></div>}
    {searched && !loading && !error && shown.length === 0 && <div className="state glass"><strong>{t("search.noResults")}</strong><p>{t("search.noResultsHint")}</p></div>}
    {shown.length > 0 && <p className="fine-print">{t("search.resultsFor", { n: shown.length })}{!fallback && totalPages > 1 ? ` · ${t("search.page", { n: page, total: totalPages })}` : ""}</p>}
    <div className="result-grid">{shown.map(item => <ResultCard key={item.id} item={item} />)}</div>
    {hasMore && !fallback && <div className="load-more"><button type="button" className="button" disabled={loading} onClick={() => void fetchPage(page + 1, true)}>{loading ? t("search.loading") : t("search.loadMore")}</button></div>}
  </main>;
}

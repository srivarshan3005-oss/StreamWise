import { libraryStats } from "@streamwise/shared";
import { useLibrary } from "../state/library";
import { useT } from "../hooks/useT";
export default function StatsPanel() {
  const { lib } = useLibrary(); const t = useT(); const s = libraryStats(lib);
  const cells: Array<[string, string | number]> = [[t("stats.total"), s.total], [t("stats.planned"), s.byStatus.planned], [t("stats.watching"), s.byStatus.watching], [t("stats.watched"), s.byStatus.watched],
    [t("stats.episodes"), s.episodesWatched], [t("stats.hours"), s.watchedMinutes ? (s.watchedMinutes / 60).toFixed(1) : "0"], [t("stats.avg"), s.averageRating ?? "—"], [t("stats.collections"), s.collections]];
  return <section aria-label={t("stats.title")} className="library-stats glass">{cells.map(([l, v]) => <div key={l}><strong>{v}</strong><span>{l}</span></div>)}</section>;
}

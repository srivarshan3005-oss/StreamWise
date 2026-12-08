import { Bookmark, BookmarkCheck } from "lucide-react";
import { addToWatchlist, removeFromWatchlist, type MediaKind } from "@streamwise/shared";
import { useLibrary } from "../state/library";
export type Saveable = { id: string; title: string; kind: MediaKind; poster?: string; releaseDate?: string | null; detailsPath?: string; genres?: string[]; language?: string; progress?: { seasons?: number[] } };
export default function SaveButton({ item, small = true }: { item: Saveable; small?: boolean }) {
  const { lib, update } = useLibrary(); const saved = Boolean(lib.items[item.id]);
  return <button type="button" className={`button ${small ? "small" : ""} secondary-button`} aria-pressed={saved}
    onClick={() => { const cur = lib.items[item.id]; if (saved && cur && (cur.note || cur.rating || cur.status !== "planned" || cur.progress.percent || cur.progress.episodes?.length) && !window.confirm(`Remove “${cur.title}” from your watchlist? Your notes and progress for it will be deleted.`)) return; update(s => saved ? removeFromWatchlist(s, item.id) : addToWatchlist(s, item)); }}>
    {saved ? <BookmarkCheck size={15} /> : <Bookmark size={15} />} {saved ? "Saved" : "Save"}</button>;
}

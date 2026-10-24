import { useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Bookmark, Check, CircleDollarSign, Clapperboard, Download, Dices, Heart, Plus, Search, Shuffle, Sparkles, Trash2, Upload, Users, Vote, X } from "lucide-react";

type SavedTitle = { id: string; title: string; note: string; watched: boolean; addedAt: number };
type PartyPick = { id: string; title: string; votes: number };
const MOODS = ["Feel-good", "Mind-bending", "Laugh", "Thrill", "Music", "Short watch"] as const;
type Mood = typeof MOODS[number];
const PICKS: Record<Mood, { title: string; detail: string; query: string }[]> = {
  "Feel-good": [
    { title: "Warm family stories", detail: "Comforting stories and uplifting endings", query: "Tamil feel good family movie official trailer" },
    { title: "Light-hearted comedy", detail: "An easy pick for a relaxed evening", query: "Tamil feel good comedy movie official trailer" },
    { title: "Friendship & coming of age", detail: "Stories about growing up together", query: "Tamil friendship movie official trailer" },
  ],
  "Mind-bending": [
    { title: "Mystery and twists", detail: "Clues, secrets and unexpected turns", query: "Tamil mystery thriller official trailer" },
    { title: "Sci-fi ideas", detail: "Big questions and imaginative worlds", query: "Tamil science fiction movie official trailer" },
    { title: "Psychological drama", detail: "Character-driven stories to think about", query: "Tamil psychological thriller official trailer" },
  ],
  Laugh: [
    { title: "Situational comedy", detail: "Awkward moments and clever timing", query: "Tamil situational comedy official video" },
    { title: "Comedy classics", detail: "Revisit memorable comic scenes", query: "Tamil comedy scenes official channel" },
    { title: "Stand-up and sketches", detail: "Quick laughs in a shorter format", query: "Tamil stand up comedy official" },
  ],
  Thrill: [
    { title: "Crime investigation", detail: "Cases, clues and investigative tension", query: "Tamil crime investigation thriller official trailer" },
    { title: "Action adventures", detail: "Fast-paced action and big set pieces", query: "Tamil action movie official trailer" },
    { title: "Suspense mysteries", detail: "A puzzle to solve as you watch", query: "Tamil suspense mystery movie official trailer" },
  ],
  Music: [
    { title: "Tamil melody mix", detail: "Search for songs and acoustic sessions", query: "Tamil melody songs official music video" },
    { title: "Concert performances", detail: "Live performances from official channels", query: "Tamil live concert official" },
    { title: "Soundtrack favourites", detail: "Explore composers and film albums", query: "Tamil film soundtrack official audio" },
  ],
  "Short watch": [
    { title: "Under 10 minutes", detail: "Short clips for a quick break", query: "Tamil short film official under 10 minutes" },
    { title: "Music videos", detail: "A complete song without a long commitment", query: "Tamil official music video" },
    { title: "Trailers & teasers", detail: "Preview before deciding what to watch", query: "Tamil movie official teaser trailer" },
  ],
};
const STORE_KEY = "sw-smart-library-v1";
const PARTY_KEY = "sw-party-picks-v1";
function readSaved(): SavedTitle[] { try { const raw = localStorage.getItem(STORE_KEY); return raw ? JSON.parse(raw) as SavedTitle[] : []; } catch { return []; } }
function readParty(): PartyPick[] { try { const raw = localStorage.getItem(PARTY_KEY); return raw ? JSON.parse(raw) as PartyPick[] : []; } catch { return []; } }
export default function SmartTools() {
  const navigate = useNavigate();
  const [mood, setMood] = useState<Mood>("Feel-good");
  const [saved, setSaved] = useState<SavedTitle[]>(readSaved);
  const [title, setTitle] = useState("");
  const [note, setNote] = useState("");
  const [partyTitle, setPartyTitle] = useState("");
  const [party, setParty] = useState<PartyPick[]>(readParty);
  const [monthlyCosts, setMonthlyCosts] = useState([0, 0, 0]);
  const [watchFilter, setWatchFilter] = useState<"all" | "todo" | "watched">("all");
  const [watchQuery, setWatchQuery] = useState("");
  const [randomPick, setRandomPick] = useState("");
  const importRef = useRef<HTMLInputElement>(null);
  const [plannedWatches, setPlannedWatches] = useState(12);
  const [monthlyBudget, setMonthlyBudget] = useState(500);
  const picks = useMemo(() => PICKS[mood], [mood]);
  const totalCost = monthlyCosts.reduce((sum, cost) => sum + Math.max(0, cost), 0);
  function updateSaved(next: SavedTitle[]) { setSaved(next); localStorage.setItem(STORE_KEY, JSON.stringify(next)); }
  function updateParty(next: PartyPick[]) { setParty(next); localStorage.setItem(PARTY_KEY, JSON.stringify(next)); }
  function addSaved(value = title, extra = note) { const clean = value.trim(); if (!clean) return; if (saved.some(item => item.title.toLocaleLowerCase() === clean.toLocaleLowerCase())) { setTitle(""); setNote(""); return; } updateSaved([{ id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`, title: clean, note: extra.trim(), watched: false, addedAt: Date.now() }, ...saved]); setTitle(""); setNote(""); }
  function addParty() { const clean = partyTitle.trim(); if (!clean || party.some(p => p.title.toLocaleLowerCase() === clean.toLocaleLowerCase())) return; updateParty([...party, { id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`, title: clean, votes: 0 }]); setPartyTitle(""); }
  const winner = [...party].sort((a, b) => b.votes - a.votes)[0];
  const watchedCount = saved.filter(item => item.watched).length;
  const unwatched = saved.filter(item => !item.watched);
  const visibleSaved = saved.filter(item => {
    const matchesFilter = watchFilter === "all" || (watchFilter === "todo" ? !item.watched : item.watched);
    return matchesFilter && `${item.title} ${item.note}`.toLocaleLowerCase().includes(watchQuery.toLocaleLowerCase().trim());
  });
  function exportBackup() {
    const backup = { app: "StreamWise", schemaVersion: 1, exportedAt: new Date().toISOString(), watchlist: saved, groupPicks: party };
    const blob = new Blob([JSON.stringify(backup, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a"); anchor.href = url; anchor.download = `streamwise-backup-${new Date().toISOString().slice(0, 10)}.json`; anchor.click(); URL.revokeObjectURL(url);
  }
  async function importBackup(file?: File) {
    if (!file) return;
    try {
      if (file.size > 2 * 1024 * 1024) throw new Error("Backup file must be smaller than 2 MB.");
      const data: unknown = JSON.parse(await file.text());
      if (!data || typeof data !== "object" || !Array.isArray((data as { watchlist?: unknown }).watchlist)) throw new Error("This file is not a valid StreamWise watchlist backup.");
      const rawItems = (data as { watchlist: unknown[] }).watchlist;
      const imported: SavedTitle[] = rawItems.filter((item): item is Record<string, unknown> => !!item && typeof item === "object" && typeof (item as Record<string, unknown>).title === "string")
        .slice(0, 1000).map(item => ({ id: `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`, title: String(item.title).trim().slice(0, 180), note: typeof item.note === "string" ? item.note.slice(0, 180) : "", watched: item.watched === true, addedAt: typeof item.addedAt === "number" ? item.addedAt : Date.now() }))
        .filter(item => item.title.length > 0);
      const merged = [...saved];
      for (const item of imported) if (!merged.some(existing => existing.title.toLocaleLowerCase() === item.title.toLocaleLowerCase())) merged.push(item);
      updateSaved(merged);
      setRandomPick("");
      window.alert(`Imported ${merged.length - saved.length} new title(s). Existing titles were kept.`);
    } catch (error) { window.alert(error instanceof Error ? error.message : "Could not import this backup."); }
    finally { if (importRef.current) importRef.current.value = ""; }
  }
  return <main className="content-page smart-page">
    <div className="page-intro"><p className="eyebrow"><Sparkles size={15}/> STREAMWISE LABS · FREE TOOLS</p><h1>Watch smarter, not harder.</h1><p>Personalised discovery, a private watchlist, a group picker and a simple subscription budget — saved on this device, with no paid AI required.</p></div>
    <section className="smart-section"><div className="smart-heading"><span className="smart-icon"><Heart size={20}/></span><div><h2>Mood Match</h2><p>Choose how you feel. Get search ideas with a reason behind each match.</p></div></div>
      <div className="mood-tabs" role="group" aria-label="Choose a mood">{MOODS.map(item => <button key={item} className={`mood-tab ${mood === item ? "selected" : ""}`} aria-pressed={mood === item} onClick={() => setMood(item)}>{item}</button>)}</div>
      <div className="mood-results">{picks.map(pick => <article className="mood-card" key={pick.title}><div className="mood-card-symbol"><Clapperboard size={20}/></div><h3>{pick.title}</h3><p>{pick.detail}</p><button className="button small" onClick={() => navigate(`/search?q=${encodeURIComponent(pick.query)}`)}>Find titles <Search size={14}/></button><button className="text-action" onClick={() => addSaved(pick.title, `Mood: ${mood} · ${pick.detail}`)}><Bookmark size={14}/> Save idea</button></article>)}</div>
    </section>
    <section className="smart-section"><div className="smart-heading"><span className="smart-icon"><Bookmark size={20}/></span><div><h2>My Watchlist</h2><p>Your list stays in this browser. Add a title manually or save a mood idea.</p></div></div>
      <form className="watchlist-form" onSubmit={e => { e.preventDefault(); addSaved(); }}><label className="sr-only" htmlFor="watch-title">Title to save</label><input id="watch-title" value={title} onChange={e => setTitle(e.target.value)} placeholder="Movie, song, or video title" maxLength={180}/><label className="sr-only" htmlFor="watch-note">Optional note</label><input id="watch-note" value={note} onChange={e => setNote(e.target.value)} placeholder="Optional note (language, who suggested it…)" maxLength={180}/><button className="button" type="submit"><Plus size={16}/> Add title</button></form>
      {saved.length > 0 && <>
        <div className="library-stats"><div><strong>{saved.length}</strong><span>Total saved</span></div><div><strong>{unwatched.length}</strong><span>To watch</span></div><div><strong>{watchedCount}</strong><span>Watched</span></div><div><strong>{Math.round((watchedCount / saved.length) * 100)}%</strong><span>Completed</span></div></div>
        <div className="library-tools"><label className="library-search"><Search size={16}/><input aria-label="Search your watchlist" value={watchQuery} onChange={e => setWatchQuery(e.target.value)} placeholder="Search saved titles or notes"/>{watchQuery && <button type="button" aria-label="Clear search" onClick={() => setWatchQuery("")}><X size={15}/></button>}</label><div className="library-actions"><button className="button small secondary-button" type="button" onClick={() => { if (!unwatched.length) { setRandomPick("All saved titles are marked watched. Add a new title or change a watched status."); return; } setRandomPick(unwatched[Math.floor(Math.random() * unwatched.length)].title); }}><Dices size={15}/> Pick for me</button><button className="button small secondary-button" type="button" onClick={exportBackup}><Download size={15}/> Backup</button><button className="button small secondary-button" type="button" onClick={() => importRef.current?.click()}><Upload size={15}/> Restore</button><input ref={importRef} className="sr-only" type="file" accept="application/json,.json" aria-label="Choose a StreamWise backup file" onChange={e => void importBackup(e.target.files?.[0])}/></div></div>
        <div className="mood-tabs library-filters" role="group" aria-label="Filter watchlist">{([ ["all", "All titles"], ["todo", "To watch"], ["watched", "Watched"] ] as const).map(([key, label]) => <button key={key} className={`mood-tab ${watchFilter === key ? "selected" : ""}`} aria-pressed={watchFilter === key} onClick={() => setWatchFilter(key)}>{label}</button>)}</div>
        {randomPick && <div className="winner-note"><Dices size={17}/><span>{randomPick.startsWith("All saved") ? randomPick : <>Tonight's pick: <strong>{randomPick}</strong></>}</span><button className="icon-action" aria-label="Dismiss random pick" onClick={() => setRandomPick("")}><X size={15}/></button></div>}
      </>}
      {saved.length === 0 ? <div className="empty-library"><Bookmark size={24}/><strong>Your watchlist starts here</strong><span>Save a mood idea or add a title above.</span></div> : visibleSaved.length === 0 ? <div className="empty-library"><Search size={24}/><strong>No matching titles</strong><span>Try another search or filter.</span><button className="text-action" onClick={() => { setWatchQuery(""); setWatchFilter("all"); }}>Clear filters</button></div> : <div className="saved-list">{visibleSaved.map(item => <article className={`saved-item ${item.watched ? "watched" : ""}`} key={item.id}><button className={`check-watch ${item.watched ? "checked" : ""}`} aria-label={item.watched ? `Mark ${item.title} unwatched` : `Mark ${item.title} watched`} onClick={() => updateSaved(saved.map(s => s.id === item.id ? { ...s, watched: !s.watched } : s))}>{item.watched && <Check size={15}/>}</button><div className="saved-info"><strong>{item.title}</strong>{item.note && <span>{item.note}</span>}</div><button className="icon-action" aria-label={`Search for ${item.title}`} onClick={() => navigate(`/search?q=${encodeURIComponent(item.title)}`)}><Search size={17}/></button><button className="icon-action danger" aria-label={`Remove ${item.title}`} onClick={() => updateSaved(saved.filter(s => s.id !== item.id))}><Trash2 size={17}/></button></article>)}</div>}
      {saved.length > 0 && <div className="list-footer"><span>Showing {visibleSaved.length} of {saved.length} · {unwatched.length} to watch · {watchedCount} watched</span><button className="text-action" onClick={() => { if (window.confirm("Clear your entire local watchlist?")) { updateSaved([]); setRandomPick(""); } }}>Clear list</button></div>}
    </section>
    <section className="smart-section"><div className="smart-heading"><span className="smart-icon"><Users size={20}/></span><div><h2>Group Watch Picker</h2><p>Add candidates, then let each person vote once on this device. No account or live server needed.</p></div></div>
      <form className="watchlist-form party-form" onSubmit={e => { e.preventDefault(); addParty(); }}><label className="sr-only" htmlFor="party-title">Candidate title</label><input id="party-title" value={partyTitle} onChange={e => setPartyTitle(e.target.value)} placeholder="Add a movie or show" maxLength={180}/><button className="button" type="submit"><Plus size={16}/> Add option</button><button className="button secondary-button" type="button" onClick={() => { if (party.length) { const next = [...party]; for (let i = next.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [next[i], next[j]] = [next[j], next[i]]; } updateParty(next); } }}><Shuffle size={16}/> Shuffle</button></form>
      {party.length === 0 ? <div className="empty-library"><Vote size={24}/><strong>Make movie night easier</strong><span>Add options and use the vote buttons to decide together.</span></div> : <><div className="party-list">{party.map((item, index) => <article className="party-item" key={item.id}><span className="party-rank">{index + 1}</span><div className="saved-info"><strong>{item.title}</strong><span>{item.votes} {item.votes === 1 ? "vote" : "votes"}</span></div><button className="button small" onClick={() => updateParty(party.map(p => p.id === item.id ? { ...p, votes: p.votes + 1 } : p))}>Vote +1</button><button className="icon-action danger" aria-label={`Remove ${item.title} from group picker`} onClick={() => updateParty(party.filter(p => p.id !== item.id))}><Trash2 size={17}/></button></article>)}</div>{winner && <div className="winner-note"><Sparkles size={17}/><span>Current leader: <strong>{winner.title}</strong>{party.filter(p => p.votes === winner.votes).length > 1 ? " · It's a tie!" : ""}</span></div>}<button className="text-action reset-party" onClick={() => { if (window.confirm("Reset all options and votes?")) updateParty([]); }}>Reset group picker</button></>}
    </section>
    <section className="smart-section budget-section"><div className="smart-heading"><span className="smart-icon"><CircleDollarSign size={20}/></span><div><h2>Subscription Value Check</h2><p>Enter what you actually pay. This calculator works offline and does not connect to your accounts.</p></div></div>
      <div className="budget-grid"><div className="budget-inputs">{["Subscription A", "Subscription B", "Subscription C"].map((name, i) => <label key={name}>{name}<div className="money-input"><span>₹</span><input type="number" min="0" max="100000" value={monthlyCosts[i] || ""} placeholder="0" onChange={e => setMonthlyCosts(costs => costs.map((v, j) => i === j ? Math.min(100000, Math.max(0, Number(e.target.value) || 0)) : v))}/><span>/ month</span></div></label>)}<label>How many titles will you watch this month?<div className="money-input"><input type="number" min="1" max="500" value={plannedWatches} onChange={e => setPlannedWatches(Math.min(500, Math.max(1, Number(e.target.value) || 1)))}/><span>titles</span></div></label><label>Monthly entertainment budget<div className="money-input"><span>₹</span><input type="number" min="0" max="1000000" value={monthlyBudget} onChange={e => setMonthlyBudget(Math.min(1000000, Math.max(0, Number(e.target.value) || 0)))}/></div></label></div>
        <div className="budget-result"><span className="eyebrow">YOUR MONTHLY ESTIMATE</span><div className="budget-total">₹{totalCost.toLocaleString("en-IN")}</div><span className="subtle">Total entered subscription costs</span><div className="budget-metric"><span>Estimated cost per planned title</span><strong>₹{(totalCost / plannedWatches).toLocaleString("en-IN", { maximumFractionDigits: 2 })}</strong></div><div className="budget-metric"><span>Budget remaining</span><strong className={monthlyBudget - totalCost < 0 ? "over-budget" : ""}>₹{(monthlyBudget - totalCost).toLocaleString("en-IN", { maximumFractionDigits: 2 })}</strong></div><p className="budget-hint">{totalCost > monthlyBudget ? "Your entered costs exceed the budget you set." : totalCost === 0 ? "Add your monthly prices to see your estimated cost per title." : "Your entered costs are within the budget you set."}</p></div></div>
      <p className="fine-print">Estimates are only as accurate as the amounts you enter. Provider prices, catalogues, plans and availability can change. StreamWise does not recommend cancelling a service or claim that a title is included in a subscription.</p>
    </section>
    <div className="smart-privacy"><span><Check size={16}/> Free, local-first tools</span><span><Check size={16}/> No account required</span><span><Check size={16}/> Your lists stay in this browser</span></div>
  </main>;
}

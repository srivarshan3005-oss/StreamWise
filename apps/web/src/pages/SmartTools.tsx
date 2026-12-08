import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Check, CircleDollarSign, Clapperboard, Heart, Search, Sparkles } from "lucide-react";
import { useT } from "../hooks/useT";
import PickForMe from "../components/tools/PickForMe";
import GroupPicker from "../components/tools/GroupPicker";
import Recommendations from "../components/tools/Recommendations";
import StatsPanel from "../components/StatsPanel";

const MOOD_LIST = ["Feel-good", "Mind-bending", "Laugh", "Thrill", "Music", "Short watch"] as const;
type Mood = typeof MOOD_LIST[number];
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

export default function SmartTools() {
  const navigate = useNavigate(); const t = useT();
  const [mood, setMood] = useState<Mood>("Feel-good");
  const [monthlyCosts, setMonthlyCosts] = useState([0, 0, 0]);
  const [plannedWatches, setPlannedWatches] = useState(12);
  const [monthlyBudget, setMonthlyBudget] = useState(500);
  const picks = useMemo(() => PICKS[mood], [mood]);
  const totalCost = monthlyCosts.reduce((sum, cost) => sum + Math.max(0, cost), 0);
  return <main className="content-page smart-page">
    <div className="page-intro"><p className="eyebrow"><Sparkles size={15}/> STREAMWISE · FREE TOOLS</p><h1>{t("nav.tools")}</h1><p>Local-first tools. No account, no AI — everything runs on this device.</p></div>
    <StatsPanel />
    <section className="smart-section"><div className="smart-heading"><span className="smart-icon"><Heart size={20}/></span><div><h2>{t("mood.title")}</h2><p>{t("mood.intro")}</p></div></div>
      <div className="mood-tabs" role="group" aria-label={t("mood.title")}>{MOOD_LIST.map(item => <button key={item} className={`mood-tab ${mood === item ? "selected" : ""}`} aria-pressed={mood === item} onClick={() => setMood(item)}>{item}</button>)}</div>
      <div className="mood-results">{picks.map(pick => <article className="mood-card" key={pick.title}><div className="mood-card-symbol"><Clapperboard size={20}/></div><h3>{pick.title}</h3><p>{pick.detail}</p><button className="button small" onClick={() => navigate(`/search?q=${encodeURIComponent(pick.query)}`)}>{t("common.search")} <Search size={14}/></button></article>)}</div>
    </section>
    <Recommendations />
    <PickForMe />
    <GroupPicker />
    <section className="smart-section budget-section"><div className="smart-heading"><span className="smart-icon"><CircleDollarSign size={20}/></span><div><h2>Subscription Value Check</h2><p>Enter what you actually pay. This calculator works offline and does not connect to your accounts.</p></div></div>
      <div className="budget-grid"><div className="budget-inputs">{["Subscription A", "Subscription B", "Subscription C"].map((name, i) => <label key={name}>{name}<div className="money-input"><span>₹</span><input type="number" min="0" max="100000" value={monthlyCosts[i] || ""} placeholder="0" onChange={e => setMonthlyCosts(costs => costs.map((v, j) => i === j ? Math.min(100000, Math.max(0, Number(e.target.value) || 0)) : v))}/><span>/ month</span></div></label>)}<label>How many titles will you watch this month?<div className="money-input"><input type="number" min="1" max="500" value={plannedWatches} onChange={e => setPlannedWatches(Math.min(500, Math.max(1, Number(e.target.value) || 1)))}/><span>titles</span></div></label><label>Monthly entertainment budget<div className="money-input"><span>₹</span><input type="number" min="0" max="1000000" value={monthlyBudget} onChange={e => setMonthlyBudget(Math.min(1000000, Math.max(0, Number(e.target.value) || 0)))}/></div></label></div>
        <div className="budget-result"><span className="eyebrow">YOUR MONTHLY ESTIMATE</span><div className="budget-total">₹{totalCost.toLocaleString("en-IN")}</div><span className="subtle">Total entered subscription costs</span><div className="budget-metric"><span>Estimated cost per planned title</span><strong>₹{(totalCost / plannedWatches).toLocaleString("en-IN", { maximumFractionDigits: 2 })}</strong></div><div className="budget-metric"><span>Budget remaining</span><strong className={monthlyBudget - totalCost < 0 ? "over-budget" : ""}>₹{(monthlyBudget - totalCost).toLocaleString("en-IN", { maximumFractionDigits: 2 })}</strong></div><p className="budget-hint">{totalCost > monthlyBudget ? "Your entered costs exceed the budget you set." : totalCost === 0 ? "Add your monthly prices to see your estimated cost per title." : "Your entered costs are within the budget you set."}</p></div></div>
      <p className="fine-print">Estimates are only as accurate as the amounts you enter. Provider prices, catalogues, plans and availability can change. StreamWise does not recommend cancelling a service or claim that a title is included in a subscription.</p>
    </section>
    <div className="smart-privacy"><span><Check size={16}/> Free, local-first tools</span><span><Check size={16}/> No account required</span><span><Check size={16}/> Your lists stay in this browser</span></div>
  </main>;
}

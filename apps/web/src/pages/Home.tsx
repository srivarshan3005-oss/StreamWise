import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowRight, BookOpen, CalendarDays, Clapperboard, Film, Search, Sparkles, Tv, Wifi, WifiOff } from "lucide-react";
import { setPreferences } from "@streamwise/shared";
import RecentlyViewed from "../components/RecentlyViewed";
import { useLibrary } from "../state/library";
import { useT } from "../hooks/useT";

const IDEAS_EN = ["Vikram", "Tamil comedy movies", "Anime series", "Space documentaries", "Korean thrillers"];
const IDEAS_TA = ["விக்ரம்", "தமிழ் நகைச்சுவை படங்கள்", "அனிமே தொடர்", "விண்வெளி ஆவணப்படங்கள்", "கொரிய திரில்லர்"];
export default function Home() {
  const [q, setQ] = useState(""); const { lib, update } = useLibrary(); const t = useT(); const nav = useNavigate(); const lowData = lib.preferences.lowData;
  const IDEAS = lib.preferences.uiLanguage === "ta" ? IDEAS_TA : IDEAS_EN;
  const search = (value = q) => { const v = value.trim(); if (v) nav(`/search?q=${encodeURIComponent(v)}`); };
  const cats = [{ icon: Film, k: "movie", title: t("home.movies"), desc: t("home.moviesDesc"), tone: "violet" }, { icon: Tv, k: "tv", title: t("home.series"), desc: t("home.seriesDesc"), tone: "blue" },
    { icon: Clapperboard, k: "anime", title: t("home.anime"), desc: t("home.animeDesc"), tone: "pink" }, { icon: BookOpen, k: "documentary", title: t("home.docs"), desc: t("home.docsDesc"), tone: "violet" }];
  return <main className="home">
    <section className="hero"><div className="eyebrow"><Sparkles size={15} /> {t("home.eyebrow")}</div><h1>{t("home.h1a")}<br /><span className="gradient-text">{t("home.h1b")}</span></h1><p className="hero-copy">{t("home.copy")}</p>
      <form className="search-box" role="search" onSubmit={e => { e.preventDefault(); search(); }}><Search size={21} /><input aria-label={t("search.placeholder")} value={q} onChange={e => setQ(e.target.value)} placeholder={t("home.placeholder")} maxLength={200} />
        {q && <button type="button" className="clear-button" onClick={() => setQ("")} aria-label={t("home.clearSearch")}>×</button>}<button className="button search-submit" type="submit">{t("search.button")}</button>
        {!q && <div className="suggestions"><span>{t("home.tryTitle")}</span>{IDEAS.slice(0, 3).map(i => <button type="button" key={i} onClick={() => search(i)}>{i}</button>)}</div>}</form>
      <div className="hero-tags"><span><Wifi size={16} /> {t("home.tagLocal")}</span><span><WifiOff size={16} /> {t("home.tagOffline")}</span><span>தமிழ் + English</span></div></section>
    <section className="section releases-promo"><div><p className="eyebrow"><CalendarDays size={15} /> {t("home.promoEyebrow")}</p><h2>{t("home.promoTitle")}</h2><p>{t("home.promoText")}</p></div><button className="button" onClick={() => nav("/calendar")}>{t("home.promoBtn")} <ArrowRight size={16} /></button></section>
    <section className="section"><div className="section-heading"><div><p className="eyebrow">{t("home.moodEyebrow")}</p><h2>{t("home.exploreTitle")}</h2></div></div>
      <div className="category-grid">{cats.map(c => <button key={c.k} className={`category-card ${c.tone}`} onClick={() => nav(`/search?type=${c.k}`)}><span className="category-icon"><c.icon size={23} /></span><h3>{c.title}</h3><p>{c.desc}</p><span className="category-link">{t("home.explore")} <ArrowRight size={15} /></span></button>)}</div></section>
    <section className="section discover-panel"><div><div className="eyebrow"><Wifi size={15} /> {t("home.mbEyebrow")}</div><h2>{t("home.mbTitle")}</h2><p>{t("home.mbText")}</p><button className="button" onClick={() => nav("/estimator")}>{t("home.mbBtn")} <ArrowRight size={16} /></button></div>
      <div className="data-visual"><div className="data-orb">MB<span>→</span></div><div className="data-note">{t("home.mbNote")}</div></div></section>
    <section className="section trending"><p className="eyebrow">{t("home.ideasEyebrow")}</p><h2>{t("home.ideasTitle")}</h2><div className="chips">{IDEAS.map(i => <button key={i} onClick={() => search(i)}>{i}<ArrowRight size={14} /></button>)}</div></section>
    <section className="low-data-banner"><div><Wifi size={20} /><div><strong>{t("home.lowData")}</strong><p>{t("home.lowDataText")}</p></div></div>
      <button className={`toggle ${lowData ? "on" : ""}`} role="switch" aria-checked={lowData} aria-label={t("home.lowData")} onClick={() => update(st => setPreferences(st, { lowData: !lowData }))}><span /></button></section>
    <RecentlyViewed limit={6} hideWhenEmpty />
  </main>;
}

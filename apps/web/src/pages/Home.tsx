import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Search, Sparkles, Music2, Film, Youtube, ArrowRight, Wifi, CalendarDays } from "lucide-react";
const trending = ["விக்ரம்", "Anirudh songs", "தமிழ் பாடல்கள்", "Tamil comedy movies", "புதிய தமிழ் ட்ரெய்லர்"];
export default function Home() {
 const [q,setQ] = useState(""); const [suggestions,setSuggestions] = useState(true); const [lowData,setLowData] = useState(localStorage.getItem("sw-low-data") === "true");
 const nav = useNavigate(); const timer = useRef<number | undefined>(undefined);
 useEffect(()=>()=>window.clearTimeout(timer.current),[]);
 function search(value=q){const cleaned=value.trim(); if(cleaned) nav(`/search?q=${encodeURIComponent(cleaned)}`);}
 return <main className="home">
  <section className="hero"><div className="eyebrow"><Sparkles size={15}/> YOUR NEXT FAVOURITE STARTS HERE</div><h1>All your entertainment.<br/><span className="gradient-text">One smarter search.</span></h1><p className="hero-copy">Discover Tamil films, songs, trailers and videos from official sources. Spend less data finding what you love.</p>
   <form className="search-box" onSubmit={e=>{e.preventDefault();search();}}><Search size={21}/><input aria-label="Search entertainment" value={q} onFocus={()=>setSuggestions(true)} onChange={e=>{setQ(e.target.value);setSuggestions(true);}} placeholder="Search Tamil movies, songs, artists…" maxLength={200}/>{q && <button type="button" className="clear-button" onClick={()=>setQ("")} aria-label="Clear search">×</button>}<button className="button search-submit" type="submit">Search</button>
   {suggestions && !q && <div className="suggestions"><span>Try searching</span>{trending.slice(0,3).map(t=><button type="button" key={t} onClick={()=>search(t)}>{t}</button>)}</div>}</form>
   <div className="hero-tags"><span><Youtube size={16}/> Official video sources</span><span><Wifi size={16}/> Data-aware discovery</span><span>தமிழ் + English</span></div>
  </section>
  <section className="section releases-promo"><div><p className="eyebrow"><CalendarDays size={15}/> FRESH FROM THE CINEMA</p><h2>New releases & coming soon</h2><p>Browse recent theatrical releases and find official watch options or trailer listings.</p></div><button className="button" onClick={()=>nav("/releases")}>Explore releases <ArrowRight size={16}/></button></section>
  <section className="section"><div className="section-heading"><div><p className="eyebrow">PICK YOUR MOOD</p><h2>Explore entertainment</h2></div></div><div className="category-grid">
   {[{icon:Film,title:"Movies & trailers",desc:"Find films, teasers and official trailers",q:"Tamil movie trailers",tone:"violet"},{icon:Music2,title:"Songs & music",desc:"Discover songs, artists and music videos",q:"Tamil songs",tone:"pink"},{icon:Youtube,title:"Videos",desc:"Search official channels and clips",q:"Tamil entertainment",tone:"blue"}].map(c=><button key={c.title} className={`category-card ${c.tone}`} onClick={()=>search(c.q)}><span className="category-icon"><c.icon size={23}/></span><h3>{c.title}</h3><p>{c.desc}</p><span className="category-link">Explore <ArrowRight size={15}/></span></button>)}
  </div></section>
  <section className="section discover-panel"><div><div className="eyebrow"><Wifi size={15}/> STREAM SMARTER</div><h2>Every MB matters.</h2><p>Estimate video data before you press play. StreamWise never changes the quality settings of third-party players.</p><button className="button" onClick={()=>nav("/estimator")}>Estimate data use <ArrowRight size={16}/></button></div><div className="data-visual"><div className="data-orb">MB<span>→</span></div><div className="data-note">Your data. Your choice.</div></div></section>
  <section className="section trending"><p className="eyebrow">POPULAR SEARCHES</p><h2>What's on your mind?</h2><div className="chips">{trending.map(t=><button key={t} onClick={()=>search(t)}>{t}<ArrowRight size={14}/></button>)}</div></section>
  <section className="low-data-banner"><div><Wifi size={20}/><div><strong>Data-saver mode</strong><p>Compact results and reduced image loading.</p></div></div><button className={`toggle ${lowData?"on":""}`} role="switch" aria-checked={lowData} onClick={()=>{const next=!lowData;setLowData(next);localStorage.setItem("sw-low-data",String(next));document.documentElement.dataset.lowData=String(next);}}><span/></button></section>
 </main>
}

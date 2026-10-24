import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Search as SearchIcon, SlidersHorizontal, ChevronDown, Sparkles } from "lucide-react";
import { buildFallbackSearchResponse, type SearchResult } from "@streamwise/shared";
import { searchContent } from "../services/api";
import ResultCard from "../components/ResultCard";
export default function SearchPage(){
 const [params,setParams]=useSearchParams(); const initial=params.get("q")||"";
 const [q,setQ]=useState(initial),[type,setType]=useState(params.get("type")||"all"),[language,setLanguage]=useState(params.get("language")||"all"),[page,setPage]=useState(1);
 const [items,setItems]=useState<SearchResult[]>([]),[loading,setLoading]=useState(false),[error,setError]=useState(""),[warning,setWarning]=useState<string[]>([]),[hasMore,setHasMore]=useState(false);
 useEffect(()=>{setQ(initial);},[initial]);
 useEffect(()=>{if(!initial.trim()){setItems([]);return;}let alive=true;setLoading(true);setError("");searchContent(initial,type,language,1).then(data=>{if(!alive)return;setItems(data.results);setWarning(data.warnings);setHasMore(data.hasMore);setPage(1);}).catch(e=>{if(alive){const fallback=buildFallbackSearchResponse(initial,type as "all"|"video"|"movie"|"song"|"trailer",language as "all"|"ta"|"en");setError("");setItems(fallback.results);setWarning([...fallback.warnings,`StreamWise API is unavailable${e instanceof Error?`: ${e.message}`:""}. Showing public search links instead.`]);setHasMore(false);}}).finally(()=>alive&&setLoading(false));return()=>{alive=false};},[initial,type,language]);
 function submit(e:React.FormEvent){e.preventDefault();if(q.trim())setParams({q:q.trim(),type,language});}
 async function more(){const next=page+1;setLoading(true);try{const data=await searchContent(initial,type,language,next);setItems(old=>[...old,...data.results]);setHasMore(data.hasMore);setPage(next);}catch(e){setError(e instanceof Error?e.message:"Could not load more results.");}finally{setLoading(false);}}
 return <main className="content-page"><div className="page-intro"><p className="eyebrow">DISCOVERY ENGINE</p><h1>Find your next watch.</h1><p>Search movies, Tamil titles, trailers and official watch options. With no API keys, StreamWise still opens free public search links instead of returning a blank page.</p></div>
 <form className="search-box search-box-inline" onSubmit={submit}><SearchIcon size={20}/><input aria-label="Search query" value={q} onChange={e=>setQ(e.target.value)} maxLength={200} placeholder="Search movies, songs, artists…"/><button className="button" type="submit">Search</button></form>
 <div className="quick-searches"><span><Sparkles size={14}/> Try a search</span>{["GOAT Tamil movie","Leo Tamil movie","new Tamil movie releases"].map(example=><button type="button" key={example} onClick={()=>{setQ(example);setParams({q:example,type,language});}}>{example}</button>)}</div>
 <div className="filters"><div className="filter-label"><SlidersHorizontal size={17}/> Filters</div><label>Content type<select value={type} onChange={e=>{setType(e.target.value);setParams(p=>({...Object.fromEntries(p),type:e.target.value}));}}>{["all","video","movie","song","trailer"].map(x=><option key={x} value={x}>{x[0].toUpperCase()+x.slice(1)}</option>)}</select></label><label>Language<select value={language} onChange={e=>{setLanguage(e.target.value);setParams(p=>({...Object.fromEntries(p),language:e.target.value}));}}><option value="all">All languages</option><option value="ta">Tamil</option><option value="en">English</option></select></label></div>
 <div className="results-heading"><h2>{initial?`Results for “${initial}”`:"Start with a search"}</h2>{!loading&&<span>{items.length} results</span>}</div>
 {warning.map(w=><div className="notice" key={w}>{w}</div>)}{loading&&<div className="state"><span className="spinner"/> Searching official sources…</div>}{error&&<div className="state error-state"><strong>Search unavailable</strong><p>{error}</p><p>Check that the backend is running. Without API keys, direct public catalogue and web-search links should still be available.</p></div>}
 {!loading&&!error&&initial&&items.length===0&&<div className="state"><SearchIcon size={30}/><strong>No results yet</strong><p>Try a different spelling or use one of the search suggestions. Public fallback links are available when provider keys are missing.</p></div>}
 {!initial&&<div className="state"><SearchIcon size={30}/><strong>Search in Tamil or English</strong><p>Try “GOAT Tamil movie”. StreamWise can show live metadata when configured, or open public search links without paid services.</p></div>}
 <div className="results-list">{items.map(item=><ResultCard key={`${item.source}:${item.id}`} item={item} compact={localStorage.getItem("sw-low-data")==="true"}/>)}</div>
 {hasMore&&<button className="button load-more" disabled={loading} onClick={more}>{loading?"Loading…":"Load more"} <ChevronDown size={16}/></button>}
 </main>
}

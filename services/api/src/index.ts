import { Hono } from "hono";
import { cors } from "hono/cors";
import { z } from "zod";
import { estimateData, normalizeQuery } from "@streamwise/shared";
import type { ContentType, SearchResponse, PublicConfig } from "@streamwise/shared";
import { searchYouTube } from "./services/youtube";
import { searchMovies, movieDetails, movieReleases } from "./services/tmdb";
import { rateLimit } from "./middleware/rateLimit";
import { jsonError } from "./utils/http";
export interface Env { YOUTUBE_API_KEY?: string; TMDB_API_KEY?: string; APP_VERSION?: string; ALLOWED_ORIGIN?: string; DEMO_MODE?: string; }
const app = new Hono<{Bindings:Env}>();
app.use("*",async(c,next)=>{const origin=c.env.ALLOWED_ORIGIN||"http://localhost:5173";return cors({origin,allowMethods:["GET","OPTIONS"],allowHeaders:["Content-Type"],maxAge:86400})(c,next);});
app.use("/api/*",rateLimit);
app.get("/api/health",c=>c.json({status:"ok",version:c.env.APP_VERSION||"1.0.0"}));
app.get("/api/config",c=>{const config:PublicConfig={youtubeConfigured:Boolean(c.env.YOUTUBE_API_KEY),tmdbConfigured:Boolean(c.env.TMDB_API_KEY),demoMode:c.env.DEMO_MODE==="true",features:{search:true,movieMetadata:Boolean(c.env.TMDB_API_KEY),estimator:true,movieDetails:Boolean(c.env.TMDB_API_KEY),regionalWatchOptions:Boolean(c.env.TMDB_API_KEY),releases:Boolean(c.env.TMDB_API_KEY)}};return c.json(config);});
app.get("/api/estimate",c=>{const schema=z.object({duration:z.coerce.number().positive().max(100000),bitrate:z.coerce.number().positive().max(1000000),reserve:z.coerce.number().min(0).max(100).default(10)});const parsed=schema.safeParse({duration:c.req.query("duration"),bitrate:c.req.query("bitrate"),reserve:c.req.query("reserve")??10});if(!parsed.success)return jsonError(c,400,"INVALID_ESTIMATE","Provide positive duration and bitrate, and a reserve between 0 and 100.");try{return c.json(estimateData(parsed.data.duration,parsed.data.bitrate,parsed.data.reserve));}catch{return jsonError(c,400,"INVALID_ESTIMATE","Invalid estimate parameters.");}});
app.get("/api/search",async c=>{
 const schema=z.object({q:z.string().trim().min(1).max(200),type:z.enum(["all","video","movie","song","trailer"]).default("all"),language:z.enum(["all","ta","en"]).default("all"),page:z.coerce.number().int().min(1).max(100).default(1)});
 const parsed=schema.safeParse({q:c.req.query("q"),type:c.req.query("type")||"all",language:c.req.query("language")||"all",page:c.req.query("page")||"1"});
 if(!parsed.success)return jsonError(c,400,"INVALID_QUERY","Provide a search query of 1–200 characters, supported type/language, and a valid page.");
 const {q,type,language,page}=parsed.data;const query=normalizeQuery(q);
 const results:SearchResponse["results"]=[],sources:string[]=[],warnings:string[]=[];
 if(page>1)return c.json({query,results,page,hasMore:false,sources,warnings:["Load-more pagination is not yet available; start a new search to refresh results."]} satisfies SearchResponse);
 if(type==="all"||type==="video"||type==="song"||type==="trailer"){
  if(c.env.YOUTUBE_API_KEY){try{const yt=await searchYouTube(c.env,query,page,type as ContentType);results.push(...yt.results);sources.push("YouTube Data API");if(yt.hasMore)warnings.push("More YouTube results may be available; pagination is limited in this version.");}catch(e){const code=e instanceof Error?e.message:"";warnings.push(code==="YOUTUBE_QUOTA_OR_PERMISSION"?"YouTube quota exhausted or API access denied. Showing a direct search link instead.":"YouTube search is temporarily unavailable. Showing a direct search link instead.");}}
  if(!c.env.YOUTUBE_API_KEY||!results.some(item=>item.source==="YouTube")){
   const ytQuery=type==="trailer"?`${query} official trailer`:query;
   results.push({id:`yt-search-${encodeURIComponent(query)}`,title:`Search YouTube for “${ytQuery}”`,description:"Opens YouTube search results. Check the channel and rights before watching; this is a search link, not a verified official video.",source:"YouTube search link",url:`https://www.youtube.com/results?search_query=${encodeURIComponent(ytQuery)}`,type:type==="trailer"?"trailer":"video"});
   if(!c.env.YOUTUBE_API_KEY)warnings.push("Live YouTube results are not configured. A free direct search link is available; an API key is optional for in-app video results.");
  }
 }
 if(type==="all"||type==="movie"){
  if(c.env.TMDB_API_KEY){try{const movies=await searchMovies(c.env,query);results.push(...movies);sources.push("TMDB");}catch{warnings.push("Movie metadata is temporarily unavailable from TMDB. Showing public catalogue search links instead.");}}
  if(!c.env.TMDB_API_KEY||!results.some(item=>item.source==="TMDB metadata")){
   results.push({id:`tmdb-search-${encodeURIComponent(query)}`,title:`Search the TMDB movie catalogue for “${query}”`,description:"Opens the public movie catalogue search. Posters and metadata are provided by TMDB, subject to its terms and attribution requirements.",source:"TMDB catalogue link",url:`https://www.themoviedb.org/search/movie?query=${encodeURIComponent(query)}`,type:"movie"});
   results.push({id:`web-search-${encodeURIComponent(query)}`,title:`Search the web for “${query}” official watch options`,description:"Searches the web for movie pages and official availability information. Availability and pricing must be confirmed with the provider.",source:"Web search link",url:`https://www.google.com/search?q=${encodeURIComponent(`${query} movie official streaming watch options`)}`,type:"movie"});
   if(!c.env.TMDB_API_KEY)warnings.push("Live movie metadata is not configured. Free public catalogue and web-search links are shown instead; no movie files are hosted by StreamWise.");
  }
 }
 const filtered=results.filter(item=>{
  if(language==="all"||item.source.endsWith("search link")||item.source==="TMDB catalogue link")return true;
  if(language==="ta"&&item.language==="ta")return true;
  if(language==="en"&&item.language&&item.language!=="en")return false;
  const text=`${item.title} ${item.description} ${item.channel||""}`.toLowerCase();
  return language==="ta"?/tamil|தமிழ்|ta\b/.test(text):!(/tamil|தமிழ்|ta\b/.test(text));
 });
 filtered.sort((a,b)=>((b.publishedAt||"").localeCompare(a.publishedAt||"")));
 return c.json({query,results:filtered,page,hasMore:false,sources,warnings:[...new Set(warnings)]} satisfies SearchResponse);
});
app.get("/api/releases",async c=>{
 const schema=z.object({window:z.enum(["now_playing","upcoming"]).default("now_playing"),region:z.string().regex(/^[A-Z]{2}$/).default("IN"),page:z.coerce.number().int().min(1).max(20).default(1)});
 const parsed=schema.safeParse({window:c.req.query("window")||"now_playing",region:(c.req.query("region")||"IN").toUpperCase(),page:c.req.query("page")||"1"});
 if(!parsed.success)return jsonError(c,400,"INVALID_RELEASE_QUERY","Use window=now_playing or upcoming, a two-letter region such as IN, and page 1–20.");
 if(!c.env.TMDB_API_KEY)return c.json({results:[],page:parsed.data.page,totalPages:0,configured:false,warning:"New releases need a free TMDB API key. Add TMDB_API_KEY as a server-side secret."});
 try{return c.json({...await movieReleases(c.env,parsed.data.window,parsed.data.region,parsed.data.page),configured:true,window:parsed.data.window,region:parsed.data.region,attribution:"Movie metadata provided by TMDB. Availability and release dates can vary by region."});}
 catch{return jsonError(c,502,"RELEASES_UNAVAILABLE","New releases are temporarily unavailable. Try again later.");}
});
app.get("/api/movie/:id",async c=>{const id=c.req.param("id");const region=(c.req.query("region")||"IN").toUpperCase();if(!/^\d{1,15}$/.test(id))return jsonError(c,400,"INVALID_MOVIE_ID","Movie ID must be a numeric TMDB identifier.");if(!/^[A-Z]{2}$/.test(region))return jsonError(c,400,"INVALID_REGION","Region must be a two-letter country code such as IN.");if(!c.env.TMDB_API_KEY)return jsonError(c,503,"TMDB_NOT_CONFIGURED","Movie details require a configured TMDB API key.");try{return c.json(await movieDetails(c.env,id,region));}catch(e){if(e instanceof Error&&e.message==="TMDB_NOT_FOUND")return jsonError(c,404,"MOVIE_NOT_FOUND","No movie was found for this identifier.");return jsonError(c,502,"TMDB_UNAVAILABLE","Movie metadata provider is unavailable.");}});
app.notFound(c=>jsonError(c,404,"NOT_FOUND","This API endpoint does not exist."));
app.onError((err,c)=>{console.error("API request failed",err.message);return jsonError(c,500,"INTERNAL_ERROR","An unexpected error occurred. Please try again.");});
export default app;

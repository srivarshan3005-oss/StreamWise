import { Hono } from "hono";
import { cors } from "hono/cors";
import { z } from "zod";
import { estimateData, normalizeQuery } from "@streamwise/shared";
import type { ContentType, SearchResponse, PublicConfig } from "@streamwise/shared";
import { searchYouTube } from "./services/youtube";
import { searchMovies, movieDetails, movieReleases } from "./services/tmdb";
import { searchCatalog, calendarMonth } from "./services/catalog";
import { tvDetails, relatedTitles } from "./services/tvDetails";
import { rateLimit, providerRateLimit } from "./middleware/rateLimit";
import { jsonError } from "./utils/http";
export interface Env { YOUTUBE_API_KEY?: string; TMDB_API_KEY?: string; APP_VERSION?: string; ALLOWED_ORIGIN?: string; DEMO_MODE?: string; }
const app = new Hono<{Bindings:Env}>();
/** ALLOWED_ORIGIN is a comma-separated list of exact origins (e.g. "https://user.github.io,http://localhost:5173"). Anything else gets no CORS headers. */
export const parseOrigins = (v?: string) => (v||"http://localhost:5173").split(",").map(x=>x.trim().replace(/\/$/,"")).filter(x=>x&&x!=="*");
app.use("*",async(c,next)=>{const allowed=parseOrigins(c.env.ALLOWED_ORIGIN);return cors({origin:o=>allowed.includes(o)?o:null,allowMethods:["GET","OPTIONS"],allowHeaders:["Content-Type"],maxAge:86400})(c,next);});
app.use("*",async(c,next)=>{await next();c.header("X-Content-Type-Options","nosniff");c.header("Referrer-Policy","no-referrer");c.header("X-Frame-Options","DENY");c.header("Cache-Control","no-store");
 c.header("Content-Security-Policy","default-src 'none'; frame-ancestors 'none'; base-uri 'none'");c.header("Permissions-Policy","camera=(), microphone=(), geolocation=(), payment=()");c.header("Cross-Origin-Resource-Policy","cross-origin");
 if(new URL(c.req.url).protocol==="https:")c.header("Strict-Transport-Security","max-age=31536000");});
app.use("/api/*",rateLimit);
for(const p of ["/api/search","/api/title/*","/api/movie/*","/api/calendar","/api/releases"])app.use(p,providerRateLimit);
app.get("/api/ready",c=>c.json({status:"ready",providers:{tmdb:Boolean(c.env.TMDB_API_KEY),youtube:Boolean(c.env.YOUTUBE_API_KEY)}}));
app.get("/api/health",c=>c.json({status:"ok",version:c.env.APP_VERSION||"1.0.0"}));
app.get("/api/config",c=>{const config:PublicConfig={youtubeConfigured:Boolean(c.env.YOUTUBE_API_KEY),tmdbConfigured:Boolean(c.env.TMDB_API_KEY),demoMode:c.env.DEMO_MODE==="true",features:{search:true,movieMetadata:Boolean(c.env.TMDB_API_KEY),estimator:true,movieDetails:Boolean(c.env.TMDB_API_KEY),regionalWatchOptions:Boolean(c.env.TMDB_API_KEY),releases:Boolean(c.env.TMDB_API_KEY)}};return c.json(config);});
app.get("/api/estimate",c=>{const schema=z.object({duration:z.coerce.number().positive().max(100000),bitrate:z.coerce.number().positive().max(1000000),reserve:z.coerce.number().min(0).max(100).default(10)});const parsed=schema.safeParse({duration:c.req.query("duration"),bitrate:c.req.query("bitrate"),reserve:c.req.query("reserve")??10});if(!parsed.success)return jsonError(c,400,"INVALID_ESTIMATE","Provide positive duration and bitrate, and a reserve between 0 and 100.");try{return c.json(estimateData(parsed.data.duration,parsed.data.bitrate,parsed.data.reserve));}catch{return jsonError(c,400,"INVALID_ESTIMATE","Invalid estimate parameters.");}});
const YT_TYPES = new Set(["video", "song", "trailer"]);
const KINDS = ["movie", "tv", "anime", "documentary"] as const;
app.get("/api/search",async c=>{
 const schema=z.object({q:z.string().trim().max(200).default(""),type:z.enum(["all","video","movie","tv","anime","documentary","song","trailer"]).default("all"),language:z.string().regex(/^(all|[a-z]{2,3})$/).default("all"),
  page:z.coerce.number().int().min(1).max(100).default(1),year:z.coerce.number().int().min(1888).max(2100).optional(),genre:z.string().trim().max(30).optional(),
  minRating:z.coerce.number().min(0).max(9).optional(),sort:z.enum(["relevance","rating","newest","oldest","title"]).default("relevance")});
 const raw=Object.fromEntries(["q","type","language","page","year","genre","minRating","sort"].flatMap(k=>{const v=c.req.query(k);return v===undefined||v===""?[]:[[k,v]];}));
 const parsed=schema.safeParse(raw);
 if(!parsed.success)return jsonError(c,400,"INVALID_QUERY","Check the search text (max 200 characters), type, language code, year, rating, sort and page.");
 const {type,language,page,year,genre,minRating,sort}=parsed.data;const query=normalizeQuery(parsed.data.q);
 const browse=!query;const isCatalogue=(KINDS as readonly string[]).includes(type)||type==="all";
 if(browse&&!(isCatalogue&&c.env.TMDB_API_KEY&&(genre||year||minRating||type!=="all"||language!=="all")))return jsonError(c,400,"INVALID_QUERY",browse&&!c.env.TMDB_API_KEY?"Provide a search query of 1–200 characters. Filter-only browsing needs the optional TMDB provider.":"Provide a search query, or choose at least one filter to browse.");
 const results:SearchResponse["results"]=[],sources:string[]=[],warnings:string[]=[];let hasMore=false,totalPages=1;
 if(YT_TYPES.has(type)||type==="all"){
  const ytType=(type==="all"?"video":type) as ContentType;
  if(page===1&&!browse){
   if(c.env.YOUTUBE_API_KEY){try{const yt=await searchYouTube(c.env,query,page,ytType);results.push(...yt.results);sources.push("YouTube Data API");}catch{warnings.push("YouTube results are temporarily unavailable. A direct search link is shown instead.");}}
   if(!results.some(item=>item.source==="YouTube")){
    const ytQuery=type==="trailer"?`${query} official trailer`:query;
    results.push({id:`yt-search-${encodeURIComponent(query)}`,title:`Search YouTube for “${ytQuery}”`,description:"Opens YouTube search results. Check the channel and rights before watching; this is a search link, not a verified official video.",source:"YouTube search link",url:`https://www.youtube.com/results?search_query=${encodeURIComponent(ytQuery)}`,type:type==="trailer"?"trailer":"video"});
    if(!c.env.YOUTUBE_API_KEY)warnings.push("Live YouTube results are not configured. A free direct search link is available; an API key is optional for in-app video results.");
   }
  } else if(page>1&&YT_TYPES.has(type))warnings.push("YouTube results are limited to the first page.");
 }
 if(isCatalogue){
  if(c.env.TMDB_API_KEY){
   try{const r=await searchCatalog(c.env,{q:query,kind:type==="all"?"all":type as "movie",page,language,year,genre,minRating,sort});results.push(...r.results);sources.push("TMDB");hasMore=r.hasMore;totalPages=Math.max(1,r.totalPages);warnings.push(...r.notes);}
   catch(e){const m=e instanceof Error?e.message:"";if(m==="TMDB_PERMISSION_ERROR")warnings.push("The TMDB provider rejected the configured key.");else warnings.push("Catalogue metadata is temporarily unavailable from TMDB.");if(page===1&&!browse)addCatalogueLinks(results,query);}
  } else if(page===1&&!browse){addCatalogueLinks(results,query);warnings.push("Live catalogue metadata is not configured. Free public catalogue and web-search links are shown instead; no movie files are hosted by StreamWise.");}
 }
 return c.json({query,results,page,hasMore,totalPages,sources,warnings:[...new Set(warnings)]} satisfies SearchResponse);
});
function addCatalogueLinks(results:SearchResponse["results"],query:string){
 results.push({id:`tmdb-search-${encodeURIComponent(query)}`,title:`Search the TMDB movie catalogue for “${query}”`,description:"Opens the public movie catalogue search. Posters and metadata are provided by TMDB, subject to its terms and attribution requirements.",source:"TMDB catalogue link",url:`https://www.themoviedb.org/search?query=${encodeURIComponent(query)}`,type:"movie"});
 results.push({id:`web-search-${encodeURIComponent(query)}`,title:`Search the web for “${query}” official watch options`,description:"Searches the web for pages and official availability information. Availability and pricing must be confirmed with the provider.",source:"Web search link",url:`https://www.google.com/search?q=${encodeURIComponent(`${query} official watch options`)}`,type:"movie"});
}
app.get("/api/title/:kind/:id",async c=>{
 const kind=c.req.param("kind"),id=c.req.param("id"),region=(c.req.query("region")||"IN").toUpperCase();
 if(kind!=="movie"&&kind!=="tv")return jsonError(c,400,"INVALID_KIND","Kind must be movie or tv.");
 if(!/^\d{1,15}$/.test(id))return jsonError(c,400,"INVALID_ID","Title ID must be a numeric TMDB identifier.");
 if(!/^[A-Z]{2}$/.test(region))return jsonError(c,400,"INVALID_REGION","Region must be a two-letter country code such as IN.");
 if(!c.env.TMDB_API_KEY)return jsonError(c,503,"TMDB_NOT_CONFIGURED","Title details need the optional TMDB provider.");
 try{const [d,related]=await Promise.all([kind==="tv"?tvDetails(c.env,id,region):movieDetails(c.env,id,region),relatedTitles(c.env,kind,id)]);const g:string[]=(d as any).genres??[];const mk=(d as any).kind??(g.includes("Documentary")?"documentary":g.includes("Animation")&&(d as any).originalLanguage==="ja"?"anime":"movie");return c.json({...d,mediaType:kind,kind:mk,related});}
 catch(e){const m=e instanceof Error?e.message:"";if(m==="TMDB_NOT_FOUND")return jsonError(c,404,"NOT_FOUND","Title not found.");return jsonError(c,502,"TITLE_UNAVAILABLE","Title details are temporarily unavailable.");}
});
app.get("/api/calendar",async c=>{
 const schema=z.object({month:z.string().regex(/^(19[9]\d|20\d\d|21\d\d)-(0[1-9]|1[0-2])$/),region:z.string().regex(/^[A-Z]{2}$/).default("IN"),kind:z.enum(["all","movie","tv"]).default("all"),language:z.string().regex(/^(all|[a-z]{2,3})$/).default("all")});
 const parsed=schema.safeParse({month:c.req.query("month"),region:(c.req.query("region")||"IN").toUpperCase(),kind:c.req.query("kind")||"all",language:c.req.query("language")||"all"});
 if(!parsed.success)return jsonError(c,400,"INVALID_CALENDAR_QUERY","Use month=YYYY-MM, a two-letter region, kind=all|movie|tv and an optional language code.");
 if(!c.env.TMDB_API_KEY)return c.json({configured:false,month:parsed.data.month,region:parsed.data.region,items:[],truncated:false,warning:"The release calendar needs the optional TMDB provider. Your own saved titles with release dates are still shown."});
 try{return c.json({configured:true,...await calendarMonth(c.env,parsed.data.month,parsed.data.region,parsed.data.kind,parsed.data.language),attribution:"Release data from TMDB. Dates vary by region and can change."});}
 catch{return jsonError(c,502,"CALENDAR_UNAVAILABLE","The release calendar is temporarily unavailable. Try again later.");}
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
app.notFound(c=>jsonError(c,404,"NOT_FOUND","No such API route."));
app.onError((_e,c)=>jsonError(c,500,"INTERNAL_ERROR","Something went wrong. Please try again later.")); // never echo internal error details
export default app;

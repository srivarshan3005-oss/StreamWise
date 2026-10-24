import { describe,it,expect } from "vitest";
import app from "./index";
describe("API routes",()=>{
 it("health endpoint returns status",async()=>{const res=await app.request("/api/health",{},{});expect(res.status).toBe(200);expect((await res.json() as any).status).toBe("ok");});
 it("config does not expose secrets",async()=>{const res=await app.request("/api/config",{}, {YOUTUBE_API_KEY:"secret",TMDB_API_KEY:"other"});const body=await res.text();expect(body).not.toContain("secret");expect(body).not.toContain("other");expect(res.status).toBe(200);});
 it("rejects empty search",async()=>{const res=await app.request("/api/search?q=%20",{},{});expect(res.status).toBe(400);});
 it("returns free public search links when providers are not configured",async()=>{const res=await app.request("/api/search?q=goat%20Tamil%20movie",{},{});expect(res.status).toBe(200);const data=await res.json() as any;expect(data.results.length).toBeGreaterThanOrEqual(2);expect(data.results.some((x:any)=>x.url.includes("themoviedb.org/search/movie"))).toBe(true);expect(data.results.some((x:any)=>x.url.includes("google.com/search"))).toBe(true);expect(data.warnings.length).toBeGreaterThan(0);});
 it("returns a clear setup message for releases without TMDB",async()=>{const res=await app.request("/api/releases?window=now_playing&region=IN",{},{});expect(res.status).toBe(200);const data=await res.json() as any;expect(data.configured).toBe(false);expect(data.warning).toContain("TMDB_API_KEY");});
 it("validates release region and window",async()=>expect((await app.request("/api/releases?window=pirated&region=123",{},{})).status).toBe(400));
 it("validates estimator input",async()=>{expect((await app.request("/api/estimate?duration=0&bitrate=1000",{},{})).status).toBe(400);expect((await app.request("/api/estimate?duration=10&bitrate=1000",{},{})).status).toBe(200);});
 it("rejects unsafe movie identifiers",async()=>expect((await app.request("/api/movie/../../etc",{},{})).status).not.toBe(200));
 it("validates the movie details region",async()=>expect((await app.request("/api/movie/123?region=123",{}, {TMDB_API_KEY:"test"})).status).toBe(400));
});

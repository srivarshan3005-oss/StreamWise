import { describe,it,expect,beforeEach } from "vitest";
import { __resetRateLimit } from "./middleware/rateLimit";
import app from "./index";
beforeEach(()=>__resetRateLimit());
describe("API routes",()=>{
 it("health endpoint returns status",async()=>{const res=await app.request("/api/health",{},{});expect(res.status).toBe(200);expect((await res.json() as any).status).toBe("ok");});
 it("config does not expose secrets",async()=>{const res=await app.request("/api/config",{}, {YOUTUBE_API_KEY:"secret",TMDB_API_KEY:"other"});const body=await res.text();expect(body).not.toContain("secret");expect(body).not.toContain("other");expect(res.status).toBe(200);});
 it("rejects empty search",async()=>{const res=await app.request("/api/search?q=%20",{},{});expect(res.status).toBe(400);});
 it("returns free public search links when providers are not configured",async()=>{const res=await app.request("/api/search?q=goat%20Tamil%20movie",{},{});expect(res.status).toBe(200);const data=await res.json() as any;expect(data.results.length).toBeGreaterThanOrEqual(2);expect(data.results.some((x:any)=>x.url.includes("themoviedb.org/search?query="))).toBe(true);expect(data.results.some((x:any)=>x.url.includes("google.com/search"))).toBe(true);expect(data.warnings.length).toBeGreaterThan(0);});
 it("returns a clear setup message for releases without TMDB",async()=>{const res=await app.request("/api/releases?window=now_playing&region=IN",{},{});expect(res.status).toBe(200);const data=await res.json() as any;expect(data.configured).toBe(false);expect(data.warning).toContain("TMDB_API_KEY");});
 it("validates release region and window",async()=>expect((await app.request("/api/releases?window=pirated&region=123",{},{})).status).toBe(400));
 it("validates estimator input",async()=>{expect((await app.request("/api/estimate?duration=0&bitrate=1000",{},{})).status).toBe(400);expect((await app.request("/api/estimate?duration=10&bitrate=1000",{},{})).status).toBe(200);});
 it("rejects unsafe movie identifiers",async()=>expect((await app.request("/api/movie/../../etc",{},{})).status).not.toBe(200));
 it("validates the movie details region",async()=>expect((await app.request("/api/movie/123?region=123",{}, {TMDB_API_KEY:"test"})).status).toBe(400));
});

describe("hardening and readiness", () => {
  it("reports provider readiness without leaking keys", async () => {
    const res = await app.request("/api/ready", {}, { TMDB_API_KEY: "secret-key" } as never);
    const body = await res.json() as { providers: { tmdb: boolean; youtube: boolean } };
    expect(res.status).toBe(200); expect(body.providers).toEqual({ tmdb: true, youtube: false });
    expect(JSON.stringify(body)).not.toContain("secret-key");
  });
  it("sets security headers", async () => {
    const res = await app.request("/api/health", {}, {});
    expect(res.headers.get("x-content-type-options")).toBe("nosniff"); expect(res.headers.get("x-frame-options")).toBe("DENY");
  });
  it("rejects invalid movie ids and returns 503 without a key", async () => {
    expect((await app.request("/api/movie/abc", {}, {})).status).toBe(400);
    expect((await app.request("/api/movie/123", {}, {})).status).toBe(503);
  });
});

describe("catalogue search, titles and calendar (TMDB mocked)", () => {
  const ENV = { TMDB_API_KEY: "k" } as never;
  const calls: string[] = [];
  const raw = (id: number, o: Record<string, unknown> = {}) => ({ id, overview: "o", poster_path: "/p.jpg", vote_average: 7.4, vote_count: 500, original_language: "en", genre_ids: [18], ...o });
  const mock = (handler: (url: URL) => unknown | Response) => { calls.length = 0; globalThis.fetch = (async (input: any) => { const url = new URL(String(input)); calls.push(url.pathname + "?" + url.searchParams.toString()); const r = handler(url); return r instanceof Response ? r : new Response(JSON.stringify(r), { status: 200 }); }) as typeof fetch; };
  it("text search merges movies and series, classifies anime/documentary and paginates", async () => {
    mock(u => u.pathname === "/3/search/movie" ? { total_pages: 3, results: [raw(1, { title: "Film", release_date: "2021-02-03" }), raw(2, { title: "Doc", genre_ids: [99], release_date: "2019-01-01" })] }
      : { total_pages: 5, results: [raw(3, { name: "Anime Show", genre_ids: [16, 10759], original_language: "ja", first_air_date: "2020-04-01" })] });
    const res = await app.request("/api/search?q=test&type=all&page=2", {}, ENV); const d = await res.json() as any;
    expect(res.status).toBe(200); expect(d).toMatchObject({ page: 2, hasMore: true, totalPages: 5 });
    const tmdb = d.results.filter((r: any) => r.source === "TMDB metadata"); expect(tmdb.map((r: any) => r.type).sort()).toEqual(["anime", "documentary", "movie"]);
    expect(tmdb.find((r: any) => r.title === "Anime Show")).toMatchObject({ detailsPath: "/title/tv/3", genres: ["Animation", "Action & Adventure"] });
    expect(calls.every(c => c.includes("page=2") || !c.includes("/search/"))).toBe(true);
    expect(JSON.stringify(d)).not.toContain("api_key");
  });
  it("kind filter narrows text results and anime uses Japanese-language TV only", async () => {
    mock(u => u.pathname.includes("/movie") ? { total_pages: 1, results: [] } : { total_pages: 1, results: [raw(3, { name: "A", genre_ids: [16], original_language: "ja" }), raw(4, { name: "B", genre_ids: [16], original_language: "en" })] });
    const d = await (await app.request("/api/search?q=x&type=anime", {}, ENV)).json() as any; const t = d.results.filter((r: any) => r.source === "TMDB metadata");
    expect(t.map((r: any) => r.title)).toEqual(["A"]); expect(d.warnings.join(" ")).toMatch(/Filters are applied to each page/);
  });
  it("filter-only browsing uses discover with server-side genre, year, rating and sort", async () => {
    mock(() => ({ total_pages: 2, results: [raw(9, { title: "Top", release_date: "2018-01-01" })] }));
    const res = await app.request("/api/search?type=movie&genre=Comedy&year=2018&minRating=7&sort=rating&language=ta", {}, ENV); expect(res.status).toBe(200);
    const q = new URLSearchParams(calls[0].split("?")[1]); expect(calls[0]).toContain("/3/discover/movie");
    expect(q.get("with_genres")).toBe("35"); expect(q.get("primary_release_year")).toBe("2018"); expect(q.get("vote_average.gte")).toBe("7"); expect(q.get("sort_by")).toBe("vote_average.desc"); expect(q.get("with_original_language")).toBe("ta");
  });
  it("validates inputs and degrades honestly", async () => {
    expect((await app.request("/api/search?q=x&year=1500", {}, ENV)).status).toBe(400); expect((await app.request("/api/search?q=x&language=TAMIL", {}, ENV)).status).toBe(400);
    expect((await app.request("/api/search?q=x&sort=evil", {}, ENV)).status).toBe(400); expect((await app.request("/api/search?genre=Comedy&type=movie", {}, {})).status).toBe(400);
    mock(() => new Response("x", { status: 500 })); const d = await (await app.request("/api/search?q=film&type=movie", {}, ENV)).json() as any;
    expect(d.warnings.join(" ")).toMatch(/temporarily unavailable/); expect(d.results.every((r: any) => /link$/.test(r.source))).toBe(true);
    const noKey = await (await app.request("/api/search?q=film&type=movie", {}, {})).json() as any; expect(noKey.warnings.join(" ")).toMatch(/not configured/);
  });
  it("series details expose seasons, providers, related titles and no invented data", async () => {
    mock(u => u.pathname === "/3/tv/77" ? { id: 77, name: "Show", original_name: "Show", genres: [{ id: 18 }], original_language: "ta", vote_count: 0, vote_average: 0, seasons: [{ season_number: 0, episode_count: 3 }, { season_number: 1, episode_count: 8, name: "S1", air_date: "2020-01-01" }], number_of_seasons: 1 }
      : u.pathname.endsWith("/watch/providers") ? { results: { IN: { link: "https://www.themoviedb.org/tv/77/watch?locale=IN", flatrate: [{ provider_id: 1, provider_name: "Prov", logo_path: "/l.png", display_priority: 1 }] } } }
      : u.pathname.endsWith("/recommendations") ? { results: [raw(5, { name: "Rel", first_air_date: "2022-01-01" })] } : { results: [], cast: [], crew: [] });
    const res = await app.request("/api/title/tv/77?region=IN", {}, ENV); const d = await res.json() as any; expect(res.status).toBe(200);
    expect(d).toMatchObject({ mediaType: "tv", kind: "tv", title: "Show", voteAverage: null, seasons: [{ number: 1, episodeCount: 8 }], watchAvailabilityVerifiedByProvider: true });
    expect(d.watchGroups[0].providers[0].name).toBe("Prov"); expect(d.related[0]).toMatchObject({ title: "Rel", detailsPath: "/title/tv/5" });
    expect((await app.request("/api/title/tv/77?region=zz1", {}, ENV)).status).toBe(400); expect((await app.request("/api/title/book/1", {}, ENV)).status).toBe(400);
    expect((await app.request("/api/title/tv/abc", {}, ENV)).status).toBe(400); expect((await app.request("/api/title/tv/77", {}, {})).status).toBe(503);
    mock(() => new Response("{}", { status: 404 })); expect((await app.request("/api/title/tv/1", {}, ENV)).status).toBe(404);
  });
  it("calendar validates, reports when unconfigured, and returns dated items for a month", async () => {
    expect((await app.request("/api/calendar?month=2026-13", {}, ENV)).status).toBe(400); expect((await app.request("/api/calendar", {}, ENV)).status).toBe(400);
    const off = await (await app.request("/api/calendar?month=2026-12", {}, {})).json() as any; expect(off).toMatchObject({ configured: false, items: [] });
    mock(() => ({ total_pages: 1, results: [raw(1, { title: "B", release_date: "2026-12-20" }), raw(2, { title: "A", release_date: "2026-12-05" })] }));
    const d = await (await app.request("/api/calendar?month=2026-12&kind=movie&region=IN", {}, ENV)).json() as any;
    expect(d.items.map((i: any) => i.title)).toEqual(["A", "B"]); const q = new URLSearchParams(calls[0].split("?")[1]);
    expect(q.get("primary_release_date.gte")).toBe("2026-12-01"); expect(q.get("primary_release_date.lte")).toBe("2026-12-31"); expect(q.get("region")).toBe("IN");
    expect((await (await app.request("/api/calendar?month=2028-02&kind=tv", {}, ENV)).json() as any).month).toBe("2028-02"); expect(calls.at(-1)).toContain("first_air_date.lte=2028-02-29");
  });
});

describe("security hardening", () => {
  const ENV = { ALLOWED_ORIGIN: "https://user.github.io,http://localhost:5173/", TMDB_API_KEY: "k" } as never;
  it("CORS allows only listed origins (exact match) and answers preflight", async () => {
    const ok = await app.request("/api/health", { headers: { Origin: "https://user.github.io" } }, ENV); expect(ok.headers.get("access-control-allow-origin")).toBe("https://user.github.io");
    expect((await app.request("/api/health", { headers: { Origin: "http://localhost:5173" } }, ENV)).headers.get("access-control-allow-origin")).toBe("http://localhost:5173");
    for (const bad of ["https://evil.example", "https://user.github.io.evil.example", "null"]) expect((await app.request("/api/health", { headers: { Origin: bad } }, ENV)).headers.get("access-control-allow-origin")).toBeNull();
    const pre = await app.request("/api/search", { method: "OPTIONS", headers: { Origin: "https://user.github.io", "Access-Control-Request-Method": "GET" } }, ENV);
    expect(pre.status).toBeLessThan(300); expect(pre.headers.get("access-control-allow-methods")).toMatch(/GET/); expect(pre.headers.get("access-control-allow-methods")).not.toMatch(/POST|DELETE|PUT/);
    expect((await app.request("/api/health", { headers: { Origin: "https://x.example" } }, { ALLOWED_ORIGIN: "*" } as never)).headers.get("access-control-allow-origin")).toBeNull(); // wildcard is never honoured
  });
  it("sends strict headers on every response including errors", async () => {
    for (const path of ["/api/health", "/api/nope", "/api/search?q="]) {
      const r = await app.request(path, {}, {}); const h = r.headers;
      expect(h.get("content-security-policy")).toBe("default-src 'none'; frame-ancestors 'none'; base-uri 'none'"); expect(h.get("x-content-type-options")).toBe("nosniff"); expect(h.get("referrer-policy")).toBe("no-referrer");
      expect(h.get("x-frame-options")).toBe("DENY"); expect(h.get("cache-control")).toBe("no-store"); expect(h.get("permissions-policy")).toMatch(/camera=\(\)/);
    }
    expect((await app.request("https://api.example/api/health", {}, {})).headers.get("strict-transport-security")).toMatch(/max-age=/); expect((await app.request("http://localhost/api/health", {}, {})).headers.get("strict-transport-security")).toBeNull();
  });
  it("unknown routes and internal errors return generic JSON without details", async () => {
    const nf = await app.request("/api/does-not-exist", {}, {}); expect(nf.status).toBe(404); expect((await nf.json() as any).error.code).toBe("NOT_FOUND");
    const boom = new Proxy({}, { get() { throw new Error("secret internal detail: /var/db/key"); } });
    const r = await app.request("/api/health", {}, boom as never); const text = await r.text(); expect(r.status).toBe(500); expect(text).not.toMatch(/secret|internal detail|\/var/); expect(JSON.parse(text).error.code).toBe("INTERNAL_ERROR");
  });
  it("rate limits per client with Retry-After, and applies a stricter limit to provider routes", async () => {
    const hdr = (ip: string) => ({ headers: { "cf-connecting-ip": ip } });
    for (let i = 0; i < 40; i++) expect((await app.request("/api/search?q=a", hdr("1.1.1.1"), {})).status).toBe(200);
    const limited = await app.request("/api/search?q=a", hdr("1.1.1.1"), {}); expect(limited.status).toBe(429); expect(Number(limited.headers.get("retry-after"))).toBeGreaterThan(0); expect(limited.headers.get("x-ratelimit-remaining")).toBe("0");
    expect((await app.request("/api/search?q=a", hdr("2.2.2.2"), {})).status).toBe(200); // other clients are unaffected
    expect((await app.request("/api/health", hdr("1.1.1.1"), {})).status).toBe(200); // non-provider routes use the general limit
    for (let i = 0; i < 90; i++) expect((await app.request("/api/health", hdr("3.3.3.3"), {})).status).toBe(200); expect((await app.request("/api/health", hdr("3.3.3.3"), {})).status).toBe(429);
  });
  it("sends the TMDB credential safely: JWT tokens as a Bearer header, v3 keys only as a query parameter, never in responses", async () => {
    const seen: Array<{ url: string; auth: string | null }> = [];
    globalThis.fetch = (async (input: any, init?: any) => { seen.push({ url: String(input), auth: init?.headers?.Authorization ?? null }); return new Response(JSON.stringify({ results: [], total_pages: 1 }), { status: 200 }); }) as typeof fetch;
    const jwt = "eyJhbGciOiJIUzI1NiJ9.payload.sig";
    const a = await app.request("/api/search?q=x&type=movie", {}, { TMDB_API_KEY: jwt } as never); expect(seen[0].auth).toBe(`Bearer ${jwt}`); expect(seen[0].url).not.toContain("api_key"); expect(await a.text()).not.toContain(jwt);
    seen.length = 0; const b = await app.request("/api/search?q=x&type=movie", {}, { TMDB_API_KEY: "v3key123" } as never); expect(seen[0].auth).toBeNull(); expect(seen[0].url).toContain("api_key=v3key123"); expect(await b.text()).not.toContain("v3key123");
  });
});

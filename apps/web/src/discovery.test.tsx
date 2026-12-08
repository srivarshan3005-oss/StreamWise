import { describe, it, expect, vi, afterEach, beforeEach } from "vitest";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { IndexedDbStore, addToWatchlist, emptyLibrary, type LibraryState } from "@streamwise/shared";
import { LibraryProvider } from "./state/library";
import SearchPage from "./pages/Search";
import CalendarPage from "./pages/Calendar";
import SeriesDetails from "./pages/SeriesDetails";

const realFetch = globalThis.fetch;
afterEach(() => { globalThis.fetch = realFetch; vi.useRealTimers(); });
const calls: URL[] = [];
const api = (h: (u: URL) => unknown | Response) => { calls.length = 0; globalThis.fetch = (async (input: any) => { const u = new URL(String(input)); calls.push(u); const r = h(u); return r instanceof Response ? r : new Response(JSON.stringify(r), { status: 200 }); }) as typeof fetch; };
async function seed(fn: (s: LibraryState) => LibraryState) { await new IndexedDbStore(indexedDB as any).save(fn(emptyLibrary())); }
const stored = async () => (await new IndexedDbStore(indexedDB as any).load())!.state;
const wait = (ms = 450) => new Promise(r => setTimeout(r, ms));
const view = (url: string, routes: Array<[string, React.ReactNode]>) => render(<MemoryRouter initialEntries={[url]}><LibraryProvider><Routes>{routes.map(([p, el]) => <Route key={p} path={p} element={el} />)}</Routes></LibraryProvider></MemoryRouter>);
const res = (id: string, title: string, extra: Record<string, unknown> = {}) => ({ id, title, description: `About ${title}`, source: "TMDB metadata", url: `https://www.themoviedb.org/${id.replace("-", "/")}`, type: "movie", publishedAt: "2021-05-01", rating: 7.2, language: "ta", genres: ["Drama"], detailsPath: `/title/${id.replace("-", "/")}`, ...extra });

describe("Search page", () => {
  it("searches, saves a result with a stable library id, remembers the query and paginates", async () => {
    api(u => u.searchParams.get("page") === "2" ? { query: "vikram", results: [res("movie-2", "Vikram Vedha")], page: 2, hasMore: false, totalPages: 2, sources: ["TMDB"], warnings: [] }
      : { query: "vikram", results: [res("movie-1", "Vikram")], page: 1, hasMore: true, totalPages: 2, sources: ["TMDB"], warnings: [] });
    view("/search", [["/search", <SearchPage />]]); const u = userEvent.setup();
    await u.type(await screen.findByRole("searchbox", { hidden: true }).catch(() => screen.getByLabelText("Search by title (Tamil or English)")), "vikram{enter}");
    expect(await screen.findByRole("heading", { name: "Vikram" })).toBeInTheDocument(); expect(screen.getByText(/Page 1 of 2/)).toBeInTheDocument();
    await u.click(screen.getByRole("button", { name: "Load more" })); expect(await screen.findByRole("heading", { name: "Vikram Vedha" })).toBeInTheDocument(); expect(screen.getByRole("heading", { name: "Vikram" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Load more" })).toBeNull(); expect(calls.at(-1)!.searchParams.get("page")).toBe("2");
    await u.click(screen.getAllByRole("button", { name: /^Save$/ })[0]); await wait();
    const s = await stored(); expect(s.items["tmdb-movie-1"]).toMatchObject({ title: "Vikram", kind: "movie", genres: ["Drama"], language: "ta", detailsPath: "/title/movie/1" }); expect(s.preferences.recentSearches).toEqual(["vikram"]);
  });
  it("sends filters to the API and applies them to the data", async () => {
    api(() => ({ query: "x", results: [res("movie-1", "Old", { publishedAt: "1999-01-01" }), res("tv-2", "New Show", { type: "tv", publishedAt: "2021-01-01", detailsPath: "/title/tv/2" })], page: 1, hasMore: false, totalPages: 1, sources: ["TMDB"], warnings: [] }));
    view("/search?q=x&year=2021&type=tv&minRating=7&genre=Drama&language=ta&sort=newest", [["/search", <SearchPage />]]);
    expect(await screen.findByRole("heading", { name: "New Show" })).toBeInTheDocument(); expect(screen.queryByRole("heading", { name: "Old" })).toBeNull();
    const q = calls[0].searchParams; expect(Object.fromEntries(q)).toMatchObject({ q: "x", type: "tv", year: "2021", minRating: "7", genre: "Drama", language: "ta", sort: "newest", page: "1" });
  });
  it("falls back honestly, with your own watchlist matches, when the API fails", async () => {
    await seed(s => addToWatchlist(s, { id: "m", title: "விக்ரம் வேதா", kind: "movie" }, 1));
    api(() => new Response(JSON.stringify({ error: { message: "boom" } }), { status: 500 }));
    view("/search?q=" + encodeURIComponent("விக்ரம்"), [["/search", <SearchPage />]]);
    expect(await screen.findByText(/not verified results/)).toBeInTheDocument(); expect(screen.getByRole("heading", { name: "விக்ரம் வேதா" })).toBeInTheDocument();
    expect(screen.getAllByRole("link", { name: /Search the web|Search catalogue|Find videos/ }).length).toBeGreaterThan(0);
  });
  it("shows the empty state and recent searches", async () => {
    await seed(s => ({ ...s, preferences: { ...s.preferences, recentSearches: ["leo", "jailer"] } }));
    api(() => ({ query: "zzz", results: [], page: 1, hasMore: false, totalPages: 1, sources: ["TMDB"], warnings: [] }));
    view("/search", [["/search", <SearchPage />]]); const u = userEvent.setup(); expect(await screen.findByText("jailer")).toBeInTheDocument();
    await u.click(screen.getByRole("button", { name: "Remove “leo”" })); expect(screen.queryByText("leo")).toBeNull();
    await u.click(screen.getByRole("button", { name: "jailer" })); expect(await screen.findByText("No results found")).toBeInTheDocument();
  });
});

describe("Calendar page", () => {
  beforeEach(() => { vi.useFakeTimers({ toFake: ["Date"] }); vi.setSystemTime(new Date("2026-12-06T10:00:00")); });
  it("renders a month grid, selects dates, and navigates months", async () => {
    api(u => u.searchParams.get("month") === "2026-12" ? { configured: true, truncated: false, items: [{ id: "movie-1", title: "Dec Film", kind: "movie", date: "2026-12-18", detailsPath: "/title/movie/1", language: "ta" }, { id: "tv-2", title: "Dec Show", kind: "tv", date: "2026-12-18", detailsPath: "/title/tv/2" }] } : { configured: true, truncated: true, items: [] });
    view("/calendar", [["/calendar", <CalendarPage />]]); const u = userEvent.setup({ advanceTimers: () => {} });
    const day = await screen.findByRole("button", { name: /^18 December 2026, 2 releases/ }); expect(screen.getByRole("button", { name: /^6 December 2026/ })).toHaveAttribute("aria-current", "date");
    await u.click(day); const card = screen.getByRole("heading", { name: /Releases on .*18 December 2026/ }).closest("section")!; expect(within(card).getByRole("link", { name: "Dec Film" })).toHaveAttribute("href", "/title/movie/1");
    expect(within(card).getAllByRole("button", { name: /^Save$/ }).length).toBe(2);
    await u.click(screen.getByRole("button", { name: "Next month" })); expect(await screen.findByText(/first part of this month/)).toBeInTheDocument(); expect(calls.at(-1)!.searchParams.get("month")).toBe("2027-01");
    await u.click(screen.getByRole("button", { name: "Today" })); expect(await screen.findByRole("button", { name: /^18 December 2026/ })).toBeInTheDocument();
  });
  it("includes saved titles and explains an unconfigured provider without inventing releases", async () => {
    await seed(s => addToWatchlist(s, { id: "mine", title: "My Saved Film", kind: "movie", releaseDate: "2026-12-25" }, 1));
    api(() => ({ configured: false, items: [], truncated: false, warning: "The release calendar needs the optional TMDB provider." }));
    view("/calendar", [["/calendar", <CalendarPage />]]); const u = userEvent.setup({ advanceTimers: () => {} });
    expect(await screen.findByText(/needs the optional TMDB provider/)).toBeInTheDocument(); await u.click(await screen.findByRole("button", { name: /^25 December 2026, 1 release/ }));
    expect(screen.getByText("My Saved Film")).toBeInTheDocument(); expect(screen.getByText(/From your watchlist/)).toBeInTheDocument();
  });
  it("shows an error with retry when the API fails", async () => {
    api(() => new Response(JSON.stringify({ error: { message: "Calendar down" } }), { status: 502 }));
    view("/calendar", [["/calendar", <CalendarPage />]]); expect(await screen.findByRole("alert")).toHaveTextContent("Calendar down");
    api(() => ({ configured: true, truncated: false, items: [] })); await userEvent.setup({ advanceTimers: () => {} }).click(screen.getByRole("button", { name: "Retry" })); await waitFor(() => expect(screen.queryByRole("alert")).toBeNull());
  });
});

describe("Series details", () => {
  const tv = { mediaType: "tv", kind: "anime", id: "77", title: "Anime Show", originalTitle: "アニメ", overview: "A story.", poster: null, backdrop: null, firstAirDate: "2020-04-05", lastAirDate: null, status: "Returning Series", originalLanguage: "ja", countries: ["JP"], genres: ["Animation"], episodeRuntime: 24, voteAverage: 8.1, voteCount: 900, numberOfSeasons: 2, numberOfEpisodes: 25,
    seasons: [{ number: 1, name: "Season 1", episodeCount: 12, airDate: "2020-04-05" }, { number: 2, name: "Season 2", episodeCount: 13, airDate: null }], networks: ["Net"], createdBy: [], nextEpisode: null, cast: [{ name: "Actor", character: "Hero" }], director: [],
    watchRegion: "IN", watchProvidersUrl: "https://www.themoviedb.org/tv/77/watch", watchGroups: [], watchAvailabilityVerifiedByProvider: false, officialVideos: [], detailsUrl: "https://www.themoviedb.org/tv/77", sources: [], retrievedAt: "2026-12-06T00:00:00Z", attribution: "Series metadata supplied by TMDB.", related: [{ id: "tv-5", title: "Rel", poster: null, year: "2022", kind: "tv", detailsPath: "/title/tv/5" }] };
  it("shows seasons, honest provider gaps, related titles, and sets up episode tracking in the library", async () => {
    api(() => tv); view("/title/tv/77", [["/title/tv/:id", <SeriesDetails />]]); const u = userEvent.setup();
    expect(await screen.findByRole("heading", { name: "Anime Show" })).toBeInTheDocument(); expect(screen.getByText(/Classified as anime/)).toBeInTheDocument();
    expect(screen.getByText(/12 episodes/)).toBeInTheDocument(); expect(screen.getByText(/does not mean the title is unavailable/)).toBeInTheDocument(); expect(screen.getByRole("link", { name: /Rel \(2022\)/ })).toHaveAttribute("href", "/title/tv/5");
    expect(screen.getByRole("link", { name: /Open on YouTube/ })).toHaveAttribute("rel", "noopener noreferrer");
    await u.click(screen.getByRole("button", { name: /^Save$/ })); await wait();
    const it = (await stored()).items["tmdb-tv-77"]; expect(it).toMatchObject({ kind: "anime", language: "ja" }); expect(it.progress.seasons).toEqual([12, 13]); expect((await stored()).recent[0].id).toBe("tmdb-tv-77");
  });
  it("offers to set up tracking for a series saved earlier without a season layout", async () => {
    await seed(s => addToWatchlist(s, { id: "tmdb-tv-77", title: "Anime Show", kind: "anime" }, 1)); api(() => tv);
    view("/title/tv/77", [["/title/tv/:id", <SeriesDetails />]]); await userEvent.setup().click(await screen.findByRole("button", { name: "Set up episode tracking" })); await wait();
    expect((await stored()).items["tmdb-tv-77"].progress.seasons).toEqual([12, 13]); expect(screen.queryByRole("button", { name: "Set up episode tracking" })).toBeNull();
  });
  it("shows an error state with retry and a public catalogue link", async () => {
    api(() => new Response(JSON.stringify({ error: { message: "Title details are temporarily unavailable." } }), { status: 502 }));
    view("/title/tv/9", [["/title/tv/:id", <SeriesDetails />]]); expect(await screen.findByRole("alert")).toHaveTextContent(/temporarily unavailable/); expect(screen.getByRole("link", { name: /Open public catalogue/ })).toHaveAttribute("href", "https://www.themoviedb.org/tv/9");
    expect(screen.getByRole("button", { name: "Retry" })).toBeInTheDocument();
  });
});

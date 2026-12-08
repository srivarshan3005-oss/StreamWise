import { describe, it, expect, vi } from "vitest";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { IndexedDbStore, addToWatchlist, createCollection, addToCollection, emptyLibrary, markRecent, setPreferences, type LibraryState } from "@streamwise/shared";
import { LibraryProvider } from "./state/library";
import Watchlist from "./pages/Watchlist";
import Collections from "./pages/Collections";
import SmartTools from "./pages/SmartTools";
import Settings from "./pages/Settings";
import Header from "./components/Header";
import RecentlyViewed from "./components/RecentlyViewed";

async function seed(fn: (s: LibraryState) => LibraryState) { await new IndexedDbStore(indexedDB as any).save(fn(emptyLibrary())); }
const app = (ui: React.ReactNode) => render(<MemoryRouter><LibraryProvider>{ui}</LibraryProvider></MemoryRouter>);
const stored = async () => (await new IndexedDbStore(indexedDB as any).load())!.state;
const sleepSave = () => new Promise(r => setTimeout(r, 450));

describe("Watchlist page", () => {
  it("adds titles manually, blocks duplicates, and tracks movie progress and status", async () => {
    app(<Watchlist />); expect(await screen.findByText("Your watchlist is empty")).toBeInTheDocument();
    const u = userEvent.setup(); await u.type(screen.getByPlaceholderText("Title"), "Vikram"); await u.click(screen.getByRole("button", { name: /add to watchlist/i }));
    expect(await screen.findByRole("heading", { name: "Vikram" })).toBeInTheDocument();
    await u.type(screen.getByPlaceholderText("Title"), "vikram"); await u.click(screen.getByRole("button", { name: /add to watchlist/i }));
    expect(screen.getByText(/already in your watchlist/)).toBeInTheDocument();
    const card = screen.getByTestId(/item-manual/); const status = within(card).getByLabelText("Status") as HTMLSelectElement;
    await u.selectOptions(status, "watched"); expect(within(card).getByText(/100% watched/)).toBeInTheDocument();
    await u.selectOptions(within(card).getByLabelText("Rating"), "9"); await sleepSave();
    const s = await stored(); const it = Object.values(s.items)[0]; expect(it).toMatchObject({ status: "watched", rating: 9, watched: true });
  });
  it("tracks episodes for series with seasons", async () => {
    await seed(s => addToWatchlist(s, { id: "t1", title: "My Show", kind: "tv" }, 1));
    app(<Watchlist />); const u = userEvent.setup(); const card = await screen.findByTestId("item-t1");
    await u.click(within(card).getByText(/Episodes watched: 0/)); await u.click(within(card).getByRole("button", { name: "Add season" }));
    const ep = await within(card).findByRole("button", { name: "Season 1, Episode 2" }); await u.click(ep);
    expect(within(card).getByRole("button", { name: "Season 1, Episode 2" })).toHaveAttribute("aria-pressed", "true");
    expect(within(card).getByText(/1 of 10 episodes/)).toBeInTheDocument();
    await u.click(within(card).getByRole("button", { name: "Mark season watched" })); expect(within(card).getByText(/10 of 10 episodes/)).toBeInTheDocument();
    expect(within(card).getByLabelText("Status")).toHaveValue("watched");
  });
  it("filters by status and search", async () => {
    await seed(s => { s = addToWatchlist(s, { id: "a", title: "Alpha", kind: "movie" }, 1); s = addToWatchlist(s, { id: "b", title: "Beta", kind: "anime", genres: ["Action"] }, 2); return s; });
    app(<Watchlist />); const u = userEvent.setup(); await screen.findByTestId("item-a");
    await u.selectOptions(screen.getAllByLabelText("Type")[1], "anime"); expect(screen.queryByTestId("item-a")).toBeNull(); expect(screen.getByTestId("item-b")).toBeInTheDocument();
    await u.selectOptions(screen.getAllByLabelText("Type")[1], "all"); await u.type(screen.getAllByLabelText("Search")[0], "alp"); expect(screen.queryByTestId("item-b")).toBeNull();
  });
  it("asks before removing", async () => {
    await seed(s => addToWatchlist(s, { id: "a", title: "Alpha", kind: "movie" }, 1)); app(<Watchlist />); await screen.findByTestId("item-a");
    const c = vi.spyOn(window, "confirm").mockReturnValueOnce(false).mockReturnValueOnce(true); const u = userEvent.setup();
    await u.click(screen.getByRole("button", { name: "Remove Alpha" })); expect(screen.getByTestId("item-a")).toBeInTheDocument();
    await u.click(screen.getByRole("button", { name: "Remove Alpha" })); await waitFor(() => expect(screen.queryByTestId("item-a")).toBeNull()); c.mockRestore();
  });
});

describe("Collections page", () => {
  it("creates, adds, reorders, renames and deletes", async () => {
    await seed(s => { s = addToWatchlist(s, { id: "a", title: "Alpha", kind: "movie" }, 1); return addToWatchlist(s, { id: "b", title: "Beta", kind: "movie" }, 2); });
    app(<Collections />); const u = userEvent.setup(); await screen.findByText("No collections yet");
    await u.type(screen.getByPlaceholderText("Collection name"), "Weekend"); await u.click(screen.getByRole("button", { name: /^create/i }));
    await u.click(await screen.findByRole("button", { name: /^Weekend/ }));
    const add = screen.getByLabelText("Add a title from your watchlist"); await u.selectOptions(add, "Alpha"); await u.selectOptions(screen.getByLabelText("Add a title from your watchlist"), "Beta");
    const order = () => screen.getAllByRole("listitem").filter(li => /Alpha|Beta/.test(li.textContent ?? "") && li.closest("ol")).map(li => /Alpha/.test(li.textContent!) ? "A" : "B");
    expect(order()).toEqual(["A", "B"]); await u.click(screen.getByRole("button", { name: "Move up: Beta" })); expect(order()).toEqual(["B", "A"]);
    expect(screen.getByRole("button", { name: "Move up: Beta" })).toBeDisabled();
    await u.click(screen.getByRole("button", { name: "Rename: Weekend" })); const inp = screen.getByLabelText("Rename"); await u.clear(inp); await u.type(inp, "Night"); await u.click(screen.getByRole("button", { name: "Save" }));
    expect(await screen.findByRole("button", { name: /^Night/ })).toBeInTheDocument();
    await sleepSave(); expect((await stored()).collections[0]).toMatchObject({ name: "Night", itemIds: ["b", "a"] });
    vi.spyOn(window, "confirm").mockReturnValue(true); await u.click(screen.getByRole("button", { name: "Delete: Night" })); await screen.findByText("No collections yet");
    await sleepSave(); const after = await stored(); expect(after.collections).toEqual([]); expect(Object.keys(after.items).sort()).toEqual(["a", "b"]); // titles survive collection deletion
  });
  it("rejects duplicate names with a visible error", async () => {
    await seed(s => createCollection(s, "Fav", 1)); app(<Collections />); const u = userEvent.setup(); await screen.findByRole("button", { name: /^Fav/ });
    await u.type(screen.getByPlaceholderText("Collection name"), "fav"); await u.click(screen.getByRole("button", { name: /^create/i })); expect(await screen.findByRole("alert")).toHaveTextContent(/already exists/);
  });
});

describe("Recently viewed", () => {
  it("lists, removes and clears with confirmation", async () => {
    await seed(s => markRecent(markRecent(s, { id: "1", title: "First", detailsPath: "/movie/1" }, 1), { id: "2", title: "Second" }, 2));
    app(<RecentlyViewed />); const u = userEvent.setup(); expect(await screen.findByText("Second")).toBeInTheDocument();
    await u.click(screen.getByRole("button", { name: "Remove from history: Second" })); expect(screen.queryByText("Second")).toBeNull();
    vi.spyOn(window, "confirm").mockReturnValue(true); await u.click(screen.getByRole("button", { name: "Clear history" })); expect(screen.getByText(/will appear here/)).toBeInTheDocument();
  });
});

describe("Smart tools", () => {
  const lib = (s: LibraryState) => { s = addToWatchlist(s, { id: "w", title: "Seen It", kind: "movie" }, 1); s = addToWatchlist(s, { id: "u", title: "Unseen One", kind: "movie", genres: ["Comedy"] }, 2); s = setPreferences(s, { genres: ["Comedy"] });
    return { ...s, items: { ...s.items, w: { ...s.items.w, status: "watched" as const, watched: true } } }; };
  it("pick for me never returns watched titles by default", async () => {
    await seed(lib); app(<SmartTools />); const u = userEvent.setup(); await screen.findByRole("heading", { name: "Pick for me" });
    await u.click(screen.getByRole("button", { name: /^Pick for me \(1\)/ })); const live = await screen.findByText(/Tonight’s pick/); expect(live).toHaveTextContent("Unseen One");
    await u.click(screen.getByLabelText("Include watched titles")); expect(screen.getByRole("button", { name: /\(2\)/ })).toBeInTheDocument();
  });
  it("shows recommendations with reasons", async () => {
    await seed(lib); app(<SmartTools />); const sec = (await screen.findByRole("heading", { name: "Suggestions from your library" })).closest("section")!;
    expect(within(sec).getByText("Unseen One")).toBeInTheDocument(); await userEvent.click(within(sec).getByText("Why this title")); expect(within(sec).getByText(/preferred genre: Comedy/)).toBeInTheDocument(); expect(within(sec).queryByText("Seen It")).toBeNull();
  });
  it("group picker: votes, reveal and tie notice", async () => {
    app(<SmartTools />); const u = userEvent.setup(); const sec = (await screen.findByRole("heading", { name: "Group watch picker" })).closest("section")!;
    const [candIn, voterIn] = within(sec).getAllByRole("textbox");
    for (const c of ["Film A", "Film B"]) { await u.type(candIn, c + "{enter}"); } for (const v of ["Asha", "Ravi"]) await u.type(voterIn, v + "{enter}");
    await u.selectOptions(within(sec).getByLabelText(/Asha: choose/), "Film A"); expect(within(sec).getByRole("button", { name: "Reveal result" })).toBeDisabled();
    await u.selectOptions(within(sec).getByLabelText(/Ravi: choose/), "Film B"); await u.click(within(sec).getByRole("button", { name: "Reveal result" }));
    expect(await within(sec).findByText(/It was a tie between 2 titles/)).toBeInTheDocument();
  });
  it("budget calculator computes from entered values", async () => {
    app(<SmartTools />); const u = userEvent.setup(); const inputs = await screen.findAllByPlaceholderText("0"); await u.type(inputs[0], "199"); await u.type(inputs[1], "149");
    expect(screen.getByText("₹348")).toBeInTheDocument();
  });
});

describe("Tamil / English switching", () => {
  it("switches navigation and library labels to Tamil and persists the choice", async () => {
    app(<><Header /><Settings /></>); const u = userEvent.setup(); await screen.findByLabelText("Interface language");
    expect(screen.getAllByText("Watchlist").length).toBeGreaterThan(0);
    await u.selectOptions(screen.getByLabelText("Interface language"), "ta");
    expect((await screen.findAllByText("பார்வைப்பட்டியல்")).length).toBeGreaterThan(0); expect(document.documentElement.lang).toBe("ta");
    await sleepSave(); expect((await stored()).preferences.uiLanguage).toBe("ta");
  });
});

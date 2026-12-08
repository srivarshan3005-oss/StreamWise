import { describe, it, expect } from "vitest";
import { render, screen, waitFor, act } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { IndexedDbStore, addToWatchlist, emptyLibrary, serializeBackup, markRecent } from "@streamwise/shared";
import { LibraryProvider, useLibrary } from "./state/library";
import Settings from "./pages/Settings";

const wrap = (ui: React.ReactNode) => render(<MemoryRouter><LibraryProvider>{ui}</LibraryProvider></MemoryRouter>);
function Probe() { const { lib, update, storage } = useLibrary(); return <div><span data-testid="n">{Object.keys(lib.items).length}</span><span data-testid="st">{storage}</span>
  <button onClick={() => update(s => addToWatchlist(s, { id: "x", title: "Hello", kind: "movie" }))}>add</button></div>; }
const stored = async () => (await new IndexedDbStore(indexedDB as any).load())?.state;

describe("LibraryProvider", () => {
  it("shows a loading state, then starts empty on IndexedDB", async () => {
    wrap(<Probe />); expect(screen.getByRole("status")).toHaveTextContent(/loading/i);
    expect(await screen.findByTestId("n")).toHaveTextContent("0"); expect(screen.getByTestId("st")).toHaveTextContent("indexeddb");
  });
  it("persists changes to IndexedDB", async () => {
    wrap(<Probe />); await userEvent.click(await screen.findByText("add"));
    await waitFor(async () => expect((await stored())?.items.x?.title).toBe("Hello"), { timeout: 2000 });
  });
  it("migrates the legacy sw-library-v2 key, keeps an archive copy, and never loses titles", async () => {
    const v1 = { version: 1, items: { a: { id: "a", title: "Old Movie", kind: "movie", watched: true } }, collections: [], recent: ["a"], preferences: {} };
    localStorage.setItem("sw-library-v2", JSON.stringify(v1));
    wrap(<Probe />); expect(await screen.findByTestId("n")).toHaveTextContent("1");
    expect((await stored())?.items.a.status).toBe("watched");
    expect(localStorage.getItem("sw-library-v2")).toBeNull(); expect(localStorage.getItem("sw-legacy-archive-v1")).toContain("Old Movie");
  });
  it("falls back to localStorage when IndexedDB is unavailable", async () => {
    const real = indexedDB; (globalThis as any).indexedDB = undefined;
    try { wrap(<Probe />); expect(await screen.findByTestId("st")).toHaveTextContent("localstorage"); } finally { (globalThis as any).indexedDB = real; }
  });
});

describe("Settings backup & restore", () => {
  const file = (text: string, name = "b.json") => { const f = new File([text], name, { type: "application/json" }); (f as any).text = async () => text; return f; };
  it("previews an import and merges without removing existing titles", async () => {
    wrap(<><Probe /><Settings /></>); await userEvent.click(await screen.findByText("add"));
    let inc = addToWatchlist(emptyLibrary(), { id: "n1", title: "Incoming", kind: "tv" }, 1); inc = markRecent(inc, { id: "n1", title: "Incoming" });
    const input = document.querySelector('input[type="file"]') as HTMLInputElement;
    await userEvent.upload(input, file(serializeBackup(inc)));
    expect(await screen.findByRole("group", { name: /import preview/i })).toHaveTextContent(/1 new title/);
    await userEvent.click(screen.getByText(/Merge \(keep my versions\)/));
    await waitFor(() => expect(screen.getByTestId("n")).toHaveTextContent("2"));
    expect(screen.getByText(/Nothing was removed/)).toBeInTheDocument();
  });
  it("shows a readable error for a bad file and leaves the library alone", async () => {
    wrap(<><Probe /><Settings /></>); await screen.findByTestId("n");
    await userEvent.upload(document.querySelector('input[type="file"]') as HTMLInputElement, file("{nope"));
    expect(await screen.findByRole("alert")).toHaveTextContent(/not valid JSON/); expect(screen.getByTestId("n")).toHaveTextContent("0");
  });
  it("replace asks for confirmation and can be cancelled", async () => {
    wrap(<><Probe /><Settings /></>); await userEvent.click(await screen.findByText("add"));
    await userEvent.upload(document.querySelector('input[type="file"]') as HTMLInputElement, file(serializeBackup(emptyLibrary())));
    const confirm = (window.confirm = (() => false) as any); await userEvent.click(await screen.findByText(/Replace everything/));
    expect(screen.getByTestId("n")).toHaveTextContent("1"); void confirm;
    window.confirm = (() => true) as any; await userEvent.click(screen.getByText(/Replace everything/));
    await waitFor(() => expect(screen.getByTestId("n")).toHaveTextContent("0"));
  });
  it("clear local data wipes IndexedDB", async () => {
    window.confirm = (() => true) as any; wrap(<><Probe /><Settings /></>); await userEvent.click(await screen.findByText("add"));
    await waitFor(async () => expect(await stored()).toBeTruthy(), { timeout: 2000 });
    await userEvent.click(screen.getByRole("button", { name: "Clear local data" })); await waitFor(() => expect(screen.getByTestId("n")).toHaveTextContent("0"));
    await act(async () => { await new Promise(r => setTimeout(r, 400)); });
    expect(Object.keys((await stored())?.items ?? {})).toEqual([]);
  });
});

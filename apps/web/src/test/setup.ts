import "fake-indexeddb/auto";
import "@testing-library/jest-dom/vitest";
import { afterEach, beforeEach } from "vitest";
import { cleanup } from "@testing-library/react";
import { IDBFactory } from "fake-indexeddb";
beforeEach(() => {
  (globalThis as any).indexedDB = new IDBFactory(); localStorage.clear();
  if (!window.matchMedia) window.matchMedia = ((q: string) => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {}, onchange: null, dispatchEvent: () => false })) as any;
  if (!URL.createObjectURL) URL.createObjectURL = () => "blob:test"; if (!URL.revokeObjectURL) URL.revokeObjectURL = () => {};
});
afterEach(() => cleanup());

import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { STORAGE_KEY, fromBackup, loadLibrary, saveLibrary, toBackup } from "@/lib/storage";
import { EMPTY_LIBRARY } from "@/lib/types";

// A tiny stand-in for the browser's localStorage.
function fakeWindow() {
  const data = new Map<string, string>();
  return {
    localStorage: {
      getItem: (k: string) => data.get(k) ?? null,
      setItem: (k: string, v: string) => void data.set(k, v),
      removeItem: (k: string) => void data.delete(k),
    },
  };
}

const sample = {
  ...EMPTY_LIBRARY,
  books: [
    {
      id: "b1",
      title: "Stoner",
      author: "John Williams",
      status: "finished" as const,
      dateFinished: "2026-08-14",
      createdAt: "2026-08-01T00:00:00.000Z",
      updatedAt: "2026-08-14T00:00:00.000Z",
    },
  ],
};

describe("storage", () => {
  beforeEach(() => {
    (globalThis as { window?: unknown }).window = fakeWindow();
  });
  afterEach(() => {
    delete (globalThis as { window?: unknown }).window;
  });

  it("round-trips the library", () => {
    expect(saveLibrary(sample)).toBe(true);
    expect(loadLibrary().books[0].title).toBe("Stoner");
  });

  it("survives corrupt data", () => {
    window.localStorage.setItem(STORAGE_KEY, "{not json");
    expect(loadLibrary()).toEqual(EMPTY_LIBRARY);
  });

  it("reads libraries saved before profiles existed", () => {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ books: [], quotes: [], learnings: [] }));
    expect(loadLibrary().profile).toEqual({});
  });
});

describe("backups", () => {
  it("restores what it exported", () => {
    const restored = fromBackup(toBackup(sample));
    expect(restored.books).toHaveLength(1);
    expect(restored.books[0].dateFinished).toBe("2026-08-14");
  });

  it("explains a file that isn't a backup", () => {
    expect(() => fromBackup("hello")).toThrow("readable backup");
    expect(() => fromBackup(JSON.stringify({ hello: 1 }))).toThrow("doesn't look like");
  });
});

import { describe, expect, it } from "vitest";
import * as ops from "@/lib/library";
import { EMPTY_LIBRARY } from "@/lib/types";

const NOW = new Date("2026-12-18T10:00:00");

function shelfWithOneBook() {
  return ops.addBook(EMPTY_LIBRARY, { title: "  Siddhartha ", author: "Hermann Hesse", status: "reading" }, "b1", NOW);
}

describe("books", () => {
  it("adds a book with trimmed text, newest first", () => {
    const { state, book } = shelfWithOneBook();
    expect(book.title).toBe("Siddhartha");
    expect(book.createdAt).toBe(NOW.toISOString());
    const next = ops.addBook(state, { title: "Stoner", author: "John Williams" }, "b2", NOW).state;
    expect(next.books.map((b) => b.id)).toEqual(["b2", "b1"]);
    expect(next.books[0].status).toBe("want");
  });

  it("never lets the current page run past the last page", () => {
    const { book } = ops.addBook(EMPTY_LIBRARY, { title: "A", author: "B", currentPage: 500, totalPages: 300 }, "b1", NOW);
    expect(book.currentPage).toBe(300);
  });

  it("drops cover links that aren't http(s)", () => {
    const { book } = ops.addBook(EMPTY_LIBRARY, { title: "A", author: "B", coverUrl: "javascript:alert(1)" }, "b1", NOW);
    expect(book.coverUrl).toBeUndefined();
  });

  it("stamps a finish date when a book is finished, and clears it when moved back", () => {
    const { state } = shelfWithOneBook();
    const finished = ops.updateBook(state, "b1", { status: "finished" }, NOW);
    expect(finished.books[0].dateFinished).toBe("2026-12-18");
    const again = ops.updateBook(finished, "b1", { status: "reading" }, NOW);
    expect(again.books[0].dateFinished).toBeUndefined();
  });

  it("clears an optional field when it's emptied", () => {
    const { state } = shelfWithOneBook();
    const withNote = ops.updateBook(state, "b1", { personalNote: "On the train" }, NOW);
    expect(withNote.books[0].personalNote).toBe("On the train");
    const cleared = ops.updateBook(withNote, "b1", { personalNote: "   " }, NOW);
    expect(cleared.books[0].personalNote).toBeUndefined();
  });

  it("removing a book removes its sentences and learnings", () => {
    let { state } = shelfWithOneBook();
    state = ops.addBook(state, { title: "Other", author: "X" }, "b2", NOW).state;
    state = ops.addQuote(state, { bookId: "b1", text: "The river is everywhere." }, "q1", NOW).state;
    state = ops.addQuote(state, { bookId: "b2", text: "Keep me." }, "q2", NOW).state;
    state = ops.addLearning(state, { bookId: "b1", text: "Listen." }, "l1", NOW).state;
    const after = ops.deleteBook(state, "b1");
    expect(after.books.map((b) => b.id)).toEqual(["b2"]);
    expect(after.quotes.map((q) => q.id)).toEqual(["q2"]);
    expect(after.learnings).toEqual([]);
  });
});

describe("sentences and learnings", () => {
  it("refuses an empty sentence", () => {
    const { state } = shelfWithOneBook();
    expect(() => ops.addQuote(state, { bookId: "b1", text: "   " }, "q1", NOW)).toThrow();
  });

  it("edits, favorites and deletes a sentence", () => {
    let { state } = shelfWithOneBook();
    state = ops.addQuote(state, { bookId: "b1", text: "One", page: 12 }, "q1", NOW).state;
    state = ops.updateQuote(state, "q1", { text: "One, revised", isFavorite: true, page: undefined });
    expect(state.quotes[0]).toMatchObject({ text: "One, revised", isFavorite: true, page: undefined });
    state = ops.deleteQuote(state, "q1");
    expect(state.quotes).toEqual([]);
  });

  it("keeps the old text when an edit would empty a learning", () => {
    let { state } = shelfWithOneBook();
    state = ops.addLearning(state, { bookId: "b1", text: "Wait." }, "l1", NOW).state;
    state = ops.updateLearning(state, "l1", { text: "" });
    expect(state.learnings[0].text).toBe("Wait.");
  });
});

describe("sanitizeLibrary", () => {
  it("returns an empty library for junk", () => {
    expect(ops.sanitizeLibrary(null)).toEqual(EMPTY_LIBRARY);
    expect(ops.sanitizeLibrary("nope")).toEqual(EMPTY_LIBRARY);
  });

  it("keeps good entries and drops orphans and broken ones", () => {
    const lib = ops.sanitizeLibrary(
      {
        books: [{ id: "b1", title: "Stoner", author: "John Williams", status: "nonsense" }, { title: "no id" }],
        quotes: [
          { id: "q1", bookId: "b1", text: "Keep" },
          { id: "q2", bookId: "missing", text: "Orphan" },
          { id: "q3", bookId: "b1", text: "" },
        ],
        learnings: [{ id: "l1", bookId: "b1", text: "Patience" }],
        profile: { name: " Amitesh " },
      },
      NOW
    );
    expect(lib.books).toHaveLength(1);
    expect(lib.books[0].status).toBe("want");
    expect(lib.quotes.map((q) => q.id)).toEqual(["q1"]);
    expect(lib.learnings).toHaveLength(1);
    expect(lib.profile.name).toBe("Amitesh");
  });
});

describe("helpers", () => {
  it("greets by the hour", () => {
    expect(ops.greetingFor(new Date("2026-12-18T03:00:00"))).toBe("Good night.");
    expect(ops.greetingFor(new Date("2026-12-18T09:00:00"))).toBe("Good morning.");
    expect(ops.greetingFor(new Date("2026-12-18T15:00:00"))).toBe("Good afternoon.");
    expect(ops.greetingFor(new Date("2026-12-18T21:00:00"))).toBe("Good evening.");
  });

  it("formats a day without shifting it", () => {
    expect(ops.formatDay("2026-08-14")).toBe("14 August 2026");
    expect(ops.formatDay(undefined)).toBeUndefined();
  });

  it("works out progress", () => {
    expect(ops.progressOf({ currentPage: 50, totalPages: 200 })).toBe(25);
    expect(ops.progressOf({ currentPage: 50 })).toBeUndefined();
  });
});

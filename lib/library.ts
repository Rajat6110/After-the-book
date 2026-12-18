// AFTERTHEBOOK — every change to the library, as small pure functions.
// Each takes the current state and returns a new one. The React provider
// calls these; the tests call them directly.

import type {
  Book,
  BookStatus,
  Learning,
  LibraryState,
  Profile,
  Quote,
} from "./types";
import { BOOK_STATUSES, EMPTY_LIBRARY } from "./types";

export type BookInput = Pick<Book, "title" | "author"> & Partial<Omit<Book, "id" | "createdAt" | "updatedAt">>;
export type BookPatch = Partial<Omit<Book, "id" | "createdAt" | "updatedAt">>;
export type QuoteInput = Pick<Quote, "bookId" | "text"> & Partial<Omit<Quote, "id" | "createdAt">>;
export type QuotePatch = Partial<Omit<Quote, "id" | "createdAt">>;
export type LearningInput = Pick<Learning, "bookId" | "text">;

/* ——— small cleaners ——— */

/** Trim a string; empty becomes undefined so we never store "". */
export function cleanText(value: unknown): string | undefined {
  if (typeof value !== "string") return undefined;
  const t = value.trim();
  return t.length > 0 ? t : undefined;
}

/** A whole, positive page number — or undefined. */
export function cleanPage(value: unknown): number | undefined {
  const n = typeof value === "string" ? Number(value) : value;
  if (typeof n !== "number" || !Number.isFinite(n)) return undefined;
  const whole = Math.floor(n);
  return whole >= 0 ? whole : undefined;
}

function cleanRating(value: unknown): Book["rating"] {
  return value === 1 || value === 2 || value === 3 || value === 4 || value === 5
    ? value
    : undefined;
}

function cleanStatus(value: unknown): BookStatus {
  return BOOK_STATUSES.includes(value as BookStatus) ? (value as BookStatus) : "want";
}

/** Only http(s) links are shown as covers. */
export function cleanUrl(value: unknown): string | undefined {
  const t = cleanText(value);
  if (!t) return undefined;
  try {
    const url = new URL(t);
    return url.protocol === "http:" || url.protocol === "https:" ? url.toString() : undefined;
  } catch {
    return undefined;
  }
}

function todayIso(now: Date): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/**
 * Bring a book's fields into a sane shape: trimmed text, whole pages,
 * current page never past the last, a finish date when it's finished.
 */
function normalizeBook(book: Book, now: Date): Book {
  const totalPages = cleanPage(book.totalPages) || undefined;
  let currentPage = cleanPage(book.currentPage);
  if (currentPage != null && totalPages != null) currentPage = Math.min(currentPage, totalPages);

  const status = cleanStatus(book.status);
  let dateFinished = cleanText(book.dateFinished);
  if (status === "finished" && !dateFinished) dateFinished = todayIso(now);

  return {
    ...book,
    title: cleanText(book.title) ?? "Untitled",
    author: cleanText(book.author) ?? "Unknown author",
    coverUrl: cleanUrl(book.coverUrl),
    coverChecked: book.coverChecked ? true : undefined,
    status,
    rating: cleanRating(book.rating),
    currentPage,
    totalPages,
    dateFinished,
    personalNote: cleanText(book.personalNote),
    understanding: cleanText(book.understanding),
    afterthought: cleanText(book.afterthought),
    isFavorite: book.isFavorite ? true : undefined,
  };
}

/* ——— books ——— */

export function addBook(
  state: LibraryState,
  input: BookInput,
  id: string,
  now: Date = new Date()
): { state: LibraryState; book: Book } {
  const stamp = now.toISOString();
  const book = normalizeBook(
    { status: "want", ...input, id, createdAt: stamp, updatedAt: stamp },
    now
  );
  return { state: { ...state, books: [book, ...state.books] }, book };
}

export function updateBook(
  state: LibraryState,
  id: string,
  patch: BookPatch,
  now: Date = new Date()
): LibraryState {
  return {
    ...state,
    books: state.books.map((b) => {
      if (b.id !== id) return b;
      const next: Book = { ...b, ...patch, id: b.id, createdAt: b.createdAt, updatedAt: now.toISOString() };
      // Moving a book out of "finished" clears the finish date.
      if (patch.status && patch.status !== "finished") next.dateFinished = undefined;
      return normalizeBook(next, now);
    }),
  };
}

/** Removing a book also removes the sentences and learnings that came from it. */
export function deleteBook(state: LibraryState, id: string): LibraryState {
  return {
    ...state,
    books: state.books.filter((b) => b.id !== id),
    quotes: state.quotes.filter((q) => q.bookId !== id),
    learnings: state.learnings.filter((l) => l.bookId !== id),
  };
}

/* ——— sentences kept ——— */

export function addQuote(
  state: LibraryState,
  input: QuoteInput,
  id: string,
  now: Date = new Date()
): { state: LibraryState; quote: Quote } {
  const text = cleanText(input.text);
  if (!text) throw new Error("A kept sentence needs some text.");
  const quote: Quote = {
    id,
    bookId: input.bookId,
    text,
    page: cleanPage(input.page),
    meaning: cleanText(input.meaning),
    isFavorite: input.isFavorite ? true : undefined,
    createdAt: now.toISOString(),
  };
  return { state: { ...state, quotes: [quote, ...state.quotes] }, quote };
}

export function updateQuote(state: LibraryState, id: string, patch: QuotePatch): LibraryState {
  return {
    ...state,
    quotes: state.quotes.map((q) => {
      if (q.id !== id) return q;
      const merged = { ...q, ...patch };
      return {
        ...merged,
        id: q.id,
        createdAt: q.createdAt,
        text: cleanText(merged.text) ?? q.text,
        page: cleanPage(merged.page),
        meaning: cleanText(merged.meaning),
        isFavorite: merged.isFavorite ? true : undefined,
      };
    }),
  };
}

export function deleteQuote(state: LibraryState, id: string): LibraryState {
  return { ...state, quotes: state.quotes.filter((q) => q.id !== id) };
}

/* ——— things learned ——— */

export function addLearning(
  state: LibraryState,
  input: LearningInput,
  id: string,
  now: Date = new Date()
): { state: LibraryState; learning: Learning } {
  const text = cleanText(input.text);
  if (!text) throw new Error("A learning needs some text.");
  const learning: Learning = { id, bookId: input.bookId, text, createdAt: now.toISOString() };
  return { state: { ...state, learnings: [learning, ...state.learnings] }, learning };
}

export function updateLearning(
  state: LibraryState,
  id: string,
  patch: Partial<Pick<Learning, "text" | "bookId">>
): LibraryState {
  return {
    ...state,
    learnings: state.learnings.map((l) =>
      l.id === id
        ? { ...l, bookId: patch.bookId ?? l.bookId, text: cleanText(patch.text) ?? l.text }
        : l
    ),
  };
}

export function deleteLearning(state: LibraryState, id: string): LibraryState {
  return { ...state, learnings: state.learnings.filter((l) => l.id !== id) };
}

/* ——— the reader ——— */

export function updateProfile(state: LibraryState, patch: Profile): LibraryState {
  return { ...state, profile: { ...state.profile, name: cleanText(patch.name) } };
}

/* ——— reading saved or imported data ——— */

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

/**
 * Turn anything (saved JSON, an imported backup) into a valid library.
 * Bad entries are dropped quietly; sentences pointing at missing books are
 * dropped too, so nothing ever shows as "Unknown book".
 */
export function sanitizeLibrary(raw: unknown, now: Date = new Date()): LibraryState {
  if (!isRecord(raw)) return EMPTY_LIBRARY;
  const stamp = now.toISOString();

  const books: Book[] = Array.isArray(raw.books)
    ? raw.books
        .filter((b): b is Record<string, unknown> => isRecord(b) && typeof b.id === "string")
        .map((b) =>
          normalizeBook(
            {
              ...(b as unknown as Book),
              createdAt: typeof b.createdAt === "string" ? b.createdAt : stamp,
              updatedAt: typeof b.updatedAt === "string" ? b.updatedAt : stamp,
            },
            now
          )
        )
    : [];

  const bookIds = new Set(books.map((b) => b.id));

  const quotes: Quote[] = Array.isArray(raw.quotes)
    ? raw.quotes
        .filter(
          (q): q is Record<string, unknown> =>
            isRecord(q) &&
            typeof q.id === "string" &&
            typeof q.bookId === "string" &&
            bookIds.has(q.bookId) &&
            cleanText(q.text) != null
        )
        .map((q) => ({
          id: q.id as string,
          bookId: q.bookId as string,
          text: cleanText(q.text) as string,
          page: cleanPage(q.page),
          meaning: cleanText(q.meaning),
          isFavorite: q.isFavorite ? true : undefined,
          createdAt: typeof q.createdAt === "string" ? q.createdAt : stamp,
        }))
    : [];

  const learnings: Learning[] = Array.isArray(raw.learnings)
    ? raw.learnings
        .filter(
          (l): l is Record<string, unknown> =>
            isRecord(l) &&
            typeof l.id === "string" &&
            typeof l.bookId === "string" &&
            bookIds.has(l.bookId) &&
            cleanText(l.text) != null
        )
        .map((l) => ({
          id: l.id as string,
          bookId: l.bookId as string,
          text: cleanText(l.text) as string,
          createdAt: typeof l.createdAt === "string" ? l.createdAt : stamp,
        }))
    : [];

  const profile: Profile = isRecord(raw.profile) ? { name: cleanText(raw.profile.name) } : {};

  return { books, quotes, learnings, profile };
}

/* ——— reading helpers shared by pages ——— */

/** Percent read, when both page numbers are known. */
export function progressOf(book: Pick<Book, "currentPage" | "totalPages">): number | undefined {
  if (book.currentPage != null && book.totalPages) {
    return Math.min(100, Math.round((book.currentPage / book.totalPages) * 100));
  }
  return undefined;
}

/** Shorten text at a word boundary. */
export function trimmed(text: string, max: number): string {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length <= max) return clean;
  return clean.slice(0, max).replace(/\s+\S*$/, "").trim() + "…";
}

export function greetingFor(date: Date): string {
  const h = date.getHours();
  if (h < 5) return "Good night.";
  if (h < 12) return "Good morning.";
  if (h < 18) return "Good afternoon.";
  return "Good evening.";
}

/** "14 August 2026" — readable, and never shifted by time zones. */
export function formatDay(iso: string | undefined): string | undefined {
  if (!iso) return undefined;
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso);
  if (!match) return undefined;
  const months = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December",
  ];
  return `${Number(match[3])} ${months[Number(match[2]) - 1]} ${match[1]}`;
}

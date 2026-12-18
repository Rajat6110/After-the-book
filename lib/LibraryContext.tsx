"use client";

// AFTERTHEBOOK — the only state in the app.
// A small React Context that holds books / quotes / learnings
// and persists them to localStorage. No external store needed.

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { EMPTY_LIBRARY, type Book, type Learning, type LibraryState, type Profile, type Quote } from "./types";
import { STORAGE_KEY, loadLibrary, newId, saveLibrary } from "./storage";
import * as ops from "./library";

interface LibraryContextValue extends LibraryState {
  /** True once localStorage has been read (avoids flash of empty). */
  isLoaded: boolean;
  addBook: (input: ops.BookInput) => Book;
  updateBook: (id: string, patch: ops.BookPatch) => void;
  deleteBook: (id: string) => void;
  addQuote: (input: ops.QuoteInput) => Quote;
  updateQuote: (id: string, patch: ops.QuotePatch) => void;
  deleteQuote: (id: string) => void;
  addLearning: (input: ops.LearningInput) => Learning;
  updateLearning: (id: string, patch: Partial<Pick<Learning, "text" | "bookId">>) => void;
  deleteLearning: (id: string) => void;
  updateProfile: (patch: Profile) => void;
  /** Swap the whole library (used by import and "start fresh"). */
  replaceLibrary: (next: LibraryState) => void;
}

const LibraryContext = createContext<LibraryContextValue | null>(null);

export function LibraryProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<LibraryState>(EMPTY_LIBRARY);
  const [isLoaded, setIsLoaded] = useState(false);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  // The newest state, readable from event handlers without re-subscribing.
  const latest = useRef<LibraryState>(EMPTY_LIBRARY);
  const dirty = useRef(false);

  // Load once from localStorage.
  useEffect(() => {
    const loaded = loadLibrary();
    latest.current = loaded;
    // Reading localStorage can only happen in the browser, after the first
    // render, so this one-time sync from an external store belongs here.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setState(loaded);
    setIsLoaded(true);
  }, []);

  // Persist on change (debounced 500ms so typing never hammers storage).
  useEffect(() => {
    if (!isLoaded) return;
    latest.current = state;
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => {
      saveLibrary(state);
      dirty.current = false;
    }, 500);
    return () => {
      if (saveTimer.current) clearTimeout(saveTimer.current);
    };
  }, [state, isLoaded]);

  // Never lose the last edit: save straight away when the tab is hidden or closed.
  useEffect(() => {
    if (!isLoaded) return;
    const flush = () => {
      if (!dirty.current) return;
      saveLibrary(latest.current);
      dirty.current = false;
    };
    const onVisibility = () => {
      if (document.visibilityState === "hidden") flush();
    };
    window.addEventListener("pagehide", flush);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      window.removeEventListener("pagehide", flush);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [isLoaded]);

  // Keep two open tabs in step: another tab's save replaces what we show.
  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key !== STORAGE_KEY) return;
      const fresh = loadLibrary();
      latest.current = fresh;
      dirty.current = false;
      setState(fresh);
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  /** Apply a change and mark it unsaved. */
  const apply = useCallback((change: (prev: LibraryState) => LibraryState) => {
    dirty.current = true;
    setState((prev) => {
      const next = change(prev);
      latest.current = next;
      return next;
    });
  }, []);

  const addBook = useCallback(
    (input: ops.BookInput) => {
      // Build once outside the updater so the returned book is the stored one.
      const id = newId("book");
      const { book } = ops.addBook(EMPTY_LIBRARY, input, id);
      apply((prev) => ({ ...prev, books: [book, ...prev.books] }));
      return book;
    },
    [apply]
  );

  const updateBook = useCallback(
    (id: string, patch: ops.BookPatch) => apply((prev) => ops.updateBook(prev, id, patch)),
    [apply]
  );

  const deleteBook = useCallback(
    (id: string) => apply((prev) => ops.deleteBook(prev, id)),
    [apply]
  );

  const addQuote = useCallback(
    (input: ops.QuoteInput) => {
      const { quote } = ops.addQuote(EMPTY_LIBRARY, input, newId("quote"));
      apply((prev) => ({ ...prev, quotes: [quote, ...prev.quotes] }));
      return quote;
    },
    [apply]
  );

  const updateQuote = useCallback(
    (id: string, patch: ops.QuotePatch) => apply((prev) => ops.updateQuote(prev, id, patch)),
    [apply]
  );

  const deleteQuote = useCallback(
    (id: string) => apply((prev) => ops.deleteQuote(prev, id)),
    [apply]
  );

  const addLearning = useCallback(
    (input: ops.LearningInput) => {
      const { learning } = ops.addLearning(EMPTY_LIBRARY, input, newId("learning"));
      apply((prev) => ({ ...prev, learnings: [learning, ...prev.learnings] }));
      return learning;
    },
    [apply]
  );

  const updateLearning = useCallback(
    (id: string, patch: Partial<Pick<Learning, "text" | "bookId">>) =>
      apply((prev) => ops.updateLearning(prev, id, patch)),
    [apply]
  );

  const deleteLearning = useCallback(
    (id: string) => apply((prev) => ops.deleteLearning(prev, id)),
    [apply]
  );

  const updateProfile = useCallback(
    (patch: Profile) => apply((prev) => ops.updateProfile(prev, patch)),
    [apply]
  );

  const replaceLibrary = useCallback(
    (next: LibraryState) => apply(() => next),
    [apply]
  );

  const value = useMemo<LibraryContextValue>(
    () => ({
      books: state.books,
      quotes: state.quotes,
      learnings: state.learnings,
      profile: state.profile,
      isLoaded,
      addBook,
      updateBook,
      deleteBook,
      addQuote,
      updateQuote,
      deleteQuote,
      addLearning,
      updateLearning,
      deleteLearning,
      updateProfile,
      replaceLibrary,
    }),
    [
      state,
      isLoaded,
      addBook,
      updateBook,
      deleteBook,
      addQuote,
      updateQuote,
      deleteQuote,
      addLearning,
      updateLearning,
      deleteLearning,
      updateProfile,
      replaceLibrary,
    ]
  );

  return <LibraryContext.Provider value={value}>{children}</LibraryContext.Provider>;
}

/** Read the library anywhere: const { books, quotes } = useLibrary(); */
export function useLibrary(): LibraryContextValue {
  const ctx = useContext(LibraryContext);
  if (!ctx) throw new Error("useLibrary must be used inside <LibraryProvider>");
  return ctx;
}

/** Find one book by id, plus its sentences and learnings. */
export function useBook(id: string | undefined) {
  const { books, quotes, learnings } = useLibrary();
  return useMemo(() => {
    const book = id ? books.find((b) => b.id === id) : undefined;
    return {
      book,
      quotes: book ? quotes.filter((q) => q.bookId === book.id) : [],
      learnings: book ? learnings.filter((l) => l.bookId === book.id) : [],
    };
  }, [id, books, quotes, learnings]);
}

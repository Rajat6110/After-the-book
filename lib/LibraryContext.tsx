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
import { EMPTY_LIBRARY, type Book, type Learning, type LibraryState, type Quote } from "./types";
import { loadLibrary, newId, saveLibrary } from "./storage";

interface LibraryContextValue extends LibraryState {
  /** True once localStorage has been read (avoids flash of empty). */
  isLoaded: boolean;
  addBook: (input: Pick<Book, "title" | "author"> & Partial<Book>) => Book;
  addQuote: (input: Pick<Quote, "bookId" | "text"> & Partial<Quote>) => Quote;
  addLearning: (input: Pick<Learning, "bookId" | "text"> & Partial<Learning>) => Learning;
}

const LibraryContext = createContext<LibraryContextValue | null>(null);

export function LibraryProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<LibraryState>(EMPTY_LIBRARY);
  const [isLoaded, setIsLoaded] = useState(false);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Load once from localStorage.
  useEffect(() => {
    setState(loadLibrary());
    setIsLoaded(true);
  }, []);

  // Persist on change (debounced 500ms so typing never hammers storage).
  useEffect(() => {
    if (!isLoaded) return;
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => saveLibrary(state), 500);
    return () => {
      if (saveTimer.current) clearTimeout(saveTimer.current);
    };
  }, [state, isLoaded]);

  const addBook = useCallback(
    (input: Pick<Book, "title" | "author"> & Partial<Book>) => {
      const now = new Date().toISOString();
      const book: Book = {
        id: newId("book"),
        status: "want",
        createdAt: now,
        updatedAt: now,
        ...input,
        title: input.title.trim(),
        author: input.author.trim(),
      };
      setState((prev) => ({ ...prev, books: [book, ...prev.books] }));
      return book;
    },
    []
  );

  const addQuote = useCallback(
    (input: Pick<Quote, "bookId" | "text"> & Partial<Quote>) => {
      const quote: Quote = {
        id: newId("quote"),
        createdAt: new Date().toISOString(),
        ...input,
        text: input.text.trim(),
      };
      setState((prev) => ({ ...prev, quotes: [quote, ...prev.quotes] }));
      return quote;
    },
    []
  );

  const addLearning = useCallback(
    (input: Pick<Learning, "bookId" | "text"> & Partial<Learning>) => {
      const learning: Learning = {
        id: newId("learning"),
        createdAt: new Date().toISOString(),
        ...input,
        text: input.text.trim(),
      };
      setState((prev) => ({ ...prev, learnings: [learning, ...prev.learnings] }));
      return learning;
    },
    []
  );

  const value = useMemo<LibraryContextValue>(
    () => ({
      books: state.books,
      quotes: state.quotes,
      learnings: state.learnings,
      isLoaded,
      addBook,
      addQuote,
      addLearning,
    }),
    [state, isLoaded, addBook, addQuote, addLearning]
  );

  return <LibraryContext.Provider value={value}>{children}</LibraryContext.Provider>;
}

/** Read the library anywhere: const { books, quotes } = useLibrary(); */
export function useLibrary(): LibraryContextValue {
  const ctx = useContext(LibraryContext);
  if (!ctx) throw new Error("useLibrary must be used inside <LibraryProvider>");
  return ctx;
}

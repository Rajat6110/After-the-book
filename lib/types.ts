// AFTERTHEBOOK — data shapes.
// Kept deliberately small and readable. No ORM, no store library.

export type BookStatus = "want" | "reading" | "finished" | "abandoned";

export interface Book {
  id: string;
  title: string;
  author: string;
  /** Optional cover image URL. When absent, we render a quiet typographic spine. */
  coverUrl?: string;
  status: BookStatus;
  rating?: 1 | 2 | 3 | 4 | 5;
  currentPage?: number;
  totalPages?: number;
  dateFinished?: string; // ISO date, e.g. "2026-08-14"
  /** Short note shown beside the cover on Home. */
  personalNote?: string;
  /** "In your own words, what was this book about?" */
  understanding?: string;
  /** "What stayed with you after the last page?" */
  afterthought?: string;
  isFavorite?: boolean;
  createdAt: string; // ISO
  updatedAt: string; // ISO
}

export interface Quote {
  id: string;
  bookId: string;
  text: string;
  page?: number;
  /** "What it meant to me" */
  meaning?: string;
  createdAt: string;
}

export interface Learning {
  id: string;
  bookId: string;
  text: string;
  createdAt: string;
}

export interface LibraryState {
  books: Book[];
  quotes: Quote[];
  learnings: Learning[];
}

export const EMPTY_LIBRARY: LibraryState = {
  books: [],
  quotes: [],
  learnings: [],
};

// AFTERTHEBOOK — data shapes.
// Kept deliberately small and readable. No ORM, no store library.

export type BookStatus = "want" | "reading" | "finished" | "abandoned";

/** Order used for filters and pickers. */
export const BOOK_STATUSES: BookStatus[] = ["reading", "want", "finished", "abandoned"];

/** Human words for each status — the app never shows the raw keys. */
export const STATUS_LABEL: Record<BookStatus, string> = {
  want: "Want to read",
  reading: "Reading",
  finished: "Finished",
  abandoned: "Set aside",
};

export interface Book {
  id: string;
  title: string;
  author: string;
  /** Optional cover image URL. When absent, we render a quiet typographic spine. */
  coverUrl?: string;
  /** Set once the app has looked for a cover online, so it doesn't look again. */
  coverChecked?: boolean;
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
  isFavorite?: boolean;
  createdAt: string;
}

export interface Learning {
  id: string;
  bookId: string;
  text: string;
  createdAt: string;
}

/** The reader. Only a name for now — used in the greeting on Home. */
export interface Profile {
  name?: string;
}

export interface LibraryState {
  books: Book[];
  quotes: Quote[];
  learnings: Learning[];
  profile: Profile;
}

export const EMPTY_LIBRARY: LibraryState = {
  books: [],
  quotes: [],
  learnings: [],
  profile: {},
};

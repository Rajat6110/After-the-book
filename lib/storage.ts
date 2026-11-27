// AFTERTHEBOOK — tiny localStorage persistence.
// One key, one JSON blob, guarded parsing. Nothing else.

import { EMPTY_LIBRARY, type LibraryState } from "./types";

export const STORAGE_KEY = "afterthebook:v1";

function isBrowser(): boolean {
  return typeof window !== "undefined" && typeof window.localStorage !== "undefined";
}

/** Read the saved library. Returns empty library when missing or corrupt. */
export function loadLibrary(): LibraryState {
  if (!isBrowser()) return EMPTY_LIBRARY;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return EMPTY_LIBRARY;
    const parsed = JSON.parse(raw) as Partial<LibraryState>;
    return {
      books: Array.isArray(parsed.books) ? parsed.books : [],
      quotes: Array.isArray(parsed.quotes) ? parsed.quotes : [],
      learnings: Array.isArray(parsed.learnings) ? parsed.learnings : [],
    };
  } catch {
    // Corrupt JSON should never break the reading room.
    return EMPTY_LIBRARY;
  }
}

/** Persist the whole library. Called on change (debounced by the provider). */
export function saveLibrary(state: LibraryState): void {
  if (!isBrowser()) return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Storage full / private mode — stay quiet, keep reading.
  }
}

/** Small id helper so beginners don't need a uuid package. */
export function newId(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random()
    .toString(36)
    .slice(2, 7)}`;
}

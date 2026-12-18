// AFTERTHEBOOK — tiny localStorage persistence.
// One key, one JSON blob, guarded parsing. Nothing else.

import { EMPTY_LIBRARY, type LibraryState } from "./types";
import { sanitizeLibrary } from "./library";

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
    return sanitizeLibrary(JSON.parse(raw));
  } catch {
    // Corrupt JSON should never break the reading room.
    return EMPTY_LIBRARY;
  }
}

/** Persist the whole library. Returns false when the browser refused. */
export function saveLibrary(state: LibraryState): boolean {
  if (!isBrowser()) return false;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    return true;
  } catch {
    // Storage full / private mode — stay quiet, keep reading.
    return false;
  }
}

/** A backup file's contents: the library plus when it was made. */
export function toBackup(state: LibraryState, now: Date = new Date()): string {
  return JSON.stringify({ app: "afterthebook", version: 1, exportedAt: now.toISOString(), ...state }, null, 2);
}

/** Read a backup file. Throws a friendly error when it isn't one. */
export function fromBackup(text: string): LibraryState {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new Error("That file isn't a readable backup.");
  }
  if (typeof parsed !== "object" || parsed === null || !Array.isArray((parsed as { books?: unknown }).books)) {
    throw new Error("That file doesn't look like an AfterTheBook backup.");
  }
  return sanitizeLibrary(parsed);
}

/** Small id helper so beginners don't need a uuid package. */
export function newId(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random()
    .toString(36)
    .slice(2, 7)}`;
}

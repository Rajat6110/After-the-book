"use client";

// Quietly finds real covers for books that don't have one yet.
// Runs in the background, one book at a time, a little apart, so it never
// floods the cover services or slows the page. Each book is looked up once:
// it gets a cover, or it's marked checked and keeps its typographic cover.

import { useEffect, useRef } from "react";
import { useLibrary } from "@/lib/LibraryContext";
import { findCovers } from "@/lib/covers";

const GAP_MS = 1200;

export default function CoverFinder() {
  const { books, isLoaded, updateBook } = useLibrary();
  const busy = useRef<AbortController | null>(null);
  const tried = useRef(new Set<string>());

  useEffect(() => {
    const triedIds = tried.current;
    if (!isLoaded || busy.current) return;
    if (typeof navigator !== "undefined" && navigator.onLine === false) return;

    const next = books.find((b) => !b.coverUrl && !b.coverChecked && !triedIds.has(b.id));
    if (!next) return;

    const controller = new AbortController();
    busy.current = controller;
    triedIds.add(next.id);

    const timer = setTimeout(async () => {
      const { covers, reached } = await findCovers(next.title, next.author, controller.signal);
      if (controller.signal.aborted) return;
      busy.current = null;
      if (covers.length > 0) {
        updateBook(next.id, { coverUrl: covers[0].url, coverChecked: true });
      } else if (reached) {
        updateBook(next.id, { coverChecked: true });
      }
      // Not reached: leave it for the next visit.
    }, GAP_MS);

    return () => {
      clearTimeout(timer);
      controller.abort();
      if (busy.current === controller) busy.current = null;
      triedIds.delete(next.id);
    };
  }, [books, isLoaded, updateBook]);

  return null;
}

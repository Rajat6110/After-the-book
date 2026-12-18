"use client";

import { useMemo, useState } from "react";
import { Plus, Search } from "lucide-react";
import { NeedsABook, QuoteForm, QuoteItem } from "@/components/Notes";
import { Button, EmptyNote, LoadingLines, PageHeader, inputClass } from "@/components/ui";
import { useLibrary } from "@/lib/LibraryContext";
import type { Book } from "@/lib/types";
import { Reveal } from "@/components/motion";

export default function QuotesPage() {
  const { books, quotes, isLoaded } = useLibrary();
  const [adding, setAdding] = useState(false);
  const [bookFilter, setBookFilter] = useState("all");
  const [query, setQuery] = useState("");

  const bookById = useMemo(() => new Map<string, Book>(books.map((b) => [b.id, b])), [books]);
  // Only offer books that actually have sentences.
  const booksWithQuotes = useMemo(
    () => books.filter((b) => quotes.some((q) => q.bookId === b.id)).sort((a, b) => a.title.localeCompare(b.title)),
    [books, quotes]
  );

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return quotes
      .filter((x) => bookFilter === "all" || x.bookId === bookFilter)
      .filter((x) => !q || x.text.toLowerCase().includes(q) || (x.meaning ?? "").toLowerCase().includes(q));
  }, [quotes, bookFilter, query]);

  return (
    <div >
      <PageHeader
        kicker="Sentences I Kept"
        title="An Anthology"
        line="Lines worth carrying, gathered from every book."
        action={
          books.length > 0 && !adding ? (
            <Button size="sm" onClick={() => setAdding(true)}>
              <Plus size={13} strokeWidth={1.5} aria-hidden="true" />
              Keep a sentence
            </Button>
          ) : undefined
        }
      />

      {!isLoaded ? (
        <LoadingLines />
      ) : (
        <>
          {adding && (
            <div className="mt-8">
              <QuoteForm onDone={() => setAdding(false)} />
            </div>
          )}

          {quotes.length === 0 ? (
            !adding && (
              <EmptyNote title="No sentences kept yet." line="Perhaps the next one is waiting.">
                {books.length === 0 ? (
                  <NeedsABook what="Sentences" />
                ) : (
                  <Button tone="solid" onClick={() => setAdding(true)}>
                    Keep your first sentence
                  </Button>
                )}
              </EmptyNote>
            )
          ) : (
            <>
              <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
                <label className="relative flex-1">
                  <span className="sr-only">Search sentences</span>
                  <Search
                    size={14}
                    strokeWidth={1.5}
                    aria-hidden="true"
                    className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted"
                  />
                  <input
                    type="search"
                    className={`${inputClass} pl-8`}
                    placeholder="Search the words"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                  />
                </label>
                <label className="flex items-center gap-2 font-sans text-[12px] text-muted">
                  From
                  <select
                    className={`${inputClass} w-auto max-w-[220px] py-1.5`}
                    value={bookFilter}
                    onChange={(e) => setBookFilter(e.target.value)}
                  >
                    <option value="all">Every book</option>
                    {booksWithQuotes.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.title}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              {shown.length === 0 ? (
                <EmptyNote title="No sentence matches." line="Try another word." />
              ) : (
                <div className="mt-12 space-y-12">
                  {shown.map((q) => (
                    <Reveal key={q.id}>
                      <QuoteItem quote={q} book={bookById.get(q.bookId)} large />
                    </Reveal>
                  ))}
                </div>
              )}

              <p className="mt-14 text-center font-sans text-[12px] text-muted">
                {quotes.length} {quotes.length === 1 ? "sentence" : "sentences"} kept from{" "}
                {booksWithQuotes.length} {booksWithQuotes.length === 1 ? "book" : "books"}
              </p>
            </>
          )}
        </>
      )}
    </div>
  );
}

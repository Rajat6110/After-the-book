"use client";

import Link from "next/link";
import { useMemo } from "react";
import BookTile from "@/components/BookTile";
import Kicker from "@/components/Kicker";
import { QuoteItem } from "@/components/Notes";
import { EmptyNote, LoadingLines, PageHeader } from "@/components/ui";
import { useLibrary } from "@/lib/LibraryContext";
import type { Book } from "@/lib/types";
import { Reveal, ShelfGrid } from "@/components/motion";

export default function FavoritesPage() {
  const { books, quotes, isLoaded } = useLibrary();
  const favBooks = useMemo(() => books.filter((b) => b.isFavorite), [books]);
  const favQuotes = useMemo(() => quotes.filter((q) => q.isFavorite), [quotes]);
  const bookById = useMemo(() => new Map<string, Book>(books.map((b) => [b.id, b])), [books]);

  return (
    <div className="atb-fade">
      <PageHeader kicker="Favorites" title="Kept Close" line="The books and sentences you'd save first." />

      {!isLoaded ? (
        <LoadingLines />
      ) : favBooks.length === 0 && favQuotes.length === 0 ? (
        <EmptyNote
          title="Nothing kept close yet."
          line="Press the heart on a book or a sentence, and it will wait for you here."
        >
          <Link href="/library" className="font-sans text-[13px] text-forest underline decoration-forest/30 underline-offset-4 hover:decoration-forest">
            Go to your library
          </Link>
        </EmptyNote>
      ) : (
        <>
          {favBooks.length > 0 && (
            <section className="mt-10" aria-labelledby="fav-books">
              <Kicker>
                <span id="fav-books">Books · {favBooks.length}</span>
              </Kicker>
              <ShelfGrid
                className="mt-6 grid grid-cols-2 gap-x-6 gap-y-10 sm:grid-cols-3 lg:grid-cols-4"
                items={favBooks}
                render={(b) => <BookTile book={b} />}
              />
            </section>
          )}

          {favBooks.length > 0 && favQuotes.length > 0 && <div className="rule mt-14" aria-hidden="true" />}

          {favQuotes.length > 0 && (
            <section className="mt-12" aria-labelledby="fav-quotes">
              <Kicker>
                <span id="fav-quotes">Sentences · {favQuotes.length}</span>
              </Kicker>
              <div className="mt-8 space-y-10">
                {favQuotes.map((q) => (
                  <Reveal key={q.id}>
                    <QuoteItem quote={q} book={bookById.get(q.bookId)} large />
                  </Reveal>
                ))}
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
}

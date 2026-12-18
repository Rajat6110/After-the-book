"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Plus } from "lucide-react";
import { LearningForm, LearningItem, NeedsABook } from "@/components/Notes";
import { Button, EmptyNote, LoadingLines, PageHeader } from "@/components/ui";
import { useLibrary } from "@/lib/LibraryContext";
import { Reveal } from "@/components/motion";

export default function LearningsPage() {
  const { books, learnings, isLoaded } = useLibrary();
  const [adding, setAdding] = useState(false);

  // Group by book, books ordered by their newest learning.
  const groups = useMemo(() => {
    const order: string[] = [];
    for (const l of learnings) if (!order.includes(l.bookId)) order.push(l.bookId);
    return order
      .map((bookId) => ({
        book: books.find((b) => b.id === bookId),
        items: learnings.filter((l) => l.bookId === bookId),
      }))
      .filter((g) => g.book);
  }, [books, learnings]);

  return (
    <div className="atb-fade">
      <PageHeader
        kicker="Things I Have Learned"
        title="Collected slowly, one book at a time."
        action={
          books.length > 0 && !adding ? (
            <Button size="sm" onClick={() => setAdding(true)}>
              <Plus size={13} strokeWidth={1.5} aria-hidden="true" />
              Add a learning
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
              <LearningForm onDone={() => setAdding(false)} />
            </div>
          )}

          {learnings.length === 0
            ? !adding && (
                <EmptyNote title="Nothing has stayed behind yet." line="Ideas you take from a book will gather here, in your own words.">
                  {books.length === 0 ? (
                    <NeedsABook what="Learnings" />
                  ) : (
                    <Button tone="solid" onClick={() => setAdding(true)}>
                      Write your first learning
                    </Button>
                  )}
                </EmptyNote>
              )
            : groups.map(({ book, items }) => (
                <Reveal key={book!.id} className="mt-12">
                <section>
                  <h2 className="font-serif text-[19px] leading-snug text-ink">
                    <Link href={`/book/${book!.id}`} className="transition-colors hover:text-forest">
                      {book!.title}
                    </Link>
                  </h2>
                  <p className="mt-0.5 font-sans text-[12px] text-muted">{book!.author}</p>
                  <div className="mt-5 space-y-4">
                    {items.map((l, i) => (
                      <LearningItem key={l.id} learning={l} index={i} />
                    ))}
                  </div>
                </section>
                </Reveal>
              ))}
        </>
      )}
    </div>
  );
}

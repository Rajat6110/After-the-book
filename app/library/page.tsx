"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Plus, Search } from "lucide-react";
import BookTile from "@/components/BookTile";
import { Chip, EmptyNote, LoadingLines, PageHeader, buttonClass, inputClass } from "@/components/ui";
import { useLibrary } from "@/lib/LibraryContext";
import { BOOK_STATUSES, STATUS_LABEL, type Book, type BookStatus } from "@/lib/types";

type Sort = "recent" | "title" | "author" | "rating";

const SORTS: Record<Sort, { label: string; compare: (a: Book, b: Book) => number }> = {
  recent: { label: "Recently added", compare: (a, b) => b.createdAt.localeCompare(a.createdAt) },
  title: { label: "Title", compare: (a, b) => a.title.localeCompare(b.title) },
  author: { label: "Author", compare: (a, b) => a.author.localeCompare(b.author) },
  rating: { label: "Rating", compare: (a, b) => (b.rating ?? 0) - (a.rating ?? 0) },
};

export default function LibraryPage() {
  const { books, isLoaded } = useLibrary();
  const [status, setStatus] = useState<BookStatus | "all">("all");
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<Sort>("recent");

  const counts = useMemo(() => {
    const c: Record<BookStatus, number> = { want: 0, reading: 0, finished: 0, abandoned: 0 };
    for (const b of books) c[b.status] += 1;
    return c;
  }, [books]);

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return books
      .filter((b) => status === "all" || b.status === status)
      .filter((b) => !q || b.title.toLowerCase().includes(q) || b.author.toLowerCase().includes(q))
      .sort(SORTS[sort].compare);
  }, [books, status, query, sort]);

  return (
    <div className="atb-fade">
      <PageHeader
        kicker="My Library"
        title="The Shelf"
        action={
          <Link href="/book/new" className={buttonClass("outline", "sm")}>
            <Plus size={13} strokeWidth={1.5} aria-hidden="true" />
            Add a book
          </Link>
        }
      />

      {!isLoaded ? (
        <LoadingLines />
      ) : books.length === 0 ? (
        <EmptyNote title="No books here yet." line="Every personal library begins somewhere.">
          <Link href="/book/new" className={buttonClass("solid")}>
            <Plus size={14} strokeWidth={1.5} aria-hidden="true" />
            Add your first book
          </Link>
        </EmptyNote>
      ) : (
        <>
          <div className="mt-8 flex flex-wrap gap-2" role="group" aria-label="Show">
            <Chip active={status === "all"} onClick={() => setStatus("all")}>
              All · {books.length}
            </Chip>
            {BOOK_STATUSES.filter((s) => counts[s] > 0).map((s) => (
              <Chip key={s} active={status === s} onClick={() => setStatus(s)}>
                {STATUS_LABEL[s]} · {counts[s]}
              </Chip>
            ))}
          </div>

          <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center">
            <label className="relative flex-1">
              <span className="sr-only">Search by title or author</span>
              <Search
                size={14}
                strokeWidth={1.5}
                aria-hidden="true"
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted"
              />
              <input
                type="search"
                className={`${inputClass} pl-8`}
                placeholder="Search by title or author"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </label>
            <label className="flex shrink-0 items-center gap-2 whitespace-nowrap font-sans text-[12px] text-muted">
              Sort by
              <select
                className={`${inputClass} w-auto py-1.5`}
                value={sort}
                onChange={(e) => setSort(e.target.value as Sort)}
              >
                {(Object.keys(SORTS) as Sort[]).map((s) => (
                  <option key={s} value={s}>
                    {SORTS[s].label}
                  </option>
                ))}
              </select>
            </label>
          </div>

          {shown.length === 0 ? (
            <EmptyNote title="Nothing on this shelf matches." line="Try another word, or show all books." />
          ) : (
            <ul className="mt-10 grid grid-cols-2 gap-x-6 gap-y-10 sm:grid-cols-3 lg:grid-cols-4">
              {shown.map((b) => (
                <li key={b.id}>
                  <BookTile book={b} />
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </div>
  );
}

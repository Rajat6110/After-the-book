"use client";

// A single book: its details, the reader's reflections, the sentences kept
// from it and the things learned. Everything here can be edited in place.

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { ArrowLeft, Pencil, Plus } from "lucide-react";
import BookCover from "@/components/BookCover";
import Kicker from "@/components/Kicker";
import { BookEntrance } from "@/components/motion";
import { LearningForm, LearningItem, QuoteForm, QuoteItem } from "@/components/Notes";
import {
  Button,
  Chip,
  ConfirmButton,
  EmptyNote,
  FavoriteToggle,
  LoadingLines,
  StarRating,
  buttonClass,
  inputClass,
  textareaClass,
} from "@/components/ui";
import { cleanPage, formatDay, progressOf } from "@/lib/library";
import { useBook, useLibrary } from "@/lib/LibraryContext";
import { BOOK_STATUSES, STATUS_LABEL, type Book } from "@/lib/types";

export default function BookPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { isLoaded, updateBook, deleteBook } = useLibrary();
  const { book, quotes, learnings } = useBook(id);
  const [addingQuote, setAddingQuote] = useState(false);
  const [addingLearning, setAddingLearning] = useState(false);

  if (!isLoaded) return <LoadingLines />;

  if (!book) {
    return (
      <EmptyNote title="This book isn't on the shelf." line="It may have been removed, or the link is from another browser.">
        <Link href="/library" className={buttonClass("outline")}>
          Back to the library
        </Link>
      </EmptyNote>
    );
  }

  const finished = formatDay(book.dateFinished);

  return (
    <article>
      <Link
        href="/library"
        className="inline-flex items-center gap-1.5 font-sans text-[12.5px] text-muted transition-colors hover:text-ink"
      >
        <ArrowLeft size={14} strokeWidth={1.5} aria-hidden="true" />
        Library
      </Link>

      {/* ——— The book itself ——— */}
      <header className="mt-6 grid grid-cols-[112px_1fr] gap-5 sm:grid-cols-[168px_1fr] sm:gap-9">
        <BookEntrance delay={0.15}>
          <BookCover book={book} priority />
        </BookEntrance>
        <div className="min-w-0">
          <div className="flex items-start justify-between gap-2">
            <h1 className="font-serif text-[24px] leading-[1.2] text-ink sm:text-[30px]">{book.title}</h1>
            <FavoriteToggle
              on={Boolean(book.isFavorite)}
              onToggle={() => updateBook(book.id, { isFavorite: !book.isFavorite })}
              label={book.isFavorite ? "Remove from favorites" : "Add to favorites"}
              size={18}
            />
          </div>
          <p className="mt-1 font-sans text-[13.5px] text-muted">{book.author}</p>

          <div className="mt-4">
            <StarRating value={book.rating} onChange={(rating) => updateBook(book.id, { rating })} />
          </div>

          <ProgressLine book={book} onSave={(currentPage) => updateBook(book.id, { currentPage })} />

          {finished && book.status === "finished" && (
            <p className="mt-3 font-sans text-[12px] text-muted">Finished {finished}</p>
          )}

          <Link
            href={`/book/${book.id}/edit`}
            className={`${buttonClass("quiet", "sm")} -ml-2.5 mt-3`}
          >
            <Pencil size={12} strokeWidth={1.5} aria-hidden="true" />
            Edit details
          </Link>
        </div>
      </header>

      <div className="mt-6 flex flex-wrap gap-2" role="group" aria-label="Where it sits">
        {BOOK_STATUSES.map((s) => (
          <Chip key={s} active={book.status === s} onClick={() => updateBook(book.id, { status: s })}>
            {STATUS_LABEL[s]}
          </Chip>
        ))}
      </div>

      {book.personalNote && (
        <p className="mt-8 font-serif italic text-[16px] leading-[1.75] text-ink/80">
          &ldquo;{book.personalNote}&rdquo;
        </p>
      )}

      <div className="rule mt-10" aria-hidden="true" />

      {/* ——— Reflections ——— */}
      <Reflection
        kicker="In my own words"
        prompt="What was this book about, as you'd tell a friend?"
        value={book.understanding}
        onSave={(understanding) => updateBook(book.id, { understanding })}
      />

      <Reflection
        kicker="What stayed after the last page"
        prompt="A feeling, a scene, a change in how you see something."
        value={book.afterthought}
        onSave={(afterthought) => updateBook(book.id, { afterthought })}
      />

      <div className="rule mt-14" aria-hidden="true" />

      {/* ——— Sentences kept ——— */}
      <section aria-labelledby="kept" className="mt-14">
        <div className="flex items-center justify-between gap-4">
          <Kicker>
            <span id="kept">Sentences kept · {quotes.length}</span>
          </Kicker>
          {!addingQuote && (
            <Button size="sm" onClick={() => setAddingQuote(true)}>
              <Plus size={13} strokeWidth={1.5} aria-hidden="true" />
              Keep a sentence
            </Button>
          )}
        </div>
        <div className="mt-6 space-y-8">
          {addingQuote && <QuoteForm bookId={book.id} onDone={() => setAddingQuote(false)} />}
          {quotes.map((q) => (
            <QuoteItem key={q.id} quote={q} book={book} showBook={false} />
          ))}
          {quotes.length === 0 && !addingQuote && (
            <p className="font-serif italic text-[15px] text-muted">
              No sentences kept from this book yet.
            </p>
          )}
        </div>
      </section>

      <div className="rule mt-14" aria-hidden="true" />

      {/* ——— Things learned ——— */}
      <section aria-labelledby="learned" className="mt-14">
        <div className="flex items-center justify-between gap-4">
          <Kicker>
            <span id="learned">Things learned · {learnings.length}</span>
          </Kicker>
          {!addingLearning && (
            <Button size="sm" onClick={() => setAddingLearning(true)}>
              <Plus size={13} strokeWidth={1.5} aria-hidden="true" />
              Add a learning
            </Button>
          )}
        </div>
        <div className="mt-6 space-y-5">
          {addingLearning && <LearningForm bookId={book.id} onDone={() => setAddingLearning(false)} />}
          {learnings.map((l, i) => (
            <LearningItem key={l.id} learning={l} index={i} />
          ))}
          {learnings.length === 0 && !addingLearning && (
            <p className="font-serif italic text-[15px] text-muted">Nothing written down from this book yet.</p>
          )}
        </div>
      </section>

      <div className="rule mt-16" aria-hidden="true" />

      <footer className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <p className="font-sans text-[12px] text-muted">
          On the shelf since {formatDay(book.createdAt)}
        </p>
        <ConfirmButton
          label="Remove this book"
          confirmLabel={
            quotes.length + learnings.length > 0
              ? `Remove it and its ${quotes.length + learnings.length} notes?`
              : "Remove it for good?"
          }
          onConfirm={() => {
            deleteBook(book.id);
            router.push("/library");
          }}
        />
      </footer>
    </article>
  );
}

/** "Page 120 of 320 · 38%" with a hairline — and a small box to move it on. */
function ProgressLine({ book, onSave }: { book: Book; onSave: (page: number | undefined) => void }) {
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState("");
  const percent = progressOf(book);

  if (!book.totalPages) {
    return book.status === "reading" ? (
      <p className="mt-4 font-sans text-[12px] text-muted">
        <Link href={`/book/${book.id}/edit`} className="underline decoration-line underline-offset-4 hover:text-ink">
          Add page numbers
        </Link>{" "}
        to follow your progress.
      </p>
    ) : null;
  }

  const save = (event: FormEvent) => {
    event.preventDefault();
    const page = cleanPage(value);
    onSave(page == null ? undefined : Math.min(page, book.totalPages ?? page));
    setEditing(false);
  };

  return (
    <div className="mt-4">
      {editing ? (
        <form onSubmit={save} className="flex items-center gap-2 font-sans text-[12.5px] text-muted">
          <span>Page</span>
          <input
            aria-label="Page you're on"
            inputMode="numeric"
            className={`${inputClass} w-20 py-1 text-center`}
            value={value}
            onChange={(e) => setValue(e.target.value)}
            autoFocus
          />
          <span>of {book.totalPages}</span>
          <Button type="submit" size="sm" tone="solid">
            Save
          </Button>
        </form>
      ) : (
        <button
          type="button"
          onClick={() => {
            setValue(book.currentPage != null ? String(book.currentPage) : "");
            setEditing(true);
          }}
          className="group text-left"
          title="Update the page you're on"
        >
          <span className="font-sans text-[12px] text-muted group-hover:text-ink">
            Page {book.currentPage ?? 0} of {book.totalPages}
            {percent != null && <span> · {percent}%</span>}
            <span className="ml-2 underline decoration-line underline-offset-4 group-hover:decoration-ink/40">
              update
            </span>
          </span>
          <span
            className="mt-2 block h-px w-full max-w-[220px] bg-line"
            role="progressbar"
            aria-valuenow={percent ?? 0}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Reading progress"
          >
            <span className="block h-px bg-forest" style={{ width: `${percent ?? 0}%` }} />
          </span>
        </button>
      )}
    </div>
  );
}

/** A written reflection: read it, or open it to write. */
function Reflection({
  kicker,
  prompt,
  value,
  onSave,
}: {
  kicker: string;
  prompt: string;
  value?: string;
  onSave: (text: string) => void;
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState("");
  const fieldId = `reflection-${kicker.toLowerCase().replace(/[^a-z]+/g, "-")}`;

  const open = () => {
    setDraft(value ?? "");
    setEditing(true);
  };

  return (
    <section className="mt-12">
      <div className="flex items-center justify-between gap-4">
        <Kicker>{kicker}</Kicker>
        {!editing && value && (
          <Button tone="quiet" size="sm" onClick={open}>
            Edit
          </Button>
        )}
      </div>
      {editing ? (
        <form
          className="mt-4"
          onSubmit={(e) => {
            e.preventDefault();
            onSave(draft);
            setEditing(false);
          }}
        >
          <label className="sr-only" htmlFor={fieldId}>
            {kicker}
          </label>
          <textarea
            id={fieldId}
            rows={6}
            className={textareaClass}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder={prompt}
            autoFocus
          />
          <div className="mt-3 flex items-center gap-2">
            <Button type="submit" tone="solid" size="sm">
              Save
            </Button>
            <Button tone="quiet" size="sm" onClick={() => setEditing(false)}>
              Cancel
            </Button>
          </div>
        </form>
      ) : value ? (
        <div className="prose-quiet mt-4 space-y-4 font-serif text-[16.5px] leading-[1.8] text-ink">
          {value.split(/\n{2,}/).map((para, i) => (
            <p key={i} className="whitespace-pre-line">
              {para}
            </p>
          ))}
        </div>
      ) : (
        <button
          type="button"
          onClick={open}
          className="mt-4 w-full rounded-btn border border-dashed border-line px-4 py-5 text-left font-serif italic text-[15.5px] text-muted transition-colors hover:border-ink/25 hover:text-ink"
        >
          {prompt}
        </button>
      )}
    </section>
  );
}

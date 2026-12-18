"use client";

// Sentences kept and things learned: how they're written, shown and edited.
// Used on a book's page and on the anthology pages.

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { Button, ConfirmButton, FavoriteToggle, Field, inputClass, textareaClass } from "@/components/ui";
import { cleanPage } from "@/lib/library";
import { useLibrary } from "@/lib/LibraryContext";
import type { Book, Learning, Quote } from "@/lib/types";

/* ——— picking a book ——— */

function BookPicker({
  books,
  value,
  onChange,
  id,
}: {
  books: Book[];
  value: string;
  onChange: (id: string) => void;
  id: string;
}) {
  return (
    <select id={id} className={inputClass} value={value} onChange={(e) => onChange(e.target.value)}>
      {books.map((b) => (
        <option key={b.id} value={b.id}>
          {b.title} — {b.author}
        </option>
      ))}
    </select>
  );
}

/** Books worth offering first: the one being read, then the rest by title. */
function orderedForPicker(books: Book[]): Book[] {
  return [...books].sort((a, b) => {
    if (a.status === "reading" && b.status !== "reading") return -1;
    if (b.status === "reading" && a.status !== "reading") return 1;
    return a.title.localeCompare(b.title);
  });
}

/* ——— sentences ——— */

export function QuoteForm({
  bookId,
  quote,
  onDone,
}: {
  /** Fixed book (on a book's page). Leave out to let the reader choose. */
  bookId?: string;
  /** When given, the form edits this sentence. */
  quote?: Quote;
  onDone: () => void;
}) {
  const { books, addQuote, updateQuote } = useLibrary();
  const choices = orderedForPicker(books);
  const [chosenBook, setChosenBook] = useState(quote?.bookId ?? bookId ?? choices[0]?.id ?? "");
  const [text, setText] = useState(quote?.text ?? "");
  const [page, setPage] = useState(quote?.page != null ? String(quote.page) : "");
  const [meaning, setMeaning] = useState(quote?.meaning ?? "");
  const [error, setError] = useState<string>();
  const formId = quote?.id ?? bookId ?? "new";

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!text.trim()) return setError("Write the sentence you want to keep.");
    if (page.trim() && cleanPage(page) == null) return setError("Page should be a whole number.");
    if (!chosenBook) return setError("Choose the book it came from.");
    const fields = { bookId: chosenBook, text, page: cleanPage(page), meaning };
    if (quote) updateQuote(quote.id, fields);
    else addQuote(fields);
    onDone();
  };

  return (
    <form onSubmit={submit} noValidate className="space-y-4 rounded-btn border border-line bg-paper-deep/40 p-4 sm:p-5">
      {!bookId && (
        <Field label="From" htmlFor={`q-book-${formId}`}>
          <BookPicker id={`q-book-${formId}`} books={choices} value={chosenBook} onChange={setChosenBook} />
        </Field>
      )}
      <Field label="The sentence" htmlFor={`q-text-${formId}`} error={error}>
        <textarea
          id={`q-text-${formId}`}
          rows={3}
          className={textareaClass}
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            setError(undefined);
          }}
          placeholder="Copy it exactly as it was written."
          autoFocus
        />
      </Field>
      <div className="grid gap-4 sm:grid-cols-[100px_1fr]">
        <Field label="Page" htmlFor={`q-page-${formId}`}>
          <input
            id={`q-page-${formId}`}
            inputMode="numeric"
            className={inputClass}
            value={page}
            onChange={(e) => setPage(e.target.value)}
            placeholder="—"
          />
        </Field>
        <Field label="What it meant to you" htmlFor={`q-meaning-${formId}`}>
          <input
            id={`q-meaning-${formId}`}
            className={inputClass}
            value={meaning}
            onChange={(e) => setMeaning(e.target.value)}
            placeholder="Optional"
          />
        </Field>
      </div>
      <div className="flex items-center gap-2">
        <Button type="submit" tone="solid" size="sm">
          {quote ? "Save" : "Keep this sentence"}
        </Button>
        <Button tone="quiet" size="sm" onClick={onDone}>
          Cancel
        </Button>
      </div>
    </form>
  );
}

export function QuoteItem({
  quote,
  book,
  showBook = true,
  large = false,
}: {
  quote: Quote;
  book?: Book;
  showBook?: boolean;
  large?: boolean;
}) {
  const { updateQuote, deleteQuote } = useLibrary();
  const [editing, setEditing] = useState(false);

  if (editing) return <QuoteForm quote={quote} onDone={() => setEditing(false)} />;

  return (
    <figure className="group atb-fade">
      <blockquote
        className={[
          "border-l-2 border-forest/25 pl-4 font-serif text-ink",
          large ? "text-[19px] leading-[1.65]" : "text-[17px] leading-[1.7]",
        ].join(" ")}
      >
        &ldquo;{quote.text}&rdquo;
      </blockquote>
      {quote.meaning && (
        <p className="mt-2 pl-4 font-serif italic text-[15px] leading-[1.7] text-ink/70">
          {quote.meaning}
        </p>
      )}
      <figcaption className="mt-2 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 pl-4">
        <span className="font-sans text-[12px] text-muted">
          {showBook && book && (
            <Link href={`/book/${book.id}`} className="transition-colors hover:text-forest">
              {book.title}
            </Link>
          )}
          {showBook && book && quote.page != null && " · "}
          {quote.page != null && `Page ${quote.page}`}
        </span>
        <span className="flex items-center gap-1">
          <FavoriteToggle
            size={14}
            on={Boolean(quote.isFavorite)}
            onToggle={() => updateQuote(quote.id, { isFavorite: !quote.isFavorite })}
            label={quote.isFavorite ? "Remove from favorites" : "Add to favorites"}
          />
          <Button tone="quiet" size="sm" onClick={() => setEditing(true)}>
            Edit
          </Button>
          <ConfirmButton label="Remove" confirmLabel="Remove for good?" onConfirm={() => deleteQuote(quote.id)} />
        </span>
      </figcaption>
    </figure>
  );
}

/* ——— learnings ——— */

export function LearningForm({
  bookId,
  learning,
  onDone,
}: {
  bookId?: string;
  learning?: Learning;
  onDone: () => void;
}) {
  const { books, addLearning, updateLearning } = useLibrary();
  const choices = orderedForPicker(books);
  const [chosenBook, setChosenBook] = useState(learning?.bookId ?? bookId ?? choices[0]?.id ?? "");
  const [text, setText] = useState(learning?.text ?? "");
  const [error, setError] = useState<string>();
  const formId = learning?.id ?? bookId ?? "new";

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!text.trim()) return setError("Write what you learned, in your own words.");
    if (!chosenBook) return setError("Choose the book it came from.");
    if (learning) updateLearning(learning.id, { text, bookId: chosenBook });
    else addLearning({ bookId: chosenBook, text });
    onDone();
  };

  return (
    <form onSubmit={submit} noValidate className="space-y-4 rounded-btn border border-line bg-paper-deep/40 p-4 sm:p-5">
      {!bookId && (
        <Field label="From" htmlFor={`l-book-${formId}`}>
          <BookPicker id={`l-book-${formId}`} books={choices} value={chosenBook} onChange={setChosenBook} />
        </Field>
      )}
      <Field label="What you learned" htmlFor={`l-text-${formId}`} error={error}>
        <textarea
          id={`l-text-${formId}`}
          rows={2}
          className={textareaClass}
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            setError(undefined);
          }}
          placeholder="One idea, plainly said."
          autoFocus
        />
      </Field>
      <div className="flex items-center gap-2">
        <Button type="submit" tone="solid" size="sm">
          {learning ? "Save" : "Keep this"}
        </Button>
        <Button tone="quiet" size="sm" onClick={onDone}>
          Cancel
        </Button>
      </div>
    </form>
  );
}

export function LearningItem({ learning, index }: { learning: Learning; index?: number }) {
  const { deleteLearning } = useLibrary();
  const [editing, setEditing] = useState(false);

  if (editing) return <LearningForm learning={learning} onDone={() => setEditing(false)} />;

  return (
    <div className="group flex gap-4 atb-fade">
      {index != null && (
        <span className="w-6 shrink-0 pt-[3px] text-right font-serif text-[14px] text-muted/80" aria-hidden="true">
          {index + 1}.
        </span>
      )}
      <div className="min-w-0 flex-1">
        <p className="font-serif text-[16.5px] leading-[1.7] text-ink">{learning.text}</p>
        <div className="mt-1 flex items-center gap-1 opacity-100 transition-opacity md:opacity-0 md:group-hover:opacity-100 md:group-focus-within:opacity-100">
          <Button tone="quiet" size="sm" className="-ml-2.5" onClick={() => setEditing(true)}>
            Edit
          </Button>
          <ConfirmButton
            label="Remove"
            confirmLabel="Remove for good?"
            onConfirm={() => deleteLearning(learning.id)}
          />
        </div>
      </div>
    </div>
  );
}

/** Shown where a note needs a book but the shelf is empty. */
export function NeedsABook({ what }: { what: string }) {
  return (
    <p className="font-sans text-[13px] text-muted">
      {what} come from a book.{" "}
      <Link href="/book/new" className="text-forest underline decoration-forest/30 underline-offset-4 hover:decoration-forest">
        Add your first book
      </Link>{" "}
      to begin.
    </p>
  );
}

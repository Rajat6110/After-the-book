"use client";

// The one form for a book — used to add a new one and to edit details.
// Reflections (understanding, afterthought) live on the book's own page.

import { useState, type FormEvent } from "react";
import BookCover from "@/components/BookCover";
import { Button, Chip, Field, StarRating, inputClass, textareaClass } from "@/components/ui";
import { cleanPage, cleanUrl, type BookInput } from "@/lib/library";
import { BOOK_STATUSES, STATUS_LABEL, type Book, type BookStatus } from "@/lib/types";

interface Draft {
  title: string;
  author: string;
  status: BookStatus;
  totalPages: string;
  currentPage: string;
  coverUrl: string;
  rating?: Book["rating"];
  personalNote: string;
}

function draftFrom(book?: Book): Draft {
  return {
    title: book?.title ?? "",
    author: book?.author ?? "",
    status: book?.status ?? "reading",
    totalPages: book?.totalPages != null ? String(book.totalPages) : "",
    currentPage: book?.currentPage != null ? String(book.currentPage) : "",
    coverUrl: book?.coverUrl ?? "",
    rating: book?.rating,
    personalNote: book?.personalNote ?? "",
  };
}

type Errors = Partial<Record<"title" | "author" | "pages" | "coverUrl", string>>;

function check(d: Draft): Errors {
  const errors: Errors = {};
  if (!d.title.trim()) errors.title = "A book needs a title.";
  if (!d.author.trim()) errors.author = "Who wrote it?";
  const total = cleanPage(d.totalPages);
  const current = cleanPage(d.currentPage);
  if (d.totalPages.trim() && !total) errors.pages = "Pages should be a whole number.";
  else if (d.currentPage.trim() && current == null) errors.pages = "Pages should be a whole number.";
  else if (total && current != null && current > total)
    errors.pages = `The page you're on can't be past page ${total}.`;
  if (d.coverUrl.trim() && !cleanUrl(d.coverUrl)) errors.coverUrl = "Use a link that starts with https://";
  return errors;
}

export default function BookForm({
  book,
  submitLabel,
  onSubmit,
  onCancel,
}: {
  book?: Book;
  submitLabel: string;
  onSubmit: (input: BookInput) => void;
  onCancel: () => void;
}) {
  const [draft, setDraft] = useState<Draft>(() => draftFrom(book));
  const [errors, setErrors] = useState<Errors>({});
  const set = <K extends keyof Draft>(key: K, value: Draft[K]) =>
    setDraft((d) => ({ ...d, [key]: value }));

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const found = check(draft);
    setErrors(found);
    if (Object.keys(found).length > 0) return;
    onSubmit({
      title: draft.title,
      author: draft.author,
      status: draft.status,
      totalPages: cleanPage(draft.totalPages),
      currentPage: cleanPage(draft.currentPage),
      coverUrl: cleanUrl(draft.coverUrl),
      rating: draft.rating,
      personalNote: draft.personalNote,
    });
  };

  const preview = {
    title: draft.title.trim() || "Untitled",
    author: draft.author.trim() || "Author",
    coverUrl: cleanUrl(draft.coverUrl),
  };

  return (
    <form onSubmit={submit} noValidate className="mt-10 grid gap-8 sm:grid-cols-[148px_1fr] sm:gap-10">
      <div className="mx-auto w-[120px] sm:mx-0 sm:w-full">
        <BookCover book={preview} />
        <p className="mt-3 text-center font-sans text-[11px] text-muted sm:text-left">
          A cover is drawn from the title when there&rsquo;s no image.
        </p>
      </div>

      <div className="space-y-6">
        <Field label="Title" htmlFor="title" error={errors.title}>
          <input
            id="title"
            className={`${inputClass} font-serif text-[17px]`}
            value={draft.title}
            onChange={(e) => set("title", e.target.value)}
            placeholder="Siddhartha"
            autoFocus={!book}
            autoComplete="off"
          />
        </Field>

        <Field label="Author" htmlFor="author" error={errors.author}>
          <input
            id="author"
            className={inputClass}
            value={draft.author}
            onChange={(e) => set("author", e.target.value)}
            placeholder="Hermann Hesse"
            autoComplete="off"
          />
        </Field>

        <Field label="Where it sits">
          <div className="flex flex-wrap gap-2">
            {BOOK_STATUSES.map((s) => (
              <Chip key={s} active={draft.status === s} onClick={() => set("status", s)}>
                {STATUS_LABEL[s]}
              </Chip>
            ))}
          </div>
        </Field>

        <Field label="Pages" hint="Optional — for a quiet progress line." error={errors.pages}>
          <div className="flex items-center gap-2 font-sans text-[13px] text-muted">
            <span>Page</span>
            <input
              aria-label="Page you're on"
              inputMode="numeric"
              className={`${inputClass} w-20 text-center`}
              value={draft.currentPage}
              onChange={(e) => set("currentPage", e.target.value)}
              placeholder="—"
            />
            <span>of</span>
            <input
              aria-label="Total pages"
              inputMode="numeric"
              className={`${inputClass} w-20 text-center`}
              value={draft.totalPages}
              onChange={(e) => set("totalPages", e.target.value)}
              placeholder="—"
            />
          </div>
        </Field>

        <Field label="Rating" hint="Optional. Press a star again to clear it.">
          <StarRating value={draft.rating} onChange={(r) => set("rating", r)} size={18} />
        </Field>

        <Field
          label="A note to yourself"
          hint="Why you picked it up, or where you were. Shown beside the cover on the Reading Room."
          htmlFor="note"
        >
          <textarea
            id="note"
            rows={3}
            className={textareaClass}
            value={draft.personalNote}
            onChange={(e) => set("personalNote", e.target.value)}
            placeholder="Picked this up on a slow Sunday…"
          />
        </Field>

        <Field label="Cover image link" hint="Optional." htmlFor="cover" error={errors.coverUrl}>
          <input
            id="cover"
            className={inputClass}
            value={draft.coverUrl}
            onChange={(e) => set("coverUrl", e.target.value)}
            placeholder="https://…"
            inputMode="url"
            autoComplete="off"
          />
        </Field>

        <div className="flex items-center gap-3 pt-2">
          <Button type="submit" tone="solid">
            {submitLabel}
          </Button>
          <Button tone="quiet" onClick={onCancel}>
            Cancel
          </Button>
        </div>
      </div>
    </form>
  );
}

"use client";

// The one form for a book — used to add a new one and to edit details.
// Reflections (understanding, afterthought) live on the book's own page.

import { useEffect, useRef, useState, type FormEvent } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Check, Loader2 } from "lucide-react";
import BookCover from "@/components/BookCover";
import { findCovers, type CoverCandidate } from "@/lib/covers";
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

  /* ——— the cover, found online from the title and author ——— */
  const [candidates, setCandidates] = useState<CoverCandidate[]>([]);
  const [lookup, setLookup] = useState<"idle" | "looking" | "done" | "offline">("idle");
  // The cover the app chose by itself; replaced freely until the reader picks.
  const autoUrl = useRef<string | null>(null);
  // True once the reader has picked a cover (or the drawn one) themselves.
  const picked = useRef(Boolean(book?.coverUrl));
  const [checked, setChecked] = useState(Boolean(book?.coverChecked || book?.coverUrl));

  const title = draft.title.trim();
  const author = draft.author.trim();

  useEffect(() => {
    if (title.length < 2) return;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setLookup("looking");
      const { covers, reached } = await findCovers(title, author, controller.signal);
      if (controller.signal.aborted) return;
      setCandidates(covers);
      setLookup(reached ? "done" : "offline");
      if (reached) setChecked(true);
      // Fill in the best match, unless the reader has chosen for themselves.
      if (!picked.current && covers.length > 0) {
        autoUrl.current = covers[0].url;
        setDraft((d) => ({ ...d, coverUrl: covers[0].url }));
      } else if (!picked.current && covers.length === 0 && autoUrl.current) {
        autoUrl.current = null;
        setDraft((d) => ({ ...d, coverUrl: "" }));
      }
    }, 650);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [title, author]);

  const chooseCover = (url: string) => {
    picked.current = true;
    setChecked(true);
    set("coverUrl", url);
  };

  const dropCandidate = (url: string) =>
    setCandidates((list) => list.filter((c) => c.url !== url));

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
      coverChecked: checked || undefined,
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
      <div className="mx-auto w-[132px] sm:mx-0 sm:w-full">
        <div style={{ perspective: 1000 }}>
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={preview.coverUrl ?? "drawn"}
              initial={{ opacity: 0, rotateY: -35, x: -10 }}
              animate={{ opacity: 1, rotateY: 0, x: 0 }}
              exit={{ opacity: 0, rotateY: 30, x: 10 }}
              transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
              style={{ transformOrigin: "left center" }}
            >
              <BookCover book={preview} />
            </motion.div>
          </AnimatePresence>
        </div>
        <p className="mt-3 text-center font-sans text-[11px] leading-relaxed text-muted sm:text-left" aria-live="polite">
          {lookup === "looking"
            ? "Looking for the cover…"
            : preview.coverUrl
              ? "The cover, as it sits on your shelf."
              : "A cover is drawn from the title when there\u2019s no image."}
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

        <Field
          label="Cover"
          hint={
            title.length < 2
              ? "Type the title and the cover is found for you."
              : lookup === "looking"
                ? "Looking in the big book catalogues…"
                : lookup === "offline"
                  ? "Couldn\u2019t reach the cover catalogues just now. The drawn cover is used until they can be reached."
                  : candidates.length > 0
                    ? "Found online. Pick the edition that looks like yours."
                    : lookup === "done"
                      ? "No cover found online for this one, so a cover is drawn from the title."
                      : undefined
          }
        >
          <CoverPicker
            candidates={candidates}
            looking={lookup === "looking"}
            current={cleanUrl(draft.coverUrl)}
            title={preview.title}
            author={preview.author}
            onPick={chooseCover}
            onBroken={dropCandidate}
          />
          <details className="group mt-4" open={Boolean(errors.coverUrl) || undefined}>
            <summary className="cursor-pointer list-none font-sans text-[12px] text-muted transition-colors hover:text-ink [&::-webkit-details-marker]:hidden">
              <span className="underline decoration-line underline-offset-4 group-open:decoration-forest">
                Use your own image link
              </span>
            </summary>
            <div className="mt-3">
              <label htmlFor="cover" className="sr-only">
                Cover image link
              </label>
              <input
                id="cover"
                className={inputClass}
                value={draft.coverUrl}
                onChange={(e) => {
                  picked.current = true;
                  set("coverUrl", e.target.value);
                }}
                placeholder="https://…"
                inputMode="url"
                autoComplete="off"
              />
              {errors.coverUrl && (
                <p className="mt-1.5 font-sans text-[12px] text-burgundy">{errors.coverUrl}</p>
              )}
            </div>
          </details>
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

/** A row of covers found online, plus the drawn cover, to choose from. */
function CoverPicker({
  candidates,
  looking,
  current,
  title,
  author,
  onPick,
  onBroken,
}: {
  candidates: CoverCandidate[];
  looking: boolean;
  current?: string;
  title: string;
  author: string;
  onPick: (url: string) => void;
  onBroken: (url: string) => void;
}) {
  if (looking && candidates.length === 0) {
    return (
      <div className="flex items-center gap-2 font-sans text-[12px] text-muted">
        <Loader2 size={14} strokeWidth={1.5} className="animate-spin" aria-hidden="true" />
        Searching…
      </div>
    );
  }
  if (candidates.length === 0) return null;

  const option = (selected: boolean) =>
    [
      "relative block w-[58px] shrink-0 rounded-[3px] outline-offset-2 transition-[transform,box-shadow] duration-300",
      selected ? "ring-2 ring-forest ring-offset-2 ring-offset-paper" : "hover:-translate-y-1",
    ].join(" ");

  return (
    <div role="radiogroup" aria-label="Choose a cover" className="-mx-1 flex gap-3 overflow-x-auto px-1 pb-2 pt-1">
      {candidates.map((c, i) => {
        const selected = current === c.url;
        return (
          <motion.button
            key={c.url}
            type="button"
            role="radio"
            aria-checked={selected}
            aria-label={`Cover ${i + 1}${c.year ? `, from ${c.year}` : ""}`}
            onClick={() => onPick(c.url)}
            className={option(selected)}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: i * 0.05, ease: [0.22, 1, 0.36, 1] }}
            whileTap={{ scale: 0.94 }}
          >
            <span className="block aspect-[2/3] overflow-hidden rounded-[2px] bg-paper-deep shadow-book">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={c.url}
                alt=""
                loading="lazy"
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
                onError={() => onBroken(c.url)}
                onLoad={(e) => {
                  // Some catalogues answer with a 1px placeholder instead of an error.
                  if (e.currentTarget.naturalWidth < 10) onBroken(c.url);
                }}
              />
            </span>
            {selected && (
              <span className="absolute -right-1.5 -top-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-forest text-paper">
                <Check size={10} strokeWidth={2.5} aria-hidden="true" />
              </span>
            )}
          </motion.button>
        );
      })}
      <button
        type="button"
        role="radio"
        aria-checked={!current}
        aria-label="Use the drawn cover"
        onClick={() => onPick("")}
        className={option(!current)}
      >
        <span aria-hidden="true" className="block">
          <BookCover book={{ title, author }} size="sm" className="!shadow-none [&_p]:!text-[7px]" />
        </span>
        {!current && (
          <span className="absolute -right-1.5 -top-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-forest text-paper">
            <Check size={10} strokeWidth={2.5} aria-hidden="true" />
          </span>
        )}
      </button>
    </div>
  );
}

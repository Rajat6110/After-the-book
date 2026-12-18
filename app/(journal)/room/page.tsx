"use client";

// AFTERTHEBOOK — Home. A personal reading space, not a dashboard.
// Five movements: greeting, currently reading, recently left behind,
// from the shelf, a sentence to return to. Nothing else.

import Link from "next/link";
import { useMemo, useSyncExternalStore } from "react";
import { Plus } from "lucide-react";
import BookCover from "@/components/BookCover";
import Kicker from "@/components/Kicker";
import { LoadingLines, buttonClass } from "@/components/ui";
import { BookEntrance, FillBar, Reveal } from "@/components/motion";
import { motion } from "motion/react";
import { greetingFor, progressOf, trimmed } from "@/lib/library";
import { useLibrary } from "@/lib/LibraryContext";
import type { Book } from "@/lib/types";

/** Deterministic pick so the shelf doesn't reshuffle on every render. */
function stablePick<T>(items: T[], seed: string): T | undefined {
  if (items.length === 0) return undefined;
  let hash = 0;
  for (let i = 0; i < seed.length; i++) hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  return items[hash % items.length];
}

const noSubscription = () => () => {};

function todaySeed(): string {
  const d = new Date();
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
}

export default function ReadingRoom() {
  const { books, quotes, learnings, profile, isLoaded } = useLibrary();

  // Worked out in the browser, so it matches the reader's own clock. The
  // server pre-renders a blank line (it may be in another time zone).
  const greeting = useSyncExternalStore(
    noSubscription,
    () => greetingFor(new Date()),
    () => "\u00a0"
  );

  const bookById = useMemo(() => {
    const map = new Map<string, Book>();
    for (const b of books) map.set(b.id, b);
    return map;
  }, [books]);

  const currentlyReading = useMemo(
    () => books.find((b) => b.status === "reading"),
    [books]
  );

  const recentQuote = quotes[0];
  const recentLearning = learnings[0];
  const recentReflection = useMemo(
    () => books.find((b) => b.afterthought && b.afterthought.trim().length > 0),
    [books]
  );

  const hasLeftBehind = Boolean(recentQuote || recentLearning || recentReflection);

  const shelfBook = useMemo(() => {
    const pool = books.filter((b) => b.id !== currentlyReading?.id);
    return stablePick(pool.length > 0 ? pool : books, todaySeed());
  }, [books, currentlyReading]);

  const sentence = useMemo(
    () => stablePick(quotes, `sentence-${todaySeed()}`) ?? quotes[0],
    [quotes]
  );

  const sentenceBook = sentence ? bookById.get(sentence.bookId) : undefined;

  return (
    <div aria-busy={!isLoaded}>
      {/* ——— 1. Greeting ——— */}
      <header>
        <motion.p
          className="font-sans text-[13px] text-muted"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.8, delay: 0.1 }}
        >
          {greeting}
        </motion.p>
        <motion.h1
          className="mt-2 font-serif text-[34px] leading-[1.12] tracking-[-0.01em] text-ink sm:text-[38px]"
          initial={{ opacity: 0, y: 14, filter: "blur(6px)" }}
          animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
          transition={{ duration: 0.9, delay: 0.15, ease: [0.22, 1, 0.36, 1] }}
        >
          {profile.name ? `${profile.name}\u2019s Library` : "Your Library"}
        </motion.h1>
        <motion.p
          className="mt-3 font-serif italic text-[16px] leading-relaxed text-muted"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.35, ease: [0.22, 1, 0.36, 1] }}
        >
          &ldquo;What has stayed with you lately?&rdquo;
        </motion.p>
      </header>

      <motion.div
        className="rule mt-10 origin-left"
        aria-hidden="true"
        initial={{ scaleX: 0 }}
        animate={{ scaleX: 1 }}
        transition={{ duration: 1.1, delay: 0.45, ease: [0.22, 1, 0.36, 1] }}
      />

      {/* ——— 2. Currently reading ——— */}
      <section aria-labelledby="currently-reading" className="mt-14">
        <Kicker>
          <span id="currently-reading">Currently reading</span>
        </Kicker>

        {!isLoaded ? (
          <LoadingLines />
        ) : currentlyReading ? (
          <div className="mt-6 grid grid-cols-[128px_1fr] gap-6 sm:grid-cols-[160px_1fr] sm:gap-8">
            <BookEntrance delay={0.3}>
              <Link
                href={`/book/${currentlyReading.id}`}
                className="block transition-transform duration-300 hover:-translate-y-1 hover:rotate-[-1deg]"
                aria-label={`Open ${currentlyReading.title}`}
              >
                <BookCover book={currentlyReading} priority />
              </Link>
            </BookEntrance>
            <Reveal className="min-w-0" delay={0.45} y={10}>
              <h2 className="font-serif text-[24px] leading-[1.25] text-ink">
                <Link
                  href={`/book/${currentlyReading.id}`}
                  className="transition-colors hover:text-forest"
                >
                  {currentlyReading.title}
                </Link>
              </h2>
              <p className="mt-1 font-sans text-[13px] text-muted">
                {currentlyReading.author}
              </p>
              {currentlyReading.personalNote && (
                <p className="mt-4 font-serif italic text-[15.5px] leading-[1.75] text-ink/85">
                  &ldquo;{currentlyReading.personalNote}&rdquo;
                </p>
              )}
              {currentlyReading.currentPage != null &&
                currentlyReading.totalPages != null && (
                  <div className="mt-5">
                    <p className="font-sans text-[12px] text-muted">
                      Page {currentlyReading.currentPage} of{" "}
                      {currentlyReading.totalPages}
                      {progressOf(currentlyReading) != null && (
                        <span> · {progressOf(currentlyReading)}%</span>
                      )}
                    </p>
                    {/* A hairline, not a dashboard bar */}
                    <div
                      className="mt-2 w-full max-w-[220px]"
                      role="progressbar"
                      aria-valuenow={progressOf(currentlyReading) ?? undefined}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-label="Reading progress"
                    >
                      <FillBar value={progressOf(currentlyReading) ?? 0} />
                    </div>
                  </div>
                )}
            </Reveal>
          </div>
        ) : (
          <div className="mt-5">
            <p className="font-serif text-[20px] leading-snug text-ink">
              Between stories.
            </p>
            <p className="mt-2 max-w-[38ch] font-sans text-[13.5px] leading-relaxed text-muted">
              Nothing open on the desk right now. When you begin your next
              book, it will rest here — with your note beside it.
            </p>
            {books.length === 0 && (
              <Link href="/book/new" className={`${buttonClass("outline")} mt-5`}>
                <Plus size={14} strokeWidth={1.5} aria-hidden="true" />
                Add your first book
              </Link>
            )}
          </div>
        )}
      </section>

      <div className="rule mt-14" aria-hidden="true" />

      {/* ——— 3. Recently left behind ——— */}
      <Reveal>
      <section aria-labelledby="left-behind" className="mt-14">
        <Kicker>
          <span id="left-behind">Recently left behind</span>
        </Kicker>

        {!isLoaded ? (
          <div className="mt-6">
            <LoadingLines />
          </div>
        ) : hasLeftBehind ? (
          <div className="mt-6 space-y-9">
            {recentQuote && (
              <div>
                <p className="font-sans text-[11.5px] uppercase tracking-[0.12em] text-muted">
                  A sentence kept
                </p>
                <p className="mt-2 font-serif text-[17px] leading-[1.7] text-ink">
                  &ldquo;{recentQuote.text}&rdquo;
                </p>
                <p className="mt-1.5 font-sans text-[12px] text-muted">
                  {bookById.get(recentQuote.bookId)?.title ?? "Unknown book"}
                  {recentQuote.page != null && ` · Page ${recentQuote.page}`}
                </p>
              </div>
            )}
            {recentLearning && (
              <div>
                <p className="font-sans text-[11.5px] uppercase tracking-[0.12em] text-muted">
                  A learning
                </p>
                <p className="mt-2 font-serif text-[17px] leading-[1.7] text-ink">
                  {recentLearning.text}
                </p>
                <p className="mt-1.5 font-sans text-[12px] text-muted">
                  {bookById.get(recentLearning.bookId)?.title ?? "Unknown book"}
                </p>
              </div>
            )}
            {recentReflection?.afterthought && (
              <div>
                <p className="font-sans text-[11.5px] uppercase tracking-[0.12em] text-muted">
                  A reflection
                </p>
                <p className="mt-2 font-serif italic text-[16px] leading-[1.75] text-ink/85">
                  &ldquo;{trimmed(recentReflection.afterthought, 180)}&rdquo;
                </p>
                <p className="mt-1.5 font-sans text-[12px] text-muted">
                  From {recentReflection.title}
                </p>
              </div>
            )}
          </div>
        ) : (
          <div className="mt-5">
            <p className="max-w-[42ch] font-serif text-[16.5px] leading-[1.8] text-ink/75">
              Nothing has stayed behind yet. Sentences you keep, things you
              learn, and thoughts you write will gather here quietly.
            </p>
          </div>
        )}
      </section>
      </Reveal>

      <div className="rule mt-14" aria-hidden="true" />

      {/* ——— 4. From the shelf ——— */}
      <Reveal>
      <section aria-labelledby="from-the-shelf" className="mt-14">
        <Kicker>
          <span id="from-the-shelf">From the shelf</span>
        </Kicker>

        {!isLoaded ? (
          <div className="mt-6">
            <LoadingLines />
          </div>
        ) : shelfBook ? (
          <div className="mt-6 flex gap-5 sm:gap-6">
            <Link
              href={`/book/${shelfBook.id}`}
              className="block w-[104px] shrink-0 transition-transform duration-300 hover:-translate-y-1 hover:rotate-[-1deg] sm:w-[128px]"
              aria-label={`Open ${shelfBook.title}`}
            >
              <BookCover book={shelfBook} size="sm" />
            </Link>
            <div className="min-w-0">
              <h3 className="font-serif text-[19px] leading-snug text-ink">
                <Link
                  href={`/book/${shelfBook.id}`}
                  className="transition-colors hover:text-forest"
                >
                  {shelfBook.title}
                </Link>
              </h3>
              <p className="mt-0.5 font-sans text-[12.5px] text-muted">
                {shelfBook.author}
              </p>
              {shelfExcerpt(shelfBook) && (
                <p className="mt-3 font-serif italic text-[15px] leading-[1.75] text-ink/80">
                  &ldquo;{shelfExcerpt(shelfBook)}&rdquo;
                </p>
              )}
            </div>
          </div>
        ) : (
          <div className="mt-5">
            <p className="font-serif text-[17px] leading-[1.7] text-ink/80">
              No books here yet.
            </p>
            <p className="mt-1 font-serif italic text-[15px] leading-relaxed text-muted">
              Every personal library begins somewhere.
            </p>
          </div>
        )}
      </section>
      </Reveal>

      {/* ——— 5. A sentence to return to ——— */}
      {!isLoaded ? (
        <div className="mt-16" aria-label="Loading">
          <div className="mx-auto h-4 w-2/5 animate-pulse rounded-[2px] bg-paper-deep" />
        </div>
      ) : sentence ? (
        <section
          aria-labelledby="return-to"
          className="-mx-5 mt-16 bg-paper-deep/60 px-5 py-16 sm:py-20 md:-mx-10 md:px-10"
        >
          <p className="text-center font-sans text-kicker uppercase text-muted">
            <span id="return-to">A sentence to return to</span>
          </p>
          <Reveal y={22}>
          <blockquote className="mx-auto mt-6 max-w-[34ch] text-center">
            <p className="font-serif text-[24px] leading-[1.55] text-ink sm:text-[27px]">
              &ldquo;{sentence.text}&rdquo;
            </p>
            <footer className="mt-6 font-sans text-[12px] uppercase tracking-[0.12em] text-muted">
              {sentenceBook?.title ?? "Unknown book"}
              {sentenceBook?.author && ` — ${sentenceBook.author}`}
            </footer>
          </blockquote>
          </Reveal>
        </section>
      ) : (
        <section
          aria-labelledby="return-to-empty"
          className="-mx-5 mt-16 border-y border-line px-5 py-16 text-center md:-mx-10 md:px-10"
        >
          <p className="font-sans text-kicker uppercase text-muted">
            <span id="return-to-empty">A sentence to return to</span>
          </p>
          <p className="mx-auto mt-5 max-w-[36ch] font-serif italic text-[17px] leading-[1.8] text-muted">
            No sentences kept yet. Perhaps the next one is waiting.
          </p>
        </section>
      )}

      {/* Quiet colophon — a single line, never stat cards */}
      {isLoaded && books.length > 0 && (
        <p className="mt-10 text-center font-sans text-[12px] text-muted">
          {books.length} {books.length === 1 ? "book" : "books"}
          {quotes.length > 0 &&
            ` · ${quotes.length} ${quotes.length === 1 ? "sentence" : "sentences"} kept`}
          {learnings.length > 0 &&
            ` · ${learnings.length} ${learnings.length === 1 ? "thing" : "things"} learned`}
        </p>
      )}
    </div>
  );
}

function shelfExcerpt(book: Book): string | undefined {
  const source =
    book.afterthought?.trim() ||
    book.personalNote?.trim() ||
    book.understanding?.trim();
  if (!source) return undefined;
  return trimmed(source, 160);
}

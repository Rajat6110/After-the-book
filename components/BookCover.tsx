// A book as an object, not a card.
// Realistic 2:3 proportion, quiet shadow, typographic spine when no image.

import type { Book } from "@/lib/types";

const SPINE_TONES = ["#2D3A2E", "#4A3F35", "#5C2E2E", "#33424A"] as const;

function toneFor(title: string): string {
  let hash = 0;
  for (let i = 0; i < title.length; i++) hash = (hash * 31 + title.charCodeAt(i)) >>> 0;
  return SPINE_TONES[hash % SPINE_TONES.length];
}

function initials(title: string): string {
  return title
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w.charAt(0))
    .join("")
    .toUpperCase();
}

export default function BookCover({
  book,
  className = "",
  priority = false,
  size = "md",
}: {
  book: Pick<Book, "title" | "author"> & Partial<Pick<Book, "coverUrl">>;
  className?: string;
  priority?: boolean;
  /** "sm" tightens the type for covers narrower than about 120px. */
  size?: "sm" | "md";
}) {
  if (book.coverUrl) {
    return (
      // Covers come from any site the reader pastes, so a plain <img> is used
      // rather than next/image (which needs every host listed in advance).
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={book.coverUrl}
        alt={`Cover of ${book.title}`}
        loading={priority ? "eager" : "lazy"}
        className={`aspect-[2/3] w-full rounded-book bg-paper-deep object-cover shadow-book ${className}`}
      />
    );
  }

  const tone = toneFor(book.title);
  const small = size === "sm";

  return (
    <div
      role="img"
      aria-label={`Cover of ${book.title}`}
      className={`relative flex aspect-[2/3] w-full flex-col justify-between overflow-hidden rounded-book ${small ? "p-2.5" : "p-4"} shadow-book ${className}`}
      style={{ backgroundColor: tone }}
    >
      {/* Spine hint — a single darker edge, like cloth binding */}
      <span
        aria-hidden="true"
        className="absolute inset-y-0 left-0 w-[6px] bg-black/20"
      />
      <p className={`pl-2 font-serif ${small ? "text-[10px]" : "text-[11px]"} uppercase tracking-[0.18em] text-white/60`}>
        {initials(book.title)}
      </p>
      <div className="pl-2">
        <p className={`hyphens-auto break-words font-serif ${small ? "text-[12px]" : "text-[15px]"} leading-snug text-[#F5F1E8]`}>
          {book.title}
        </p>
        <p className={`mt-1 break-words font-sans ${small ? "text-[10px]" : "text-[11px]"} leading-snug text-white/65`}>
          {book.author}
        </p>
      </div>
    </div>
  );
}

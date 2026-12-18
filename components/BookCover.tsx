"use client";

// A book as an object, not a card.
// Real cover art when there is one, a typographic cover when there isn't,
// and the same finish on both: a cloth spine edge, a soft sheen, a quiet shadow.

import { useState } from "react";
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

/** The light and binding that sit on top of every cover. */
function CoverFinish() {
  return (
    <>
      {/* Hinge: the crease where the cover meets the spine */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 left-0 w-[9%]"
        style={{
          background:
            "linear-gradient(90deg, rgba(0,0,0,0.32) 0%, rgba(0,0,0,0.12) 38%, rgba(255,255,255,0.16) 55%, rgba(0,0,0,0.08) 75%, rgba(0,0,0,0) 100%)",
        }}
      />
      {/* Soft lamp-light sheen across the board */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "linear-gradient(115deg, rgba(255,255,255,0.14) 0%, rgba(255,255,255,0.04) 32%, rgba(255,255,255,0) 50%, rgba(0,0,0,0.08) 100%)",
        }}
      />
      {/* Hairline edge so light covers don't melt into the paper */}
      <span aria-hidden="true" className="pointer-events-none absolute inset-0 rounded-[inherit] ring-1 ring-inset ring-black/10" />
    </>
  );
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
  const [failed, setFailed] = useState<string | null>(null);
  const showImage = book.coverUrl && failed !== book.coverUrl;

  const frame = `relative aspect-[2/3] w-full overflow-hidden rounded-book rounded-r-[4px] shadow-book ${className}`;

  if (showImage) {
    return (
      <div className={`${frame} bg-paper-deep`}>
        {/* Covers come from any site the reader picks, so a plain <img> is used
            rather than next/image (which needs every host listed in advance). */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={book.coverUrl}
          alt={`Cover of ${book.title}`}
          loading={priority ? "eager" : "lazy"}
          decoding="async"
          referrerPolicy="no-referrer"
          onError={() => setFailed(book.coverUrl ?? null)}
          className="absolute inset-0 h-full w-full object-cover"
        />
        <CoverFinish />
      </div>
    );
  }

  const tone = toneFor(book.title);
  const small = size === "sm";

  return (
    <div
      role="img"
      aria-label={`Cover of ${book.title}`}
      className={`${frame} flex flex-col justify-between ${small ? "p-2.5" : "p-4"}`}
      style={{ backgroundColor: tone }}
    >
      <p className={`relative pl-2 font-serif ${small ? "text-[10px]" : "text-[11px]"} uppercase tracking-[0.18em] text-white/60`}>
        {initials(book.title)}
      </p>
      <div className="relative pl-2">
        <span aria-hidden="true" className="mb-2 block h-px w-6 bg-[#C9A96B]/60" />
        <p className={`hyphens-auto break-words font-serif ${small ? "text-[12px]" : "text-[15px]"} leading-snug text-[#F5F1E8]`}>
          {book.title}
        </p>
        <p className={`mt-1 break-words font-sans ${small ? "text-[10px]" : "text-[11px]"} leading-snug text-white/65`}>
          {book.author}
        </p>
      </div>
      <CoverFinish />
    </div>
  );
}

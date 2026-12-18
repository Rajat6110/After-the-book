// A book on the shelf: the cover, then a few quiet lines beneath it.

import Link from "next/link";
import { Heart } from "lucide-react";
import BookCover from "@/components/BookCover";
import { StarRating } from "@/components/ui";
import { progressOf } from "@/lib/library";
import { STATUS_LABEL, type Book } from "@/lib/types";

export default function BookTile({ book }: { book: Book }) {
  const percent = book.status === "reading" ? progressOf(book) : undefined;
  return (
    <Link href={`/book/${book.id}`} className="group block" aria-label={`Open ${book.title}`}>
      <div className="transition-transform duration-200 group-hover:-translate-y-0.5">
        <BookCover book={book} className="group-hover:shadow-book-hover" />
      </div>
      <p className="mt-3 line-clamp-2 font-serif text-[15px] leading-snug text-ink transition-colors group-hover:text-forest">
        {book.title}
      </p>
      <p className="mt-0.5 truncate font-sans text-[12px] text-muted">{book.author}</p>
      <p className="mt-1.5 flex items-center gap-1.5 font-sans text-[11px] text-muted">
        {book.isFavorite && (
          <Heart size={11} strokeWidth={1.5} aria-label="Favorite" className="fill-burgundy text-burgundy" />
        )}
        <span>
          {STATUS_LABEL[book.status]}
          {percent != null && ` · ${percent}%`}
        </span>
      </p>
      {book.rating && (
        <div className="mt-1">
          <StarRating value={book.rating} size={11} />
        </div>
      )}
    </Link>
  );
}

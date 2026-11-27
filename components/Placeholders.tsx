function ShelfPlaceholder({
  kicker,
  title,
  line,
}: {
  kicker: string;
  title: string;
  line: string;
}) {
  return (
    <div className="atb-fade">
      <p className="font-sans text-kicker uppercase text-muted">{kicker}</p>
      <h1 className="mt-2 font-serif text-[28px] leading-tight text-ink">
        {title}
      </h1>
      <div className="rule mt-8" aria-hidden="true" />
      <p className="mt-8 font-serif italic text-[16px] leading-relaxed text-muted">
        {line}
      </p>
      <p className="mt-6 font-sans text-[12px] text-muted">
        Step 1 — shell only. This shelf arrives in Step 2.
      </p>
    </div>
  );
}

export function LibraryPlaceholder() {
  return (
    <ShelfPlaceholder
      kicker="My Library"
      title="The Shelf"
      line="“No books here yet. Every personal library begins somewhere.”"
    />
  );
}

export function QuotesPlaceholder() {
  return (
    <ShelfPlaceholder
      kicker="Sentences I Kept"
      title="An Anthology"
      line="“No sentences kept yet. Perhaps the next one is waiting.”"
    />
  );
}

export function LearningsPlaceholder() {
  return (
    <ShelfPlaceholder
      kicker="Things I Have Learned"
      title="Collected slowly, one book at a time."
      line="“Nothing has stayed behind yet.”"
    />
  );
}

export function FavoritesPlaceholder() {
  return (
    <ShelfPlaceholder
      kicker="Favorites"
      title="Kept Close"
      line="“Nothing kept close yet.”"
    />
  );
}

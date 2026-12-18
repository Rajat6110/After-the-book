"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import BookForm from "@/components/BookForm";
import { EmptyNote, LoadingLines, PageHeader } from "@/components/ui";
import { useBook, useLibrary } from "@/lib/LibraryContext";

export default function EditBookPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { isLoaded, updateBook } = useLibrary();
  const { book } = useBook(id);

  if (!isLoaded) return <LoadingLines />;
  if (!book) {
    return (
      <EmptyNote title="This book isn't on the shelf." line="It may have been removed.">
        <Link href="/library" className="font-sans text-[13px] text-forest underline underline-offset-4">
          Back to the library
        </Link>
      </EmptyNote>
    );
  }

  return (
    <div className="atb-fade">
      <PageHeader kicker="Edit details" title={book.title} />
      <BookForm
        book={book}
        submitLabel="Save changes"
        onSubmit={(input) => {
          updateBook(book.id, input);
          router.push(`/book/${book.id}`);
        }}
        onCancel={() => router.push(`/book/${book.id}`)}
      />
    </div>
  );
}

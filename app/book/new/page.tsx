"use client";

import { useRouter } from "next/navigation";
import BookForm from "@/components/BookForm";
import { PageHeader } from "@/components/ui";
import { useLibrary } from "@/lib/LibraryContext";

export default function NewBookPage() {
  const router = useRouter();
  const { addBook } = useLibrary();

  return (
    <div className="atb-fade">
      <PageHeader
        kicker="A new book"
        title="Add to the shelf"
        line="Only a title and an author are needed. Everything else can come later."
      />
      <BookForm
        submitLabel="Place it on the shelf"
        onSubmit={(input) => {
          const book = addBook(input);
          router.push(`/book/${book.id}`);
        }}
        onCancel={() => router.back()}
      />
    </div>
  );
}

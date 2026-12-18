import { describe, expect, it } from "vitest";
import {
  cleanQuery,
  googleBooksUrl,
  mergeCovers,
  openLibraryUrl,
  parseGoogleBooks,
  parseOpenLibrary,
} from "../lib/covers";

describe("cover lookup", () => {
  it("tidies what the reader typed", () => {
    expect(cleanQuery("  The   Remains\n of the Day ")).toBe("The Remains of the Day");
    expect(cleanQuery(null)).toBe("");
    expect(cleanQuery("x".repeat(500))).toHaveLength(160);
  });

  it("asks Open Library by title and author", () => {
    const url = new URL(openLibraryUrl("Walden", "Henry David Thoreau"));
    expect(url.hostname).toBe("openlibrary.org");
    expect(url.searchParams.get("title")).toBe("Walden");
    expect(url.searchParams.get("author")).toBe("Henry David Thoreau");
    expect(new URL(openLibraryUrl("Walden", "")).searchParams.has("author")).toBe(false);
  });

  it("turns Open Library results into large cover links, skipping books with no scan", () => {
    const covers = parseOpenLibrary({
      docs: [
        { title: "Walden", author_name: ["Henry David Thoreau"], cover_i: 8231856, first_publish_year: 1854 },
        { title: "Walden (no scan)" },
        { title: "Bad", cover_i: -1 },
      ],
    });
    expect(covers).toEqual([
      {
        url: "https://covers.openlibrary.org/b/id/8231856-L.jpg?default=false",
        source: "openlibrary",
        title: "Walden",
        author: "Henry David Thoreau",
        year: 1854,
      },
    ]);
    expect(parseOpenLibrary(null)).toEqual([]);
    expect(parseOpenLibrary({ docs: "nope" })).toEqual([]);
  });

  it("asks Google Books with intitle and inauthor", () => {
    const url = new URL(googleBooksUrl("Walden", "Thoreau"));
    expect(url.searchParams.get("q")).toBe("intitle:Walden inauthor:Thoreau");
  });

  it("makes Google thumbnails safe and flat", () => {
    const covers = parseGoogleBooks({
      items: [
        {
          volumeInfo: {
            title: "Walden",
            authors: ["Henry David Thoreau"],
            publishedDate: "2004-06-01",
            imageLinks: {
              thumbnail: "http://books.google.com/books/content?id=abc&printsec=frontcover&img=1&zoom=1&edge=curl&source=gbs_api",
            },
          },
        },
        { volumeInfo: { title: "No picture" } },
        { volumeInfo: { imageLinks: { thumbnail: "not a url" } } },
      ],
    });
    expect(covers).toHaveLength(1);
    const url = new URL(covers[0].url);
    expect(url.protocol).toBe("https:");
    expect(url.searchParams.has("edge")).toBe(false);
    expect(covers[0].year).toBe(2004);
    expect(parseGoogleBooks({})).toEqual([]);
  });

  it("merges sources without repeats and keeps only a handful", () => {
    const a = { url: "https://a/1.jpg", source: "openlibrary" as const };
    const b = { url: "https://b/2.jpg", source: "google" as const };
    expect(mergeCovers([a], [a, b])).toEqual([a, b]);
    const many = Array.from({ length: 20 }, (_, i) => ({ url: `https://x/${i}.jpg`, source: "google" as const }));
    expect(mergeCovers(many)).toHaveLength(8);
  });
});

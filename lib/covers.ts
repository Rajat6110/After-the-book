// Finding a book's real cover.
// The server route at /api/covers asks Open Library first (large, clean scans)
// and Google Books second. The parsing lives here so it can be tested alone.

export interface CoverCandidate {
  url: string;
  source: "openlibrary" | "google";
  title?: string;
  author?: string;
  year?: number;
}

const MAX = 8;

export function cleanQuery(value: string | null | undefined): string {
  return (value ?? "").replace(/\s+/g, " ").trim().slice(0, 160);
}

interface OpenLibraryDoc {
  title?: string;
  author_name?: string[];
  cover_i?: number;
  first_publish_year?: number;
}

export function openLibraryUrl(title: string, author: string): string {
  const q = new URLSearchParams({
    title,
    limit: "12",
    fields: "title,author_name,cover_i,first_publish_year",
  });
  if (author) q.set("author", author);
  return `https://openlibrary.org/search.json?${q.toString()}`;
}

export function parseOpenLibrary(json: unknown): CoverCandidate[] {
  const docs = (json as { docs?: OpenLibraryDoc[] })?.docs;
  if (!Array.isArray(docs)) return [];
  const out: CoverCandidate[] = [];
  for (const d of docs) {
    if (typeof d?.cover_i !== "number" || d.cover_i <= 0) continue;
    out.push({
      // default=false makes a missing scan a 404 instead of a blank image
      url: `https://covers.openlibrary.org/b/id/${d.cover_i}-L.jpg?default=false`,
      source: "openlibrary",
      title: d.title,
      author: d.author_name?.[0],
      year: d.first_publish_year,
    });
  }
  return out;
}

interface GoogleVolume {
  volumeInfo?: {
    title?: string;
    authors?: string[];
    publishedDate?: string;
    imageLinks?: { thumbnail?: string; smallThumbnail?: string };
  };
}

export function googleBooksUrl(title: string, author: string): string {
  const parts = [`intitle:${title}`];
  if (author) parts.push(`inauthor:${author}`);
  const q = new URLSearchParams({ q: parts.join(" "), maxResults: "10", printType: "books" });
  return `https://www.googleapis.com/books/v1/volumes?${q.toString()}`;
}

export function parseGoogleBooks(json: unknown): CoverCandidate[] {
  const items = (json as { items?: GoogleVolume[] })?.items;
  if (!Array.isArray(items)) return [];
  const out: CoverCandidate[] = [];
  for (const it of items) {
    const info = it?.volumeInfo;
    const raw = info?.imageLinks?.thumbnail ?? info?.imageLinks?.smallThumbnail;
    if (!raw) continue;
    let url: URL;
    try {
      url = new URL(raw.replace(/^http:/, "https:"));
    } catch {
      continue;
    }
    if (url.protocol !== "https:") continue;
    url.searchParams.delete("edge"); // drops the page-curl effect
    const year = Number.parseInt(info?.publishedDate?.slice(0, 4) ?? "", 10);
    out.push({
      url: url.toString(),
      source: "google",
      title: info?.title,
      author: info?.authors?.[0],
      year: Number.isFinite(year) ? year : undefined,
    });
  }
  return out;
}

/** Open Library's large scans first, then Google's; no repeats; a handful at most. */
export function mergeCovers(...lists: CoverCandidate[][]): CoverCandidate[] {
  const seen = new Set<string>();
  const out: CoverCandidate[] = [];
  for (const list of lists) {
    for (const c of list) {
      if (seen.has(c.url)) continue;
      seen.add(c.url);
      out.push(c);
      if (out.length >= MAX) return out;
    }
  }
  return out;
}

export interface CoverLookup {
  covers: CoverCandidate[];
  /** False when no source could be reached, so the answer says nothing yet. */
  reached: boolean;
}

/** Browser helper: ask our own server for cover candidates. Never throws. */
export async function findCovers(title: string, author: string, signal?: AbortSignal): Promise<CoverLookup> {
  const t = cleanQuery(title);
  if (t.length < 2) return { covers: [], reached: true };
  try {
    const q = new URLSearchParams({ title: t, author: cleanQuery(author) });
    const res = await fetch(`/api/covers?${q.toString()}`, { signal });
    if (!res.ok) return { covers: [], reached: false };
    const data = (await res.json()) as { covers?: unknown; reached?: unknown };
    const covers = Array.isArray(data.covers)
      ? data.covers.filter((c): c is CoverCandidate => !!c && typeof (c as CoverCandidate).url === "string")
      : [];
    return { covers, reached: data.reached !== false };
  } catch {
    return { covers: [], reached: false };
  }
}

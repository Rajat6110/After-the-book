import {
  cleanQuery,
  googleBooksUrl,
  mergeCovers,
  openLibraryUrl,
  parseGoogleBooks,
  parseOpenLibrary,
  type CoverCandidate,
} from "@/lib/covers";

const HEADERS = { "User-Agent": "AfterTheBook/1.0 (reading journal)", Accept: "application/json" };

async function fetchJson(url: string): Promise<unknown> {
  const res = await fetch(url, {
    headers: HEADERS,
    signal: AbortSignal.timeout(6000),
    next: { revalidate: 60 * 60 * 24 * 7 },
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

/** Run one source; null means the source couldn't be reached at all. */
async function safely(fn: () => Promise<CoverCandidate[]>): Promise<CoverCandidate[] | null> {
  try {
    return await fn();
  } catch {
    return null;
  }
}

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const title = cleanQuery(params.get("title"));
  const author = cleanQuery(params.get("author"));
  if (title.length < 2) {
    return Response.json({ covers: [] }, { status: 400 });
  }

  const [openLibrary, google] = await Promise.all([
    safely(async () => parseOpenLibrary(await fetchJson(openLibraryUrl(title, author)))),
    safely(async () => parseGoogleBooks(await fetchJson(googleBooksUrl(title, author)))),
  ]);

  // "reached" tells the app whether an empty answer means "no cover exists"
  // or "try again later", so it never gives up on a book because of a blip.
  const reached = openLibrary !== null || google !== null;
  return Response.json(
    { covers: mergeCovers(openLibrary ?? [], google ?? []), reached },
    {
      headers: {
        "Cache-Control": reached ? "public, s-maxage=604800, stale-while-revalidate=86400" : "no-store",
      },
    }
  );
}

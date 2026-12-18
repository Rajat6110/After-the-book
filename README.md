# AfterTheBook

*What stays after the last page.*

A quiet, private reading journal. Keep the books you read, the sentences you
want to carry, the things you learned, and what stayed with you after you
finished. Everything lives in your own browser — no account, no server.

## What you can do

- **Reading Room** (`/`) — a calm home page: what you're reading now, what you
  recently kept, a book from your shelf and a sentence to return to.
- **Library** (`/library`) — every book, filtered by where it sits (reading,
  want to read, finished, set aside), searchable and sortable.
- **A book's page** (`/book/[id]`) — status, rating, progress, favourite, your
  note, two reflections ("in my own words" and "what stayed after the last
  page"), and the sentences and learnings from that book. Everything edits in
  place.
- **Add or edit a book** (`/book/new`, `/book/[id]/edit`) — only title and
  author are required; a typographic cover is drawn when there's no image.
- **Sentences Kept** (`/quotes`) — the anthology of every kept sentence, with
  search and a filter by book.
- **Things Learned** (`/learnings`) — learnings grouped by book.
- **Favorites** (`/favorites`) — the books and sentences you marked with a heart.
- **Settings** (`/settings`) — your name for the greeting, backups (download and
  restore a JSON file) and a way to start fresh.

## Running it

Needs Node.js 20.9 or newer.

```bash
npm install
npm run dev        # http://localhost:3000
```

Production build:

```bash
npm run build
npm run start
```

## Checks

```bash
npm run lint       # ESLint (Next.js rules)
npm run typecheck  # TypeScript
npm test           # unit tests (Vitest) for the data layer and storage
npx playwright install chromium   # once
npm run build && npx playwright test   # browser tests + screenshots
```

The browser tests walk through the whole journal and save full-page
screenshots of every screen (desktop and mobile) to `screenshots/`. On GitHub,
the CI workflow runs all of the above on every push and keeps the screenshots
as a downloadable artifact.

## How it's built

- Next.js (App Router), React, TypeScript, Tailwind CSS.
- `lib/types.ts` — the data shapes (books, sentences, learnings, profile).
- `lib/library.ts` — every change to the library as a small pure function,
  plus cleaning of saved or imported data. Unit-tested.
- `lib/storage.ts` — one `localStorage` key, guarded parsing, backups.
- `lib/LibraryContext.tsx` — React context that holds the library, saves it
  shortly after each change and immediately when the tab is hidden or closed,
  and keeps two open tabs in step.
- `components/` — the sidebar and mobile navigation, the book cover, forms and
  the small shared UI pieces.

### Your data

The library is stored only in the browser you use it in (key
`afterthebook:v1`). Clearing site data removes it, and it doesn't sync between
devices — use **Settings → Download a backup** to keep a copy, and **Restore
from a backup** to bring it back or move it.

# AfterTheBook

*What stays after the last page.*

A quiet, private reading journal. Keep the books you read, the sentences you
want to carry, the things you learned, and what stayed with you after you
finished. Your journal lives in your own browser — no account, no database.

## What you can do

- **The front page** (`/`) — a ten-second, lamp-lit film: a book opens, its
  pages turn, and the title *AfterTheBook* writes itself in with the line
  "What stays after the last page." Phones get a tall cut, wider screens a
  wide one. "Enter your library" appears as the film settles; "Skip intro" is
  there from the start. With reduced motion turned on, the closing frame shows
  instead of the film.
- **Reading Room** (`/room`) — a calm home page: what you're reading now, what you
  recently kept, a book from your shelf and a sentence to return to.
- **Library** (`/library`) — every book, filtered by where it sits (reading,
  want to read, finished, set aside), searchable and sortable.
- **A book's page** (`/book/[id]`) — status, rating, progress, favourite, your
  note, two reflections ("in my own words" and "what stayed after the last
  page"), and the sentences and learnings from that book. Everything edits in
  place.
- **Add or edit a book** (`/book/new`, `/book/[id]/edit`) — only title and
  author are required. As you type, the real cover is found online (Open
  Library first, then Google Books) and filled in; you can pick another
  edition, paste your own image link, or keep the drawn cover. Books added
  before covers existed get theirs looked up quietly in the background, once.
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

## Motion

Built with [Motion](https://motion.dev) (`motion/react`): pages fade and rise
in, sections appear as you scroll, the current book turns onto the desk, the
progress line fills, shelves rearrange smoothly when you filter or sort, books
tilt toward you on hover, and the navigation mark glides between items. All of
it follows the device's "reduce motion" setting.

## The intro film

The film is made by `scripts/intro/render_intro.py` (Python with Pillow and
NumPy, encoded with ffmpeg) and saved in `public/intro/` as MP4 (H.264) and
WebM (VP9), wide (1920×1080) and tall (1080×1920), plus a still of the last
frame. To make it again:

```bash
pip install pillow numpy          # and have ffmpeg on your PATH
# fonts: Fraunces.ttf and Fraunces-Italic.ttf (Google Fonts) and Inter-Medium.otf
python3 scripts/intro/render_intro.py --fonts path/to/fonts --out public/intro --orientation landscape
python3 scripts/intro/render_intro.py --fonts path/to/fonts --out public/intro --orientation portrait
```

## Deploying

It's a standard Next.js app, so it deploys to Vercel as is: import the
repository, keep the defaults, and every push to `master` goes live. The cover
lookup (`/api/covers`) runs as a small server function and caches answers for a
week.

## How it's built

- Next.js (App Router), React, TypeScript, Tailwind CSS, Motion.
- `app/page.tsx` + `components/IntroFilm.tsx` — the front page film.
- `app/(journal)/` — every journal page, sharing the sidebar layout and a page
  transition (`template.tsx`).
- `lib/covers.ts` + `app/api/covers/route.ts` — finding real covers.
  `components/CoverFinder.tsx` backfills covers for older books.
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

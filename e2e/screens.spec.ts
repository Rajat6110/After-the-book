import { expect, test, type Page } from "@playwright/test";
import { SAMPLE_LIBRARY } from "./sample-library";

// Full-page pictures of every screen, filled with the sample library.
// CI keeps them as a downloadable "screenshots" artifact.

const SCREENS: { name: string; path: string; ready: string }[] = [
  { name: "01-reading-room", path: "/room", ready: "Currently reading" },
  { name: "02-library", path: "/library", ready: "The Shelf" },
  { name: "03-book", path: "/book/book_meditations", ready: "In my own words" },
  { name: "04-sentences-kept", path: "/quotes", ready: "An Anthology" },
  { name: "05-things-learned", path: "/learnings", ready: "Collected slowly" },
  { name: "06-favorites", path: "/favorites", ready: "Kept Close" },
  { name: "07-add-a-book", path: "/book/new", ready: "Add to the shelf" },
  { name: "08-settings", path: "/settings", ready: "Your room" },
];

/** Scroll through the page so everything that appears on scroll has appeared, then wait for pictures. */
async function settle(page: Page) {
  await page.evaluate(async () => {
    const step = Math.max(200, Math.floor(window.innerHeight * 0.6));
    for (let y = 0; y < document.body.scrollHeight; y += step) {
      window.scrollTo(0, y);
      await new Promise((r) => setTimeout(r, 120));
    }
    window.scrollTo(0, document.body.scrollHeight);
    await new Promise((r) => setTimeout(r, 300));
    window.scrollTo(0, 0);
    await document.fonts.ready;
  });
  await page
    .waitForFunction(() => Array.from(document.images).every((img) => img.complete), undefined, { timeout: 10_000 })
    .catch(() => undefined);
  await page.waitForTimeout(900);
}

// Real covers, found the same way the app finds them, once for the whole run.
let library: typeof SAMPLE_LIBRARY | null = null;

test.describe("screens", () => {
  test.beforeEach(async ({ page, request }) => {
    if (!library) {
      const books = await Promise.all(
        SAMPLE_LIBRARY.books.map(async (book) => {
          const res = await request
            .get(`/api/covers?${new URLSearchParams({ title: book.title, author: book.author })}`)
            .catch(() => null);
          const data = res && res.ok() ? ((await res.json()) as { covers?: { url: string }[] }) : {};
          const url = data.covers?.[0]?.url;
          console.log(`cover for ${book.title}: ${url ?? "none (drawn cover)"}`);
          return { ...book, coverUrl: url, coverChecked: true };
        })
      );
      library = { ...SAMPLE_LIBRARY, books };
    }
    await page.addInitScript((data) => {
      window.localStorage.setItem("afterthebook:v1", JSON.stringify(data));
    }, library);
    await page.emulateMedia({ reducedMotion: "reduce" });
  });

  for (const screen of SCREENS) {
    test(screen.name, async ({ page }, info) => {
      await page.goto(screen.path);
      await expect(page.getByText(screen.ready).first()).toBeVisible();
      await settle(page);
      await page.screenshot({
        path: `screenshots/${info.project.name}/${screen.name}.png`,
        fullPage: true,
      });
    });
  }

  test("empty reading room", async ({ page }, info) => {
    await page.addInitScript(() => window.localStorage.removeItem("afterthebook:v1"));
    await page.goto("/room");
    await expect(page.getByText("Between stories.")).toBeVisible();
    await settle(page);
    await page.screenshot({ path: `screenshots/${info.project.name}/00-empty-reading-room.png`, fullPage: true });
  });
});

test.describe("film", () => {
  test("front page film", async ({ page }, info) => {
    await page.goto("/");
    // Mid-film, while the title writes itself in.
    await page.waitForTimeout(5600);
    await page.screenshot({ path: `screenshots/${info.project.name}/10-intro-title.png` });
    // The end: title, line, and the way in.
    await expect(page.getByRole("link", { name: "Enter your library" })).toBeVisible({ timeout: 15_000 });
    await page.waitForTimeout(1200);
    await page.screenshot({ path: `screenshots/${info.project.name}/11-intro-end.png` });
  });
});

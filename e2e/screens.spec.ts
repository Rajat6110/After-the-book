import { expect, test } from "@playwright/test";
import { SAMPLE_LIBRARY } from "./sample-library";

// Full-page pictures of every screen, filled with the sample library.
// CI keeps them as a downloadable "screenshots" artifact.

const SCREENS: { name: string; path: string; ready: string }[] = [
  { name: "01-reading-room", path: "/", ready: "Currently reading" },
  { name: "02-library", path: "/library", ready: "The Shelf" },
  { name: "03-book", path: "/book/book_meditations", ready: "In my own words" },
  { name: "04-sentences-kept", path: "/quotes", ready: "An Anthology" },
  { name: "05-things-learned", path: "/learnings", ready: "Collected slowly" },
  { name: "06-favorites", path: "/favorites", ready: "Kept Close" },
  { name: "07-add-a-book", path: "/book/new", ready: "Add to the shelf" },
  { name: "08-settings", path: "/settings", ready: "Your room" },
];

test.describe("screens", () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript((data) => {
      window.localStorage.setItem("afterthebook:v1", JSON.stringify(data));
    }, SAMPLE_LIBRARY);
    await page.emulateMedia({ reducedMotion: "reduce" });
  });

  for (const screen of SCREENS) {
    test(screen.name, async ({ page }, info) => {
      await page.goto(screen.path);
      await expect(page.getByText(screen.ready).first()).toBeVisible();
      await page.evaluate(() => document.fonts.ready);
      await page.screenshot({
        path: `screenshots/${info.project.name}/${screen.name}.png`,
        fullPage: true,
      });
    });
  }

  test("empty reading room", async ({ page }, info) => {
    await page.addInitScript(() => window.localStorage.removeItem("afterthebook:v1"));
    await page.goto("/");
    await expect(page.getByText("Between stories.")).toBeVisible();
    await page.screenshot({ path: `screenshots/${info.project.name}/00-empty-reading-room.png`, fullPage: true });
  });
});

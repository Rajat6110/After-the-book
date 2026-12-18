import { expect, test } from "@playwright/test";

const SITE = "https://after-the-book-sepia.vercel.app";

test("live: film, room, cover search", async ({ page, request }) => {
  for (const path of ["/", "/room", "/library", "/intro/intro-landscape.mp4", "/intro/intro-portrait.webm"]) {
    const res = await request.get(SITE + path);
    console.log(`LIVE ${path} -> ${res.status()} ${res.headers()["content-type"]}`);
  }
  const covers = await request.get(`${SITE}/api/covers?title=Walden&author=Henry%20David%20Thoreau`);
  console.log(`LIVE covers -> ${covers.status()} ${(await covers.text()).slice(0, 300)}`);

  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto(SITE + "/");
  await expect(page.getByRole("link", { name: "Enter your library" })).toBeVisible({ timeout: 20_000 });
  await page.waitForTimeout(1500);
  await page.screenshot({ path: "../live-shots/live-intro.png" });

  await page.goto(SITE + "/book/new");
  await page.getByLabel("Title", { exact: true }).fill("The Old Man and the Sea");
  await page.getByLabel("Author", { exact: true }).fill("Ernest Hemingway");
  await expect(page.getByRole("radiogroup", { name: "Choose a cover" })).toBeVisible({ timeout: 20_000 });
  await page.waitForTimeout(2500);
  await page.screenshot({ path: "../live-shots/live-add-book.png" });
});

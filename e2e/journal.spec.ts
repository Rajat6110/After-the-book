import { expect, test } from "@playwright/test";

// The whole journal, start to finish, the way a reader would use it.
test.describe("reading journal", () => {
  test.skip(({ isMobile }) => isMobile, "Covered once, on desktop.");

  test("add a book, keep a sentence and a learning, reflect, edit, remove", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { name: "Your Library" })).toBeVisible();

    // Add a book from the sidebar.
    await page.getByRole("link", { name: "Add a Book", exact: true }).click();
    await expect(page).toHaveURL(/\/book\/new$/);
    await page.getByLabel("Title", { exact: true }).fill("Walden");
    await page.getByLabel("Author", { exact: true }).fill("Henry David Thoreau");
    await page.getByRole("button", { name: "Reading", exact: true }).click();
    await page.getByLabel("Page you're on").fill("40");
    await page.getByLabel("Total pages").fill("352");
    await page.getByRole("button", { name: "Place it on the shelf" }).click();

    // Lands on the book's own page.
    await expect(page).toHaveURL(/\/book\/book_/);
    await expect(page.getByRole("heading", { level: 1, name: "Walden" })).toBeVisible();
    await expect(page.getByText("Page 40 of 352 · 11%")).toBeVisible();

    // Keep a sentence.
    await page.getByRole("button", { name: "Keep a sentence" }).click();
    await page.getByLabel("The sentence").fill("Simplify, simplify.");
    await page.getByLabel("Page", { exact: true }).fill("88");
    await page.getByRole("button", { name: "Keep this sentence" }).click();
    await expect(page.getByText("“Simplify, simplify.”")).toBeVisible();

    // Write down a learning.
    await page.getByRole("button", { name: "Add a learning" }).click();
    await page.getByLabel("What you learned").fill("Owning less leaves more time.");
    await page.getByRole("button", { name: "Keep this", exact: true }).click();
    await expect(page.getByText("Owning less leaves more time.")).toBeVisible();

    // Reflect in your own words.
    await page.getByRole("button", { name: "What was this book about, as you'd tell a friend?" }).click();
    await page.getByLabel("In my own words").fill("A man lives in a cabin to see what he really needs.");
    await page.getByRole("button", { name: "Save", exact: true }).click();
    await expect(page.getByText("A man lives in a cabin to see what he really needs.")).toBeVisible();

    // Keep it close.
    await page.getByRole("button", { name: "Add to favorites" }).first().click();

    // Everything survives a reload (it lives in the browser).
    await page.reload();
    await expect(page.getByText("“Simplify, simplify.”")).toBeVisible();
    await expect(page.getByText("Owning less leaves more time.")).toBeVisible();

    // It shows up on every shelf.
    await page.goto("/");
    await expect(page.getByRole("link", { name: "Walden" }).first()).toBeVisible();
    await expect(page.getByText("“Simplify, simplify.”").first()).toBeVisible();
    await page.goto("/quotes");
    await expect(page.getByText("“Simplify, simplify.”")).toBeVisible();
    await page.goto("/learnings");
    await expect(page.getByText("Owning less leaves more time.")).toBeVisible();
    await page.goto("/favorites");
    await expect(page.getByRole("link", { name: "Open Walden" })).toBeVisible();
    await page.goto("/library");
    await page.getByRole("link", { name: "Open Walden" }).click();

    // Edit details.
    await page.getByRole("link", { name: "Edit details" }).click();
    await page.getByLabel("Title", { exact: true }).fill("Walden; or, Life in the Woods");
    await page.getByRole("button", { name: "Save changes" }).click();
    await expect(page.getByRole("heading", { level: 1, name: "Walden; or, Life in the Woods" })).toBeVisible();

    // Remove it, with its notes.
    await page.getByRole("button", { name: "Remove this book" }).click();
    await page.getByRole("button", { name: "Remove it and its 2 notes?" }).click();
    await expect(page).toHaveURL(/\/library$/);
    await expect(page.getByText("No books here yet.")).toBeVisible();
    await page.goto("/quotes");
    await expect(page.getByText("No sentences kept yet.")).toBeVisible();
  });

  test("a book needs a title and an author", async ({ page }) => {
    await page.goto("/book/new");
    await page.getByRole("button", { name: "Place it on the shelf" }).click();
    await expect(page.getByText("A book needs a title.")).toBeVisible();
    await expect(page.getByText("Who wrote it?")).toBeVisible();
    await expect(page).toHaveURL(/\/book\/new$/);
  });

  test("your name appears in the greeting", async ({ page }) => {
    await page.goto("/settings");
    await page.getByLabel("Your name").fill("Amitesh");
    await page.getByRole("button", { name: "Save", exact: true }).click();
    await page.goto("/");
    await expect(page.getByRole("heading", { name: "Amitesh’s Library" })).toBeVisible();
    await expect(page.getByText(/^Good (morning|afternoon|evening|night)\.$/)).toBeVisible();
  });
});

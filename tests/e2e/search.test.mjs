// Search dialog: keyboard shortcut, results from full article text, navigation, focus handling, mobile.
import { after, before, describe, it } from "node:test";
import assert from "node:assert/strict";
import { SETUP, openPage, start } from "./helpers.mjs";

let env;
before(async () => {
  env = await start();
});
after(async () => {
  await env.stop();
});

const results = (page) => page.locator('[role="listbox"] [role="option"]');
// Suggestions are shown for an empty query, so "an option exists" does not mean the typed query was processed:
// wait for the live "N results" status that only appears once real results are rendered.
const typed = async (page, query) => {
  await page.keyboard.type(query, { delay: 15 });
  await page
    .getByRole("dialog")
    .getByText(/^\d+ results?$/)
    .waitFor();
};

describe("search", () => {
  it("opens with / (not while typing), shows suggestions, and Escape closes it returning focus to the trigger", async () => {
    const { ctx, page, problems } = await openPage(env, "/weblog/");
    await page.keyboard.press("/");
    const dialog = page.getByRole("dialog");
    await dialog.waitFor();
    assert.equal(
      await page.locator('input[role="combobox"]').evaluate((e) => e === document.activeElement),
      true,
    );
    assert.match(await dialog.innerText(), /All writing[\s\S]*API Gateway 101/);
    await page.keyboard.type("a/b");
    assert.equal(
      await page.locator('input[role="combobox"]').inputValue(),
      "a/b",
      "typing / inside the field must not be swallowed",
    );
    await page.keyboard.press("Escape");
    await dialog.waitFor({ state: "hidden" });
    // Radix restores focus to the trigger just after unmount: wait for it instead of sampling the instant the dialog hides
    await page.waitForFunction(
      () => {
        const t = [...document.querySelectorAll("button")].find((b) =>
          /^Search/.test(b.getAttribute("aria-label") ?? b.textContent ?? ""),
        );
        return !!t && t === document.activeElement;
      },
      undefined,
      { timeout: 5000 },
    );
    assert.deepEqual(problems(), []);
    await ctx.close();
  });

  const cases = [
    ["kong", /Setting up an API Gateway|Introduction to API Gateway/],
    ["Yeoman", /Extension Pack for VSCode/], // a word that only appears deep inside an article body
    ["Postman", /Setting up an API Gateway/],
    ["travis", /#travis/],
    ["privacy", /Terms and policies/],
    ["API Gateway 101", /Series/],
  ];
  for (const [query, expected] of cases) {
    it(`finds "${query}" through article/series/topic/page text`, async () => {
      const { ctx, page } = await openPage(env, "/weblog/");
      await page.keyboard.press("/");
      await typed(page, query);
      assert.match(await page.getByRole("dialog").innerText(), expected);
      await ctx.close();
    });
  }

  it("navigates with ArrowDown + Enter to the right URL under /weblog/, closes, and the article renders", async () => {
    const { ctx, page, problems } = await openPage(env, "/weblog/");
    await page.keyboard.press("/");
    await typed(page, "Postman");
    await page.keyboard.press("Enter");
    await page.waitForURL(`**${SETUP}`);
    assert.equal(await page.getByRole("dialog").count(), 0);
    await page
      .locator("h1")
      .filter({ hasText: /API Gateway/ })
      .waitFor();
    assert.deepEqual(problems(), []);
    await ctx.close();
  });

  it("selects results with the arrow keys (aria-activedescendant follows)", async () => {
    const { ctx, page } = await openPage(env, "/weblog/");
    await page.keyboard.press("/");
    await typed(page, "gateway");
    await results(page).nth(1).waitFor();
    const input = page.locator('input[role="combobox"]');
    const first = await input.getAttribute("aria-activedescendant");
    await page.keyboard.press("ArrowDown");
    assert.notEqual(await input.getAttribute("aria-activedescendant"), first);
    await ctx.close();
  });

  it("says so when nothing matches", async () => {
    const { ctx, page } = await openPage(env, "/weblog/");
    await page.keyboard.press("/");
    await page.keyboard.type("zzzzqqqq", { delay: 15 });
    assert.match(await page.getByRole("dialog").innerText(), /No results for/);
    await ctx.close();
  });

  it("works by tap on a phone-sized screen and does not overflow", async () => {
    const { ctx, page } = await openPage(env, "/weblog/", { width: 390, height: 844 });
    await page.getByRole("button", { name: /^Search/ }).click();
    await typed(page, "kong");
    const box = await page.getByRole("dialog").boundingBox();
    assert.ok(box.x >= 0 && box.x + box.width <= 390, "dialog fits the viewport");
    await results(page).first().click();
    await page.waitForURL((u) => u.pathname !== "/weblog/" && u.pathname.startsWith("/weblog/"));
    assert.equal(await page.getByRole("dialog").count(), 0);
    await page.locator("h1").first().waitFor();
    await ctx.close();
  });

  describe("filter buttons", () => {
    const tabs = (page) => page.getByRole("group", { name: "Filter results by type" });
    it("show a count per type and filter the results when clicked", async () => {
      const { ctx, page } = await openPage(env, "/weblog/");
      await page.keyboard.press("/");
      await typed(page, "kong");
      const group = tabs(page);
      const all = group.getByRole("button", { name: /^All \d+$/ });
      assert.equal(await all.getAttribute("aria-pressed"), "true");
      const total = await results(page).count();
      assert.ok(total >= 3, "kong matches several types");
      const articles = group.getByRole("button", { name: /^Articles \d+$/ });
      await articles.click();
      assert.equal(await articles.getAttribute("aria-pressed"), "true");
      const labels = await results(page).evaluateAll((els) =>
        els.map((e) => e.querySelector("span.text-xs")?.textContent?.trim()),
      );
      assert.ok(labels.length > 0 && labels.every((l) => l === "Article"), labels.join());
      assert.ok(labels.length < total, "the tab narrows the list");
      // the live status follows the selected tab
      assert.match(
        await page
          .getByRole("dialog")
          .getByText(/^\d+ results?$/)
          .innerText(),
        new RegExp(`^${labels.length} result`),
      );
      await all.click();
      assert.equal(await results(page).count(), total);
      await ctx.close();
    });

    it("keep the keyboard working after narrowing: Enter opens the first remaining result", async () => {
      const { ctx, page } = await openPage(env, "/weblog/");
      await page.keyboard.press("/");
      await typed(page, "kong");
      await page.keyboard.press("ArrowDown");
      await page.keyboard.press("ArrowDown");
      // narrow to the one subject: the highlighted position must not point past the end of the shorter list
      await tabs(page)
        .getByRole("button", { name: /^Subjects 1$/ })
        .click();
      const input = page.locator('input[role="combobox"]');
      await page.waitForFunction(
        () =>
          document
            .querySelector('input[role="combobox"]')
            ?.getAttribute("aria-activedescendant") === "search-opt-0",
        undefined,
        { timeout: 5000 },
      );
      assert.equal(
        await input.getAttribute("aria-activedescendant"),
        "search-opt-0",
        "the first result is highlighted",
      );
      await page.keyboard.press("Enter");
      await page.waitForURL(/\/weblog\/\?view=subjects&subject=systems$/);
      await ctx.close();
    });

    it("dim a type that has no results", async () => {
      const { ctx, page } = await openPage(env, "/weblog/");
      await page.keyboard.press("/");
      await typed(page, "travis");
      assert.equal(
        await tabs(page)
          .getByRole("button", { name: /^Books 0$/ })
          .isDisabled(),
        true,
      );
      await ctx.close();
    });

    it("go back to All when the selected type has no results for a new query", async () => {
      const { ctx, page } = await openPage(env, "/weblog/");
      await page.keyboard.press("/");
      await typed(page, "kong");
      await tabs(page)
        .getByRole("button", { name: /^Topics \d+$/ })
        .click();
      await page.locator('input[role="combobox"]').fill("kafka");
      await page
        .getByRole("dialog")
        .getByText(/^\d+ results?$/)
        .waitFor();
      assert.equal(
        await tabs(page)
          .getByRole("button", { name: /^All \d+$/ })
          .getAttribute("aria-pressed"),
        "true",
      );
      await ctx.close();
    });
  });

  it("finds a subject and opens it in the Subjects view, expanded", async () => {
    const { ctx, page, problems } = await openPage(env, "/weblog/");
    await page.keyboard.press("/");
    await typed(page, "developer tools");
    await page
      .getByRole("group", { name: "Filter results by type" })
      .getByRole("button", { name: /^Subjects \d+$/ })
      .click();
    await page.keyboard.press("Enter");
    await page.waitForURL(/\/weblog\/\?view=subjects&subject=developer-tools$/);
    const open = await page.locator("#subject-developer-tools details").evaluate((d) => d.open);
    assert.equal(open, true, "the subject is expanded");
    assert.equal(
      await page.locator("#subject-systems details").evaluate((d) => d.open),
      false,
      "other subjects stay closed",
    );
    assert.deepEqual(problems(), []);
    await ctx.close();
  });

  it("finds a book and opens its link in a new tab", async () => {
    const { ctx, page } = await openPage(env, "/weblog/");
    await page.keyboard.press("/");
    await typed(page, "Kafka");
    // the link goes to another site: answer it locally so the test needs no network
    await ctx.route(/^https:\/\/openlibrary\.org\//, (r) =>
      r.fulfill({ contentType: "text/html", body: "<title>stub</title>" }),
    );
    const popup = ctx.waitForEvent("page");
    await results(page).filter({ hasText: /Book/ }).first().click();
    const tab = await popup;
    assert.match(tab.url(), /^https:\/\/openlibrary\.org\//);
    assert.match(await page.url(), /\/weblog\/$/, "this page stays where it was");
    await ctx.close();
  });
});

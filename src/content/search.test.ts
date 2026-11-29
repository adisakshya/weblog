import { describe, it, expect } from "vitest";
import { search } from "./search";
import { searchIndex, posts, series } from "./content";

describe("content", () => {
  it("keeps exact original article URLs, including the historical api-ateway spelling", () => {
    const urls = posts.map((p) => p.url);
    for (const original of [
      "/weblog/2021/07/30/extension-pack-for-vscode-and-code-server.html",
      "/weblog/2022/02/01/introduction-to-api-gateway.html",
      "/weblog/2022/07/16/setting-up-an-api-ateway-for-your-microservices.html",
    ])
      expect(urls).toContain(original);
  });
  it("orders API Gateway 101 as Introduction then Setup", () => {
    expect(series[0]!.posts.slice(0, 2).map((p) => p.slug)).toEqual([
      "introduction-to-api-gateway",
      "setting-up-an-api-ateway-for-your-microservices",
    ]);
  });
  it("renders the Setup article's Contribution section once", () => {
    const p = posts.find((p) => p.slug.startsWith("setting-up"))!;
    expect(p.headings.filter((h) => h.text === "Contribution")).toHaveLength(1);
  });
});

describe("search", () => {
  it("matches body text case-insensitively", () => {
    expect(search(searchIndex, "KONGA").some((h) => h.doc.url.includes("setting-up"))).toBe(true);
  });
  it("requires all words in multiword queries", () => {
    expect(search(searchIndex, "travis kong")).toHaveLength(0);
  });
  it("finds the series page", () => {
    expect(search(searchIndex, "api gateway 101")[0]!.doc.kind).toBe("Series");
  });
  it("returns nothing for a nonsense query", () => {
    expect(search(searchIndex, "zzqxw")).toHaveLength(0);
  });
});

describe("search across all content", () => {
  const kinds = new Set(searchIndex.map((d) => d.kind));
  it("indexes every type of content", () => {
    for (const k of ["Article", "Subject", "Topic", "Series", "Book", "Video", "Page"])
      expect(kinds.has(k as never)).toBe(true);
  });
  it("finds a subject by name and sends it to the Subjects view with that subject open", () => {
    const hit = search(searchIndex, "developer tools").find((h) => h.doc.kind === "Subject")!;
    expect(hit.doc.url).toBe("/weblog/?view=subjects&subject=developer-tools");
  });
  it("finds a subject by one of its articles", () => {
    expect(search(searchIndex, "python memory").some((h) => h.doc.kind === "Subject")).toBe(true);
  });
  it("finds books by title or author as external links, and videos by title or creator on this site", () => {
    const book = search(searchIndex, "Kafka").find((h) => h.doc.kind === "Book")!;
    expect(book.doc.external).toBe(true);
    expect(book.doc.url).toMatch(/^https:\/\//);
    const video = search(searchIndex, "Veritasium").find((h) => h.doc.kind === "Video")!;
    expect(video.doc.external).toBeUndefined();
    expect(video.doc.url).toMatch(/^\/weblog\/#video-[\w-]{11}$/);
  });
  it("only books are external; everything else, videos included, stays on this site", () => {
    for (const d of searchIndex) expect(d.external === true).toBe(d.kind === "Book");
    for (const d of searchIndex.filter((d) => !d.external))
      expect(d.url.startsWith("/weblog/")).toBe(true);
  });
  it("has one topic result per tag, with an article count", () => {
    const topics = searchIndex.filter((d) => d.kind === "Topic");
    expect(topics.length).toBeGreaterThan(5);
    expect(topics.find((t) => t.title === "#kong")!.summary).toMatch(/^\d+ articles? tagged kong$/);
  });
});

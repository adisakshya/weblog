import { describe, it, expect } from "vitest";
import { buildPost, homeLayout, pickFeatured, posts, featuredPost, isFeatured } from "./content";
import { drafts } from "./drafts";

const post = (date: string, slug: string, featured = false) =>
  buildPost(
    `/_posts/${date}-${slug}.md`,
    `---\ntitle: "${slug}"\ndate: ${date} 10:00:00 +0000\ntags: [x]\n${featured ? "featured: true\n" : ""}---\n\nBody.\n`,
  );

const a = post("2021-01-01", "a");
const b = post("2022-01-01", "b");
const c = post("2023-01-01", "c");
const d = post("2024-01-01", "d");
const urls = (l: { lead?: unknown; featured?: unknown; rest: unknown[] }) =>
  [l.lead, l.featured, ...l.rest].filter(Boolean).map((p) => (p as { url: string }).url);

describe("Featured post (#96)", () => {
  it("reads only a literal `featured: true`", () => {
    expect(post("2021-01-01", "t", true).featured).toBe(true);
    expect(a.featured).toBe(false);
    const quoted = buildPost(
      "/_posts/2021-01-01-q.md",
      `---\ntitle: q\ndate: 2021-01-01\nfeatured: "yes"\n---\n`,
    );
    expect(quoted.featured).toBe(false);
  });

  it("with none featured, the home layout is today's: newest leads, the rest follow in order", () => {
    const l = homeLayout([a, c, b, d]);
    expect(l.featured).toBeUndefined();
    expect(l.lead).toBe(d);
    expect(l.rest).toEqual([c, b, a]);
  });

  it("uses at most one featured post: the newest one wins", () => {
    const b2 = post("2022-01-01", "b", true);
    const c2 = post("2023-01-01", "c", true);
    expect(pickFeatured([a, b2, c2, d])).toBe(c2);
    const l = homeLayout([a, b2, c2, d]);
    expect(l.featured).toBe(c2);
    expect(l.rest.filter((p) => p.featured)).toEqual([b2]); // the older one is an ordinary card
  });

  it("shows Latest and Featured, and never the same post twice", () => {
    const b2 = post("2022-01-01", "b", true);
    const l = homeLayout([a, b2, c, d]);
    expect(l.lead).toBe(d);
    expect(l.featured).toBe(b2);
    expect(l.rest).toEqual([c, a]);
    expect(new Set(urls(l)).size).toBe(4);
  });

  it("when the featured post is the newest, the next-newest leads", () => {
    const d2 = post("2024-01-01", "d", true);
    const l = homeLayout([a, b, c, d2]);
    expect(l.lead).toBe(c);
    expect(l.featured).toBe(d2);
    expect(l.rest).toEqual([b, a]);
    expect(new Set(urls(l)).size).toBe(4);
  });

  it("a site whose only post is featured still has a lead and no duplicate", () => {
    const only = post("2024-01-01", "only", true);
    expect(urls(homeLayout([only]))).toEqual([only.url]);
  });

  it("the site has at most one Featured post, and it is a published post, never a draft", () => {
    expect(posts.filter(isFeatured).length).toBeLessThanOrEqual(1);
    if (featuredPost) expect(posts).toContain(featuredPost);
    for (const dr of drafts) expect(isFeatured(dr)).toBe(false);
  });
});

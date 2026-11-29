import { describe, it, expect } from "vitest";
import { buildPost, homeLayout, pickFeatured, posts, featuredPost, isFeatured } from "./content";
import { drafts } from "./drafts";
import featuredData from "../../_data/featured.json";

const post = (date: string, slug: string) =>
  buildPost(
    `/_posts/${date}-${slug}.md`,
    `---\ntitle: "${slug}"\ndate: ${date} 10:00:00 +0000\ntags: [x]\n---\n\nBody.\n`,
  );

const a = post("2021-01-01", "a");
const b = post("2022-01-01", "b");
const c = post("2023-01-01", "c");
const d = post("2024-01-01", "d");
const all = [a, c, b, d];
const shown = (l: ReturnType<typeof homeLayout>) =>
  [l.lead, l.featured, ...l.rest].filter((p) => p !== undefined).map((p) => p.url);

describe("Featured post (#96)", () => {
  it("picks the post named by slug, none for null, and fails loudly on an unknown slug", () => {
    expect(pickFeatured(all, "b")).toBe(b);
    expect(pickFeatured(all, null)).toBeUndefined();
    expect(pickFeatured(all, "")).toBeUndefined();
    expect(() => pickFeatured(all, "no-such-post")).toThrow(/not a published post/);
  });

  it("with none featured, the home layout is today's: newest leads, the rest follow in order", () => {
    const l = homeLayout(all, undefined);
    expect(l.featured).toBeUndefined();
    expect(l.lead).toBe(d);
    expect(l.rest).toEqual([c, b, a]);
  });

  it("shows Latest and Featured, and never the same post twice", () => {
    const l = homeLayout(all, b);
    expect(l.lead).toBe(d);
    expect(l.featured).toBe(b);
    expect(l.rest).toEqual([c, a]);
    expect(new Set(shown(l)).size).toBe(4);
  });

  it("when the featured post is the newest, the next-newest leads", () => {
    const l = homeLayout(all, d);
    expect(l.lead).toBe(c);
    expect(l.featured).toBe(d);
    expect(l.rest).toEqual([b, a]);
    expect(new Set(shown(l)).size).toBe(4);
  });

  it("a site whose only post is featured still has a lead and no duplicate", () => {
    expect(shown(homeLayout([a], a))).toEqual([a.url]);
  });

  it("the site has at most one Featured post, it is the one in _data/featured.json, and never a draft", () => {
    expect(posts.filter(isFeatured).length).toBe(featuredData.post ? 1 : 0);
    expect(featuredPost?.slug ?? null).toBe(featuredData.post);
    for (const dr of drafts) expect(isFeatured(dr)).toBe(false);
  });
});

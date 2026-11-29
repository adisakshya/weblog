import { Link } from "@tanstack/react-router";
import { formatDate, isFeatured, type Post } from "@/content/content";

/** The "Featured" label (#96): a plain label, not a link, in theme tokens only. */
export function FeaturedChip() {
  return <span className="j-chip j-featured">Featured</span>;
}

export function PostMeta({
  post,
  tags = true,
  allTags = false,
  featured = true,
}: {
  post: Post;
  tags?: boolean;
  allTags?: boolean;
  /** show the Featured chip on the featured post; off where the card already carries a "Featured" label */
  featured?: boolean;
}) {
  return (
    <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm j-muted">
      {featured && isFeatured(post) && <FeaturedChip />}
      <time dateTime={post.date}>{formatDate(post.date)}</time>
      <span aria-hidden="true">·</span>
      <span>{post.readingTime} min read</span>
      {tags &&
        (allTags ? post.tags : post.tags.slice(0, 3)).map((t) => (
          <Link key={t} to="/tags/$tag" params={{ tag: t }} className="j-chip">
            #{t}
          </Link>
        ))}
    </p>
  );
}

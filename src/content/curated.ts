import supplied from "../../_data/curated-content.json";

export type Book = {
  id: string;
  title: string;
  author: string;
  cover: string;
  url: string;
  thoughts?: string | null;
};
export type Video = {
  id: string;
  title: string;
  creator: string;
  thumbnail: string;
  url: string;
  thoughts?: string | null;
};
export const books: Book[] = supplied.books;
export const videos: Video[] = supplied.videos;
/** Covers and thumbnails live in public/curated/ and are served at /weblog/curated/<file>. To add an entry: put the image there and reference its file name in _data/curated-content.json (curated.test.ts checks every reference exists and is a real JPEG). */
export function curatedImage(filename: string): string {
  if (!/^[\w.-]+\.(jpe?g|png|webp)$/i.test(filename))
    throw new Error(`Invalid curated image name: ${filename}`);
  return `${import.meta.env.BASE_URL}curated/${filename}`;
}
export function personalThoughts(item: { thoughts?: string | null }): string | undefined {
  return item.thoughts?.trim() || undefined;
}

/**
 * The privacy-enhanced (youtube-nocookie) embed address for a curated YouTube link, or undefined when the link is not
 * a recognisable YouTube video (that entry then keeps linking out). The supplied start time (`t=1448s`, `t=90`) is kept.
 * The player is only requested after the reader presses play, so nothing from YouTube loads with the page.
 */
export function youtubeEmbed(url: string): string | undefined {
  let u: URL;
  try {
    u = new URL(url);
  } catch {
    return undefined;
  }
  const host = u.hostname.replace(/^(www|m)\./, "");
  let id: string | null = null;
  if (host === "youtube.com" || host === "youtube-nocookie.com") {
    id =
      u.pathname === "/watch"
        ? u.searchParams.get("v")
        : (u.pathname.match(/^\/(?:embed|shorts|live)\/([^/]+)/)?.[1] ?? null);
  } else if (host === "youtu.be") {
    id = u.pathname.slice(1);
  }
  if (!id || !/^[\w-]{11}$/.test(id)) return undefined;
  const t = u.searchParams.get("t") ?? u.searchParams.get("start");
  const hms = t?.match(/^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s?)?$/);
  const start = hms
    ? Number(hms[1] ?? 0) * 3600 + Number(hms[2] ?? 0) * 60 + Number(hms[3] ?? 0)
    : 0;
  const params = new URLSearchParams({ autoplay: "1", rel: "0" });
  if (start > 0) params.set("start", String(start));
  return `https://www.youtube-nocookie.com/embed/${id}?${params}`;
}
/** The on-site anchor of a curated video in Worth watching; search sends video results here instead of to YouTube. */
export const videoAnchor = (video: { id: string }) => `video-${video.id}`;

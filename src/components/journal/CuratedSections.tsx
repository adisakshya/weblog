import { useEffect, useRef, useState } from "react";
import { useLocation } from "@tanstack/react-router";
import { ExternalLink, Play } from "lucide-react";
import {
  books,
  videos,
  curatedImage,
  personalThoughts,
  youtubeEmbed,
  videoAnchor,
  type Video,
} from "@/content/curated";

function Thoughts({ item }: { item: { thoughts?: string | null } }) {
  const thoughts = personalThoughts(item);
  return thoughts ? <p className="mt-2 text-sm j-muted">{thoughts}</p> : null;
}

/**
 * A curated video plays here, in place of its thumbnail, instead of sending the reader to YouTube. Until play is
 * pressed the card is the static thumbnail (prerendered, no third-party request); the youtube-nocookie player is only
 * requested on press. A link that is not a YouTube video keeps opening in a new tab.
 */
function VideoCard({ video }: { video: Video }) {
  const embed = youtubeEmbed(video.url);
  const hash = useLocation({ select: (l) => l.hash });
  const [playing, setPlaying] = useState(false);
  // a search result (or a shared link) for this video lands on its anchor: bring the card into view and put focus on
  // its play button, but never load the player without a press (AGENTS.md: nothing from YouTube before play)
  const playButton = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (hash !== videoAnchor(video)) return;
    document.getElementById(videoAnchor(video))?.scrollIntoView({ block: "center" });
    playButton.current?.focus({ preventScroll: true });
  }, [hash, video]);

  const thumbnail = (
    <div className="j-video-thumbnail">
      <img src={curatedImage(video.thumbnail)} alt="" loading="lazy" />
      <span className="j-video-play" aria-hidden="true">
        <Play size={18} fill="currentColor" />
      </span>
    </div>
  );
  const caption = (
    <>
      <h3 className="mt-3 font-semibold leading-snug group-hover:underline">{video.title}</h3>
      <p className="mt-1 text-sm j-muted">{video.creator}</p>
    </>
  );

  if (!embed)
    return (
      <a href={video.url} target="_blank" rel="noopener noreferrer" className="plain group block">
        {thumbnail}
        {caption}
      </a>
    );
  return (
    <div className="group">
      {playing ? (
        <div className="j-video-player">
          <iframe
            src={embed}
            title={`${video.title} (video player)`}
            allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
            allowFullScreen
            referrerPolicy="strict-origin-when-cross-origin"
          />
        </div>
      ) : (
        <button
          ref={playButton}
          type="button"
          className="plain block w-full cursor-pointer text-left"
          onClick={() => setPlaying(true)}
          aria-label={`Play ${video.title} by ${video.creator} here`}
        >
          {thumbnail}
        </button>
      )}
      {caption}
      <a
        href={video.url}
        target="_blank"
        rel="noopener noreferrer"
        className="mt-1 inline-flex items-center gap-1 text-sm j-muted"
      >
        Watch on YouTube <ExternalLink size={12} aria-hidden="true" />
        <span className="sr-only">(opens in a new tab)</span>
      </a>
    </div>
  );
}

export function CuratedSections() {
  return (
    <>
      <section aria-labelledby="bookshelf-h" className="j-curated-section">
        <h2 id="bookshelf-h" className="text-2xl font-bold">
          Bookshelf
        </h2>
        <ul className="j-bookshelf mt-5">
          {books.map((book) => (
            <li key={book.id} className="min-w-0">
              <a
                href={book.url}
                target="_blank"
                rel="noopener noreferrer"
                className="plain group block"
              >
                <div className="j-book-cover">
                  <img
                    src={curatedImage(book.cover)}
                    alt={`Cover of ${book.title}`}
                    loading="lazy"
                  />
                </div>
                <h3 className="mt-3 text-sm font-semibold leading-snug group-hover:underline">
                  {book.title}
                </h3>
                <p className="mt-1 text-sm j-muted">{book.author}</p>
              </a>
              <Thoughts item={book} />
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="watching-h" className="j-curated-section">
        <h2 id="watching-h" className="text-2xl font-bold">
          Worth watching
        </h2>
        <ul className="mt-5 grid gap-5 md:grid-cols-3">
          {videos.map((video) => (
            <li key={video.id} id={videoAnchor(video)} className="min-w-0 scroll-mt-24">
              <VideoCard video={video} />
              <Thoughts item={video} />
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}

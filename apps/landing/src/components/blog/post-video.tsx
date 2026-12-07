'use client';

// A YouTube video that loads nothing from YouTube until the reader presses
// play. Before the click it is our own thumbnail and a button; after it, the
// player from youtube-nocookie.com. The transcript sits under it as plain
// text, so readers and search engines get the words without the player.

import { Play } from 'lucide-react';
import { useState } from 'react';
import type { PostVideo as Video } from '@/lib/blog-videos';
import { postVideoThumb } from '@/lib/blog-videos';

const minutes = (iso: string) => {
  const m = /PT(?:(\d+)M)?(?:(\d+)S)?/.exec(iso);
  const min = Number(m?.[1] ?? 0);
  const sec = Number(m?.[2] ?? 0);
  return `${min}:${String(sec).padStart(2, '0')}`;
};

export function PostVideo({ slug, video }: { slug: string; video: Video }) {
  const [playing, setPlaying] = useState(false);
  const thumb = postVideoThumb(slug);
  const watchUrl = `https://www.youtube.com/watch?v=${video.youtubeId}`;

  return (
    <section aria-label="Video" className="mt-10">
      <div className="relative aspect-video overflow-hidden rounded-2xl border border-rule bg-panel">
        {playing ? (
          <iframe
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
            className="absolute inset-0 size-full"
            referrerPolicy="strict-origin-when-cross-origin"
            src={`https://www.youtube-nocookie.com/embed/${video.youtubeId}?autoplay=1&rel=0&cc_load_policy=1`}
            title={video.title}
          />
        ) : (
          <button
            aria-label={`Play video: ${video.title} (${minutes(video.duration)})`}
            className="group absolute inset-0 size-full cursor-pointer"
            onClick={() => setPlaying(true)}
            type="button"
          >
            <picture>
              <source srcSet={thumb.webp} type="image/webp" />
              <img
                alt=""
                className="size-full object-cover transition-opacity duration-300 group-hover:opacity-90"
                decoding="async"
                height={thumb.height}
                loading="lazy"
                src={thumb.jpg}
                width={thumb.width}
              />
            </picture>
            <span className="absolute inset-0 grid place-items-center">
              <span className="grid size-16 place-items-center rounded-full bg-paper text-ink transition-transform duration-300 ease-(--ease-out-expo) group-hover:scale-105 sm:size-[72px]">
                <Play
                  aria-hidden
                  className="ml-1 size-7 fill-current"
                  strokeWidth={0}
                />
              </span>
            </span>
            <span className="absolute right-3 bottom-3 rounded-md bg-ink/85 px-2 py-0.5 font-mono text-[12.5px] text-paper tabular-nums">
              {minutes(video.duration)}
            </span>
          </button>
        )}
      </div>
      <p className="mt-3 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 text-[13.5px] text-faint">
        <span>Plays from YouTube once you press play. Captions on.</span>
        <a
          className="text-muted underline decoration-rule-strong underline-offset-2 hover:text-paper"
          href={watchUrl}
          rel="noopener"
        >
          Watch on YouTube
        </a>
      </p>
      <details className="group/t mt-4 rounded-xl border border-rule">
        <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-4 py-3 text-[14.5px] text-soft hover:text-paper [&::-webkit-details-marker]:hidden">
          Video transcript
          <span
            aria-hidden
            className="text-faint transition-transform duration-200 group-open/t:rotate-45"
          >
            +
          </span>
        </summary>
        <div className="grid gap-3 border-rule border-t px-4 py-4 text-[15px] text-muted leading-[1.65]">
          {video.transcript.map((p) => (
            <p key={p.slice(0, 40)}>{p}</p>
          ))}
        </div>
      </details>
    </section>
  );
}

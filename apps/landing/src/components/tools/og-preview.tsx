'use client';

import { type FormEvent, useState } from 'react';
import { BUTTON_CLASS, ErrorNote, FIELD_CLASS, ToolCta } from './output-box';
import { TOOLS_API } from './tool-page';

interface SiteCheck {
  finalUrl: string;
  seo: {
    title: { value: string };
    description: { value: string };
    canonical: string | null;
  };
  social: {
    og: {
      title: string | null;
      description: string | null;
      image: string | null;
      url: string | null;
      type: string | null;
    };
    twitter: {
      card: string | null;
      title: string | null;
      description: string | null;
      image: string | null;
    };
  };
}

type Status = 'pass' | 'warn' | 'fail';

interface Tag {
  label: string;
  status: Status;
  note: string;
}

const DOT: Record<Status, string> = {
  pass: 'bg-up',
  warn: 'bg-spark',
  fail: 'bg-crimson',
};

const strip = (u: string) =>
  u.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '');

export function checkTags(
  r: SiteCheck,
  image: { width: number; height: number } | 'error' | null
): Tag[] {
  const { og, twitter } = r.social;
  const tags: Tag[] = [
    og.title
      ? { label: 'og:title', status: 'pass', note: og.title }
      : {
          label: 'og:title',
          status: 'warn',
          note: 'Missing: networks fall back to the page title.',
        },
    og.description
      ? { label: 'og:description', status: 'pass', note: og.description }
      : {
          label: 'og:description',
          status: 'warn',
          note: 'Missing: some networks show no description at all.',
        },
  ];
  if (!og.image) {
    tags.push({
      label: 'og:image',
      status: 'fail',
      note: 'Missing: links show as plain text or a small box. Add a 1200 × 630 image.',
    });
  } else if (!og.image.startsWith('https://')) {
    tags.push({
      label: 'og:image',
      status: 'fail',
      note: 'Not on https: most networks will not load it.',
    });
  } else if (image === 'error') {
    tags.push({
      label: 'og:image',
      status: 'fail',
      note: 'The image did not load in your browser. Check the address is public.',
    });
  } else if (image && (image.width < 600 || image.height < 315)) {
    tags.push({
      label: 'og:image',
      status: 'warn',
      note: `${image.width} × ${image.height}: too small for a large card. Use 1200 × 630.`,
    });
  } else if (image && Math.abs(image.width / image.height - 1.91) > 0.25) {
    tags.push({
      label: 'og:image',
      status: 'warn',
      note: `${image.width} × ${image.height}: large cards crop to about 1.91:1 (1200 × 630).`,
    });
  } else {
    tags.push({
      label: 'og:image',
      status: 'pass',
      note: image ? `${image.width} × ${image.height}` : 'Loading…',
    });
  }
  tags.push(
    twitter.card === 'summary_large_image'
      ? {
          label: 'twitter:card',
          status: 'pass',
          note: 'summary_large_image: a large image on X.',
        }
      : {
          label: 'twitter:card',
          status: 'warn',
          note: twitter.card
            ? `${twitter.card}: X shows a small image. Use summary_large_image for a large one.`
            : 'Missing: X shows a small card. Add summary_large_image.',
        }
  );
  const canonical = r.seo.canonical;
  if (og.url && canonical && strip(og.url) !== strip(canonical)) {
    tags.push({
      label: 'og:url',
      status: 'warn',
      note: `Points to ${strip(og.url)}, but the canonical is ${strip(canonical)}. Shares are counted for the wrong page.`,
    });
  } else {
    tags.push({
      label: 'og:url',
      status: og.url ? 'pass' : 'warn',
      note: og.url
        ? strip(og.url)
        : 'Missing: networks use the address that was shared.',
    });
  }
  return tags;
}

function Img({ src, className }: { src: string | null; className: string }) {
  if (!src) {
    return (
      <div
        className={`${className} grid place-items-center bg-raised text-[13px] text-faint`}
      >
        No image
      </div>
    );
  }
  return (
    <img
      alt=""
      className={`${className} object-cover`}
      height={630}
      src={src}
      width={1200}
    />
  );
}

export function OgPreview() {
  const [url, setUrl] = useState('');
  const [result, setResult] = useState<SiteCheck | null>(null);
  const [image, setImage] = useState<
    { width: number; height: number } | 'error' | null
  >(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function run(event?: FormEvent) {
    event?.preventDefault();
    if (!url.trim()) {
      setError('Enter a page address, such as example.com');
      return;
    }
    const trimmed = url.trim();
    // The checker API expects a full address.
    const withScheme = /^https?:\/\//i.test(trimmed)
      ? trimmed
      : `https://${trimmed}`;
    setLoading(true);
    setError(null);
    setImage(null);
    try {
      const response = await fetch(
        `${TOOLS_API}/tools/site-checker?url=${encodeURIComponent(withScheme)}`
      );
      const body = (await response.json()) as SiteCheck & { error?: string };
      if (!response.ok) {
        setResult(null);
        setError(
          response.status === 429
            ? 'Too many checks. Try again in a minute.'
            : (body.error ?? 'That did not work. Check the address.')
        );
        return;
      }
      setResult(body);
      const src = body.social.og.image ?? body.social.twitter.image;
      if (src) {
        const probe = new Image();
        probe.onload = () =>
          setImage({ width: probe.naturalWidth, height: probe.naturalHeight });
        probe.onerror = () => setImage('error');
        probe.src = src;
      }
    } catch {
      setError('Could not reach the checker. Try again.');
    } finally {
      setLoading(false);
    }
  }

  const view = result
    ? {
        title:
          result.social.og.title ??
          result.social.twitter.title ??
          result.seo.title.value,
        description:
          result.social.og.description ??
          result.social.twitter.description ??
          result.seo.description.value,
        image: result.social.og.image ?? result.social.twitter.image,
        host: new URL(result.finalUrl).hostname.replace(/^www\./, ''),
        large: result.social.twitter.card === 'summary_large_image',
      }
    : null;
  const shownImage = image === 'error' ? null : (view?.image ?? null);

  return (
    <div className="max-w-[1040px]">
      <form className="flex max-w-[880px] flex-wrap gap-2" onSubmit={run}>
        <label className="sr-only" htmlFor="og-url">
          Page address
        </label>
        <input
          autoCapitalize="off"
          autoComplete="off"
          className={`${FIELD_CLASS} min-w-[240px] flex-1`}
          id="og-url"
          inputMode="url"
          onChange={(e) => setUrl(e.target.value)}
          placeholder="example.com/blog/post"
          spellCheck={false}
          value={url}
        />
        <button className={BUTTON_CLASS} disabled={loading} type="submit">
          {loading ? 'Reading…' : 'Preview'}
        </button>
      </form>

      <div aria-live="polite" className="mt-6">
        {error ? <ErrorNote>{error}</ErrorNote> : null}

        {result && view ? (
          <div className="grid gap-8">
            <div className="grid gap-6 md:grid-cols-2">
              <figure className="grid content-start gap-2">
                <figcaption className="text-[13.5px] text-faint">
                  X (formerly Twitter)
                </figcaption>
                {view.large ? (
                  <div className="overflow-hidden rounded-2xl border border-[#2f3336] bg-black">
                    <div className="relative">
                      <Img
                        className="aspect-[1.91/1] w-full"
                        src={shownImage}
                      />
                      <span className="absolute bottom-2 left-2 rounded bg-black/70 px-1.5 py-0.5 text-[12px] text-white">
                        {view.host}
                      </span>
                    </div>
                  </div>
                ) : (
                  <div className="flex overflow-hidden rounded-2xl border border-[#2f3336] bg-black">
                    <Img className="size-[110px] shrink-0" src={shownImage} />
                    <div className="min-w-0 border-[#2f3336] border-l px-3 py-2.5">
                      <div className="text-[#71767b] text-[13px]">
                        {view.host}
                      </div>
                      <div className="line-clamp-1 text-[#e7e9ea] text-[14px]">
                        {view.title}
                      </div>
                      <div className="line-clamp-2 text-[#71767b] text-[13px]">
                        {view.description}
                      </div>
                    </div>
                  </div>
                )}
              </figure>

              <figure className="grid content-start gap-2">
                <figcaption className="text-[13.5px] text-faint">
                  LinkedIn
                </figcaption>
                <div className="overflow-hidden rounded-lg border border-[#e0dfdc] bg-white">
                  <Img className="aspect-[1.91/1] w-full" src={shownImage} />
                  <div className="px-3 py-2.5">
                    <div className="line-clamp-2 font-semibold text-[#191919] text-[14px]">
                      {view.title}
                    </div>
                    <div className="mt-0.5 text-[#666] text-[12px]">
                      {view.host}
                    </div>
                  </div>
                </div>
              </figure>

              <figure className="grid content-start gap-2">
                <figcaption className="text-[13.5px] text-faint">
                  Slack
                </figcaption>
                <div className="rounded-lg bg-white px-3 py-3">
                  <div className="border-[#dddddd] border-l-4 pl-3">
                    <div className="font-bold text-[#1d1c1d] text-[14px]">
                      {view.host}
                    </div>
                    <div className="font-bold text-[#1264a3] text-[14px]">
                      {view.title}
                    </div>
                    <div className="mt-0.5 line-clamp-3 text-[#1d1c1d] text-[14px]">
                      {view.description}
                    </div>
                    {shownImage ? (
                      <Img
                        className="mt-2 aspect-[1.91/1] w-full max-w-[360px] rounded-md"
                        src={shownImage}
                      />
                    ) : null}
                  </div>
                </div>
              </figure>

              <figure className="grid content-start gap-2">
                <figcaption className="text-[13.5px] text-faint">
                  Facebook, WhatsApp and iMessage
                </figcaption>
                <div className="overflow-hidden rounded-xl border border-rule bg-[#242526]">
                  <Img className="aspect-[1.91/1] w-full" src={shownImage} />
                  <div className="px-3 py-2.5">
                    <div className="text-[#b0b3b8] text-[12px] uppercase">
                      {view.host}
                    </div>
                    <div className="line-clamp-2 font-semibold text-[#e4e6eb] text-[15px]">
                      {view.title}
                    </div>
                    <div className="line-clamp-1 text-[#b0b3b8] text-[13.5px]">
                      {view.description}
                    </div>
                  </div>
                </div>
              </figure>
            </div>
            <p className="text-[13.5px] text-faint">
              Approximate previews: each network trims text and crops images in
              its own way, and caches a link’s card for days after it is first
              shared.
            </p>

            <section
              aria-label="Tags"
              className="overflow-hidden rounded-2xl border border-rule bg-panel"
            >
              <h2 className="border-rule border-b px-5 py-3 font-semibold text-[16px] text-paper">
                Tags on the page
              </h2>
              <ul>
                {checkTags(result, image).map((tag) => (
                  <li
                    className="grid grid-cols-[150px_minmax(0,1fr)] items-start gap-4 border-rule border-t px-5 py-3 first:border-t-0"
                    key={tag.label}
                  >
                    <span className="flex items-center gap-2 font-mono text-[14px] text-paper">
                      <span
                        aria-hidden
                        className={`size-2 shrink-0 rounded-full ${DOT[tag.status]}`}
                      />
                      {tag.label}
                    </span>
                    <span className="min-w-0 break-words text-[14px] text-muted">
                      <span className="sr-only">{tag.status}: </span>
                      {tag.note}
                    </span>
                  </li>
                ))}
              </ul>
            </section>

            <ToolCta
              body="FlarePanel shows which social networks and sites send visitors to each page, and what they do next, without cookies. Free up to 3,000 events a month."
              title="See which shares bring visitors"
            />
          </div>
        ) : null}
      </div>
    </div>
  );
}

'use client';

import { type FormEvent, useEffect, useState } from 'react';
import {
  BUTTON_CLASS,
  ErrorNote,
  FIELD_CLASS,
  OutputBox,
  ToolCta,
} from './output-box';
import { TOOLS_API } from './tool-page';
import { site } from '@/lib/site';

function normalize(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed) {
    return null;
  }
  try {
    const url = new URL(
      /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`
    );
    return url.hostname.includes('.') ? url.toString() : null;
  } catch {
    return null;
  }
}

export function badgeSnippets(address: string) {
  // example.com/pricing reads better in a README than an encoded https URL.
  const short = address.replace(/^https:\/\//, '').replace(/\/$/, '');
  const query = encodeURIComponent(short).replace(/%2F/g, '/');
  const image = `${TOOLS_API}/tools/seo-badge?url=${query}`;
  const link = `${site.url}/tools/seo-checker?url=${query}`;
  return {
    image,
    link,
    markdown: `[![SEO score](${image})](${link})`,
    html: `<a href="${link}"><img src="${image}" alt="SEO score by FlarePanel" height="20"></a>`,
  };
}

export function SeoBadge() {
  const [input, setInput] = useState('');
  const [address, setAddress] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [state, setState] = useState<'loading' | 'done' | 'error'>('loading');

  function show(value: string) {
    const url = normalize(value);
    if (!url) {
      setAddress(null);
      setError('Enter a public page address, such as example.com');
      return;
    }
    setError(null);
    setState('loading');
    setAddress(url);
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    show(input);
  }

  // Arriving from the checker as /tools/seo-badge?url=… shows that badge.
  useEffect(() => {
    const preset = new URLSearchParams(window.location.search).get('url');
    if (preset) {
      setInput(preset);
      show(preset);
    }
  }, []);

  const snippets = address ? badgeSnippets(address) : null;

  // Follow the badge image so the note can say when the check is done.
  useEffect(() => {
    if (!snippets) {
      return;
    }
    const probe = new Image();
    probe.onload = () => setState('done');
    probe.onerror = () => setState('error');
    probe.src = snippets.image;
  }, [snippets?.image]);

  return (
    <div className="max-w-[880px]">
      <form className="flex flex-wrap gap-2" onSubmit={submit}>
        <label className="sr-only" htmlFor="badge-url">
          Page address
        </label>
        <input
          autoCapitalize="off"
          autoComplete="off"
          className={`${FIELD_CLASS} min-w-[240px] flex-1`}
          id="badge-url"
          inputMode="url"
          onChange={(e) => setInput(e.target.value)}
          placeholder="example.com"
          spellCheck={false}
          value={input}
        />
        <button className={BUTTON_CLASS} type="submit">
          Make badge
        </button>
      </form>

      <div aria-live="polite" className="mt-6">
        {error ? <ErrorNote>{error}</ErrorNote> : null}

        {snippets ? (
          <div className="grid gap-5">
            <div className="flex flex-wrap items-center gap-4 rounded-2xl border border-rule bg-panel px-5 py-5">
              <img
                alt="SEO score badge"
                className="h-5 w-auto"
                height={20}
                key={snippets.image}
                src={snippets.image}
                width={130}
              />
              <span className="text-[14px] text-muted">
                {state === 'loading'
                  ? 'Checking the page… the first time takes up to 30 seconds.'
                  : state === 'error'
                    ? 'The badge did not load. Try again in a minute.'
                    : 'Updates once a day. Clicking it opens the full report.'}
              </span>
            </div>

            <OutputBox
              label="Markdown (README)"
              rows={3}
              value={snippets.markdown}
            />
            <OutputBox
              label="HTML (site footer)"
              rows={3}
              value={snippets.html}
            />

            <p className="text-[14.5px] text-muted leading-[1.6]">
              The score is the same one the{' '}
              <a
                className="text-ember underline underline-offset-2"
                href={snippets.link}
              >
                SEO and AI readiness checker
              </a>{' '}
              gives, without the Lighthouse test. It is kept for a day, so a
              badge on a busy page still runs one check a day.
            </p>

            <ToolCta
              body="A good score gets you found. FlarePanel shows who came, from search, AI assistants and social, and what they did next. Free up to 3,000 events a month."
              title="Then see who it brings"
            />
          </div>
        ) : null}
      </div>
    </div>
  );
}

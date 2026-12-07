'use client';

import { ArrowRight } from 'lucide-react';
import { type FormEvent, useEffect, useState } from 'react';
import {
  LighthousePanel,
  type LighthouseState,
  type PageSpeed,
} from './lighthouse-panel';
import { TOOLS_API } from './tool-page';
import { site } from '@/lib/site';

type Status = 'pass' | 'warn' | 'fail' | 'info';

interface Check {
  id: string;
  category: string;
  label: string;
  status: Status;
  message: string;
  fix?: string;
}

interface Audit {
  url: string;
  finalUrl: string;
  httpStatus: number;
  score: number;
  categories: { id: string; label: string; score: number | null }[];
  checks: Check[];
  page: {
    title: string | null;
    responseMs: number;
    htmlBytes: number;
    redirects: number;
    words: number;
  };
  sitePages: {
    url: string;
    status: number | null;
    title: string | null;
    description: string | null;
    h1Count: number;
    noindex: boolean;
  }[];
  brokenLinks: { url: string; internal: boolean; status: number | null }[];
  linksTested: number;
}

const STATUS: Record<Status, { label: string; dot: string }> = {
  fail: { label: 'Fix', dot: 'bg-crimson' },
  warn: { label: 'Improve', dot: 'bg-spark' },
  pass: { label: 'Good', dot: 'bg-up' },
  info: { label: 'Note', dot: 'bg-faint' },
};
const ORDER: Record<Status, number> = { fail: 0, warn: 1, info: 2, pass: 3 };

function scoreTone(score: number): string {
  if (score >= 90) {
    return 'text-up';
  }
  if (score >= 70) {
    return 'text-spark';
  }
  return 'text-crimson';
}

function barTone(score: number): string {
  if (score >= 90) {
    return 'bg-up';
  }
  if (score >= 70) {
    return 'bg-spark';
  }
  return 'bg-crimson';
}

export function SeoChecker() {
  const [url, setUrl] = useState('');
  const [result, setResult] = useState<Audit | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [issuesOnly, setIssuesOnly] = useState(true);
  const [lh, setLh] = useState<LighthouseState | null>(null);

  async function runLighthouse(address: string) {
    setLh({ state: 'loading' });
    try {
      const response = await fetch(
        `${TOOLS_API}/tools/pagespeed?url=${encodeURIComponent(address)}`
      );
      const body = (await response.json()) as PageSpeed & { error?: string };
      setLh(
        response.ok
          ? { state: 'done', result: body }
          : {
              state: 'error',
              error:
                response.status === 429
                  ? 'Too many browser tests. Try again in a minute.'
                  : (body.error ?? 'The browser test did not finish.'),
            }
      );
    } catch {
      setLh({
        state: 'error',
        error: 'Could not reach the browser test. Try again.',
      });
    }
  }

  async function run(event?: FormEvent, preset?: string) {
    event?.preventDefault();
    const address = (preset ?? url).trim();
    if (!address) {
      setError('Enter a page address, such as example.com');
      return;
    }
    setLoading(true);
    setError(null);
    setLh(null);
    try {
      const response = await fetch(
        `${TOOLS_API}/tools/seo-audit?url=${encodeURIComponent(address)}`
      );
      const body = (await response.json()) as Audit & { error?: string };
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
      // The slow real-browser test fills in its own section when ready.
      runLighthouse(body.finalUrl);
    } catch {
      setError('Could not reach the checker. Try again.');
    } finally {
      setLoading(false);
    }
  }

  // A link such as /tools/seo-checker?url=example.com (from a score badge)
  // fills in the address and runs the check.
  useEffect(() => {
    const preset = new URLSearchParams(window.location.search).get('url');
    if (preset) {
      setUrl(preset);
      run(undefined, preset);
    }
  }, []);

  const counts = result
    ? {
        fail: result.checks.filter((c) => c.status === 'fail').length,
        warn: result.checks.filter((c) => c.status === 'warn').length,
        pass: result.checks.filter((c) => c.status === 'pass').length,
      }
    : null;

  return (
    <div className="max-w-[920px]">
      <form className="flex flex-wrap gap-2" onSubmit={run}>
        <label className="sr-only" htmlFor="seo-url">
          Page address
        </label>
        <input
          autoCapitalize="off"
          autoComplete="off"
          className="h-12 min-w-[240px] flex-1 rounded-[10px] border border-rule-strong bg-panel px-4 font-mono text-[15px] text-paper placeholder:text-faint focus-visible:outline-2 focus-visible:outline-flare"
          id="seo-url"
          inputMode="url"
          onChange={(e) => setUrl(e.target.value)}
          placeholder="example.com/pricing"
          spellCheck={false}
          value={url}
        />
        <button
          className="h-12 rounded-[10px] bg-paper px-5 font-medium text-[15px] text-ink transition-colors hover:bg-paper-hover disabled:opacity-60"
          disabled={loading}
          type="submit"
        >
          {loading ? 'Checking… (up to 30 s)' : 'Check page'}
        </button>
      </form>

      <div aria-live="polite" className="mt-6">
        {error ? (
          <p className="rounded-xl border border-crimson/40 bg-crimson/10 px-4 py-3 text-[15px] text-soft">
            {error}
          </p>
        ) : null}

        {result && counts ? (
          <div className="grid gap-6">
            <div className="grid gap-6 rounded-2xl border border-rule bg-panel p-6 sm:grid-cols-[180px_minmax(0,1fr)]">
              <div>
                <div
                  className={`font-semibold text-[64px] tabular-nums leading-none tracking-[-0.04em] ${scoreTone(result.score)}`}
                >
                  {result.score}
                </div>
                <div className="mt-2 text-[14px] text-muted">out of 100</div>
                <div className="mt-4 font-mono text-[13px] text-muted tabular-nums">
                  {counts.fail} to fix · {counts.warn} to improve ·{' '}
                  {counts.pass} good
                </div>
              </div>
              <div className="min-w-0">
                <a
                  className="block truncate font-mono text-[14.5px] text-paper underline decoration-rule-strong underline-offset-2 hover:text-ember"
                  href={result.finalUrl}
                  rel="noopener noreferrer nofollow"
                  target="_blank"
                >
                  {result.finalUrl.replace(/^https?:\/\//, '')}
                </a>
                <p className="mt-1 font-mono text-[12.5px] text-faint tabular-nums">
                  HTTP {result.httpStatus} · {result.page.responseMs} ms ·{' '}
                  {Math.round(result.page.htmlBytes / 1024)} KB ·{' '}
                  {result.page.words} words
                  {result.page.redirects
                    ? ` · ${result.page.redirects} redirect${result.page.redirects > 1 ? 's' : ''}`
                    : ''}
                </p>
                <ul className="mt-4 grid gap-x-6 gap-y-2.5 sm:grid-cols-2">
                  {result.categories.map((category) =>
                    category.score === null ? null : (
                      <li key={category.id}>
                        <a
                          className="flex items-baseline justify-between gap-3 text-[14px] text-muted hover:text-paper"
                          href={`#seo-${category.id}`}
                        >
                          <span className="truncate">{category.label}</span>
                          <span className="font-mono text-[13px] text-paper tabular-nums">
                            {category.score}
                          </span>
                        </a>
                        <div className="mt-1 h-1 overflow-hidden rounded-full bg-rule">
                          <div
                            className={`h-full rounded-full ${barTone(category.score)}`}
                            style={{ width: `${category.score}%` }}
                          />
                        </div>
                      </li>
                    )
                  )}
                </ul>
              </div>
            </div>

            {lh ? <LighthousePanel lh={lh} /> : null}

            <label className="flex w-fit cursor-pointer items-center gap-2 text-[14.5px] text-muted">
              <input
                checked={issuesOnly}
                className="size-4 accent-[var(--color-ember)]"
                onChange={(e) => setIssuesOnly(e.target.checked)}
                type="checkbox"
              />
              Show only what to fix or improve
            </label>

            {result.categories.map((category) => {
              const rows = result.checks
                .filter((c) => c.category === category.id)
                .filter(
                  (c) =>
                    !issuesOnly || c.status === 'fail' || c.status === 'warn'
                )
                .sort((a, b) => ORDER[a.status] - ORDER[b.status]);
              if (!rows.length) {
                return null;
              }
              return (
                <section
                  aria-labelledby={`seo-${category.id}-title`}
                  className="scroll-mt-24 overflow-hidden rounded-2xl border border-rule bg-panel"
                  id={`seo-${category.id}`}
                  key={category.id}
                >
                  <header className="flex items-baseline justify-between gap-4 border-rule border-b px-5 py-3">
                    <h2
                      className="font-semibold text-[16px] text-paper"
                      id={`seo-${category.id}-title`}
                    >
                      {category.label}
                    </h2>
                    {category.score === null ? null : (
                      <span className="font-mono text-[13px] text-muted tabular-nums">
                        {category.score}/100
                      </span>
                    )}
                  </header>
                  <ul>
                    {rows.map((check) => {
                      const s = STATUS[check.status];
                      return (
                        <li
                          className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-4 border-rule border-t px-5 py-3 first:border-t-0"
                          key={check.id}
                        >
                          <div className="min-w-0">
                            <div className="font-medium text-[15px] text-paper">
                              {check.label}
                            </div>
                            <p className="mt-0.5 break-words text-[14px] text-muted leading-[1.55]">
                              {check.message}
                            </p>
                            {check.fix ? (
                              <p className="mt-1.5 text-[14px] text-soft leading-[1.55]">
                                <span className="text-ember">How to fix: </span>
                                {check.fix}
                              </p>
                            ) : null}
                          </div>
                          <div className="flex items-start gap-2 pt-0.5 text-[13.5px] text-paper">
                            <span
                              aria-hidden
                              className={`mt-1.5 size-2 rounded-full ${s.dot}`}
                            />
                            {s.label}
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                </section>
              );
            })}

            {result.sitePages.length ? (
              <section
                aria-labelledby="seo-pages-title"
                className="overflow-hidden rounded-2xl border border-rule bg-panel"
              >
                <header className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-rule border-b px-5 py-3">
                  <h2
                    className="font-semibold text-[16px] text-paper"
                    id="seo-pages-title"
                  >
                    Pages sampled from the sitemap
                  </h2>
                  <p className="text-[13px] text-faint">
                    {result.sitePages.length} pages · {result.linksTested} links
                    tested on this page
                  </p>
                </header>
                <ul>
                  {result.sitePages.map((p) => {
                    const ok = p.status !== null && p.status < 400;
                    const gaps = ok
                      ? [
                          p.title ? '' : 'no title',
                          p.description ? '' : 'no description',
                          p.h1Count ? '' : 'no H1',
                          p.noindex ? 'noindex' : '',
                        ].filter(Boolean)
                      : [p.status === null ? 'no answer' : `HTTP ${p.status}`];
                    return (
                      <li
                        className="grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-x-4 border-rule border-t px-5 py-2.5 first:border-t-0"
                        key={p.url}
                      >
                        <div className="min-w-0">
                          <div className="truncate font-mono text-[13.5px] text-paper">
                            {new URL(p.url).pathname}
                          </div>
                          <div className="truncate text-[13px] text-faint">
                            {p.title ?? '—'}
                          </div>
                        </div>
                        <span className="flex items-center gap-2 text-[13px] text-muted">
                          <span
                            aria-hidden
                            className={`size-2 rounded-full ${
                              ok
                                ? gaps.length
                                  ? 'bg-spark'
                                  : 'bg-up'
                                : 'bg-crimson'
                            }`}
                          />
                          {gaps.length ? gaps.join(', ') : 'OK'}
                        </span>
                      </li>
                    );
                  })}
                </ul>
                {result.brokenLinks.length ? (
                  <div className="border-rule border-t px-5 py-3">
                    <h3 className="font-medium text-[14.5px] text-paper">
                      Broken links on this page
                    </h3>
                    <ul className="mt-1.5 grid gap-1">
                      {result.brokenLinks.map((l) => (
                        <li
                          className="flex justify-between gap-4 font-mono text-[13px] text-muted"
                          key={l.url}
                        >
                          <span className="truncate">{l.url}</span>
                          <span className="shrink-0 text-crimson">
                            {l.status ?? 'no answer'}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : null}
              </section>
            ) : null}

            {issuesOnly && !counts.fail && !counts.warn ? (
              <p className="rounded-xl border border-rule bg-panel px-5 py-4 text-[15px] text-muted">
                Nothing to fix. Untick the box above to see every check.
              </p>
            ) : null}

            <p className="text-[14.5px] text-muted">
              Proud of the score?{' '}
              <a
                className="text-ember underline underline-offset-2"
                href={`/tools/seo-badge?url=${encodeURIComponent(result.finalUrl)}`}
              >
                Get a badge for your README or footer
              </a>{' '}
              that shows it and updates daily.
            </p>

            <a
              className="group flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-chart-ember/40 bg-panel p-6 transition-colors hover:border-chart-ember"
              href={site.signUp}
            >
              <div className="max-w-[60ch]">
                <div className="font-semibold text-[18px] text-paper">
                  Fixed it? See whether visits follow.
                </div>
                <p className="mt-1.5 text-[15px] text-muted leading-[1.6]">
                  FlarePanel shows search and AI referrals, which AI crawlers
                  read which pages, and every visitor in realtime. One script,
                  no cookie banner, free up to 3,000 events a month.
                </p>
              </div>
              <span className="flex items-center gap-2 font-medium text-[15px] text-paper">
                Start free
                <ArrowRight
                  aria-hidden
                  className="size-4 transition-transform group-hover:translate-x-0.5"
                />
              </span>
            </a>
          </div>
        ) : null}
      </div>
    </div>
  );
}

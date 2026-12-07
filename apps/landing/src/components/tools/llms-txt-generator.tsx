'use client';

import { type FormEvent, useState } from 'react';
import {
  BUTTON_CLASS,
  ErrorNote,
  FIELD_CLASS,
  OutputBox,
  ToolCta,
} from './output-box';
import { TOOLS_API } from './tool-page';

interface Result {
  url: string;
  siteName: string;
  llmsTxt: string;
  pageCount: number;
  source: 'sitemap' | 'links';
  existing: boolean;
}

export function LlmsTxtGenerator() {
  const [url, setUrl] = useState('');
  const [result, setResult] = useState<Result | null>(null);
  const [text, setText] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function run(event?: FormEvent) {
    event?.preventDefault();
    if (!url.trim()) {
      setError('Enter a site address, such as example.com');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const response = await fetch(
        `${TOOLS_API}/tools/llms-txt?url=${encodeURIComponent(url.trim())}`
      );
      const body = (await response.json()) as Result & { error?: string };
      if (!response.ok) {
        setResult(null);
        setError(
          response.status === 429
            ? 'Too many requests. Try again in a minute.'
            : (body.error ?? 'That did not work. Check the address.')
        );
        return;
      }
      setResult(body);
      setText(body.llmsTxt);
    } catch {
      setError('Could not reach the generator. Try again.');
    } finally {
      setLoading(false);
    }
  }

  const origin = result ? new URL(result.url).origin : '';

  return (
    <div className="max-w-[920px]">
      <form className="flex flex-wrap gap-2" onSubmit={run}>
        <label className="sr-only" htmlFor="llms-url">
          Site address
        </label>
        <input
          autoCapitalize="off"
          autoComplete="off"
          className={`${FIELD_CLASS} min-w-[240px] flex-1`}
          id="llms-url"
          inputMode="url"
          onChange={(e) => setUrl(e.target.value)}
          placeholder="example.com"
          spellCheck={false}
          value={url}
        />
        <button className={BUTTON_CLASS} disabled={loading} type="submit">
          {loading ? 'Reading the site… up to 30 s' : 'Generate llms.txt'}
        </button>
      </form>

      <div aria-live="polite" className="mt-6">
        {error ? <ErrorNote>{error}</ErrorNote> : null}

        {result ? (
          <div className="grid gap-5">
            <div className="rounded-2xl border border-rule bg-panel px-5 py-4 text-[14.5px] text-muted leading-[1.6]">
              <p>
                <span className="text-paper">{result.pageCount} pages</span>{' '}
                listed for {result.siteName}, read from{' '}
                {result.source === 'sitemap'
                  ? 'the sitemap (up to 30, spread across it)'
                  : 'the home page’s links, because no sitemap was found'}
                . Pages that answer an error, are set to noindex or point their
                canonical elsewhere are left out.
              </p>
              {result.existing ? (
                <p className="mt-2">
                  This site already has an{' '}
                  <a
                    className="font-mono text-paper underline decoration-rule-strong underline-offset-2 hover:text-ember"
                    href={`${origin}/llms.txt`}
                    rel="noopener noreferrer nofollow"
                    target="_blank"
                  >
                    llms.txt
                  </a>
                  . Compare before replacing it.
                </p>
              ) : null}
            </div>

            <OutputBox
              filename="llms.txt"
              label="llms.txt (you can edit it here)"
              onChange={setText}
              rows={18}
              value={text}
            />

            <div className="grid gap-2 text-[15px] text-muted leading-[1.65]">
              <h2 className="font-semibold text-[18px] text-paper">
                Next steps
              </h2>
              <ol className="list-decimal space-y-1.5 pl-5">
                <li>
                  Read it through: rewrite the one-line summary under the title
                  in your own words and drop pages that do not help a reader.
                </li>
                <li>
                  Publish it at{' '}
                  <code className="font-mono text-[14px] text-paper">
                    {origin}/llms.txt
                  </code>{' '}
                  as plain text.
                </li>
                <li>
                  Check it with the{' '}
                  <a
                    className="text-ember underline underline-offset-2"
                    href="/tools/seo-checker"
                  >
                    SEO and AI readiness checker
                  </a>
                  , which looks for llms.txt among its AI checks.
                </li>
              </ol>
            </div>

            <ToolCta
              body="FlarePanel shows which AI crawlers read your pages and llms.txt, and the visits ChatGPT, Perplexity and Claude send you, next to your usual traffic. Free up to 3,000 events a month."
              title="See whether AI assistants actually read it"
            />
          </div>
        ) : null}
      </div>
    </div>
  );
}

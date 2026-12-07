'use client';

import { useState } from 'react';
import { FIELD_CLASS, OutputBox, ToolCta } from './output-box';

type Purpose = 'training' | 'ai-search' | 'user-fetch';

/** The AI crawlers the AI crawler checker knows, by what they do. */
const CRAWLERS: { token: string; owner: string; purpose: Purpose }[] = [
  { token: 'GPTBot', owner: 'OpenAI', purpose: 'training' },
  { token: 'ClaudeBot', owner: 'Anthropic', purpose: 'training' },
  { token: 'Google-Extended', owner: 'Google', purpose: 'training' },
  { token: 'Applebot-Extended', owner: 'Apple', purpose: 'training' },
  { token: 'CCBot', owner: 'Common Crawl', purpose: 'training' },
  { token: 'Bytespider', owner: 'ByteDance', purpose: 'training' },
  { token: 'Meta-ExternalAgent', owner: 'Meta', purpose: 'training' },
  { token: 'Amazonbot', owner: 'Amazon', purpose: 'training' },
  { token: 'OAI-SearchBot', owner: 'OpenAI', purpose: 'ai-search' },
  { token: 'Claude-SearchBot', owner: 'Anthropic', purpose: 'ai-search' },
  { token: 'PerplexityBot', owner: 'Perplexity', purpose: 'ai-search' },
  { token: 'ChatGPT-User', owner: 'OpenAI', purpose: 'user-fetch' },
  { token: 'Claude-User', owner: 'Anthropic', purpose: 'user-fetch' },
  { token: 'Perplexity-User', owner: 'Perplexity', purpose: 'user-fetch' },
];

const GROUPS: { id: Purpose; label: string; note: string }[] = [
  {
    id: 'training',
    label: 'AI training',
    note: 'Collect pages to train models. Blocking them does not remove you from AI answers.',
  },
  {
    id: 'ai-search',
    label: 'AI search',
    note: 'Index pages so assistants can find and cite you. Blocking them keeps you out of their answers.',
  },
  {
    id: 'user-fetch',
    label: 'Fetches a person asked for',
    note: 'Read a page right now because someone asked about it.',
  },
];

const PRESETS: { id: string; label: string; blocked: Purpose[] }[] = [
  { id: 'allow', label: 'Allow all AI crawlers', blocked: [] },
  {
    id: 'no-training',
    label: 'Block training, allow AI search',
    blocked: ['training'],
  },
  {
    id: 'block',
    label: 'Block all AI crawlers',
    blocked: ['training', 'ai-search', 'user-fetch'],
  },
];

function blockedFor(purposes: Purpose[]): Set<string> {
  return new Set(
    CRAWLERS.filter((c) => purposes.includes(c.purpose)).map((c) => c.token)
  );
}

export function buildRobots(input: {
  blocked: Set<string>;
  disallow: string[];
  sitemap: string;
  contentSignal: boolean;
}): string {
  const lines = [
    '# robots.txt from https://flarepanel.dev/tools/robots-txt-generator',
    '',
    'User-agent: *',
  ];
  if (input.contentSignal) {
    const allowed = (p: Purpose) =>
      CRAWLERS.filter((c) => c.purpose === p).some(
        (c) => !input.blocked.has(c.token)
      );
    const aiInput = allowed('ai-search') || allowed('user-fetch');
    lines.push(
      `Content-Signal: search=yes, ai-input=${aiInput ? 'yes' : 'no'}, ai-train=${allowed('training') ? 'yes' : 'no'}`
    );
  }
  if (input.disallow.length) {
    for (const path of input.disallow) {
      lines.push(`Disallow: ${path}`);
    }
  } else {
    lines.push('Allow: /');
  }
  for (const group of GROUPS) {
    const tokens = CRAWLERS.filter(
      (c) => c.purpose === group.id && input.blocked.has(c.token)
    ).map((c) => c.token);
    if (!tokens.length) {
      continue;
    }
    lines.push('', `# ${group.label}: blocked`);
    for (const token of tokens) {
      lines.push(`User-agent: ${token}`);
    }
    lines.push('Disallow: /');
  }
  if (input.sitemap.trim()) {
    lines.push('', `Sitemap: ${input.sitemap.trim()}`);
  }
  return `${lines.join('\n')}\n`;
}

export function RobotsTxtGenerator() {
  const [blocked, setBlocked] = useState(() => blockedFor(['training']));
  const [disallow, setDisallow] = useState('');
  const [sitemap, setSitemap] = useState('');
  const [contentSignal, setContentSignal] = useState(true);

  const paths = disallow
    .split(/[\n,]+/)
    .map((p) => p.trim())
    .filter(Boolean)
    .map((p) => (p.startsWith('/') ? p : `/${p}`));

  const text = buildRobots({
    blocked,
    disallow: paths,
    sitemap,
    contentSignal,
  });

  const activePreset = PRESETS.find((p) => {
    const set = blockedFor(p.blocked);
    return set.size === blocked.size && [...set].every((t) => blocked.has(t));
  })?.id;

  function toggle(token: string) {
    const next = new Set(blocked);
    if (next.has(token)) {
      next.delete(token);
    } else {
      next.add(token);
    }
    setBlocked(next);
  }

  return (
    <div className="grid max-w-[1040px] gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <div className="grid content-start gap-6">
        <fieldset>
          <legend className="font-semibold text-[16px] text-paper">
            Start from
          </legend>
          <div className="mt-3 flex flex-wrap gap-2">
            {PRESETS.map((preset) => (
              <button
                aria-pressed={activePreset === preset.id}
                className="h-10 rounded-lg border border-rule px-3.5 text-[14px] text-muted transition-colors hover:text-paper aria-pressed:border-chart-ember aria-pressed:bg-raised aria-pressed:text-paper"
                key={preset.id}
                onClick={() => setBlocked(blockedFor(preset.blocked))}
                type="button"
              >
                {preset.label}
              </button>
            ))}
          </div>
        </fieldset>

        {GROUPS.map((group) => (
          <fieldset
            className="overflow-hidden rounded-2xl border border-rule bg-panel"
            key={group.id}
          >
            <legend className="sr-only">{group.label}</legend>
            <div className="border-rule border-b px-5 py-3">
              <div className="font-semibold text-[15.5px] text-paper">
                {group.label}
              </div>
              <p className="mt-0.5 text-[13.5px] text-faint">{group.note}</p>
            </div>
            <ul>
              {CRAWLERS.filter((c) => c.purpose === group.id).map((c) => (
                <li
                  className="flex items-center justify-between gap-4 border-rule border-t px-5 py-2.5 first:border-t-0"
                  key={c.token}
                >
                  <label
                    className="flex min-w-0 flex-1 cursor-pointer items-center gap-3"
                    htmlFor={`bot-${c.token}`}
                  >
                    <input
                      checked={!blocked.has(c.token)}
                      className="size-4 accent-[var(--color-up)]"
                      id={`bot-${c.token}`}
                      onChange={() => toggle(c.token)}
                      type="checkbox"
                    />
                    <span className="min-w-0">
                      <span className="block truncate font-mono text-[14px] text-paper">
                        {c.token}
                      </span>
                      <span className="block text-[12.5px] text-faint">
                        {c.owner}
                      </span>
                    </span>
                  </label>
                  <span
                    className={`text-[13.5px] ${blocked.has(c.token) ? 'text-crimson' : 'text-up'}`}
                  >
                    {blocked.has(c.token) ? 'Blocked' : 'Allowed'}
                  </span>
                </li>
              ))}
            </ul>
          </fieldset>
        ))}

        <div className="grid gap-4">
          <div>
            <label
              className="font-medium text-[15px] text-paper"
              htmlFor="robots-disallow"
            >
              Paths closed to every bot{' '}
              <span className="font-normal text-faint">(optional)</span>
            </label>
            <textarea
              className="mt-2 block min-h-[76px] w-full rounded-[10px] border border-rule-strong bg-panel px-4 py-2.5 font-mono text-[14px] text-paper placeholder:text-faint focus-visible:outline-2 focus-visible:outline-flare"
              id="robots-disallow"
              onChange={(e) => setDisallow(e.target.value)}
              placeholder={'/admin\n/cart'}
              spellCheck={false}
              value={disallow}
            />
          </div>
          <div>
            <label
              className="font-medium text-[15px] text-paper"
              htmlFor="robots-sitemap"
            >
              Sitemap address{' '}
              <span className="font-normal text-faint">(recommended)</span>
            </label>
            <input
              autoCapitalize="off"
              className={`${FIELD_CLASS} mt-2`}
              id="robots-sitemap"
              inputMode="url"
              onChange={(e) => setSitemap(e.target.value)}
              placeholder="https://example.com/sitemap.xml"
              spellCheck={false}
              value={sitemap}
            />
          </div>
          <label className="flex cursor-pointer items-start gap-3 text-[14.5px] text-muted leading-[1.55]">
            <input
              checked={contentSignal}
              className="mt-1 size-4 accent-[var(--color-up)]"
              onChange={(e) => setContentSignal(e.target.checked)}
              type="checkbox"
            />
            <span>
              Add a <span className="font-mono text-paper">Content-Signal</span>{' '}
              line, which states how your content may be used (search, AI
              answers, AI training) to crawlers that read it. It follows your
              choices above.
            </span>
          </label>
        </div>
      </div>

      <div className="grid content-start gap-5 lg:sticky lg:top-24">
        <OutputBox
          filename="robots.txt"
          label="robots.txt"
          rows={20}
          value={text}
        />
        <p className="text-[14.5px] text-muted leading-[1.6]">
          Publish it at the root of your site, as{' '}
          <span className="font-mono text-paper">/robots.txt</span>, then test
          it with the{' '}
          <a
            className="text-ember underline underline-offset-2"
            href="/tools/ai-crawler-checker"
          >
            AI crawler checker
          </a>
          . Search engines such as Googlebot and Bingbot are not affected.
        </p>
        <ToolCta
          body="robots.txt is a request, not a lock. FlarePanel shows which AI crawlers fetch which pages, and which hits Cloudflare verified as the real bot. Free up to 3,000 events a month."
          title="See who actually follows it"
        />
      </div>
    </div>
  );
}

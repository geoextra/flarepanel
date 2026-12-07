import {
  ArrowRight,
  BadgeCheck,
  Check,
  Cloud,
  Code2,
  Cookie,
  Layers,
} from 'lucide-react';
import type { ReactNode } from 'react';
import { Container, SectionHeading } from './ui';
import { site } from '@/lib/site';

/* ------------------------------------------------------------------ */
/* Facts strip: what is true of the product, said once, under the hero. */
/* ------------------------------------------------------------------ */

const FACTS = [
  {
    icon: Code2,
    title: 'Open source',
    body: 'AGPL-3.0 platform, MIT SDKs. Read every line.',
  },
  {
    icon: Cloud,
    title: 'On Cloudflare’s network',
    body: 'Events land at the location closest to each visitor.',
  },
  {
    icon: Cookie,
    title: 'No tracking cookies',
    body: 'Visitor ids are hashed and change every day.',
  },
  {
    icon: Layers,
    title: 'Hosted or self-hosted',
    body: 'The same code on our Cloudflare, yours, or Docker.',
  },
] as const;

export function Facts() {
  return (
    <section aria-label="Key facts" className="relative">
      <Container>
        <ul className="mt-6 grid border-rule border-t sm:grid-cols-2 lg:grid-cols-4">
          {FACTS.map(({ icon: Icon, title, body }, i) => (
            <li
              className={`flex gap-3.5 py-6 sm:px-6 lg:py-7 ${
                i > 0 ? 'border-rule max-sm:border-t' : ''
              } ${i % 2 === 1 ? 'sm:border-l' : ''} ${
                i >= 2 ? 'sm:max-lg:border-t lg:border-l' : ''
              } ${i === 0 ? 'sm:pl-0' : ''}`}
              key={title}
            >
              <Icon
                aria-hidden
                className="mt-0.5 size-[18px] shrink-0 text-soft"
                strokeWidth={1.6}
              />
              <div>
                <div className="font-medium text-[15px] text-paper">
                  {title}
                </div>
                <div className="mt-0.5 text-[14px] text-muted leading-[1.5]">
                  {body}
                </div>
              </div>
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Feature cards: the product doing the thing on top, the claim below. */
/* ------------------------------------------------------------------ */

function SampleTag() {
  return (
    <span className="rounded bg-raised px-1.5 py-0.5 font-mono text-[9.5px] text-muted uppercase tracking-[0.08em]">
      Sample data
    </span>
  );
}

const LABEL = 'font-mono text-[10px] text-app-muted uppercase tracking-[0.5px]';

/**
 * The top of a card: a dashboard panel in the app's own world, cut off by
 * the card's edge and fading out, so it reads as a window onto the product.
 */
function Stage({
  children,
  title,
  meta,
}: {
  children: ReactNode;
  title: string;
  meta: string;
}) {
  return (
    <div
      aria-hidden
      className="relative h-[320px] overflow-hidden border-rule border-b px-5 pt-5 sm:h-[360px] sm:px-8 sm:pt-8"
    >
      <div className="h-full rounded-t-xl border border-app-line border-b-0 bg-app-bg [mask-image:linear-gradient(to_bottom,black_62%,transparent)]">
        <div className="flex items-center justify-between gap-3 border-app-line border-b px-4 py-3">
          <div className="flex min-w-0 items-baseline gap-2.5">
            <span className="truncate font-semibold text-[13px] text-app-text tracking-[-0.01em]">
              {title}
            </span>
            <span className="hidden font-mono text-[11px] text-app-muted sm:inline">
              {meta}
            </span>
          </div>
          <SampleTag />
        </div>
        {children}
      </div>
    </div>
  );
}

const BOT_GROUPS = [
  { name: 'AI training', hits: 6420, color: '#a064db' },
  { name: 'Search engines', hits: 3876, color: '#08b6af' },
  { name: 'AI search indexing', hits: 2911, color: '#4cb0e5' },
  { name: 'AI answers', hits: 1284, color: '#ff6a4d' },
] as const;

const GROUP_COLOR = Object.fromEntries(
  BOT_GROUPS.map((g) => [g.name, g.color])
) as Record<string, string>;

const BOTS = [
  ['GPTBot', 'AI training', 3104],
  ['Googlebot', 'Search engines', 3876],
  ['ClaudeBot', 'AI training', 1987],
  ['PerplexityBot', 'AI search indexing', 1240],
  ['OAI-SearchBot', 'AI search indexing', 1022],
  ['ChatGPT-User', 'AI answers', 812],
] as const;

function CrawlerStage() {
  const total = BOT_GROUPS.reduce((n, g) => n + g.hits, 0);
  return (
    <Stage meta="Last 30 days" title="Bots & AI crawlers">
      <div className="px-4 pt-4 pb-3">
        <div className="flex items-baseline justify-between">
          <span className={LABEL}>Bot hits</span>
          <span className="tabular font-mono font-semibold text-[19px] text-app-text">
            {total.toLocaleString('en-US')}
          </span>
        </div>
        <div className="mt-3 flex h-2 gap-[3px] overflow-hidden rounded-full">
          {BOT_GROUPS.map((g) => (
            <span
              className="h-full first:rounded-l-full last:rounded-r-full"
              key={g.name}
              style={{
                width: `${(g.hits / total) * 100}%`,
                background: g.color,
              }}
            />
          ))}
        </div>
        <div className="mt-3 grid gap-x-6 gap-y-1.5 text-[11.5px] sm:grid-cols-2">
          {BOT_GROUPS.map((g) => (
            <div className="flex items-center gap-2" key={g.name}>
              <span
                className="size-1.5 shrink-0 rounded-full"
                style={{ background: g.color }}
              />
              <span className="truncate text-app-nav">{g.name}</span>
              <span className="tabular ml-auto font-mono text-app-muted">
                {g.hits.toLocaleString('en-US')}
              </span>
            </div>
          ))}
        </div>
      </div>
      <div className="border-app-line border-t">
        <div
          className={`grid grid-cols-[minmax(0,1fr)_auto] gap-4 px-4 py-2 sm:grid-cols-[minmax(0,1fr)_150px_64px] ${LABEL}`}
        >
          <span>Bot</span>
          <span className="hidden sm:block">Group</span>
          <span className="text-right">Hits</span>
        </div>
        {BOTS.map(([name, group, hits]) => (
          <div
            className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 border-app-line border-t px-4 py-2 text-[12px] sm:grid-cols-[minmax(0,1fr)_150px_64px]"
            key={name}
          >
            <span className="flex min-w-0 items-center gap-1.5 font-medium text-app-text">
              <span className="truncate">{name}</span>
              <BadgeCheck className="size-3.5 shrink-0 text-chart-teal" />
            </span>
            <span className="hidden items-center gap-2 text-app-muted sm:flex">
              <span
                className="size-1.5 shrink-0 rounded-full"
                style={{ background: GROUP_COLOR[group] }}
              />
              <span className="truncate">{group}</span>
            </span>
            <span className="tabular text-right font-mono text-app-nav">
              {hits.toLocaleString('en-US')}
            </span>
          </div>
        ))}
      </div>
    </Stage>
  );
}

const MCP_ROWS = [
  ['/pricing', 1180, -24],
  ['/blog/self-hosting', 842, -17],
  ['/docs/quickstart', 655, -9],
] as const;

const MCP_CLIENTS = ['Claude', 'Cursor', 'VS Code', 'Windsurf', 'Raycast'];

function McpStage() {
  return (
    <Stage meta="Read-only token" title="flarepanel · MCP">
      <div className="grid gap-3 p-4">
        <div className="flex flex-wrap gap-1.5">
          {MCP_CLIENTS.map((client) => (
            <span
              className="rounded-md border border-app-line px-2 py-0.5 text-[11px] text-app-nav"
              key={client}
            >
              {client}
            </span>
          ))}
        </div>
        <div className="ml-auto max-w-[88%] rounded-xl rounded-br-sm bg-app-field px-3 py-2 text-[12.5px] text-app-text">
          Which pages lost the most traffic this week?
        </div>
        <div className="flex items-center gap-2 font-mono text-[10.5px] text-app-muted">
          <span className="size-1.5 rounded-full bg-up" />
          get_top_pages
          <span className="text-app-line">·</span>7d vs previous
        </div>
        <div className="rounded-lg border border-app-line bg-app-card">
          {MCP_ROWS.map(([path, views, delta], i) => (
            <div
              className={`grid grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-3 px-3 py-1.5 text-[11.5px] ${i ? 'border-app-line border-t' : ''}`}
              key={path}
            >
              <span className="truncate font-mono text-app-nav">{path}</span>
              <span className="tabular font-mono text-app-muted">
                {views.toLocaleString('en-US')}
              </span>
              <span className="tabular font-mono text-crimson">
                ↓ {Math.abs(delta)}%
              </span>
            </div>
          ))}
        </div>
        <p className="text-[12.5px] text-app-muted leading-[1.55]">
          <span className="text-app-text">/pricing</span> fell the most, down
          24% week on week, mostly from Google.
        </p>
      </div>
    </Stage>
  );
}

const STORED = [
  ['Cookies set by the script', 'None'],
  ['Visitor id', 'hash(ip, user agent, daily salt)'],
  ['IP address', 'Used for the location, never stored'],
  ['Data location (hosted)', 'Cloudflare'],
  ['Data location (self-hosted)', 'Your own Cloudflare account'],
] as const;

function PrivacyLedger() {
  return (
    <div
      aria-hidden
      className="overflow-hidden rounded-xl border border-app-line bg-app-bg"
    >
      <div className="flex items-center justify-between border-app-line border-b px-4 py-3">
        <span className="font-semibold text-[13px] text-app-text tracking-[-0.01em]">
          What one pageview keeps
        </span>
        <span className={LABEL}>Per event</span>
      </div>
      <dl className="text-[12.5px]">
        {STORED.map(([label, value], i) => (
          <div
            className={`grid gap-1 px-4 py-3 sm:grid-cols-[200px_minmax(0,1fr)] sm:gap-4 ${i ? 'border-app-line border-t' : ''}`}
            key={label}
          >
            <dt className="text-app-muted">{label}</dt>
            <dd
              className={
                value.startsWith('hash(')
                  ? 'font-mono text-[12px] text-app-text'
                  : 'text-app-text'
              }
            >
              {value}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

interface CardLink {
  label: string;
  href: string;
}

function CardLinks({ link, extra }: { link: CardLink; extra?: CardLink }) {
  return (
    <div className="mt-auto flex flex-wrap items-center gap-x-6 gap-y-3 pt-6">
      <a
        className="group inline-flex items-center gap-2 text-[15px] text-paper underline decoration-rule-strong underline-offset-[0.3em] transition-colors hover:decoration-ember"
        href={link.href}
        rel={link.href.startsWith('http') ? 'noopener' : undefined}
      >
        {link.label}
        <ArrowRight
          aria-hidden
          className="size-4 transition-transform duration-200 ease-out-expo group-hover:translate-x-0.5"
        />
      </a>
      {extra ? (
        <a
          className="text-[15px] text-muted underline decoration-rule underline-offset-[0.3em] transition-colors hover:text-paper hover:decoration-rule-strong"
          href={extra.href}
        >
          {extra.label}
        </a>
      ) : null}
    </div>
  );
}

function CardText({
  id,
  title,
  children,
}: {
  id: string;
  title: string;
  children: ReactNode;
}) {
  return (
    <>
      <h3
        className="font-semibold text-[22px] text-paper leading-[1.2] tracking-[-0.02em] sm:text-[24px]"
        id={id}
      >
        {title}
      </h3>
      <div className="mt-3 max-w-[54ch] text-[15px] text-muted leading-[1.6]">
        {children}
      </div>
    </>
  );
}

const CARD =
  'flex flex-col overflow-hidden rounded-2xl border border-rule bg-panel';

const PRIVACY_POINTS = [
  'A visitor cannot be followed from one day to the next',
  'DPA and the full subprocessor list are public',
  'Export through the API at any time, delete with the project',
];

export function Features() {
  return (
    <section
      aria-labelledby="features-title"
      className="border-rule border-t py-24 sm:py-32"
      id="features"
    >
      <Container>
        <SectionHeading
          id="features-title"
          title="For a web read by people and machines."
        >
          <p>
            Beyond pageviews and funnels: the AI crawlers that read your pages,
            the AI tools your team already works in, and data you can show to
            any privacy review.
          </p>
        </SectionHeading>

        <div className="mt-16 grid gap-4 sm:mt-20 lg:grid-cols-12">
          <article
            aria-labelledby="band-crawlers"
            className={`${CARD} lg:col-span-7`}
          >
            <CrawlerStage />
            <div className="flex flex-1 flex-col p-7 sm:p-9">
              <CardText
                id="band-crawlers"
                title="See which AI reads your site."
              >
                <p>
                  Crawlers never run JavaScript, so script-based analytics
                  cannot see them. FlarePanel reads GPTBot, ClaudeBot,
                  PerplexityBot and hundreds more at the edge, checks them
                  against their published IP ranges, and sorts every hit into AI
                  answers, AI search or AI training.
                </p>
              </CardText>
              <CardLinks
                extra={{
                  label: 'Check your robots.txt for free',
                  href: '/tools/ai-crawler-checker',
                }}
                link={{
                  label: 'AI crawler tracking',
                  href: `${site.docs}/tracking/ai-crawlers`,
                }}
              />
            </div>
          </article>

          <article
            aria-labelledby="band-mcp"
            className={`${CARD} lg:col-span-5`}
          >
            <McpStage />
            <div className="flex flex-1 flex-col p-7 sm:p-9">
              <CardText
                id="band-mcp"
                title="Ask your analytics from Claude or Cursor."
              >
                <p>
                  A built-in MCP server lets your AI tools query one project
                  with a read-only token. The dashboard’s chat runs on your own
                  OpenAI or Anthropic key, with no AI markup on your bill.
                </p>
              </CardText>
              <CardLinks
                link={{
                  label: 'Connect an AI tool',
                  href: `${site.docs}/features/mcp`,
                }}
              />
            </div>
          </article>

          <article
            aria-labelledby="band-privacy"
            className={`${CARD} lg:col-span-12 lg:grid lg:grid-cols-12`}
          >
            <div className="p-7 sm:p-9 lg:col-span-5 lg:pr-4">
              <CardText id="band-privacy" title="Private by how it is built.">
                <p>
                  No tracking cookies and no stored IP addresses. Hosted data
                  stays on Cloudflare; self-hosted data never leaves your own
                  account.
                </p>
              </CardText>
              <ul className="mt-6 grid gap-2.5 text-[14.5px] text-soft">
                {PRIVACY_POINTS.map((point) => (
                  <li className="flex gap-3" key={point}>
                    <Check
                      aria-hidden
                      className="mt-[3px] size-4 shrink-0 text-up"
                      strokeWidth={2.25}
                    />
                    {point}
                  </li>
                ))}
              </ul>
              <CardLinks link={{ label: 'Privacy policy', href: '/privacy' }} />
            </div>
            <div className="border-rule border-t p-5 sm:p-8 lg:col-span-7 lg:border-t-0 lg:border-l lg:p-9">
              <PrivacyLedger />
            </div>
          </article>
        </div>
      </Container>
    </section>
  );
}

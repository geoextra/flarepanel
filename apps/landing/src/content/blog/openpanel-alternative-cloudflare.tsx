import { A, Callout, Code } from '@/components/blog/prose';
import type { PostMeta } from '@/lib/blog';

export const meta: PostMeta = {
  slug: 'openpanel-alternative-cloudflare',
  coverTitle: 'OpenPanel, on Cloudflare',
  title: 'An OpenPanel alternative that runs natively on Cloudflare',
  description:
    'FlarePanel is an open-source fork of OpenPanel rebuilt for Cloudflare: Workers, D1, Durable Objects and R2 instead of ClickHouse, Postgres and Redis. Funnels, retention, profiles, session replay and an MCP server, with no database servers to run.',
  date: '2026-11-29',
  updated: '2026-12-07',
  author: 'FlarePanel team',
  tags: ['Engineering', 'Guides'],
  faq: [
    {
      q: 'Is there an OpenPanel alternative that runs on Cloudflare?',
      a: 'Yes: FlarePanel. It is an AGPL-3.0 fork of OpenPanel that runs natively on Cloudflare Workers, D1, Durable Objects and R2, so you can self-host funnels, retention, profiles and session replay without ClickHouse, Postgres or Redis.',
    },
    {
      q: 'Which Cloudflare plan do I need to self-host FlarePanel?',
      a: 'The Workers Paid plan, which is what self-hosting is tested on. You also need a domain on Cloudflare DNS for the API and dashboard.',
    },
    {
      q: 'Do I have to self-host?',
      a: 'No. FlarePanel Cloud runs the same code for you, from $1 a month for 5,000 events, with a Free plan of 3,000 events a month and no card.',
    },
  ],
};

export default function Post() {
  return (
    <>
      <Callout>
        <strong>Short answer:</strong> yes. FlarePanel is an open-source
        (AGPL-3.0) fork of OpenPanel that runs entirely on Cloudflare: Workers,
        D1, Durable Objects and R2. You keep funnels, retention, user profiles,
        session replay and an MCP server, and you do not run ClickHouse,
        Postgres or Redis.
      </Callout>

      <h2>Why this was hard</h2>
      <p>
        OpenPanel is a good product analytics tool, and self-hosting it means
        running a stack: Postgres, ClickHouse, Redis and Redpanda in Docker, on
        a machine with at least 4 GB of memory. That is the usual answer to
        “where do product analytics events live?”: a column store such as
        ClickHouse.
      </p>
      <p>
        Cloudflare has no ClickHouse. So most Cloudflare-native analytics tools
        stop at pageviews, counted with Workers Analytics Engine. Funnels,
        retention and per-user history need a different design.
      </p>

      <h2>How FlarePanel does it on Cloudflare</h2>
      <ul>
        <li>
          <strong>Workers</strong> take in events and serve the API and the
          dashboard.
        </li>
        <li>
          <strong>Durable Objects</strong>, one per project, hold the project’s
          events, sessions, rollups and live connections, so funnels, retention
          and realtime read from storage that sits next to the code.
        </li>
        <li>
          <strong>D1</strong> keeps accounts, workspaces, projects and API
          clients.
        </li>
        <li>
          <strong>R2</strong> archives raw events and stores session replay
          chunks.
        </li>
        <li>
          <strong>Queues</strong> run background jobs such as imports, exports
          and Search Console syncs.
        </li>
      </ul>
      <p>
        The details, including what moved where and why, are in{' '}
        <A href="/blog/how-flarepanel-runs-on-cloudflare">
          How FlarePanel runs on Cloudflare
        </A>
        .
      </p>

      <h2>What you get</h2>
      <ul>
        <li>Realtime, pages, sources, countries and devices</li>
        <li>Custom events, funnels, retention, cohorts and user profiles</li>
        <li>Session replay with privacy masking</li>
        <li>Revenue tracking</li>
        <li>
          AI crawler tracking: which bots, such as GPTBot and ClaudeBot, read
          which pages
        </li>
        <li>
          An AI assistant on your own OpenAI or Anthropic key, and an MCP server
          for Claude, Cursor and other tools
        </li>
        <li>No cookies</li>
      </ul>

      <h2>Install it</h2>
      <p>
        The{' '}
        <A href="https://docs.flarepanel.dev/self-hosting/deploy">
          Deploy to Cloudflare
        </A>{' '}
        guide has two buttons, one for the API and one for the dashboard, plus a
        step-by-step path with <Code>wrangler</Code>. You need the Workers Paid
        plan and a domain on Cloudflare DNS. Prefer a normal server? The same
        code also runs{' '}
        <A href="/blog/self-host-analytics-docker">with Docker</A>.
      </p>
      <p>
        Coming from OpenPanel? The SDKs accept the same calls; usually you only
        change the client ID and the API address. See{' '}
        <A href="/blog/moving-from-openpanel">Moving from OpenPanel</A> and the
        side-by-side table in{' '}
        <A href="/compare/openpanel">FlarePanel vs OpenPanel</A>.
      </p>

      <h2>When to stay with OpenPanel</h2>
      <p>
        If you already run Docker servers and are happy looking after
        ClickHouse, or you need your Cloud data hosted in the EU, OpenPanel is a
        fine choice and its team ships fast. FlarePanel is for people who want
        the same kind of product analytics without running servers.
      </p>
    </>
  );
}

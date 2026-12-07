import { A, Callout } from '@/components/blog/prose';
import type { PostMeta } from '@/lib/blog';

export const meta: PostMeta = {
  slug: 'self-hosted-analytics-cloudflare-workers',
  coverTitle: 'Analytics on Cloudflare, compared',
  title:
    'Cloudflare-native analytics: the open-source tools on Workers, compared',
  description:
    'Which analytics tools run natively on Cloudflare, what each stores data in, what it tracks, its licence and its price: FlarePanel, Flareboard, Dataflare, Counterscale, Agent Analytics and Cloudflare Web Analytics.',
  date: '2026-12-07',
  author: 'FlarePanel team',
  tags: ['Guides'],
  faq: [
    {
      q: 'What analytics tools run natively on Cloudflare?',
      a: 'Open-source tools built on Cloudflare Workers include FlarePanel (AGPL-3.0; product analytics on Workers, Durable Objects, D1 and R2, hosted or self-hosted), Flareboard (PolyForm Noncommercial; hosted, or self-hosted for noncommercial use), Dataflare (MIT; installed into your own account with a CLI), Counterscale (MIT; pageviews on Workers Analytics Engine) and Agent Analytics (MIT; events in D1). Cloudflare Web Analytics is free but is a Cloudflare service, not code you host.',
    },
    {
      q: 'Which Cloudflare-native analytics tool can I self-host for a business?',
      a: 'FlarePanel (AGPL-3.0), Dataflare, Counterscale and Agent Analytics (MIT) allow commercial self-hosting. Flareboard’s licence is PolyForm Noncommercial, so a company needs a separate commercial licence to self-host it; its hosted Cloud plans are for commercial use.',
    },
    {
      q: 'Can I self-host analytics on the Cloudflare Workers Free plan?',
      a: 'Counterscale says it runs on a free or paid account, and Dataflare says small sites fit Workers Free. FlarePanel self-hosting is tested on Workers Paid ($5 a month) today, because its queries and background jobs need more than the Free plan’s 10 ms of CPU per request.',
    },
    {
      q: 'Do I need ClickHouse or Postgres to self-host analytics on Cloudflare?',
      a: 'No. These tools use Cloudflare’s own storage: Workers Analytics Engine (Counterscale), D1 (Dataflare, Agent Analytics), or Durable Objects, D1 and R2 (FlarePanel, Flareboard). There is no database server to run.',
    },
  ],
};

export default function Post() {
  return (
    <>
      <Callout>
        <strong>Short answer:</strong> five open-source tools run natively on
        Cloudflare. FlarePanel is product analytics with AI crawler tracking,
        hosted or on your own account. Flareboard is a broad hosted platform
        whose self-hosting is noncommercial. Dataflare installs into your own
        account from a CLI and is built for AI agents. Counterscale counts
        pageviews, and Agent Analytics stores events you read from a CLI. None
        of them needs a database server.
      </Callout>

      <p>
        Most analytics assumes a server with a database: Plausible runs on
        Postgres and ClickHouse, Umami on its own database, PostHog on a whole
        stack of services. Cloudflare Workers flips that: no machine to patch,
        storage that is part of the platform, and a bill that follows traffic.
        This page compares the tools built for it. Facts come from each
        project’s own site and README, checked on 7 December 2026. We make
        FlarePanel, so weigh our view of it accordingly.
      </p>

      <h2>The options side by side</h2>
      <table>
        <thead>
          <tr>
            <th>Tool</th>
            <th>Licence</th>
            <th>Stores data in</th>
            <th>Hosted plan</th>
            <th>Tracks</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>FlarePanel</td>
            <td>AGPL-3.0 (SDKs MIT)</td>
            <td>Durable Objects, D1, R2</td>
            <td>Free up to 3,000 events a month; paid from $1</td>
            <td>
              Pageviews, events, funnels, retention, profiles, session replay,
              revenue, Web Vitals, AI crawlers and AI answers
            </td>
          </tr>
          <tr>
            <td>Flareboard</td>
            <td>PolyForm Noncommercial (SDK MIT)</td>
            <td>Durable Objects, D1, R2, KV</td>
            <td>Free up to 100K events a month; Cloud $19</td>
            <td>
              Web and product analytics, errors, Web Vitals; replay, heatmaps,
              flags and experiments on paid plans
            </td>
          </tr>
          <tr>
            <td>Dataflare</td>
            <td>MIT</td>
            <td>D1, R2</td>
            <td>No; runs in your own account</td>
            <td>
              Events, funnels, retention, replay, Web Vitals, feature flags and
              experiments
            </td>
          </tr>
          <tr>
            <td>Counterscale</td>
            <td>MIT</td>
            <td>Workers Analytics Engine, R2 for long-term</td>
            <td>No</td>
            <td>Pageviews, referrers, UTM sources</td>
          </tr>
          <tr>
            <td>Agent Analytics</td>
            <td>MIT</td>
            <td>D1 (or SQLite off Cloudflare)</td>
            <td>Yes</td>
            <td>Pageviews and custom events, errors, vitals</td>
          </tr>
        </tbody>
      </table>
      <p>
        Sources: <A href="https://flareboard.dev/pricing">Flareboard pricing</A>
        , <A href="https://github.com/Go7hic/flareboard">Flareboard README</A>,{' '}
        <A href="https://dataflare.dev/">Dataflare</A>,{' '}
        <A href="https://github.com/benvinegar/counterscale">
          Counterscale README
        </A>
        ,{' '}
        <A href="https://github.com/Agent-Analytics/agent-analytics">
          Agent Analytics README
        </A>
        , <A href="https://docs.flarepanel.dev/self-hosting">FlarePanel docs</A>
        .
      </p>

      <h2>Flareboard: the broadest feature list</h2>
      <p>
        Flareboard covers the most ground: web and product analytics, error
        tracking, OpenTelemetry logs, and on its paid plans session replay,
        heatmaps, feature flags, experiments and surveys. Its Free plan includes
        100,000 events a month, and it accepts PostHog SDKs. Two things to check
        before choosing it: the self-hosting licence is PolyForm Noncommercial,
        so a company that wants to run it on its own account needs a separate
        licence, and its AI assistant uses DeepSeek. Our{' '}
        <A href="/compare/flareboard">Flareboard comparison</A> has the details.
      </p>

      <h2>Dataflare: analytics your coding agent sets up</h2>
      <p>
        Dataflare installs into your own Cloudflare account with{' '}
        <code>npx dataflare-cli init</code> and is designed to be read by AI
        agents: an MCP server, a CLI and SQL behind every chart. It has feature
        flags and experiments evaluated in your Worker, and no hosted plan:
        Cloudflare bills you directly. Its tracker keeps a device id in
        localStorage unless you turn on its cookieless mode. See the{' '}
        <A href="/compare/dataflare">Dataflare comparison</A>.
      </p>

      <h2>Counterscale: the smallest setup</h2>
      <p>
        Counterscale counts pageviews with Workers Analytics Engine and is easy
        to deploy and keep. Analytics Engine keeps 90 days, so Counterscale
        shows the last 90 days and can store older data as Apache Arrow files in
        R2. Pick it when you want a privacy-friendly view of traffic and sources
        and nothing else. Our{' '}
        <A href="/compare/counterscale">Counterscale comparison</A> goes into
        more detail.
      </p>

      <h2>Agent Analytics: events for scripts and agents</h2>
      <p>
        Agent Analytics stores events in your own D1 database and is read from a
        CLI or over HTTP rather than a dashboard. It also runs off Cloudflare
        with SQLite. Pick it when the reader is a script or an AI agent, not a
        person.
      </p>

      <h2>FlarePanel: product analytics without servers</h2>
      <p>
        FlarePanel is an open-source fork of OpenPanel rebuilt for Cloudflare.
        Each project’s events live in its own Durable Object, accounts and
        settings in D1, and the raw event archive and session replays in R2, so
        there is no ClickHouse or Postgres to run. You get funnels, retention,
        user profiles, session replay, revenue, AI crawler tracking, an AI
        assistant on your own key and an MCP server.{' '}
        <A href="/blog/how-flarepanel-runs-on-cloudflare">
          How it runs on Cloudflare
        </A>{' '}
        explains the design, and{' '}
        <A href="https://docs.flarepanel.dev/self-hosting/costs">
          the cost page
        </A>{' '}
        works through what it costs at 1M and 10M events.
      </p>
      <p>
        The honest limits: self-hosting is tested on Workers Paid, and one
        project is one Durable Object, so a single very large project meets that
        object’s write limit before a ClickHouse cluster would.
      </p>

      <h2>Where Cloudflare Web Analytics fits</h2>
      <p>
        Cloudflare Web Analytics is free and cookieless, but it is a Cloudflare
        service rather than code you host, and it has no custom events, UTM
        reports or funnels. Many sites keep it for Core Web Vitals and add one
        of the tools above.{' '}
        <A href="/blog/cloudflare-web-analytics-alternative">
          What to add to Cloudflare Web Analytics
        </A>{' '}
        covers that setup.
      </p>

      <h2>Try it</h2>
      <p>
        Deploy FlarePanel to your own account with the{' '}
        <A href="https://docs.flarepanel.dev/self-hosting/deploy">
          Deploy to Cloudflare buttons
        </A>
        , or start on the hosted{' '}
        <A href="https://dashboard.flarepanel.dev/onboarding">Free plan</A>{' '}
        (3,000 events a month, no card) and move later: the SDK setup is the
        same either way.
      </p>
    </>
  );
}

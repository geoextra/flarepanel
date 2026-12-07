import { A, Callout, Code } from '@/components/blog/prose';
import type { PostMeta } from '@/lib/blog';

export const meta: PostMeta = {
  slug: 'cloudflare-web-analytics-alternative',
  coverTitle: 'Outgrowing Cloudflare Web Analytics?',
  title: 'Outgrowing Cloudflare Web Analytics? What to add, and what to keep',
  description:
    'Cloudflare Web Analytics is free and private, but it has no custom events, no UTM campaigns and no funnels. Here is what it does well, where it stops, and how FlarePanel adds product analytics on the same Cloudflare network.',
  date: '2026-12-01',
  updated: '2026-12-07',
  author: 'FlarePanel team',
  tags: ['Guides'],
  faq: [
    {
      q: 'Does Cloudflare Web Analytics support custom events or UTM parameters?',
      a: 'Not today. Cloudflare’s own FAQ says Web Analytics does not support custom events and does not log query strings, so UTM parameters are not reported.',
    },
    {
      q: 'What is a good Cloudflare Web Analytics alternative that still runs on Cloudflare?',
      a: 'FlarePanel is open-source product analytics built on Cloudflare Workers, D1, Durable Objects and R2. It adds custom events, UTM campaigns, funnels, retention, session replay and AI crawler tracking, without cookies. Use FlarePanel Cloud from $1 a month, or deploy it to your own Cloudflare account.',
    },
    {
      q: 'Can I keep Cloudflare Web Analytics and add FlarePanel?',
      a: 'Yes. They do not conflict. Many sites keep Cloudflare Web Analytics for Core Web Vitals and use FlarePanel for events, campaigns and product analytics.',
    },
  ],
};

export default function Post() {
  return (
    <>
      <Callout>
        <strong>Short answer:</strong> keep Cloudflare Web Analytics if
        pageviews and Core Web Vitals are all you need. Once you want to know
        which campaign brought a sign-up, where people drop out of a checkout or
        which AI bots read your docs, you need product analytics on top.
        FlarePanel is open source, sets no cookies and runs on Cloudflare
        itself.
      </Callout>
      <p>
        Cloudflare Web Analytics is one of the best free deals on the web: a
        one-line beacon (or one toggle for proxied sites), no cookies, no
        consent banner, and page-load performance thrown in. For a blog or a
        small marketing site it is often enough.
      </p>
      <p>
        It is also deliberately small. This post is about the moment it stops
        being enough, and what to add without leaving Cloudflare.
      </p>

      <h2>What Cloudflare Web Analytics does well</h2>
      <ul>
        <li>
          <strong>Free and private.</strong> No cookies or fingerprinting, and
          no cost on any plan.
        </li>
        <li>
          <strong>Zero setup for proxied sites.</strong> If your domain is on
          Cloudflare, you switch it on and the beacon is injected for you.
        </li>
        <li>
          <strong>Performance data.</strong> Core Web Vitals and page-load
          timings per page, which most analytics tools do not collect.
        </li>
      </ul>

      <h2>Where it stops</h2>
      <p>
        These limits come from{' '}
        <A href="https://developers.cloudflare.com/web-analytics/faq/">
          Cloudflare’s own FAQ
        </A>{' '}
        and{' '}
        <A href="https://developers.cloudflare.com/web-analytics/limits/">
          limits page
        </A>
        :
      </p>
      <ul>
        <li>
          <strong>No custom events.</strong> You cannot count a sign-up, a
          purchase or a button click, only page loads.
        </li>
        <li>
          <strong>No UTM campaigns.</strong> Query strings are not logged, so a
          newsletter link with <Code>utm_campaign=december</Code> looks the same
          as any other visit.
        </li>
        <li>
          <strong>A cap on sites not proxied through Cloudflare</strong>: ten
          per account, unless support raises it.
        </li>
      </ul>
      <p>
        And by design it has no funnels, no retention, no user profiles, no
        session replay and no revenue. It answers “how many people looked at
        what?”, not “what did they do, and did it work?”.
      </p>

      <h2>What FlarePanel adds</h2>
      <p>
        FlarePanel is an open-source (AGPL-3.0) product analytics platform built
        on the same network: Workers take in events, Durable Objects keep each
        project’s events, sessions and realtime state, D1 holds accounts and
        settings, and R2 keeps the raw archive and replays. On top of what
        Cloudflare Web Analytics shows you get:
      </p>
      <ul>
        <li>
          <strong>Custom events and properties.</strong> Track{' '}
          <Code>signup</Code>, <Code>checkout</Code> or anything else, with your
          own properties, from the browser or the server.
        </li>
        <li>
          <strong>Campaigns.</strong> UTM source, medium and campaign on every
          session, so you can see which newsletter or ad actually converted.
        </li>
        <li>
          <strong>Funnels, retention and cohorts</strong> to see where people
          drop out and whether they come back.
        </li>
        <li>
          <strong>Profiles and revenue</strong>, when you identify signed-in
          users and send purchase amounts.
        </li>
        <li>
          <strong>Session replay</strong>, with inputs and text masked by
          default.
        </li>
        <li>
          <strong>AI traffic.</strong> Visitors from ChatGPT, Perplexity, Claude
          and Gemini in their own channel, and the{' '}
          <A href="/blog/track-ai-crawlers">AI crawlers</A> that read your
          pages. If your zone is on Cloudflare, FlarePanel can read crawler hits
          from it with a read-only token, no code.
        </li>
      </ul>
      <p>
        Like Cloudflare Web Analytics, FlarePanel sets no cookies and keeps no
        persistent visitor id; unique visitors come from a{' '}
        <A href="/blog/cookieless-visitor-counting">daily salted hash</A>.
      </p>

      <h2>Hosted or on your own Cloudflare account</h2>
      <p>
        You can use FlarePanel Cloud, from $1 a month for 5,000 events with
        every feature on every plan, or deploy it to your own Cloudflare
        account. Self-hosted, there are no database servers to run: no
        ClickHouse, no Postgres, no Redis. The{' '}
        <A href="https://docs.flarepanel.dev/self-hosting/deploy">
          deploy guide
        </A>{' '}
        walks through it, and{' '}
        <A href="/blog/how-flarepanel-runs-on-cloudflare">
          how FlarePanel runs on Cloudflare
        </A>{' '}
        explains the design.
      </p>

      <h2>Keep both if you like</h2>
      <p>
        There is no need to pick one. The two scripts do not conflict, and
        Cloudflare Web Analytics remains a good free source of Core Web Vitals.
        A common setup is Cloudflare for performance, FlarePanel for what people
        do.
      </p>
      <p>
        For a side-by-side with other tools, see the comparisons with{' '}
        <A href="/compare/plausible">Plausible</A>,{' '}
        <A href="/compare/umami">Umami</A> and{' '}
        <A href="/compare/counterscale">Counterscale</A>, which also runs on
        Cloudflare. Or{' '}
        <A href="https://dashboard.flarepanel.dev/onboarding">
          create a project
        </A>{' '}
        and try it: the Free plan covers 3,000 events a month, no card needed.
      </p>
    </>
  );
}

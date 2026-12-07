import { A, Callout } from '@/components/blog/prose';
import type { PostMeta } from '@/lib/blog';

export const meta: PostMeta = {
  slug: 'cloudflare-web-analytics-alternatives',
  coverTitle: 'Cloudflare Web Analytics alternatives',
  title:
    'Cloudflare Web Analytics alternatives with events, funnels and replay',
  description:
    'Five alternatives to Cloudflare Web Analytics compared on what it lacks: custom events, UTM campaigns, funnels, session replay and long retention. Free plans, cookies and self-hosting for FlarePanel, Plausible, Umami, PostHog and Counterscale.',
  date: '2026-12-04',
  author: 'FlarePanel team',
  tags: ['Guides'],
  faq: [
    {
      q: 'What is the best alternative to Cloudflare Web Analytics?',
      a: 'It depends on what you miss. For custom events, funnels, retention and session replay while staying on Cloudflare, FlarePanel. For a simple privacy-first dashboard, Plausible or Umami. For a large product suite, PostHog. For pageviews only on your own Cloudflare account, Counterscale.',
    },
    {
      q: 'Which Cloudflare Web Analytics alternative has a free plan?',
      a: 'FlarePanel (3,000 events a month), Umami Cloud (100K events a month, one website) and PostHog (1M events a month) have free plans. Counterscale is free software you run on your own Cloudflare account. Plausible has a 30-day trial.',
    },
    {
      q: 'Can I keep Cloudflare Web Analytics and add another tool?',
      a: 'Yes. A common setup keeps Cloudflare Web Analytics for Core Web Vitals and adds a second tool for events and campaigns. The scripts do not conflict, though counts differ a little because each tool filters bots its own way.',
    },
  ],
};

export default function Post() {
  return (
    <>
      <Callout>
        <strong>Short answer:</strong> Cloudflare Web Analytics is free and
        cookieless but has no custom events, no UTM reports and no funnels, and
        keeps only a ~10% sample after 7 days. FlarePanel adds all of that on
        Cloudflare; Plausible and Umami are simpler privacy-first dashboards;
        PostHog is the broad product suite; Counterscale is a pageview counter
        you host on Cloudflare yourself.
      </Callout>

      <p>
        Cloudflare Web Analytics is a fine starting point: one switch if your
        site is proxied through Cloudflare, no cookies, and Core Web Vitals
        included. People look for an alternative when they need to count
        sign-ups or purchases, see which campaign worked, or keep full data for
        longer than a week. The{' '}
        <A href="https://developers.cloudflare.com/web-analytics/faq/">
          Cloudflare FAQ
        </A>{' '}
        says custom events are not supported yet, and the{' '}
        <A href="https://developers.cloudflare.com/web-analytics/limits/">
          limits page
        </A>{' '}
        describes the six-month window and the sampling after 7 days.
      </p>

      <h2>The alternatives at a glance</h2>
      <p>
        Facts from each company’s own pricing and docs pages, checked on 26
        November 2026 (Counterscale 29 November). Prices change; follow the
        comparison links for sources.
      </p>
      <table>
        <thead>
          <tr>
            <th />
            <th>Free plan</th>
            <th>Cookies</th>
            <th>Self-host</th>
            <th>Funnels</th>
            <th>Replay</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>
              <A href="/">FlarePanel</A>
            </td>
            <td>3,000 events/mo</td>
            <td>None</td>
            <td>Yes, on Cloudflare or Docker</td>
            <td>Yes</td>
            <td>Yes</td>
          </tr>
          <tr>
            <td>
              <A href="/compare/plausible">Plausible</A>
            </td>
            <td>30-day trial</td>
            <td>None</td>
            <td>Community Edition</td>
            <td>Business plan</td>
            <td>Not listed</td>
          </tr>
          <tr>
            <td>
              <A href="/compare/umami">Umami</A>
            </td>
            <td>100K events/mo, 1 site</td>
            <td>None</td>
            <td>Yes</td>
            <td>Yes</td>
            <td>Business plan</td>
          </tr>
          <tr>
            <td>
              <A href="/compare/posthog">PostHog</A>
            </td>
            <td>1M events/mo</td>
            <td>Yes by default</td>
            <td>Limited</td>
            <td>Yes</td>
            <td>Yes</td>
          </tr>
          <tr>
            <td>
              <A href="/compare/counterscale">Counterscale</A>
            </td>
            <td>Free software</td>
            <td>Not confirmed</td>
            <td>Yes, on Cloudflare</td>
            <td>Not listed</td>
            <td>Not listed</td>
          </tr>
        </tbody>
      </table>

      <h2>FlarePanel: stay on Cloudflare, add product analytics</h2>
      <p>
        FlarePanel runs on Cloudflare’s own building blocks (Workers, Durable
        Objects, D1, R2), uses no cookies and adds what Web Analytics lacks:
        custom events, UTM campaigns, funnels, retention, user profiles, session
        replay and revenue. It also shows the AI crawlers that read your site
        and the visits AI answers send. It is open source (AGPL-3.0), hosted
        with a Free plan of 3,000 events a month, or self-hosted on your own
        Cloudflare account. If your site uses Cloudflare already, you can
        connect your zone to import crawler traffic without code.
      </p>

      <h2>Plausible: the simple privacy-first dashboard</h2>
      <p>
        Plausible is a lightweight, cookieless dashboard with EU-only hosting.
        Funnels and revenue goals are on the Business plan, and the self-hosted
        Community Edition leaves some of those out. Choose it for a clean
        one-page view. <A href="/compare/plausible">FlarePanel vs Plausible</A>.
      </p>

      <h2>Umami: open source with a generous free tier</h2>
      <p>
        Umami is MIT-licensed, cookieless and self-hostable, and Umami Cloud has
        a free tier of 100K events a month for one website. Session replay is on
        its Business plan. <A href="/compare/umami">FlarePanel vs Umami</A>.
      </p>

      <h2>PostHog: the broad product suite</h2>
      <p>
        PostHog bundles analytics, replay, feature flags, experiments and more,
        with a large free tier. It sets a cookie by default (cookieless mode is
        opt-in), and paid features are Cloud-only.{' '}
        <A href="/compare/posthog">FlarePanel vs PostHog</A>.
      </p>

      <h2>Counterscale: pageviews on your own Cloudflare</h2>
      <p>
        Counterscale is a small MIT-licensed counter on Workers Analytics
        Engine: the closest thing to Cloudflare Web Analytics that you host
        yourself, with 90 days in Analytics Engine and older data in R2. Its
        README describes pageviews, referrers and UTM sources, not funnels.{' '}
        <A href="/compare/counterscale">FlarePanel vs Counterscale</A>, and{' '}
        <A href="/blog/self-hosted-analytics-cloudflare-workers">
          all the self-hosted options on Workers
        </A>
        .
      </p>

      <h2>Moving over</h2>
      <p>
        You do not have to switch off Cloudflare Web Analytics. Add the
        FlarePanel script next to it, compare for a few weeks, and keep Web
        Analytics for Core Web Vitals if you like. The{' '}
        <A href="https://docs.flarepanel.dev/getting-started/cloudflare-web-analytics">
          step-by-step guide
        </A>{' '}
        covers it, and the{' '}
        <A href="https://dashboard.flarepanel.dev/onboarding">Free plan</A>{' '}
        needs no card.
      </p>
    </>
  );
}

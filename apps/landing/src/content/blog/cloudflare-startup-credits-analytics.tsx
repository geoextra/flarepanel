import { A, Callout } from '@/components/blog/prose';
import type { PostMeta } from '@/lib/blog';

export const meta: PostMeta = {
  slug: 'cloudflare-startup-credits-analytics',
  coverTitle: 'Analytics on startup credits',
  title: 'Run your product analytics on Cloudflare for Startups credits',
  description:
    'Self-hosted FlarePanel runs on Workers, Durable Objects, D1, Queues and R2, the usage-based products that Cloudflare for Startups credits cover. What the credits offset, the tiers, how to apply and the caveats.',
  date: '2026-12-04',
  author: 'FlarePanel team',
  tags: ['Guides'],
  faq: [
    {
      q: 'Do Cloudflare for Startups credits cover self-hosted FlarePanel?',
      a: 'They cover the usage-based Cloudflare products it runs on: Workers, Durable Objects, D1, Queues and R2 (R2 up to a cap per tier). Cloudflare’s startup page does not say whether the $5 Workers Paid subscription itself is deducted, so ask startups@cloudflare.com if that matters to you.',
    },
    {
      q: 'How much are Cloudflare for Startups credits?',
      a: 'Up to $350,000 for one year, in three tiers: $10,000 for bootstrapped or self-funded startups or those under $1M raised, $100,000 for startups under $5M raised and funded by an affiliated partner, and $350,000 for startups with $5M or more raised and funded by an affiliated partner. Checked on Cloudflare’s page on 4 December 2026.',
    },
    {
      q: 'Can I use startup credits for FlarePanel Cloud?',
      a: 'No. Credits apply to your own Cloudflare account. FlarePanel Cloud runs on our account and is billed by us; it has a Free plan of 3,000 events a month. To use your credits, self-host FlarePanel on your own Cloudflare account.',
    },
    {
      q: 'Is FlarePanel part of the Cloudflare for Startups programme?',
      a: 'No. FlarePanel is independent and not affiliated with Cloudflare. The programme is Cloudflare’s; you apply to Cloudflare directly, and acceptance is at Cloudflare’s discretion.',
    },
  ],
};

export default function Post() {
  return (
    <>
      <Callout>
        <strong>Short answer:</strong> yes. If your startup is accepted into
        Cloudflare for Startups, the credits cover the usage-based products that
        self-hosted FlarePanel runs on (Workers, Durable Objects, D1, Queues and
        R2), so your product analytics costs come out of the credit balance for
        up to a year.
      </Callout>

      <p>
        Cloudflare for Startups gives early-stage companies up to $350,000 in
        credits for a year. FlarePanel is open-source product analytics built
        only on Cloudflare’s developer platform, with no ClickHouse or Postgres
        server, so its whole bill is on Cloudflare and its usage is in products
        the credits apply to. The facts on this page come from{' '}
        <A href="https://www.cloudflare.com/forstartups/">
          Cloudflare’s startup programme page
        </A>
        , checked on 4 December 2026. FlarePanel is not affiliated with
        Cloudflare or the programme.
      </p>

      <h2>What self-hosted FlarePanel runs on</h2>
      <table>
        <thead>
          <tr>
            <th>FlarePanel part</th>
            <th>Cloudflare product</th>
            <th>Covered by credits</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>API and dashboard</td>
            <td>Workers</td>
            <td>Yes</td>
          </tr>
          <tr>
            <td>Each project’s events, sessions and rollups</td>
            <td>Durable Objects</td>
            <td>Yes</td>
          </tr>
          <tr>
            <td>Accounts, projects and settings</td>
            <td>D1</td>
            <td>Yes</td>
          </tr>
          <tr>
            <td>Background jobs: exports, insights, notifications</td>
            <td>Queues</td>
            <td>Yes</td>
          </tr>
          <tr>
            <td>Raw event archive and session replays</td>
            <td>R2</td>
            <td>Yes, up to $2,500, $5,000 or $10,000 by tier</td>
          </tr>
          <tr>
            <td>AI assistant</td>
            <td>Your own OpenAI or Anthropic key</td>
            <td>Not a Cloudflare cost</td>
          </tr>
        </tbody>
      </table>
      <p>
        FlarePanel does not use Workers AI or AI Gateway, which the programme
        does not cover for new startups. Its AI features run on your own
        OpenAI or Anthropic key, billed by that provider.
      </p>

      <h2>What the credits would offset</h2>
      <p>
        Our{' '}
        <A href="https://docs.flarepanel.dev/self-hosting/costs">cost page</A>{' '}
        works this out from Cloudflare’s published prices. One project costs
        about $5.15 a month at 1 million events and about $7 at 10 million; each
        further million adds roughly $0.55, so 100 million events a month comes
        to about $56 before storage. Almost all of that beyond the $5 plan fee is
        Worker requests, CPU time and Durable Object requests, which the credits
        cover.
      </p>
      <p>
        At small volumes the bill is mostly the $5 Workers Paid subscription.
        Cloudflare’s page lists the usage-based products the credits cover but
        does not say whether that subscription is deducted, so treat it as your
        cost unless Cloudflare tells you otherwise. The credits matter most once
        traffic grows: even the smallest tier, $10,000 for a year, is far more
        than these estimates at tens of millions of events a month.
      </p>

      <h2>The tiers</h2>
      <table>
        <thead>
          <tr>
            <th>Tier</th>
            <th>Credits</th>
            <th>Who qualifies</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>Tier 3</td>
            <td>$10,000</td>
            <td>
              Bootstrapped or self-funded, or under $1M raised. No minimum
              funding.
            </td>
          </tr>
          <tr>
            <td>Tier 2</td>
            <td>$100,000</td>
            <td>Under $5M raised, funded by an affiliated partner</td>
          </tr>
          <tr>
            <td>Tier 1</td>
            <td>$350,000</td>
            <td>$5M or more raised, funded by an affiliated partner</td>
          </tr>
        </tbody>
      </table>
      <p>
        Credits last one year or until they are used up, whichever comes first,
        and Cloudflare does not extend them. The programme is a one-time
        opportunity per startup and credits cannot be moved between accounts.
        It is not open to educational institutions, personal blogs,
        consultancies, agencies, MSPs or resellers.
      </p>

      <h2>How to set it up</h2>
      <ol>
        <li>
          Apply on{' '}
          <A href="https://www.cloudflare.com/forstartups/">
            cloudflare.com/forstartups
          </A>
          . Cloudflare says review usually takes up to 48 hours.
        </li>
        <li>
          Once approved, deploy FlarePanel to the same Cloudflare account with
          the two Deploy buttons or with wrangler:{' '}
          <A href="https://docs.flarepanel.dev/self-hosting/deploy">
            self-hosting guide
          </A>
          .
        </li>
        <li>
          Add the script tag or an SDK to your site or app. Usage is deducted
          from your credit balance, and your monthly Cloudflare invoice shows
          what was covered.
        </li>
        <li>
          Before the year ends, set a{' '}
          <A href="https://developers.cloudflare.com/workers/platform/spend-management/">
            spending alert
          </A>{' '}
          so the move to normal billing is not a surprise.
        </li>
      </ol>

      <h2>Caveats</h2>
      <ul>
        <li>
          Acceptance is at Cloudflare’s discretion, and the tiers and caps can
          change. Check the programme page before you plan around it.
        </li>
        <li>
          Credits only help if you self-host. FlarePanel Cloud is billed by us
          and has its own{' '}
          <A href="/pricing">Free plan of 3,000 events a month</A>.
        </li>
        <li>
          One Durable Object per project is one writer, so a single very large
          project reaches that limit before a ClickHouse cluster would. The{' '}
          <A href="/blog/how-flarepanel-runs-on-cloudflare">architecture post</A>{' '}
          explains the trade-off.
        </li>
      </ul>

      <h2>Not ready to self-host?</h2>
      <p>
        Start on <A href="/pricing">FlarePanel Cloud</A> for free and move to
        your own Cloudflare account later: the SDK setup stays the same, only
        the API address changes.
      </p>
    </>
  );
}

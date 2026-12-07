import { A, Callout, Code, Pre } from '@/components/blog/prose';
import type { PostMeta } from '@/lib/blog';

export const meta: PostMeta = {
  slug: 'self-host-analytics-docker',
  coverTitle: 'Self-host with Docker',
  title: 'Self-host FlarePanel on your own server with Docker',
  description:
    'FlarePanel now runs on any Linux machine with Docker, as well as on Cloudflare. A walk through the install, upgrades, backups and data retention, and how to choose between the two.',
  date: '2026-11-28',
  author: 'FlarePanel team',
  tags: ['Guides'],
};

export default function Post() {
  return (
    <>
      <p>
        FlarePanel was built to run on Cloudflare: Workers, Durable Objects, D1
        and R2 in your own account, with no servers to look after. Some teams
        need the opposite: data on hardware they control, or a Docker host they
        already run. Since version 1.0 the same code, dashboard and SDKs run on
        a single Linux machine too.
      </p>

      <h2>Which one to pick</h2>
      <ul>
        <li>
          <strong>Cloudflare</strong> when you want nothing to maintain and
          traffic that can grow without resizing a machine. It needs the Workers
          Paid plan and a domain on Cloudflare DNS, and the{' '}
          <A href="https://docs.flarepanel.dev/self-hosting/deploy">
            Deploy to Cloudflare
          </A>{' '}
          buttons set it up in two steps.
        </li>
        <li>
          <strong>Your own server</strong> when data must stay on your own
          machines. You need Docker with the Compose plugin, 4 GB of memory or
          more and two hostnames.
        </li>
      </ul>
      <p>
        Reports, funnels, retention, sessions and replay, profiles, cohorts,
        realtime, bots and AI crawlers, public widgets, AI answers, imports,
        exports, Search Console, the REST API and MCP work on both.
      </p>

      <h2>What runs on the server</h2>
      <p>
        ClickHouse stores events, Redis holds buffers and queues, Redpanda
        carries the event stream, and two FlarePanel containers run the API with
        its background jobs and the dashboard. The images are published for{' '}
        <Code>amd64</Code> and <Code>arm64</Code>, so there is nothing to build.
      </p>

      <h2>Install in four commands</h2>
      <Pre lang="bash">{`git clone https://github.com/flarepanel-dev/flarepanel.git
cd flarepanel/self-hosting
cp env.example .env      # set your hostnames and two secrets
docker compose --profile proxy up -d`}</Pre>
      <p>
        In <Code>.env</Code> you set the dashboard and API addresses and fill{' '}
        <Code>COOKIE_SECRET</Code> and <Code>ENCRYPTION_KEY</Code> with the
        output of <Code>openssl rand -hex 32</Code>. The <Code>proxy</Code>{' '}
        profile adds Caddy for TLS; leave it out to put your own proxy in front.
        Then open the dashboard and create the first account. Sign-ups are
        closed after that unless you open them, so everyone else needs an
        invitation.
      </p>
      <Callout>
        Keep a copy of <Code>ENCRYPTION_KEY</Code> somewhere safe. Without it,
        stored AI and integration keys cannot be read after a restore.
      </Callout>
      <p>
        A <Code>smoke-test.sh</Code> script checks a fresh install end to end:
        it creates a test account and project, sends five events and reads them
        back.
      </p>

      <h2>Images you can check</h2>
      <p>
        The API and dashboard images are built by a public GitHub Actions
        workflow from a clean checkout, with no build secrets, and run as a
        non-root user. Each one carries a signed build record you can verify:
      </p>
      <Pre lang="bash">{`gh attestation verify \\
  oci://ghcr.io/flarepanel-dev/flarepanel-api:latest \\
  -R flarepanel-dev/flarepanel`}</Pre>

      <h2>Upgrades, backups and retention</h2>
      <p>
        Upgrading is <Code>git pull</Code>, then{' '}
        <Code>docker compose pull</Code> and <Code>up -d</Code>; a{' '}
        <Code>migrate</Code> service applies database changes before the app
        starts. <Code>backup.sh</Code> writes the SQLite file with accounts and
        settings plus a ClickHouse backup of events, sessions, profiles and
        replays, while the app keeps running. <Code>restore.sh</Code> asks
        before it overwrites anything.
      </p>
      <p>
        ClickHouse keeps events until you say otherwise. To keep them for, say,
        400 days, set a TTL on the events and sessions tables; the{' '}
        <A href="https://docs.flarepanel.dev/self-hosting/server">
          server guide
        </A>{' '}
        has the exact commands.
      </p>

      <h2>What differs from Cloudflare</h2>
      <ul>
        <li>
          The no-code Cloudflare crawler import needs a Cloudflare install; on a
          server, report crawlers from your server or edge instead.
        </li>
        <li>
          Visitor location comes from a GeoLite2 database built into the image
          rather than Cloudflare’s edge.
        </li>
        <li>Email goes out over SMTP or Resend.</li>
      </ul>

      <h2>Read next</h2>
      <p>
        The full guide is{' '}
        <A href="https://docs.flarepanel.dev/self-hosting/server">
          Deploy to your own server
        </A>
        , and{' '}
        <A href="/blog/how-flarepanel-runs-on-cloudflare">
          How FlarePanel runs on Cloudflare
        </A>{' '}
        explains the other option. Self-hosting is free and has no event limits.
        If you would rather not run anything,{' '}
        <A href="https://dashboard.flarepanel.dev/onboarding">
          the hosted version
        </A>{' '}
        has a Free plan: 3,000 events a month, no card.
      </p>
    </>
  );
}

import { A, Callout, Code, Pre } from '@/components/blog/prose';
import type { PostMeta } from '@/lib/blog';

export const meta: PostMeta = {
  slug: 'open-source-session-replay',
  coverTitle: 'Open-source session replay',
  title: 'Open-source session replay, without cookies or servers to run',
  description:
    'How session replay works, what it should never record, and how FlarePanel records sessions with rrweb, masks text and inputs by default and stores replays in Cloudflare R2.',
  date: '2026-12-01',
  author: 'FlarePanel team',
  tags: ['Guides', 'Privacy'],
  faq: [
    {
      q: 'Which open-source product analytics tools include session replay?',
      a: 'OpenReplay, PostHog, OpenPanel and FlarePanel all include session replay with their analytics. FlarePanel (AGPL-3.0) records with rrweb, masks every input and all text by default, and stores replays in Cloudflare R2, so you can self-host it on your own Cloudflare account without ClickHouse, Postgres or Redis.',
    },
    {
      q: 'Does session replay record passwords and personal data?',
      a: 'It should not. In FlarePanel every input is masked and all text is replaced with asterisks by default, hidden inputs are never recorded, and you can block whole elements with a data attribute. You opt specific elements back in, not out.',
    },
    {
      q: 'How long are session replays kept?',
      a: 'In FlarePanel, 30 days. Each replay is stored as compressed chunks in R2 and removed by a lifecycle rule after that.',
    },
  ],
};

export default function Post() {
  return (
    <>
      <Callout>
        <strong>Short answer:</strong> FlarePanel includes session replay on
        every plan. Turn it on with one option in the web SDK. It records with
        rrweb, masks all inputs and text by default, keeps replays for 30 days
        in Cloudflare R2, and shows each replay next to the session’s events.
      </Callout>
      <p>
        A funnel tells you that 40% of people leave on the pricing step. It
        cannot tell you why. Watching five of those sessions usually can: a
        button below the fold, a form that rejects a valid postcode, a plan
        table that does not fit on a phone.
      </p>
      <p>
        That is what session replay is for. It is also the feature most likely
        to collect something it should not, so how it is built matters as much
        as whether you have it.
      </p>

      <h2>How session replay works</h2>
      <p>
        Replay is not video. A small recorder (FlarePanel uses the open-source{' '}
        <A href="https://github.com/rrweb-io/rrweb">rrweb</A>) takes a snapshot
        of the page’s structure, then records changes: elements added or
        removed, scrolls, clicks, mouse movement, window size. The player
        rebuilds the page from those records. That keeps recordings small and
        lets you skip idle time, but it also means the recorder sees every piece
        of text on the page, which is why masking has to be the default.
      </p>

      <h2>Private by default</h2>
      <p>With FlarePanel the recorder starts from “show nothing”:</p>
      <ul>
        <li>
          <strong>Every input is masked</strong>, so typed passwords, emails and
          card numbers never leave the browser.
        </li>
        <li>
          <strong>All text is masked</strong> and replaced with asterisks. You
          still see the layout, clicks and scrolls; you just cannot read the
          content.
        </li>
        <li>
          <strong>Hidden inputs are blocked</strong>, so CSRF tokens and similar
          values are never recorded.
        </li>
        <li>
          <strong>Blocked elements</strong>: anything with{' '}
          <Code>data-openpanel-replay-block</Code> is replaced by an empty box
          of the same size.
        </li>
      </ul>
      <p>
        When text is safe to show (navigation, headings, button labels), opt it
        back in with <Code>unmaskTextSelector</Code>. And like the rest of
        FlarePanel, replay sets no cookies.
      </p>

      <h2>Turning it on</h2>
      <p>One option in the web SDK:</p>
      <Pre lang="ts">{`import { FlarePanel } from '@flarepanel/web';

export const op = new FlarePanel({
  clientId: 'YOUR_CLIENT_ID',
  trackScreenViews: true,
  sessionReplay: {
    enabled: true,
    sampleRate: 0.5, // record half of all sessions
    unmaskTextSelector: 'nav, h1, h2, button',
  },
});`}</Pre>
      <p>
        <Code>sampleRate</Code> records a share of sessions, which is the
        easiest way to stay inside your monthly replay allowance on a busy site.
        The script-tag build loads the recorder only when replay is on, so sites
        that do not use it do not download it.
      </p>

      <h2>Where replays live</h2>
      <p>
        The recorder sends a chunk about every ten seconds of activity. Each
        chunk is stored gzip-compressed as one object in Cloudflare R2, and the
        project’s Durable Object marks the session so the Sessions page shows{' '}
        <strong>Watch replay</strong>. Chunks for sessions the project never saw
        are refused. Replays are removed after 30 days.
      </p>
      <p>
        Because a replay belongs to a normal FlarePanel session, the player
        shows the session’s events next to the recording, so you can jump
        straight to the moment someone added to cart or hit an error.
      </p>

      <h2>How much you can record</h2>
      <ul>
        <li>
          <strong>FlarePanel Cloud:</strong> replay is on every plan, with one
          recorded session per 100 plan events (from 1,000 up to 100,000 a
          month). The free trial records 500 a month.
        </li>
        <li>
          <strong>Self-hosted on Cloudflare:</strong> 10,000 recorded sessions a
          month per organization by default. You can raise it, set it to
          unlimited, or switch replay off per organization; the Sessions page
          warns at 80% and at the limit, so nobody’s Cloudflare bill grows by
          surprise.
        </li>
      </ul>

      <h2>Open-source replay options, briefly</h2>
      <p>If you are comparing tools, the open-source field is small:</p>
      <ul>
        <li>
          <strong>OpenReplay</strong> is replay-first, built for debugging, with
          DevTools data alongside each session.
        </li>
        <li>
          <strong>PostHog</strong> is a broad platform: analytics, replay,
          feature flags and experiments.{' '}
          <A href="/compare/posthog">FlarePanel vs PostHog</A>.
        </li>
        <li>
          <strong>OpenPanel</strong> is product analytics with replay, running
          on ClickHouse, Postgres and Redis. FlarePanel is a fork of it rebuilt
          for Cloudflare.{' '}
          <A href="/compare/openpanel">FlarePanel vs OpenPanel</A>.
        </li>
        <li>
          <strong>FlarePanel</strong> fits when you want analytics first
          (events, funnels, retention, AI traffic) with replay attached, no
          cookies, and the option to self-host on Cloudflare without any
          database servers.
        </li>
      </ul>
      <p>
        To try it,{' '}
        <A href="https://dashboard.flarepanel.dev/onboarding">
          create a project
        </A>
        ; the Free plan covers 3,000 events a month, no card needed. Self-hosting is covered in the{' '}
        <A href="https://docs.flarepanel.dev/self-hosting/deploy">
          deploy guide
        </A>
        .
      </p>
    </>
  );
}

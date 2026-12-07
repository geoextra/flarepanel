import { A, Callout, Code, Pre } from '@/components/blog/prose';
import type { PostMeta } from '@/lib/blog';

export const meta: PostMeta = {
  slug: 'track-ai-crawlers',
  coverTitle: 'See which AI crawlers read your site',
  title:
    'GPTBot, ClaudeBot and friends: how to see which AI crawlers read your site',
  description:
    'AI crawlers never run JavaScript, so normal analytics cannot see them. Here is how FlarePanel records GPTBot, ClaudeBot, PerplexityBot and hundreds more from your server, your Cloudflare Worker or straight from your Cloudflare zone.',
  date: '2026-11-28',
  updated: '2026-12-07',
  author: 'FlarePanel team',
  tags: ['Guides', 'Engineering'],
  faq: [
    {
      q: 'How can I see which AI crawlers like GPTBot and ClaudeBot visit my website?',
      a: 'Report page requests from where they are served, because AI crawlers do not run JavaScript. With FlarePanel you either connect your Cloudflare zone with a read-only token (no code), or add a few lines to your Worker, Next.js middleware or server. The Bots & AI crawlers page then shows each bot, the pages it read and any 4xx or 5xx errors.',
    },
    {
      q: 'Does Google Analytics show GPTBot or ClaudeBot?',
      a: 'No. GA4 and other JavaScript trackers only see visitors that run their script, and AI crawlers fetch the HTML without running it.',
    },
  ],
};

export default function Post() {
  return (
    <>
      <Callout>
        <strong>Short answer:</strong> AI crawlers do not run JavaScript, so GA4
        and other script-based tools never see them. Record them where the page
        is served: connect your Cloudflare zone to FlarePanel with a read-only
        token (no code), or add a few lines to your Worker, Next.js middleware
        or server. Each bot then shows up by name, with the pages it read.
      </Callout>
      <p>
        A growing share of the requests your site serves come from AI systems:
        crawlers collecting training data, crawlers building the index that AI
        search answers from, and assistants fetching a page because a person
        just asked them something. Most analytics tools show none of it. This
        post explains why, and how FlarePanel’s{' '}
        <strong>Bots &amp; AI crawlers</strong> page fills the gap.
      </p>

      <h2>Why your analytics script cannot see them</h2>
      <p>
        GPTBot, ClaudeBot and PerplexityBot download your HTML and leave. They
        do not run JavaScript, so a tracking script such as FlarePanel’s{' '}
        <Code>op1.js</Code> never loads and nothing is recorded. The only place
        that sees these requests is the one that serves them: your server, your
        Cloudflare Worker or your framework’s middleware.
      </p>
      <p>
        So FlarePanel takes bot hits from there. You report a request (path,
        user agent and, ideally, the response status), FlarePanel matches the
        user agent against its bot list of several hundred crawlers, and keeps
        the hit only when it is a known bot. Every human request you report is
        dropped.
      </p>
      <Callout>
        Bot hits are never analytics events. They do not appear in your reports
        and do not count towards your event quota.
      </Callout>

      <h2>Five groups, by what the bot came for</h2>
      <p>
        “Bots” is too broad to act on, so every hit lands in one of five groups:
      </p>
      <ul>
        <li>
          <strong>AI answers</strong>: an assistant fetched the page because a
          person asked it something. ChatGPT-User, Claude-User, Perplexity-User.
          These are the visits closest to a citation.
        </li>
        <li>
          <strong>AI search indexing</strong>: OAI-SearchBot, Claude-SearchBot,
          PerplexityBot, building the index AI search draws from.
        </li>
        <li>
          <strong>AI training</strong>: GPTBot, ClaudeBot, CCBot, Bytespider,
          Applebot-Extended and others collecting training data.
        </li>
        <li>
          <strong>Search engines</strong>: Googlebot and Bingbot.
        </li>
        <li>
          <strong>Other</strong>: SEO tools, uptime monitors, feed readers, link
          previews.
        </li>
      </ul>
      <p>
        The difference matters. You might be happy to be read by assistants
        answering questions and less happy about training crawls; you can only
        decide once you can see them apart.
      </p>

      <h2>Option 1: connect Cloudflare, no code</h2>
      <p>
        If your site’s DNS is proxied through Cloudflare, FlarePanel can read
        crawler traffic straight from your zone’s analytics. You create a
        read-only API token (Zone → Analytics → Read, limited to that one zone),
        paste it into the Cloudflare card on the page and pick the zone. It
        works on every Cloudflare plan, including Free.
      </p>
      <p>
        The first sync reads the last 7 days, then FlarePanel syncs every hour.
        Two honest caveats: Cloudflare samples analytics on busy zones, so these
        numbers are estimates, and the import matches by user agent only. The
        page labels the source as <em>Cloudflare</em> so you always know.
      </p>

      <h2>Option 2: a few lines in your Worker or server</h2>
      <p>
        For exact numbers, report from the place that serves the page. On a
        Cloudflare Worker the SDK wraps your handler, returns every response as
        it is and reports bot requests after the response is sent, so the page
        is never slowed down:
      </p>
      <Pre lang="ts">{`import { withCrawlCapture } from '@flarepanel/sdk';

export default withCrawlCapture({
  async fetch(request, env) {
    return fetch(request); // whatever your Worker already does
  },
});`}</Pre>
      <p>
        There is a <Code>captureCrawl</Code> helper for Next.js middleware, a{' '}
        <Code>trackCrawl</Code> function for any JavaScript server, and a plain{' '}
        <Code>POST /track/crawl</Code> endpoint for everything else. All of them
        need the client secret, so the report always comes from your server and
        never from a browser.
      </p>
      <p>
        You can use both options together. FlarePanel never adds them up for the
        same hour: an hour your snippet reported shows its exact numbers, and
        Cloudflare’s estimates fill the hours it did not.
      </p>

      <h2>Real crawler, or someone pretending?</h2>
      <p>
        User agents are trivial to fake. When your Worker runs on Cloudflare,
        the SDK also sends Cloudflare’s verified-bot category, which Cloudflare
        sets after checking the request against the operator’s published IP
        ranges. The <strong>Verified only</strong> switch then hides everything
        that was not verified. Those fields are not present on every Cloudflare
        plan; without them the hits are kept unverified and the switch stays
        off.
      </p>

      <h2>What you learn from it</h2>
      <ul>
        <li>
          <strong>Which pages AI reads.</strong> The crawled pages table lists
          the most requested paths, including <Code>robots.txt</Code>,{' '}
          <Code>llms.txt</Code>, sitemaps and <Code>.md</Code> files.
        </li>
        <li>
          <strong>Where bots hit errors.</strong> Send the response status and
          each path shows its 4xx and 5xx counts. A crawler that keeps getting
          404s on your docs is a crawler that cannot cite them.
        </li>
        <li>
          <strong>Whether crawling turns into visitors.</strong> AI visibility
          puts crawler activity next to the visits that came from ChatGPT,
          Perplexity, Claude and Gemini in the same period.
        </li>
      </ul>

      <h2>Limits</h2>
      <p>
        Hits are kept for 30 days. On FlarePanel Cloud a project keeps up to
        100,000 bot hits a calendar month; past that the endpoint still answers
        and says the hit was not stored. Self-hosted installs have no allowance.
      </p>

      <h2>Read next</h2>
      <p>
        The full setup, the endpoint reference and the Cloudflare token steps
        are in{' '}
        <A href="https://docs.flarepanel.dev/tracking/ai-crawlers">
          AI crawlers and bots
        </A>
        . To check whether AI assistants actually name you, see{' '}
        <A href="/blog/ai-answer-visibility">Are you in ChatGPT’s answer?</A> To
        decide which bots to let in, see{' '}
        <A href="/blog/block-or-allow-ai-crawlers">
          the robots.txt guide for AI crawlers
        </A>
        . To try it on your own site,{' '}
        <A href="https://dashboard.flarepanel.dev/onboarding">
          create a project
        </A>
        . The Free plan covers 3,000 events a month, no card needed.
      </p>
    </>
  );
}

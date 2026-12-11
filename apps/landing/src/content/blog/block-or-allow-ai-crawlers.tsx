import { A, Callout, Code, Pre } from '@/components/blog/prose';
import type { PostMeta } from '@/lib/blog';

export const meta: PostMeta = {
  slug: 'block-or-allow-ai-crawlers',
  coverTitle: 'Block AI training, stay in AI answers',
  title:
    'Block AI training, stay in AI answers: a robots.txt guide for GPTBot, ClaudeBot and friends',
  description:
    'OpenAI, Anthropic and Google each run separate bots for training, search and live answers. Which ones to allow, which to block, a robots.txt you can copy, and how to check that the bots actually listen.',
  date: '2026-12-01',
  updated: '2026-12-10',
  author: 'FlarePanel team',
  tags: ['Guides'],
  faq: [
    {
      q: 'How do I block AI training crawlers but stay in ChatGPT and Claude answers?',
      a: 'Block the training bots (GPTBot, ClaudeBot, Google-Extended, CCBot) in robots.txt and allow the search and user bots (OAI-SearchBot, ChatGPT-User, Claude-SearchBot, Claude-User, PerplexityBot, Perplexity-User). Each company uses a separate user agent for each purpose, so you can treat them differently.',
    },
    {
      q: 'Does blocking Google-Extended remove my site from AI Overviews?',
      a: 'No. Google-Extended controls whether content is used for Gemini training and grounding outside Search. AI Overviews and AI Mode are part of Google Search, which is controlled by Googlebot rules and snippet settings such as nosnippet.',
    },
    {
      q: 'How do I block GPTBot?',
      a: 'Add a group for it to robots.txt at the root of your site: "User-agent: GPTBot" followed by "Disallow: /". That stops OpenAI training crawls. ChatGPT search uses OAI-SearchBot and live answers use ChatGPT-User, so leave those allowed if you still want ChatGPT to cite you.',
    },
    {
      q: 'How do I block all bots except Google?',
      a: 'Allow Googlebot in its own group ("User-agent: Googlebot" with "Allow: /"), then disallow everyone else ("User-agent: *" with "Disallow: /"). Be aware that this also blocks Bingbot and the AI search bots, so the site can drop out of Bing, Copilot, ChatGPT search and Perplexity.',
    },
    {
      q: 'Do AI crawlers respect robots.txt?',
      a: 'The large operators say their crawlers do, but robots.txt is voluntary. OpenAI says robots.txt rules may not apply to ChatGPT-User, because a person asked for the page. To be sure, check your server or Cloudflare logs for the bots you blocked, or enforce the block with Cloudflare AI Crawl Control.',
    },
  ],
};

export default function Post() {
  return (
    <>
      <Callout>
        <strong>Short answer:</strong> AI companies now split their crawlers by
        purpose. Block the training bots (GPTBot, ClaudeBot, Google-Extended,
        CCBot) if you do not want to be in training data, and allow the search
        and user bots so ChatGPT, Claude and Perplexity can still find and cite
        you. Then measure: robots.txt is a request, not a lock.
      </Callout>
      <p>
        “Should we block AI bots?” used to be a yes-or-no question. It is not
        anymore. A training crawl and a person asking ChatGPT about your product
        are very different things, and the large operators now give each its own
        user agent. That lets you say no to one and yes to the other.
      </p>

      <h2>The bots, by what they are for</h2>
      <p>
        From each operator’s own documentation (
        <A href="https://developers.openai.com/api/docs/bots">OpenAI</A>,{' '}
        <A href="https://support.claude.com/en/articles/8896518-robots-txt-controls">
          Anthropic
        </A>
        ,{' '}
        <A href="https://developers.google.com/search/docs/appearance/ai-features">
          Google
        </A>
        ):
      </p>
      <ul>
        <li>
          <strong>Training</strong>: <Code>GPTBot</Code> (OpenAI),{' '}
          <Code>ClaudeBot</Code> (Anthropic), <Code>Google-Extended</Code>{' '}
          (Gemini training and grounding, a robots.txt token rather than a
          separate crawler), <Code>CCBot</Code> (Common Crawl, used by many
          model makers), <Code>Applebot-Extended</Code> (Apple).
        </li>
        <li>
          <strong>AI search indexing</strong>: <Code>OAI-SearchBot</Code>{' '}
          (ChatGPT search), <Code>Claude-SearchBot</Code>,{' '}
          <Code>PerplexityBot</Code>. Blocking these makes it harder for the
          assistant to find and cite you.
        </li>
        <li>
          <strong>Fetches a person asked for</strong>: <Code>ChatGPT-User</Code>
          , <Code>Claude-User</Code>, <Code>Perplexity-User</Code>. These run
          when someone asks the assistant about a page right now. They are the
          closest thing to a visit.
        </li>
      </ul>
      <p>
        Two things often catch people out. First,{' '}
        <strong>Google-Extended does not control AI Overviews</strong>: those
        are part of Search and follow your Googlebot rules and snippet settings.
        Blocking Googlebot to stay out of AI Overviews would remove you from
        Google entirely. Second, OpenAI says robots.txt{' '}
        <strong>may not apply to ChatGPT-User</strong>, because a person asked
        for the page.
      </p>

      <h2>A robots.txt you can start from</h2>
      <p>
        This blocks training and allows search and answers. Adjust it to your
        own position; there is no right answer for every site.
      </p>
      <Pre lang="txt">{`# Training: no
User-agent: GPTBot
User-agent: ClaudeBot
User-agent: Google-Extended
User-agent: CCBot
User-agent: Applebot-Extended
Disallow: /

# AI search and live answers: yes
User-agent: OAI-SearchBot
User-agent: ChatGPT-User
User-agent: Claude-SearchBot
User-agent: Claude-User
User-agent: PerplexityBot
User-agent: Perplexity-User
Allow: /

# Everyone else, including Googlebot and Bingbot
User-agent: *
Allow: /

Sitemap: https://example.com/sitemap.xml`}</Pre>
      <p>
        Robots.txt applies per host, so <Code>docs.example.com</Code> needs its
        own file. OpenAI notes that its systems can take about a day to pick up
        a change.
      </p>
      <p>
        To build a file for your own site, use the free{' '}
        <A href="/tools/robots-txt-generator">robots.txt generator</A>, then
        test which AI bots your live file lets in with the{' '}
        <A href="/tools/ai-crawler-checker">AI crawler checker</A>.
      </p>

      <h2>On Cloudflare? You can enforce it</h2>
      <p>
        Robots.txt only states a preference. If your site is proxied through
        Cloudflare,{' '}
        <A href="https://developers.cloudflare.com/ai-crawl-control/">
          AI Crawl Control
        </A>{' '}
        (available on every plan) lists the AI crawlers hitting your zone and
        lets you block each one with a WAF rule. It can also manage your
        robots.txt for you and show which crawlers ignore it. Cloudflare itself
        reminds you that robots.txt compliance is voluntary; a block rule is
        not.
      </p>

      <h2>Then check that it worked</h2>
      <p>
        Blocking is a guess until you can see what happens. What you want to
        know, week by week:
      </p>
      <ul>
        <li>Which AI bots still request pages, and which ones stopped.</li>
        <li>
          Whether the bots you allowed get 200s, or 403s and 404s because a
          firewall rule or a broken link got in the way.
        </li>
        <li>
          Whether the answer bots are fetching the pages you care about, and
          whether those pages then get visits from chatgpt.com or perplexity.ai.
        </li>
      </ul>
      <p>
        Your analytics script cannot answer any of this, because crawlers do not
        run JavaScript. FlarePanel records them where the page is served:
        connect your Cloudflare zone with a read-only token, or add a few lines
        to your Worker or server. Each hit is sorted into AI answers, AI search,
        AI training, search engines or other, with the pages it read and any
        errors. The setup is in{' '}
        <A href="/blog/track-ai-crawlers">
          how to see which AI crawlers read your site
        </A>
        , and the visits that follow are covered in{' '}
        <A href="/blog/track-ai-referral-traffic">
          how to track visitors from ChatGPT and Perplexity
        </A>
        .
      </p>
      <p>
        <A href="https://dashboard.flarepanel.dev/onboarding">
          Create a project
        </A>{' '}
        to try it; the Free plan covers 3,000 events a month, no card needed.
      </p>
    </>
  );
}

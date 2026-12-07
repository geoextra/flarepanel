import { A, Callout, Code, Pre } from '@/components/blog/prose';
import type { PostMeta } from '@/lib/blog';

export const meta: PostMeta = {
  slug: 'ai-crawler-user-agents',
  coverTitle: 'AI crawler user agents',
  title:
    'AI crawler user agents: GPTBot, ClaudeBot, PerplexityBot and the rest, by purpose',
  description:
    'A reference of the AI crawler user agents that matter for robots.txt: who runs each one, what it fetches for (training, AI search or a person’s question), and where the operator documents it.',
  date: '2026-12-04',
  author: 'FlarePanel team',
  tags: ['Guides'],
  faq: [
    {
      q: 'What is the user agent of OpenAI’s crawler?',
      a: 'OpenAI uses three: GPTBot collects training data, OAI-SearchBot indexes pages for ChatGPT search, and ChatGPT-User fetches a page when a person asks ChatGPT about it. Each has its own robots.txt token, so you can allow or block them separately.',
    },
    {
      q: 'Which AI crawlers are used for training?',
      a: 'GPTBot (OpenAI), ClaudeBot (Anthropic), Google-Extended (a robots.txt token for Gemini, not a separate crawler), Applebot-Extended (Apple), CCBot (Common Crawl), Meta-ExternalAgent (Meta) and Amazonbot, which Amazon says may be used to train its AI models.',
    },
    {
      q: 'Do AI user fetchers like ChatGPT-User follow robots.txt?',
      a: 'Not always. OpenAI says robots.txt rules may not apply to ChatGPT-User because a person started the request, and Perplexity says Perplexity-User generally ignores robots.txt for the same reason.',
    },
    {
      q: 'How do I check which AI crawlers my robots.txt blocks?',
      a: 'Use the free AI crawler checker at flarepanel.dev/tools/ai-crawler-checker. It reads your robots.txt and applies the crawlers’ own matching rules to each bot.',
    },
  ],
};

export default function Post() {
  return (
    <>
      <Callout>
        <strong>Short answer:</strong> each large AI company runs separate user
        agents for training (GPTBot, ClaudeBot), AI search indexing
        (OAI-SearchBot, Claude-SearchBot, PerplexityBot) and fetches a person
        asked for (ChatGPT-User, Claude-User, Perplexity-User). Block or allow
        them one by one in robots.txt; the table below lists who runs each and
        what it is for.
      </Callout>

      <p>
        Robots.txt only works when you name the right token, and the list keeps
        growing. This page is the reference we keep for ourselves: every entry
        comes from the operator’s own documentation, linked in the last column.
        To see what your own robots.txt says to each of them, run the{' '}
        <A href="/tools/ai-crawler-checker">AI crawler checker</A>.
      </p>

      <h2>The list, by purpose</h2>
      <table>
        <thead>
          <tr>
            <th>Token</th>
            <th>Operator</th>
            <th>Fetches for</th>
            <th>Docs</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>
              <Code>GPTBot</Code>
            </td>
            <td>OpenAI</td>
            <td>Training</td>
            <td>
              <A href="https://developers.openai.com/api/docs/bots">OpenAI</A>
            </td>
          </tr>
          <tr>
            <td>
              <Code>OAI-SearchBot</Code>
            </td>
            <td>OpenAI</td>
            <td>ChatGPT search index</td>
            <td>
              <A href="https://developers.openai.com/api/docs/bots">OpenAI</A>
            </td>
          </tr>
          <tr>
            <td>
              <Code>ChatGPT-User</Code>
            </td>
            <td>OpenAI</td>
            <td>A person’s question</td>
            <td>
              <A href="https://developers.openai.com/api/docs/bots">OpenAI</A>
            </td>
          </tr>
          <tr>
            <td>
              <Code>ClaudeBot</Code>
            </td>
            <td>Anthropic</td>
            <td>Training</td>
            <td>
              <A href="https://support.claude.com/en/articles/8896518-robots-txt-controls">
                Anthropic
              </A>
            </td>
          </tr>
          <tr>
            <td>
              <Code>Claude-SearchBot</Code>
            </td>
            <td>Anthropic</td>
            <td>Search index</td>
            <td>
              <A href="https://support.claude.com/en/articles/8896518-robots-txt-controls">
                Anthropic
              </A>
            </td>
          </tr>
          <tr>
            <td>
              <Code>Claude-User</Code>
            </td>
            <td>Anthropic</td>
            <td>A person’s question</td>
            <td>
              <A href="https://support.claude.com/en/articles/8896518-robots-txt-controls">
                Anthropic
              </A>
            </td>
          </tr>
          <tr>
            <td>
              <Code>PerplexityBot</Code>
            </td>
            <td>Perplexity</td>
            <td>Search index</td>
            <td>
              <A href="https://docs.perplexity.ai/guides/bots">Perplexity</A>
            </td>
          </tr>
          <tr>
            <td>
              <Code>Perplexity-User</Code>
            </td>
            <td>Perplexity</td>
            <td>A person’s question</td>
            <td>
              <A href="https://docs.perplexity.ai/guides/bots">Perplexity</A>
            </td>
          </tr>
          <tr>
            <td>
              <Code>Google-Extended</Code>
            </td>
            <td>Google</td>
            <td>Gemini training and grounding (a token, not a crawler)</td>
            <td>
              <A href="https://developers.google.com/search/docs/crawling-indexing/google-common-crawlers">
                Google
              </A>
            </td>
          </tr>
          <tr>
            <td>
              <Code>Applebot-Extended</Code>
            </td>
            <td>Apple</td>
            <td>Training (a token read by Applebot)</td>
            <td>
              <A href="https://support.apple.com/en-us/119829">Apple</A>
            </td>
          </tr>
          <tr>
            <td>
              <Code>CCBot</Code>
            </td>
            <td>Common Crawl</td>
            <td>Open web archive, widely used for training</td>
            <td>
              <A href="https://commoncrawl.org/ccbot">Common Crawl</A>
            </td>
          </tr>
          <tr>
            <td>
              <Code>Meta-ExternalAgent</Code>
            </td>
            <td>Meta</td>
            <td>Training and indexing</td>
            <td>
              <A href="https://developers.facebook.com/docs/sharing/webmasters/web-crawlers/">
                Meta
              </A>
            </td>
          </tr>
          <tr>
            <td>
              <Code>Amazonbot</Code>
            </td>
            <td>Amazon</td>
            <td>Product improvement; may be used to train Amazon AI models</td>
            <td>
              <A href="https://developer.amazon.com/amazonbot">Amazon</A>
            </td>
          </tr>
        </tbody>
      </table>

      <h2>Three things that catch people out</h2>
      <ul>
        <li>
          <strong>Google-Extended is not a separate bot.</strong> Googlebot does
          the fetching; the token only decides whether the content may be used
          for Gemini. It does not remove you from AI Overviews, which are part
          of Google Search.
        </li>
        <li>
          <strong>User fetchers may skip robots.txt.</strong> OpenAI says rules{' '}
          “may not apply” to ChatGPT-User, and Perplexity says Perplexity-User{' '}
          “generally ignores” them, because a person asked for the page.
        </li>
        <li>
          <strong>Anyone can claim to be GPTBot.</strong> A user agent is just a
          header. Operators publish IP ranges so you can verify, and Cloudflare
          marks verified bots for you.
        </li>
      </ul>

      <h2>A starting robots.txt</h2>
      <p>
        Block training, stay findable in AI answers. Adjust it to your own
        position; the reasoning for each line is in{' '}
        <A href="/blog/block-or-allow-ai-crawlers">
          our robots.txt guide for AI bots
        </A>
        .
      </p>
      <Pre lang="txt">{`User-agent: GPTBot
User-agent: ClaudeBot
User-agent: Google-Extended
User-agent: Applebot-Extended
User-agent: CCBot
User-agent: Meta-ExternalAgent
Disallow: /

User-agent: OAI-SearchBot
User-agent: ChatGPT-User
User-agent: Claude-SearchBot
User-agent: Claude-User
User-agent: PerplexityBot
User-agent: Perplexity-User
Allow: /

User-agent: *
Allow: /`}</Pre>

      <h2>See which of them actually visit</h2>
      <p>
        Robots.txt tells bots what you want; it does not tell you what they do.
        AI crawlers do not run JavaScript, so script-based analytics never sees
        them. FlarePanel records them from your Cloudflare zone (no code) or
        from your server, groups them by the purposes above and shows which
        pages each one reads.{' '}
        <A href="/blog/track-ai-crawlers">Here is how that works</A>, and the{' '}
        <A href="https://docs.flarepanel.dev/tracking/ai-crawlers">docs</A> have
        the setup. The{' '}
        <A href="https://dashboard.flarepanel.dev/onboarding">Free plan</A>{' '}
        covers 3,000 events a month, and bot hits do not count towards them.
      </p>
    </>
  );
}

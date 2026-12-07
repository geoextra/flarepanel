import { A, Callout, Code } from '@/components/blog/prose';
import type { PostMeta } from '@/lib/blog';

export const meta: PostMeta = {
  slug: 'track-ai-referral-traffic',
  coverTitle: 'Track visitors from AI answers',
  title: 'How to track visitors from ChatGPT, Perplexity, Claude and Gemini',
  description:
    'People now click through to websites from AI answers. Here is how to see those visits, why some of them arrive as “direct”, and how FlarePanel sorts them into one AI channel without any setup.',
  date: '2026-12-01',
  author: 'FlarePanel team',
  tags: ['Guides'],
  faq: [
    {
      q: 'How do I track whether ChatGPT or Perplexity send visitors to my website?',
      a: 'Look at the referrer and the utm_source of each visit. ChatGPT, Perplexity, Claude, Gemini and Copilot send their own domain as the referrer when the browser allows it, and ChatGPT often adds utm_source=chatgpt.com to the links it shows. FlarePanel matches both against a list of AI assistants and puts those visits in one AI channel, with no regex or setup.',
    },
    {
      q: 'Why does some AI traffic show up as direct?',
      a: 'Some apps and browsers send no referrer, for example when a link is opened from a mobile app. Without a referrer or a utm tag, no analytics tool can tell where the visit came from, so it counts as direct.',
    },
    {
      q: 'Is AI referral traffic the same as AI crawler traffic?',
      a: 'No. Referral traffic is people who clicked a link in an AI answer and ran your page in a browser. Crawler traffic is bots such as GPTBot or ChatGPT-User fetching your HTML, which never runs a tracking script. You need both to see the whole picture.',
    },
  ],
};

export default function Post() {
  return (
    <>
      <Callout>
        <strong>Short answer:</strong> a visit from an AI answer carries the
        assistant’s domain as its referrer (chatgpt.com, perplexity.ai,
        claude.ai, gemini.google.com) or a <Code>utm_source</Code> tag such as{' '}
        <Code>utm_source=chatgpt.com</Code>. FlarePanel recognises both and
        groups those visits into one <strong>AI</strong> channel, so you see
        them next to search and social without writing a filter.
      </Callout>
      <p>
        A year ago, “where do our visitors come from?” had four answers: search,
        social, links and direct. Now there is a fifth. People ask ChatGPT,
        Perplexity, Claude or Gemini a question, the answer cites a page, and
        some of them click. Those visits are small in number today, but they
        tend to be people with a specific question, and they are growing.
      </p>
      <p>
        This guide shows how to see them, where the numbers go wrong, and how to
        tell them apart from the AI bots that read your site without a person
        behind them.
      </p>

      <h2>How an AI visit identifies itself</h2>
      <p>There are two signals, and a good setup reads both.</p>
      <ul>
        <li>
          <strong>The referrer.</strong> When someone clicks a link in a
          browser, the browser usually sends the page they came from. A click
          from ChatGPT on the web arrives with <Code>chatgpt.com</Code>, from
          Perplexity with <Code>perplexity.ai</Code>, and so on.
        </li>
        <li>
          <strong>The utm_source tag.</strong> ChatGPT often adds{' '}
          <Code>utm_source=chatgpt.com</Code> to the links in its answers. The
          tag survives even when the referrer is stripped, so it is the more
          reliable of the two for ChatGPT.
        </li>
      </ul>
      <p>
        In GA4 the usual advice is to build a custom channel group with a
        regular expression of AI domains and keep it up to date as new
        assistants appear. It works, but the regex lives in one property, nobody
        remembers to update it, and old reports do not change when you do.
      </p>

      <h2>What FlarePanel does instead</h2>
      <p>
        Every visit’s referrer and <Code>utm_source</Code> are matched against
        FlarePanel’s referrer list when the event arrives. The list includes
        ChatGPT, Perplexity, Claude, Gemini, Microsoft Copilot, Grok, DeepSeek,
        Mistral Le Chat, Meta AI, You.com, Poe and dozens more, each tagged with
        the type <Code>ai</Code>. That gives you:
      </p>
      <ul>
        <li>
          <strong>An AI channel in every report.</strong> Break any chart or
          table down by referrer type and AI sits next to search, social and
          direct. Filter by it to see which pages people from AI answers land
          on, how long they stay and whether they convert.
        </li>
        <li>
          <strong>An AI referrals box on the SEO page</strong>, with visits per
          assistant and the change from the previous period. Aliases are merged,
          so chat.openai.com and chatgpt.com count as ChatGPT, and claude.ai and
          anthropic.com count as Claude.
        </li>
        <li>
          <strong>Funnels and goals by source.</strong> Because these are normal
          sessions, a funnel or conversion report can be filtered to AI visitors
          only. That is the number that tells you whether AI answers bring
          customers or just curious readers.
        </li>
      </ul>
      <p>
        You can also ask the assistant or the{' '}
        <A href="/blog/analytics-mcp-server">MCP server</A> directly: “which
        pages did people from ChatGPT land on last month?” is a referrer-type
        breakdown it can run for you.
      </p>

      <h2>Why the number is always a little low</h2>
      <p>Be honest with yourself about what you cannot see:</p>
      <ul>
        <li>
          <strong>Apps often send no referrer.</strong> A link opened from a
          mobile app or a desktop app may arrive without one. If the link also
          had no utm tag, the visit is counted as direct, by FlarePanel and by
          every other tool.
        </li>
        <li>
          <strong>Copied links.</strong> When someone copies a URL out of an
          answer and pastes it, there is nothing left to trace.
        </li>
        <li>
          <strong>AI inside search.</strong> Google’s AI Overviews and AI Mode
          send visitors from google.com, so they count as search, not AI.
        </li>
      </ul>
      <p>
        So treat the AI channel as a floor. A sudden rise in direct visits to a
        deep page that only an AI answer would link to is often the rest of it.
      </p>

      <h2>Visits are half the picture: the bots that read you first</h2>
      <p>
        Before a person clicks, an AI system has to read your page. OpenAI,
        Anthropic and Perplexity each run separate bots for training, for search
        indexing and for fetching a page while answering a question. None of
        them runs JavaScript, so none of them shows up in your visitor numbers.
        FlarePanel records them from your server or your Cloudflare zone
        instead; the setup is in{' '}
        <A href="/blog/track-ai-crawlers">
          how to see which AI crawlers read your site
        </A>
        .
      </p>
      <p>
        Put the two side by side and you can answer the useful question: the
        pages ChatGPT-User fetches most, do they also get visits from
        chatgpt.com? If a page is read often but never clicked, the answer may
        already say everything the reader needed. If it is never read, the
        assistant may not know it exists.
      </p>

      <h2>And the step before that: are you in the answer?</h2>
      <p>
        Referral and crawler data tell you what happened on your site. They
        cannot tell you how often an assistant mentions you without linking. For
        that, FlarePanel’s{' '}
        <A href="/blog/ai-answer-visibility">AI answer visibility</A> asks
        ChatGPT and Claude your own questions every day and records whether they
        name you, where they rank you and which sites they cite.
      </p>

      <h2>Set it up</h2>
      <p>
        There is nothing to configure for the AI channel: add the FlarePanel
        script or SDK to your site (or use the{' '}
        <A href="/blog/analytics-wordpress-framer-webflow">
          WordPress, Framer or Webflow
        </A>{' '}
        integration) and AI visits are labelled from the first one.{' '}
        <A href="https://dashboard.flarepanel.dev/onboarding">
          Create a project
        </A>
        ; the Free plan covers 3,000 events a month, no card needed.
      </p>
    </>
  );
}

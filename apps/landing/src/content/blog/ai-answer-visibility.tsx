import { A, Callout } from '@/components/blog/prose';
import type { PostMeta } from '@/lib/blog';

export const meta: PostMeta = {
  slug: 'ai-answer-visibility',
  coverTitle: 'Are you in ChatGPT’s answer?',
  title: 'Are you in ChatGPT’s answer? Measuring AI answer visibility',
  description:
    'People now ask ChatGPT and Claude which tool to use. FlarePanel’s AI answers check asks your customers’ questions every day and records whether you are named, where you rank and whether your site is cited.',
  date: '2026-11-28',
  author: 'FlarePanel team',
  tags: ['Guides'],
};

export default function Post() {
  return (
    <>
      <p>
        A search used to end on a page of links. More and more, it ends in an
        answer: someone asks an assistant for “the best privacy-friendly
        analytics tool” and reads the three names it gives. If you are not one
        of them, you never get the visit, and no analytics tool will tell you
        that you were left out.
      </p>
      <p>
        <strong>AI answers</strong> (beta), on FlarePanel’s Bots &amp; AI
        crawlers page, measures exactly that.
      </p>

      <h2>How the check works</h2>
      <ol>
        <li>
          You enter your brand (the names people use for you), your domains and
          up to 10 competitors.
        </li>
        <li>
          You add up to 10 prompts: the questions your customers would type into
          an assistant.
        </li>
        <li>
          Once a day, at 05:30 UTC, FlarePanel asks every prompt to each
          assistant you picked, with web search on, the way a person would.
          ChatGPT runs through OpenAI’s Responses API and Claude through
          Anthropic’s Messages API.
        </li>
      </ol>
      <p>For every answer it records:</p>
      <ul>
        <li>
          <strong>Named</strong>: whether the answer names your brand or one of
          your domains.
        </li>
        <li>
          <strong>Rank</strong>: your place among the brands the answer names,
          by first mention. Two competitors before you makes you #3.
        </li>
        <li>
          <strong>Your site</strong>: whether one of your domains is among the
          sources the answer cites or its searches read.
        </li>
        <li>
          The competitors it named, the sources it used and a short excerpt
          around your name.
        </li>
      </ul>

      <h2>Reading the numbers</h2>
      <p>
        The card shows the share of the last 30 days’ answers that name you,
        your average rank when named, the share of answers that used your site
        as a source, and how often you are named compared with each competitor.
      </p>
      <Callout>
        Assistants answer the same question differently from one run to the next
        and from one person to the next. Read the trend over days, not a single
        answer. These are API answers from small models with web search: close
        to what the apps show, not identical.
      </Callout>

      <h2>Why it runs on your own key</h2>
      <p>
        The checks run on your workspace’s own OpenAI or Anthropic key, so your
        provider bills the calls directly and FlarePanel never marks them up.
        The cost is easy to predict: one call per prompt and assistant per day,
        so 10 prompts on both assistants is 20 calls a day. Web search is billed
        by the provider on top of tokens.
      </p>
      <p>
        If a call fails, for example because of a rate limit, that answer is
        marked <em>Failed</em> with the provider’s message and left out of the
        numbers. Failed calls are not retried, so you are never billed twice.
      </p>

      <h2>Close the loop with crawlers and referrals</h2>
      <p>AI answers is one of three views that belong together:</p>
      <ul>
        <li>
          <A href="/blog/track-ai-crawlers">AI crawlers</A> show what AI systems
          read on your site.
        </li>
        <li>AI answers shows whether they name you when someone asks.</li>
        <li>
          The AI referrals channel shows the people those answers actually send
          to your site.
        </li>
      </ul>
      <p>
        Read together, they tell you whether being crawled turns into being
        recommended, and whether being recommended turns into visitors.
      </p>

      <h2>What is stored</h2>
      <p>
        Your brand, domains, competitors and prompts, and for each prompt,
        assistant and day the result, up to 20 source URLs and an excerpt of
        about 360 characters. Answers are kept 90 days.
      </p>

      <h2>Read next</h2>
      <p>
        Setup details are in{' '}
        <A href="https://docs.flarepanel.dev/tracking/ai-answers">
          the AI answers docs
        </A>
        , and adding a key is covered in{' '}
        <A href="/blog/ai-analytics-own-key">AI analytics on your own key</A>.
        To run your first check,{' '}
        <A href="https://dashboard.flarepanel.dev/onboarding">
          create a project
        </A>
        .
      </p>
    </>
  );
}

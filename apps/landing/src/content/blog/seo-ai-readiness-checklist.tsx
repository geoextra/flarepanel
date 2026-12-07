import { A, Callout, Code, Pre } from '@/components/blog/prose';
import type { PostMeta } from '@/lib/blog';

export const meta: PostMeta = {
  slug: 'seo-ai-readiness-checklist',
  coverTitle: 'The SEO and AI readiness checklist',
  title:
    'The SEO and AI readiness checklist: 40 checks, and a free tool that runs them',
  description:
    'What search engines and AI assistants need from a page in 2026, as a checklist of about 40 checks with the fix for each, and a free checker that grades any page in seconds.',
  date: '2026-12-06',
  author: 'FlarePanel team',
  tags: ['Guides', 'Announcement'],
  faq: [
    {
      q: 'What is AI readiness for a website?',
      a: 'Whether AI assistants such as ChatGPT, Claude and Perplexity can find, read and quote your pages. It depends on robots.txt letting their search crawlers in, on HTML they can read without running JavaScript, on structured data, and on an llms.txt file that points them to your best pages.',
    },
    {
      q: 'Is AI search optimisation different from SEO?',
      a: 'Mostly not. AI assistants find pages through their own search indexes and through classic search engines, so the SEO basics still decide whether you are found. The additions are allowing the AI search crawlers, keeping pages quotable (no nosnippet), and publishing llms.txt.',
    },
    {
      q: 'How do I check my page for free?',
      a: 'Enter the address at flarepanel.dev/tools/seo-checker. It runs about 50 checks, tests the page’s links, samples 10 more pages from the sitemap and runs a Google Lighthouse test in a real browser. It scores the page out of 100 and gives the fix for each problem. There is no sign-up and we do not store the address.',
    },
  ],
};

export default function Post() {
  return (
    <>
      <Callout>
        <strong>Short answer:</strong> a page that does well in search and in AI
        answers is one that answers with a 200, says what it is in its title,
        description and structured data, points to itself with a canonical, lets
        both Googlebot and the AI search crawlers in, and can be read without
        running JavaScript. The{' '}
        <A href="/tools/seo-checker">free SEO and AI readiness checker</A>{' '}
        grades any page on all of it in a few seconds.
      </Callout>

      <p>
        We built the checker because we needed it. Before launch week we ran a
        full crawl of flarepanel.dev with{' '}
        <A href="https://github.com/seo-skills/seo-audit-skill">SEOmator</A>, an
        open-source SEO audit tool, and it found things we had missed: plain
        HTTP did not redirect to HTTPS, nineteen pages told social networks they
        were the home page, and fourteen had no structured data at all. None of
        it was hard to fix. All of it was invisible until something looked.
      </p>
      <p>
        So we picked the checks that matter most, the ones with a clear fix, and
        put them behind a single box on our <A href="/tools">free tools page</A>
        . Here is the checklist it runs, and why each item is there.
      </p>

      <h2>1. Search basics</h2>
      <ul>
        <li>
          <strong>The page answers 200.</strong> Search engines only index pages
          that answer with a success status. A soft error page that answers 200
          is worse, because it gets indexed.
        </li>
        <li>
          <strong>At most one redirect.</strong> Every hop costs a round trip
          and some crawl budget. Link to the final address.
        </li>
        <li>
          <strong>A title of 30 to 60 characters</strong> and{' '}
          <strong>a meta description of 70 to 160</strong>. Longer text is cut
          off in results; empty ones get replaced with whatever the search
          engine picks.
        </li>
        <li>
          <strong>A canonical that points to the page itself.</strong> Tracking
          parameters, trailing slashes and www variants all make duplicates; the
          canonical tells search engines which one counts.
        </li>
        <li>
          <strong>No noindex</strong>, in a robots meta tag or in the{' '}
          <Code>X-Robots-Tag</Code> header. The header is the one people forget.
        </li>
        <li>
          <strong>One H1</strong>, a <Code>lang</Code> attribute, a viewport
          meta tag and a favicon.
        </li>
      </ul>

      <h2>2. Crawling and indexing</h2>
      <p>
        A <Code>robots.txt</Code> that answers (a server error makes crawlers
        back off), that does not disallow the page for Googlebot, and that lists
        your sitemap:
      </p>
      <Pre lang="txt">{`User-agent: *
Allow: /

Sitemap: https://example.com/sitemap.xml`}</Pre>

      <h2>3. AI readiness</h2>
      <p>
        ChatGPT, Claude and Perplexity each run a crawler for search and one for
        fetches a person asked for, separate from their training crawlers.
        Blocking the search crawlers keeps you out of their answers; blocking
        the training crawlers does not. The checker therefore treats them
        differently:
      </p>
      <ul>
        <li>
          <strong>AI search crawlers allowed</strong>: OAI-SearchBot,
          ChatGPT-User, Claude-SearchBot, Claude-User and PerplexityBot may read
          the page. This is graded.
        </li>
        <li>
          <strong>AI training crawlers</strong>: GPTBot, ClaudeBot,
          Google-Extended, Applebot-Extended and CCBot. Shown as a note, not
          graded, because blocking them is a choice. Our{' '}
          <A href="/blog/block-or-allow-ai-crawlers">
            guide to blocking or allowing AI crawlers
          </A>{' '}
          has a robots.txt you can copy.
        </li>
        <li>
          <strong>llms.txt</strong>: a short Markdown file at{' '}
          <Code>/llms.txt</Code> that lists your most useful pages with a line
          on each, following{' '}
          <A href="https://llmstxt.org">the llms.txt proposal</A>. It is cheap
          to add and gives assistants a map that is not buried in navigation.
        </li>
        <li>
          <strong>Quotable</strong>: no <Code>nosnippet</Code> or{' '}
          <Code>max-snippet:0</Code>. Google applies these to AI Overviews too,
          so they keep a page out of AI answers as well as out of snippets.
        </li>
        <li>
          <strong>Semantic HTML</strong>: content in <Code>{'<main>'}</Code>,
          and headings that go down one level at a time. Crawlers that do not
          run JavaScript split pages into sections by their headings.
        </li>
        <li>
          <strong>Content Signals</strong>: an optional line in robots.txt, such
          as <Code>Content-Signal: search=yes, ai-train=no</Code>, that states
          how content may be used. Shown as a note.
        </li>
      </ul>
      <p>
        The checker reads the HTML your server sends and does not run
        JavaScript, which is how most AI crawlers see your site too. If your
        text only appears after scripts run, they may see an empty page.
      </p>

      <h2>4. Social previews</h2>
      <p>
        <Code>og:title</Code>, <Code>og:description</Code> and an https{' '}
        <Code>og:image</Code> decide how a link looks in Slack, LinkedIn and
        iMessage, and <Code>twitter:card</Code> does the same on X. The check we
        failed ourselves: <Code>og:url</Code> must match the canonical. In
        Next.js, a page that sets only a title and description inherits the
        layout’s whole Open Graph block, including its URL, so every share was
        counted for the home page. We now build each page’s metadata with one
        helper that sets the canonical and <Code>og:url</Code> together.
      </p>

      <h2>5. Structured data</h2>
      <p>
        JSON-LD that parses, with the types that describe the page:{' '}
        <Code>Organization</Code> and <Code>WebSite</Code> for who runs the
        site, <Code>BlogPosting</Code> for articles,{' '}
        <Code>SoftwareApplication</Code> or <Code>Product</Code> for what you
        sell, <Code>FAQPage</Code> for questions and answers, and{' '}
        <Code>BreadcrumbList</Code> for where the page sits. A block with a
        syntax error is ignored entirely, so the checker parses every one.
      </p>

      <h2>6. Speed and page weight</h2>
      <ul>
        <li>The server answers in under 800 ms.</li>
        <li>The HTML is under 150 KB.</li>
        <li>
          Scripts in <Code>{'<head>'}</Code> have <Code>defer</Code>,{' '}
          <Code>async</Code> or <Code>type=&quot;module&quot;</Code>.
        </li>
        <li>
          Images have <Code>width</Code> and <Code>height</Code>, so the layout
          does not jump while they load.
        </li>
      </ul>

      <h2>7. Security</h2>
      <p>
        HTTPS, a permanent redirect from plain HTTP, HSTS,{' '}
        <Code>X-Content-Type-Options: nosniff</Code>, a Content Security Policy
        and no mixed content. On Cloudflare, the HTTP redirect is one switch
        (Always Use HTTPS) or a few lines in a Worker:
      </p>
      <Pre lang="ts">{`const url = new URL(request.url);
if (url.protocol === 'http:') {
  url.protocol = 'https:';
  return Response.redirect(url.toString(), 301);
}`}</Pre>

      <h2>8. Content and accessibility</h2>
      <p>
        At least 250 words of real text, alt text on images, a name on every
        link (icon links need an <Code>aria-label</Code>), and no “click here”
        links. Link text is a ranking hint for the page it points to, and the
        same names help screen readers.
      </p>

      <h2>How the score works</h2>
      <p>
        Each graded check counts 1 when it passes, 0.5 for a warning and 0 when
        it fails; the score is the average out of 100, overall and per group.
        Notes are shown but not scored. Besides the page itself, the checker
        tests up to 25 of its links, samples 10 more pages from your sitemap,
        and reads the site-wide files (robots.txt, llms.txt, the sitemap and the
        HTTP redirect). For a full crawl of every page, SEOmator and similar
        tools go much further.
      </p>
      <p>
        Next to the score, Google Lighthouse loads the page in a real Chrome
        through the PageSpeed Insights API: performance, accessibility, best
        practices and SEO after JavaScript has run, and Core Web Vitals from
        real Chrome users when the page has enough traffic. Comparing the two
        shows whether your content depends on scripts that most AI crawlers
        never run.
      </p>

      <h2>After the fixes: measure</h2>
      <p>
        A clean score makes you easy to find; it does not tell you whether
        anyone came. FlarePanel shows which{' '}
        <A href="/blog/track-ai-referral-traffic">
          visits arrive from ChatGPT, Perplexity and other assistants
        </A>
        , and{' '}
        <A href="/blog/track-ai-crawlers">which AI crawlers read which pages</A>
        , next to the usual search traffic. It is free for 3,000 events a month.
      </p>
      <p>
        The checker is also in{' '}
        <A href="https://docs.flarepanel.dev/tools/seo-checker">the docs</A>,
        with the full list of checks and the API it calls.
      </p>
    </>
  );
}

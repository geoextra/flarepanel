import type { Metadata } from 'next';
import Link from 'next/link';
import { SeoChecker } from '@/components/tools/seo-checker';
import { ToolFaq, ToolPage } from '@/components/tools/tool-page';
import { pageMetadata } from '@/lib/seo';

export const metadata: Metadata = pageMetadata({
  title: 'Free SEO and AI readiness checker for any page',
  description:
    'Free SEO and AI search check: about 50 checks, 10 sampled pages, broken links and a real-browser Lighthouse test with Core Web Vitals. No sign-up.',
  path: '/tools/seo-checker',
  keywords: [
    'SEO checker',
    'free SEO audit',
    'AI SEO checker',
    'AI readiness checker',
    'GEO checker',
    'llms.txt checker',
    'website SEO test',
    'structured data checker',
  ],
});

const FAQ = [
  {
    q: 'What does the SEO and AI readiness checker test?',
    a: 'About 50 checks in nine groups: search basics (status, title, description, canonical, noindex, H1, language, hreflang), crawling (robots.txt, Googlebot access, sitemap), AI readiness (AI search crawlers, llms.txt, snippet rules, semantic HTML, heading order), social previews, structured data, speed, security headers, content and broken links, and up to 10 other pages from your sitemap. On top of that, Google Lighthouse loads the page in a real browser and reports performance, Core Web Vitals, accessibility, best practices and SEO.',
  },
  {
    q: 'What is AI readiness?',
    a: 'Whether assistants such as ChatGPT, Claude and Perplexity can find, read and quote the page. That depends on robots.txt letting their search crawlers in, on clean HTML they can split into sections, on structured data that says what the page is, and on an llms.txt file that points them to your best pages.',
  },
  {
    q: 'How is the score calculated?',
    a: 'Each graded check counts as 1 when it passes, 0.5 for a warning and 0 when it fails, and the score is the average out of 100. Notes, such as whether AI training crawlers are blocked, are shown but not scored, because that is a choice rather than an error.',
  },
  {
    q: 'Does it check my whole site?',
    a: 'It checks the page you enter in depth, tests up to 25 of its links, and samples up to 10 other pages from your sitemap for errors, missing or duplicate titles and descriptions, noindex and canonical problems. It also reads the site files that apply to every page: robots.txt, llms.txt, the sitemap and the plain-HTTP redirect. It is not a full crawl of every page.',
  },
  {
    q: 'Is JavaScript run?',
    a: 'Both ways are checked. The main checks read the HTML the server sends, which is what most AI crawlers see, since they do not run JavaScript. The real browser test uses Google Lighthouse, which loads the page in Chrome with JavaScript, the way Googlebot and visitors see it. If the two disagree, your content may depend on scripts that crawlers never run.',
  },
  {
    q: 'Do you keep the pages I check?',
    a: 'We do not store the address. It is fetched to build the report, and for the real browser test it is sent to Google’s PageSpeed Insights API, which loads the page on Google’s side. That result is cached for 24 hours so repeat checks are instant. Only public addresses can be checked, and each visitor can run six checks a minute.',
  },
];

export default function SeoCheckerPage() {
  return (
    <ToolPage
      lede="Grade any page the way search engines and AI assistants read it: about 50 checks with a fix for each, broken links, 10 more pages from your sitemap, and a real-browser Lighthouse test with Core Web Vitals. Free, no sign-up, and we don't store what you check."
      path="/tools/seo-checker"
      title="SEO and AI readiness checker"
    >
      <SeoChecker />
      <ToolFaq faq={FAQ}>
        Want to go deeper? Read{' '}
        <Link
          className="text-ember underline underline-offset-2"
          href="/blog/seo-ai-readiness-checklist"
        >
          the SEO and AI readiness checklist behind these checks
        </Link>
        , or check one bot at a time with the{' '}
        <Link
          className="text-ember underline underline-offset-2"
          href="/tools/ai-crawler-checker"
        >
          AI crawler checker
        </Link>
        .
      </ToolFaq>
    </ToolPage>
  );
}

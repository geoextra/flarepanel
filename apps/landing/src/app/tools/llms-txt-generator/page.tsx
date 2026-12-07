import type { Metadata } from 'next';
import Link from 'next/link';
import { LlmsTxtGenerator } from '@/components/tools/llms-txt-generator';
import { ToolFaq, ToolPage } from '@/components/tools/tool-page';
import { pageMetadata } from '@/lib/seo';

export const metadata: Metadata = pageMetadata({
  title: 'llms.txt generator: make an llms.txt for any site',
  description:
    'Free llms.txt generator: reads your home page and sitemap and writes an llms.txt that lists your pages with a line on each, ready to edit and publish.',
  path: '/tools/llms-txt-generator',
});

const FAQ = [
  {
    q: 'What is llms.txt?',
    a: 'A short Markdown file at /llms.txt that tells AI assistants what a site is and which pages matter, with a link and a one-line summary for each. It follows the proposal at llmstxt.org. It is optional and cheap to add, and it gives assistants a map that is not buried in navigation.',
  },
  {
    q: 'How does the generator build the file?',
    a: 'It reads your home page for the site name and summary, then up to 30 pages from your sitemap, spread across it. If there is no sitemap, it follows the links on the home page instead. Pages that answer an error, are set to noindex or point their canonical elsewhere are left out, and pages are grouped by the first part of their path.',
  },
  {
    q: 'Should I publish it as it comes out?',
    a: 'Read it first. The summaries come from your meta descriptions, so they are only as good as those. Rewrite the line under the title in your own words, drop pages that would not help someone new, and add any important page the sample missed.',
  },
  {
    q: 'Does llms.txt replace robots.txt or a sitemap?',
    a: 'No. robots.txt says which crawlers may visit, the sitemap lists every page for search engines, and llms.txt is a short, readable guide to the pages that matter most. Keep all three.',
  },
];

export default function LlmsTxtGeneratorPage() {
  return (
    <ToolPage
      lede="Enter your site and get an llms.txt that lists your main pages with a line on each, read from your sitemap. Edit it here, then publish it at /llms.txt. We don't keep the address."
      path="/tools/llms-txt-generator"
      title="llms.txt generator"
    >
      <LlmsTxtGenerator />
      <ToolFaq faq={FAQ}>
        Not sure AI crawlers can reach the file? The{' '}
        <Link
          className="text-ember underline underline-offset-2"
          href="/tools/ai-crawler-checker"
        >
          AI crawler checker
        </Link>{' '}
        shows which of them your robots.txt lets in.
      </ToolFaq>
    </ToolPage>
  );
}

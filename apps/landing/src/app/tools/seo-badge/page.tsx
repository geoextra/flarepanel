import type { Metadata } from 'next';
import Link from 'next/link';
import { SeoBadge } from '@/components/tools/seo-badge';
import { ToolFaq, ToolPage } from '@/components/tools/tool-page';
import { pageMetadata } from '@/lib/seo';

export const metadata: Metadata = pageMetadata({
  title: 'SEO score badge for your README or website',
  description:
    'Free SEO score badge: show your page’s SEO and AI readiness score in a README or footer. It updates daily and links to the full report.',
  path: '/tools/seo-badge',
});

const FAQ = [
  {
    q: 'Where does the score come from?',
    a: 'From the free SEO and AI readiness checker: about 50 checks of search basics, crawling, AI readiness, social tags, structured data, speed, security and content, plus a sample of other pages on the site. The badge leaves out the Lighthouse browser test.',
  },
  {
    q: 'How often does it update?',
    a: 'The score is kept for a day per address, so the badge shows a new score at most once a day. Image proxies, such as GitHub’s, may keep a copy for a few hours longer.',
  },
  {
    q: 'What does the badge link to?',
    a: 'To the checker with your address filled in, so a visitor who clicks it sees the full report for your page and how to fix any issues.',
  },
  {
    q: 'Does the badge track visitors?',
    a: 'No. It is a plain SVG image with no script and no cookie. We keep only a hash of the page address with its score, for a day.',
  },
];

export default function SeoBadgePage() {
  return (
    <ToolPage
      lede="Show your SEO and AI readiness score in a README or site footer. The badge updates daily, and clicking it opens the full report."
      path="/tools/seo-badge"
      title="SEO score badge"
    >
      <SeoBadge />
      <ToolFaq faq={FAQ}>
        Want the score to go up first? Run the{' '}
        <Link
          className="text-ember underline underline-offset-2"
          href="/tools/seo-checker"
        >
          SEO and AI readiness checker
        </Link>{' '}
        and work through its fixes.
      </ToolFaq>
    </ToolPage>
  );
}

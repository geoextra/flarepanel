import type { Metadata } from 'next';
import Link from 'next/link';
import { OgPreview } from '@/components/tools/og-preview';
import { ToolFaq, ToolPage } from '@/components/tools/tool-page';
import { pageMetadata } from '@/lib/seo';

export const metadata: Metadata = pageMetadata({
  title: 'Open Graph preview: see how a link looks when shared',
  description:
    'Free Open Graph checker: preview how any page looks when shared on X, LinkedIn, Slack and Facebook, and check its og:image, title and card tags.',
  path: '/tools/og-preview',
});

const FAQ = [
  {
    q: 'What are Open Graph tags?',
    a: 'Meta tags in a page’s head, such as og:title, og:description and og:image, that tell social networks and chat apps what to show when someone shares the link. X also reads twitter:card, which decides between a small and a large image.',
  },
  {
    q: 'What size should og:image be?',
    a: '1200 × 630 pixels, a ratio of about 1.91 to 1, served over https. Smaller images are shown as a small thumbnail or not at all, and other shapes are cropped.',
  },
  {
    q: 'I fixed the tags but the old preview still shows. Why?',
    a: 'Networks cache a link’s card when it is first shared, often for days. LinkedIn’s Post Inspector and Facebook’s Sharing Debugger can fetch it again; on X, the card refreshes after a while on its own.',
  },
  {
    q: 'Why should og:url match the canonical?',
    a: 'Networks count shares and likes for the address in og:url. If it points to another page, such as the home page, every share is counted there instead of on the page that was shared.',
  },
];

export default function OgPreviewPage() {
  return (
    <ToolPage
      lede="See how a page looks when it is shared on X, LinkedIn, Slack and Facebook, and which Open Graph tags it is missing. We don't keep the address."
      path="/tools/og-preview"
      title="Open Graph preview"
    >
      <OgPreview />
      <ToolFaq faq={FAQ}>
        Social tags are one of the groups in the{' '}
        <Link
          className="text-ember underline underline-offset-2"
          href="/tools/seo-checker"
        >
          SEO and AI readiness checker
        </Link>
        , next to search, structured data and AI crawler access.
      </ToolFaq>
    </ToolPage>
  );
}

import type { Metadata } from 'next';
import { ToolFaq, ToolPage } from '@/components/tools/tool-page';
import { UtmBuilder } from '@/components/tools/utm-builder';
import { pageMetadata } from '@/lib/seo';

export const metadata: Metadata = pageMetadata({
  title: 'UTM builder: campaign links with UTM parameters',
  description:
    'Free UTM link builder: add utm_source, utm_medium and utm_campaign to any address, with presets for email and social, and keep the values consistent.',
  path: '/tools/utm-builder',
});

const FAQ = [
  {
    q: 'What are UTM parameters?',
    a: 'Tags added to a link, such as ?utm_source=newsletter&utm_medium=email&utm_campaign=launch, that tell your analytics where a visit came from. They matter most where the browser sends no referrer, such as email, apps and chat.',
  },
  {
    q: 'Which UTM parameters do I need?',
    a: 'Source, medium and campaign. Source is the site or list the link is on, medium is the kind of link (email, social, cpc), and campaign groups the links of one launch or promotion. Term and content are optional.',
  },
  {
    q: 'Why lowercase the values?',
    a: 'Most analytics tools treat values as case-sensitive, so “Newsletter” and “newsletter” are counted as two sources. Lowercase values with hyphens instead of spaces keep reports clean.',
  },
  {
    q: 'Should I use UTM links on my own site?',
    a: 'No. Use them only on links that point to your site from somewhere else. A UTM link between your own pages starts a new visit with the wrong source and splits one visit into two.',
  },
];

export default function UtmBuilderPage() {
  return (
    <ToolPage
      lede="Add UTM parameters to a link so you can see which email, post or ad brought each visit. Everything is built in your browser; nothing is sent."
      path="/tools/utm-builder"
      title="UTM link builder"
    >
      <UtmBuilder />
      <ToolFaq faq={FAQ} />
    </ToolPage>
  );
}

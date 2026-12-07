import type { Metadata } from 'next';
import { CompareTable } from '@/components/compare-table';
import { DropIn } from '@/components/drop-in';
import { Faq } from '@/components/faq';
import { Facts, Features } from '@/components/features';
import { ClosingCta, Footer } from '@/components/footer';
import { Hero } from '@/components/hero';
import { HowItWorks } from '@/components/how-it-works';
import { Nav } from '@/components/nav';
import { ProductTour } from '@/components/product/product-tour';
import { RunOptions } from '@/components/run-options';
import { ORGANIZATION_ID, pageMetadata } from '@/lib/seo';
import { site } from '@/lib/site';

export const metadata: Metadata = pageMetadata({
  title: 'FlarePanel: open-source analytics that runs on Cloudflare',
  description:
    'Open-source analytics on Cloudflare that also sees AI crawlers and AI answers: realtime dashboards, funnels, session replay and an MCP server. No servers.',
  path: '/',
  alternateTypes: {
    'text/markdown': '/index.md',
    'application/rss+xml': '/blog/rss.xml',
  },
});

// What the product is, for search engines and AI answers. The
// Organization and WebSite it points at are in the layout.
const JSON_LD = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'SoftwareApplication',
      name: site.name,
      url: site.url,
      description: site.description,
      applicationCategory: 'BusinessApplication',
      applicationSubCategory: 'Web analytics',
      operatingSystem: 'Web',
      license: 'https://www.gnu.org/licenses/agpl-3.0.html',
      isAccessibleForFree: true,
      offers: [
        {
          '@type': 'Offer',
          name: 'Free plan',
          description: '3,000 events a month, every feature, no card',
          price: '0',
          priceCurrency: 'USD',
          url: `${site.url}/pricing`,
        },
        {
          '@type': 'Offer',
          name: 'Paid plans',
          description: 'From 5,000 events a month, every feature',
          price: '1',
          priceCurrency: 'USD',
          url: `${site.url}/pricing`,
        },
      ],
      publisher: { '@id': ORGANIZATION_ID },
    },
  ],
};

export default function HomePage() {
  return (
    <>
      <Nav />
      <main id="main">
        <Hero />
        <Facts />
        <ProductTour />
        <Features />
        <DropIn />
        <CompareTable />
        <HowItWorks />
        <RunOptions />
        <Faq />
        <ClosingCta />
      </main>
      <Footer />
      <script
        dangerouslySetInnerHTML={{ __html: JSON.stringify(JSON_LD) }}
        type="application/ld+json"
      />
    </>
  );
}

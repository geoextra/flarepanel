// Shared frame for the free tools on flarepanel.dev/tools.

import { ArrowRight } from 'lucide-react';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { Footer } from '@/components/footer';
import { JsonLd } from '@/components/json-ld';
import { Nav } from '@/components/nav';
import { Container } from '@/components/ui';
import { breadcrumbs } from '@/lib/seo';
import { site } from '@/lib/site';

/** The public API the tools call; a local build can point elsewhere. */
export const TOOLS_API =
  process.env.NEXT_PUBLIC_FLAREPANEL_API ?? 'https://api.flarepanel.dev';

export const TOOLS = [
  {
    href: '/tools/seo-checker',
    name: 'SEO and AI readiness checker',
    body: 'About 50 checks with fixes, broken links, 10 sampled pages and a real-browser Lighthouse test with Core Web Vitals.',
  },
  {
    href: '/tools/llms-txt-generator',
    name: 'llms.txt generator',
    body: 'Reads your home page and sitemap and writes an llms.txt that lists your main pages, ready to edit and publish.',
  },
  {
    href: '/tools/robots-txt-generator',
    name: 'AI robots.txt generator',
    body: 'Choose which AI crawlers may read your site, training and AI search separately, and copy the robots.txt.',
  },
  {
    href: '/tools/ai-crawler-checker',
    name: 'AI crawler checker',
    body: 'Is GPTBot, ClaudeBot or PerplexityBot blocked? Reads any site’s robots.txt and shows each AI crawler’s access.',
  },
  {
    href: '/tools/url-checker',
    name: 'URL checker',
    body: 'Status, speed, redirects, SEO tags, social previews and security headers of any public page.',
  },
  {
    href: '/tools/og-preview',
    name: 'Open Graph preview',
    body: 'How a link looks when shared on X, LinkedIn, Slack and Facebook, and which social tags are missing.',
  },
  {
    href: '/tools/utm-builder',
    name: 'UTM link builder',
    body: 'Campaign links with utm_source, utm_medium and utm_campaign, with presets and consistent values.',
  },
  {
    href: '/tools/seo-badge',
    name: 'SEO score badge',
    body: 'Your SEO and AI readiness score as a badge for a README or footer, updated daily.',
  },
  {
    href: '/tools/ip-lookup',
    name: 'IP lookup',
    body: 'Country, region and city of an IP address, or of your own connection.',
  },
] as const;

export function ToolPage({
  title,
  lede,
  path,
  children,
}: {
  title: string;
  lede: string;
  path: string;
  children: ReactNode;
}) {
  const others = TOOLS.filter((tool) => tool.href !== path);
  return (
    <div>
      <Nav />
      <main className="border-rule border-t" id="main">
        <Container className="py-16 sm:py-20">
          <Link
            className="text-[14px] text-muted transition-colors hover:text-paper"
            href="/tools"
          >
            Free tools
          </Link>
          <h1 className="display mt-3 max-w-[18ch] text-[40px] sm:text-[56px]">
            {title}
          </h1>
          <p className="mt-4 max-w-[60ch] text-[16px] text-muted leading-[1.6] sm:text-[17px]">
            {lede}
          </p>
          <div className="mt-10">{children}</div>
          <div className="mt-20 grid gap-4 border-rule border-t pt-12 md:grid-cols-2">
            {others.map((tool) => (
              <Link
                className="group rounded-2xl border border-rule p-6 transition-colors hover:border-rule-strong hover:bg-panel"
                href={tool.href}
                key={tool.href}
              >
                <div className="font-semibold text-[18px] text-paper">
                  {tool.name}
                </div>
                <p className="mt-1.5 text-[15px] text-muted">{tool.body}</p>
              </Link>
            ))}
            <a
              className="group rounded-2xl border border-chart-ember/40 bg-panel p-6 transition-colors hover:border-chart-ember"
              href={site.signUp}
            >
              <div className="flex items-center gap-2 font-semibold text-[18px] text-paper">
                Analytics without cookies
                <ArrowRight
                  aria-hidden
                  className="size-4 transition-transform group-hover:translate-x-0.5"
                />
              </div>
              <p className="mt-1.5 text-[15px] text-muted">
                FlarePanel shows who visits, from where and what they do, with
                one script and no cookie banner. Free up to 3,000 events a
                month.
              </p>
            </a>
          </div>
        </Container>
      </main>
      <Footer />
      <JsonLd
        data={breadcrumbs([
          ['Free tools', '/tools'],
          [title, path],
        ])}
      />
    </div>
  );
}

/** Questions under a tool, with matching FAQPage structured data. */
export function ToolFaq({
  faq,
  children,
}: {
  faq: { q: string; a: string }[];
  children?: ReactNode;
}) {
  return (
    <section className="mt-20 max-w-[72ch]">
      <h2 className="font-semibold text-[26px] text-paper tracking-[-0.02em]">
        Questions
      </h2>
      <dl className="mt-6 grid gap-6">
        {faq.map(({ q, a }) => (
          <div key={q}>
            <dt className="font-medium text-[17px] text-paper">{q}</dt>
            <dd className="mt-2 text-[16px] text-muted leading-[1.65]">{a}</dd>
          </div>
        ))}
      </dl>
      {children ? (
        <div className="mt-8 text-[16px] text-muted leading-[1.65]">
          {children}
        </div>
      ) : null}
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'FAQPage',
          mainEntity: faq.map(({ q, a }) => ({
            '@type': 'Question',
            name: q,
            acceptedAnswer: { '@type': 'Answer', text: a },
          })),
        }}
      />
    </section>
  );
}

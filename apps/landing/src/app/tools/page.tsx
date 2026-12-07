import { ArrowRight } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { Footer } from '@/components/footer';
import { JsonLd } from '@/components/json-ld';
import { Nav } from '@/components/nav';
import { TOOLS } from '@/components/tools/tool-page';
import { Container } from '@/components/ui';
import { breadcrumbs, pageMetadata } from '@/lib/seo';
import { site } from '@/lib/site';

export const metadata: Metadata = pageMetadata({
  title: 'Free SEO, AI crawler and website tools: FlarePanel',
  description:
    'Free website tools: SEO and AI readiness checker, llms.txt and AI robots.txt generators, Open Graph preview, UTM builder and more. No sign-up.',
  path: '/tools',
});

export default function ToolsPage() {
  return (
    <>
      <Nav />
      <main className="border-rule border-t" id="main">
        <Container className="py-16 sm:py-20">
          <h1 className="display max-w-[16ch] text-[44px] sm:text-[60px]">
            Free website tools
          </h1>
          <p className="mt-4 max-w-[56ch] text-[16px] text-muted leading-[1.6] sm:text-[17px]">
            Quick checks we use ourselves. Free, no sign-up, and we don't keep
            what you enter.
          </p>
          <div className="mt-12 grid gap-4 md:grid-cols-2">
            {TOOLS.map((tool) => (
              <Link
                className="group flex flex-col rounded-2xl border border-rule bg-panel p-7 transition-colors hover:border-rule-strong"
                href={tool.href}
                key={tool.href}
              >
                <h2 className="flex items-center gap-2 font-semibold text-[24px] tracking-[-0.02em]">
                  {tool.name}
                  <ArrowRight
                    aria-hidden
                    className="size-5 text-muted transition-transform group-hover:translate-x-0.5"
                  />
                </h2>
                <p className="mt-2 text-[15.5px] text-muted leading-[1.6]">
                  {tool.body}
                </p>
              </Link>
            ))}
          </div>

          <section className="mt-20 grid max-w-[72ch] gap-5 text-[16px] text-muted leading-[1.65]">
            <h2 className="font-semibold text-[26px] text-paper tracking-[-0.02em]">
              What the tools are for
            </h2>
            <p>
              Each tool answers one question about a website in a few seconds.
              The SEO and AI readiness checker grades a single page the way
              search engines and AI assistants read it: title, description,
              canonical, headings, structured data, robots rules, llms.txt,
              speed and security headers. Every warning comes with the change
              that fixes it.
            </p>
            <p>
              The AI crawler checker reads a site’s robots.txt and applies the
              crawlers’ own matching rules, so you can see whether GPTBot,
              ClaudeBot, PerplexityBot or Google-Extended may visit. The AI
              robots.txt generator writes that file for you, with training and
              AI search as separate choices, and the llms.txt generator turns
              your sitemap into a short guide for AI assistants.
            </p>
            <p>
              The Open Graph preview shows how a link looks when it is shared,
              the UTM builder makes campaign links your analytics can tell
              apart, and the SEO score badge puts your checker score in a README
              or footer. The URL checker shows status codes, redirects, response
              time and security headers, and the IP lookup tells you where an
              address is.
            </p>
            <p>
              The tools run on the same Cloudflare Workers as FlarePanel’s
              analytics. They fetch only public addresses, are limited to a few
              checks a minute per visitor, and do not store what you enter. The
              robots.txt generator and the UTM builder run entirely in your
              browser.
            </p>
          </section>
        </Container>
      </main>
      <Footer />
      <JsonLd data={breadcrumbs([['Free tools', '/tools']])} />
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'ItemList',
          name: 'Free website tools',
          itemListElement: TOOLS.map((tool, i) => ({
            '@type': 'ListItem',
            position: i + 1,
            name: tool.name,
            url: `${site.url}${tool.href}`,
          })),
        }}
      />
    </>
  );
}

import type { Metadata } from 'next';
import Link from 'next/link';
import { Footer } from '@/components/footer';
import { JsonLd } from '@/components/json-ld';
import { Nav } from '@/components/nav';
import { Container, StartFreeButton } from '@/components/ui';
import { FEATURE_GROUPS, NOT_YET } from '@/lib/features';
import { breadcrumbs, pageMetadata } from '@/lib/seo';

export const metadata: Metadata = pageMetadata({
  title: 'FlarePanel features: analytics that sees AI too',
  description:
    'Every FlarePanel feature: AI crawler tracking, AI answers, web analytics, Web Vitals, funnels, retention, session replay, MCP and self-hosting on Cloudflare.',
  path: '/features',
  alternateTypes: { 'text/markdown': '/features.md' },
});

export default function FeaturesPage() {
  return (
    <>
      <Nav />
      <main className="border-rule border-t" id="main">
        <Container className="py-16 sm:py-20">
          <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_420px] lg:items-end lg:gap-14">
            <h1 className="display max-w-[16ch] text-[44px] sm:text-[60px] lg:text-[68px] lg:leading-[0.98]">
              Everything FlarePanel does.
            </h1>
            <p className="max-w-[52ch] text-[16px] text-muted leading-[1.6] sm:text-[17px] lg:pb-2">
              Web and product analytics, plus the part most tools miss: the AI
              crawlers that read your site and what AI answers say about you.
              Every feature is in every plan, including Free.
            </p>
          </div>

          <nav
            aria-label="Feature groups"
            className="mt-10 flex flex-wrap gap-2"
          >
            {FEATURE_GROUPS.map((group) => (
              <a
                className="rounded-full border border-rule px-3.5 py-1.5 text-[14px] text-muted transition-colors hover:border-rule-strong hover:text-paper"
                href={`#${group.id}`}
                key={group.id}
              >
                {group.title}
              </a>
            ))}
          </nav>

          <div className="mt-14 grid gap-16 sm:mt-16">
            {FEATURE_GROUPS.map((group) => (
              <section
                aria-labelledby={`${group.id}-title`}
                className="scroll-mt-24"
                id={group.id}
                key={group.id}
              >
                <div className="grid gap-3 border-rule border-t pt-8 lg:grid-cols-[320px_minmax(0,1fr)] lg:gap-14">
                  <div>
                    <h2
                      className="font-semibold text-[26px] text-paper tracking-[-0.02em]"
                      id={`${group.id}-title`}
                    >
                      {group.title}
                    </h2>
                    <p className="mt-2 max-w-[40ch] text-[15px] text-muted leading-[1.6]">
                      {group.intro}
                    </p>
                  </div>
                  <dl className="grid gap-x-10 gap-y-7 sm:grid-cols-2">
                    {group.features.map((feature) => (
                      <div key={feature.name}>
                        <dt className="font-medium text-[16px] text-paper">
                          {feature.name}
                        </dt>
                        <dd className="mt-1.5 text-[15px] text-muted leading-[1.6]">
                          {feature.body}
                          {feature.docs ? (
                            <>
                              {' '}
                              <a
                                className="text-ember underline underline-offset-2"
                                href={feature.docs}
                              >
                                Docs
                              </a>
                            </>
                          ) : null}
                        </dd>
                      </div>
                    ))}
                  </dl>
                </div>
              </section>
            ))}

            <section
              aria-labelledby="not-yet-title"
              className="grid gap-3 border-rule border-t pt-8 lg:grid-cols-[320px_minmax(0,1fr)] lg:gap-14"
            >
              <div>
                <h2
                  className="font-semibold text-[26px] text-paper tracking-[-0.02em]"
                  id="not-yet-title"
                >
                  Not yet
                </h2>
                <p className="mt-2 max-w-[40ch] text-[15px] text-muted leading-[1.6]">
                  So you can decide quickly. Ask on GitHub if you need one.
                </p>
              </div>
              <ul className="grid gap-2 text-[15px] text-muted sm:grid-cols-2">
                {NOT_YET.map((item) => (
                  <li className="flex items-center gap-2.5" key={item}>
                    <span
                      aria-hidden
                      className="size-1 rounded-full bg-rule-strong"
                    />
                    {item}
                  </li>
                ))}
              </ul>
            </section>
          </div>

          <div className="mt-16 flex flex-col gap-4 rounded-2xl border border-rule bg-panel p-6 sm:flex-row sm:items-center sm:justify-between sm:p-8">
            <div>
              <h2 className="font-semibold text-[20px] text-paper">
                Free for 3,000 events a month
              </h2>
              <p className="mt-1.5 text-[15px] text-muted">
                Every feature, no card. Paid plans from $1.{' '}
                <Link
                  className="text-ember underline underline-offset-2"
                  href="/pricing"
                >
                  Pricing
                </Link>{' '}
                ·{' '}
                <Link
                  className="text-ember underline underline-offset-2"
                  href="/compare"
                >
                  Compare
                </Link>
              </p>
            </div>
            <StartFreeButton />
          </div>
        </Container>
        <JsonLd data={breadcrumbs([['Features', '/features']])} />
      </main>
      <Footer />
    </>
  );
}

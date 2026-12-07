import type { Metadata } from 'next';
import Link from 'next/link';
import { PostMetaLine } from '@/components/blog/post-meta';
import { Footer } from '@/components/footer';
import { JsonLd } from '@/components/json-ld';
import { Nav } from '@/components/nav';
import { Container } from '@/components/ui';
import { POSTS, postCover } from '@/lib/blog';
import { breadcrumbs, ORGANIZATION_ID, pageMetadata } from '@/lib/seo';
import { site } from '@/lib/site';

export const metadata: Metadata = pageMetadata({
  title: 'FlarePanel blog: analytics, privacy and Cloudflare guides',
  description:
    'Product news, engineering notes and practical guides on privacy-first web analytics, AI crawlers and Cloudflare Workers from the team building FlarePanel.',
  path: '/blog',
  alternateTypes: { 'application/rss+xml': '/blog/rss.xml' },
});

/** A post's cover: WebP for the page, sized so the layout never shifts. */
function Cover({
  slug,
  priority = false,
}: {
  slug: string;
  priority?: boolean;
}) {
  const cover = postCover(slug);
  return (
    <div className="overflow-hidden rounded-2xl border border-rule bg-panel">
      <img
        alt=""
        className="aspect-[1200/630] w-full object-cover transition-transform duration-500 ease-out-expo group-hover:scale-[1.02]"
        decoding="async"
        fetchPriority={priority ? 'high' : undefined}
        height={cover.height}
        loading={priority ? 'eager' : 'lazy'}
        src={cover.webp}
        width={cover.width}
      />
    </div>
  );
}

export default function BlogIndex() {
  const [latest, ...rest] = POSTS;
  return (
    <>
      <Nav />
      <main className="border-rule border-t" id="main">
        <Container className="py-16 sm:py-24">
          <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_420px] lg:items-end lg:gap-14">
            <h1 className="display text-[44px] sm:text-[60px] lg:text-[72px]">
              Blog
            </h1>
            <p className="max-w-[52ch] text-[16px] text-muted leading-[1.6] lg:pb-2">
              What we ship, how it works under the hood, and how to get the most
              out of FlarePanel.{' '}
              <a
                className="text-ember underline decoration-ember/40 underline-offset-[0.22em] hover:decoration-ember"
                href="/blog/rss.xml"
              >
                RSS
              </a>
            </p>
          </div>

          {latest ? (
            <Link
              className="group mt-14 grid items-center gap-8 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:gap-14"
              href={`/blog/${latest.meta.slug}`}
            >
              <Cover priority slug={latest.meta.slug} />
              <div>
                <PostMetaLine date={latest.meta.date} tags={latest.meta.tags} />
                <h2 className="display mt-4 max-w-[22ch] text-[30px] transition-colors group-hover:text-soft sm:text-[40px]">
                  {latest.meta.title}
                </h2>
                <p className="mt-4 max-w-[56ch] text-[16px] text-muted leading-[1.6]">
                  {latest.meta.description}
                </p>
                <span className="mt-6 inline-flex items-center gap-1.5 text-[15px] text-paper underline decoration-rule-strong underline-offset-[0.3em] transition-colors group-hover:decoration-ember">
                  Read the post
                  <span className="inline-block transition-transform group-hover:translate-x-0.5">
                    →
                  </span>
                </span>
              </div>
            </Link>
          ) : null}

          <ul className="mt-16 grid gap-x-6 gap-y-12 border-rule border-t pt-12 md:grid-cols-2 xl:grid-cols-3">
            {rest.map(({ meta }) => (
              <li key={meta.slug}>
                <Link
                  className="group flex h-full flex-col"
                  href={`/blog/${meta.slug}`}
                >
                  <Cover slug={meta.slug} />
                  <div className="mt-5">
                    <PostMetaLine date={meta.date} tags={meta.tags} />
                  </div>
                  <h2 className="mt-3 font-semibold text-[20px] text-paper leading-[1.3] tracking-[-0.02em] transition-colors group-hover:text-soft">
                    {meta.title}
                  </h2>
                  <p className="mt-2.5 line-clamp-3 text-[15px] text-muted leading-[1.6]">
                    {meta.description}
                  </p>
                </Link>
              </li>
            ))}
          </ul>
        </Container>
      </main>
      <Footer />
      <JsonLd data={breadcrumbs([['Blog', '/blog']])} />
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'Blog',
          name: 'FlarePanel blog',
          url: `${site.url}/blog`,
          publisher: { '@id': ORGANIZATION_ID },
          blogPost: POSTS.map(({ meta }) => ({
            '@type': 'BlogPosting',
            headline: meta.title,
            url: `${site.url}/blog/${meta.slug}`,
            datePublished: meta.date,
            image: `${site.url}${postCover(meta.slug).jpg}`,
          })),
        }}
      />
    </>
  );
}

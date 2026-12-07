import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { PostMetaLine } from '@/components/blog/post-meta';
import { PostVideo } from '@/components/blog/post-video';
import { Footer } from '@/components/footer';
import { JsonLd } from '@/components/json-ld';
import { Nav } from '@/components/nav';
import { Container, EarlyAccessButton } from '@/components/ui';
import { getPost, POSTS, postCover } from '@/lib/blog';
import { BLOG_SEO } from '@/lib/blog-seo';
import { POST_VIDEOS, postVideoThumb } from '@/lib/blog-videos';
import { breadcrumbs, ORGANIZATION_ID, WEBSITE_ID } from '@/lib/seo';
import { site } from '@/lib/site';

export const dynamicParams = false;

export function generateStaticParams() {
  return POSTS.map(({ meta }) => ({ slug: meta.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const post = getPost(slug);
  if (!post) {
    return {};
  }
  const { meta } = post;
  const seo = BLOG_SEO[meta.slug];
  const title = seo?.title ?? meta.title;
  const description = seo?.description ?? meta.description;
  const cover = postCover(meta.slug);
  return {
    // Search results show about 60 characters: add the brand only if it fits.
    title: {
      absolute:
        title.includes('FlarePanel') || title.length > 46
          ? title
          : `${title} | FlarePanel`,
    },
    description,
    keywords: seo?.keywords,
    alternates: { canonical: `/blog/${meta.slug}` },
    openGraph: {
      type: 'article',
      url: `${site.url}/blog/${meta.slug}`,
      siteName: site.name,
      locale: 'en_US',
      title: meta.title,
      description,
      publishedTime: meta.date,
      modifiedTime: meta.updated ?? meta.date,
      authors: [`${site.url}/about`],
      section: meta.tags[0],
      tags: [...meta.tags, ...(seo?.keywords ?? [])],
      images: [
        {
          url: cover.jpg,
          width: cover.width,
          height: cover.height,
          alt: meta.title,
          type: 'image/jpeg',
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      site: '@FlarePanel',
      title: meta.title,
      description,
      images: [{ url: cover.jpg, alt: meta.title }],
    },
  };
}

export default async function BlogPost({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const post = getPost(slug);
  if (!post) {
    notFound();
  }
  const { meta, Body } = post;
  const others = POSTS.filter((p) => p.meta.slug !== slug).slice(0, 2);
  const cover = postCover(meta.slug);
  const video = POST_VIDEOS[meta.slug];
  const videoLd = video
    ? {
        '@type': 'VideoObject',
        name: video.title,
        description: video.description,
        thumbnailUrl: `${site.url}${postVideoThumb(meta.slug).jpg}`,
        uploadDate: video.uploadDate,
        duration: video.duration,
        embedUrl: `https://www.youtube-nocookie.com/embed/${video.youtubeId}`,
        url: `https://www.youtube.com/watch?v=${video.youtubeId}`,
        inLanguage: 'en',
        transcript: video.transcript.join(' '),
        publisher: { '@id': ORGANIZATION_ID },
      }
    : undefined;
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: meta.title,
    description: meta.description,
    datePublished: meta.date,
    dateModified: meta.updated ?? meta.date,
    articleSection: meta.tags[0],
    keywords: BLOG_SEO[meta.slug]?.keywords.join(', '),
    image: {
      '@type': 'ImageObject',
      url: `${site.url}${cover.jpg}`,
      width: cover.width,
      height: cover.height,
    },
    inLanguage: 'en',
    author: {
      '@type': 'Organization',
      name: meta.author,
      url: `${site.url}/about`,
    },
    publisher: { '@id': ORGANIZATION_ID },
    isPartOf: { '@id': WEBSITE_ID },
    mainEntityOfPage: `${site.url}/blog/${meta.slug}`,
    ...(videoLd ? { video: videoLd } : {}),
  };
  const crumbs = breadcrumbs([
    ['Blog', '/blog'],
    [meta.title, `/blog/${meta.slug}`],
  ]);

  return (
    <div>
      <Nav />
      <main className="border-rule border-t" id="main">
        <Container className="py-14 sm:py-20">
          <article className="mx-auto max-w-[72ch]">
            <Link
              className="text-[14px] text-muted transition-colors hover:text-paper"
              href="/blog"
            >
              ← All posts
            </Link>
            <div className="mt-8">
              <PostMetaLine date={meta.date} tags={meta.tags} />
            </div>
            <h1 className="display mt-4 text-[36px] sm:text-[48px] lg:text-[54px]">
              {meta.title}
            </h1>
            <p className="mt-5 text-[18px] text-soft leading-[1.6]">
              {meta.description}
            </p>
            <p className="mt-6 border-rule border-b pb-8 text-[14px] text-faint">
              By{' '}
              <Link
                className="text-muted underline decoration-rule-strong underline-offset-2 hover:text-paper"
                href="/about"
                rel="author"
              >
                {meta.author}
              </Link>
            </p>
            {video ? <PostVideo slug={meta.slug} video={video} /> : null}
            <div className="legal-body blog-body mt-10">
              <Body />
            </div>
            {meta.faq?.length ? (
              <section className="mt-14 border-rule border-t pt-10">
                <h2 className="font-semibold text-[24px] text-paper tracking-[-0.02em]">
                  Questions
                </h2>
                <dl className="mt-6 grid gap-6">
                  {meta.faq.map(({ q, a }) => (
                    <div key={q}>
                      <dt className="font-medium text-[17px] text-paper">
                        {q}
                      </dt>
                      <dd className="mt-2 text-[16px] text-muted leading-[1.65]">
                        {a}
                      </dd>
                    </div>
                  ))}
                </dl>
              </section>
            ) : null}
          </article>

          <aside className="mx-auto mt-20 max-w-[72ch] rounded-[18px] border border-rule bg-panel p-6 sm:p-8">
            <h2 className="font-semibold text-[20px] text-paper tracking-[-0.02em]">
              Try FlarePanel
            </h2>
            <p className="mt-2 text-[15px] text-muted leading-[1.6]">
              Open-source analytics on Cloudflare. Free for 3,000 events a
              month, no card needed.
            </p>
            <div className="mt-5">
              <EarlyAccessButton />
            </div>
          </aside>

          {others.length ? (
            <nav aria-label="More posts" className="mx-auto mt-14 max-w-[72ch]">
              <h2 className="font-mono text-[12px] text-faint uppercase tracking-[0.08em]">
                Read next
              </h2>
              <ul className="mt-4 grid gap-3">
                {others.map(({ meta: other }) => (
                  <li key={other.slug}>
                    <Link
                      className="group flex items-baseline justify-between gap-6 border-rule border-b py-4"
                      href={`/blog/${other.slug}`}
                    >
                      <span className="font-medium text-[17px] text-paper group-hover:text-ember">
                        {other.title}
                      </span>
                      <span className="shrink-0 text-ember">→</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ) : null}
        </Container>
        <JsonLd data={jsonLd} />
        <JsonLd data={crumbs} />
        {meta.faq?.length ? (
          <script
            dangerouslySetInnerHTML={{
              __html: JSON.stringify({
                '@context': 'https://schema.org',
                '@type': 'FAQPage',
                mainEntity: meta.faq.map(({ q, a }) => ({
                  '@type': 'Question',
                  name: q,
                  acceptedAnswer: { '@type': 'Answer', text: a },
                })),
              }),
            }}
            type="application/ld+json"
          />
        ) : null}
      </main>
      <Footer />
    </div>
  );
}

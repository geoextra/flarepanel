// The site-wide part of the SEO checker: a sample of pages from the sitemap
// and the links on the checked page. Plain fetches with small caps, so a
// check stays a few dozen subrequests and inside the Workers plan.

import { BlockedUrlError, safeFetch } from '@flarepanel/shared/server';
import * as cheerio from 'cheerio';

/** Pages fetched from the sitemap, besides the checked page. */
export const MAX_SITE_PAGES = 10;
/** Links on the checked page that are tested. */
export const MAX_LINKS = 25;
const PAGE_TIMEOUT_MS = 6000;
const LINK_TIMEOUT_MS = 5000;
const MAX_PAGE_BYTES = 2_000_000;
const MAX_SITEMAP_BYTES = 1_000_000;

export interface CrawledPage {
  url: string;
  /** null when the page did not answer. */
  status: number | null;
  title: string | null;
  description: string | null;
  h1Count: number;
  /** Absolute canonical URL, when one is set. */
  canonical: string | null;
  noindex: boolean;
}

export interface LinkResult {
  url: string;
  internal: boolean;
  /** null when the link did not answer at all. */
  status: number | null;
}

/** Runs `fn` over `items` with at most `limit` running at once. */
export async function mapLimit<T, R>(
  items: T[],
  limit: number,
  fn: (item: T) => Promise<R>
): Promise<R[]> {
  const results: R[] = new Array(items.length);
  let next = 0;
  const worker = async () => {
    while (next < items.length) {
      const index = next++;
      results[index] = await fn(items[index] as T);
    }
  };
  await Promise.all(
    Array.from({ length: Math.min(limit, items.length) }, worker)
  );
  return results;
}

/** `<loc>` values of a sitemap, split into pages and child sitemaps. */
export function parseSitemap(xml: string): {
  pages: string[];
  sitemaps: string[];
} {
  const locs = [...xml.matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/gi)].map((m) =>
    (m[1] ?? '').replace(/&amp;/g, '&')
  );
  return /<sitemapindex/i.test(xml)
    ? { pages: [], sitemaps: locs }
    : { pages: locs, sitemaps: [] };
}

/**
 * Up to `max` page URLs on the same host, spread across the sitemap (not
 * only its first entries), without the page already checked.
 */
export function pickPages(
  urls: string[],
  host: string,
  skip: URL,
  max: number
) {
  const key = (u: URL) => `${u.host}${u.pathname.replace(/\/+$/, '') || '/'}`;
  const seen = new Set([key(skip)]);
  const same: string[] = [];
  for (const raw of urls) {
    try {
      const u = new URL(raw);
      if (u.hostname !== host || seen.has(key(u))) {
        continue;
      }
      seen.add(key(u));
      same.push(u.toString());
    } catch {
      // not a URL
    }
  }
  if (same.length <= max) {
    return same;
  }
  const step = same.length / max;
  return Array.from(
    { length: max },
    (_, i) => same[Math.floor(i * step)] as string
  );
}

export function summarizePage(
  url: string,
  status: number,
  html: string,
  headers: Headers
): CrawledPage {
  const $ = cheerio.load(html);
  const canonicalHref = $('link[rel="canonical" i]').attr('href');
  let canonical: string | null = null;
  if (canonicalHref) {
    try {
      canonical = new URL(canonicalHref, url).toString();
    } catch {
      canonical = null;
    }
  }
  const robots = `${$('meta[name="robots" i]').attr('content') ?? ''},${headers.get('x-robots-tag') ?? ''}`;
  return {
    url,
    status,
    title: $('title').first().text().trim() || null,
    description:
      ($('meta[name="description" i]').attr('content') ?? '').trim() || null,
    h1Count: $('h1').length,
    canonical,
    noindex: /\bnoindex\b|\bnone\b/i.test(robots),
  };
}

/** Links worth testing: http(s), deduplicated, internal ones first. */
export function collectLinks(html: string, base: string, max = MAX_LINKS) {
  const $ = cheerio.load(html);
  const host = new URL(base).hostname;
  const seen = new Set<string>();
  const internal: string[] = [];
  const external: string[] = [];
  $('a[href]').each((_, el) => {
    const href = $(el).attr('href') ?? '';
    if (/^(mailto|tel|javascript|data):/i.test(href) || href.startsWith('#')) {
      return;
    }
    try {
      const u = new URL(href, base);
      if (u.protocol !== 'https:' && u.protocol !== 'http:') {
        return;
      }
      u.hash = '';
      const s = u.toString();
      if (seen.has(s)) {
        return;
      }
      seen.add(s);
      (u.hostname === host ? internal : external).push(s);
    } catch {
      // ignore
    }
  });
  const half = Math.ceil(max / 2);
  const ext = external.slice(0, Math.max(half, max - internal.length));
  const int = internal.slice(0, max - ext.length);
  return [
    ...int.map((url) => ({ url, internal: true })),
    ...ext.map((url) => ({ url, internal: false })),
  ];
}

export async function fetchSitemapPages(
  sitemapUrl: URL,
  userAgent: string
): Promise<string[]> {
  const read = async (url: URL) => {
    try {
      const r = await safeFetch(url, {
        timeoutMs: PAGE_TIMEOUT_MS,
        maxBytes: MAX_SITEMAP_BYTES,
        maxRedirects: 5,
        headers: {
          'User-Agent': userAgent,
          Accept: 'application/xml,text/xml,*/*;q=0.5',
        },
      });
      return r.status >= 200 && r.status < 300 ? r.body.toString('utf8') : null;
    } catch {
      return null;
    }
  };
  const xml = await read(sitemapUrl);
  if (!xml) {
    return [];
  }
  const first = parseSitemap(xml);
  if (first.pages.length || !first.sitemaps.length) {
    return first.pages;
  }
  // A sitemap index: read the first two child sitemaps.
  const children = await Promise.all(
    first.sitemaps.slice(0, 2).map(async (loc) => {
      try {
        const child = await read(new URL(loc));
        return child ? parseSitemap(child).pages : [];
      } catch {
        return [];
      }
    })
  );
  return children.flat();
}

export function crawlPages(urls: string[], userAgent: string) {
  return mapLimit(urls, 5, async (url): Promise<CrawledPage> => {
    try {
      const r = await safeFetch(new URL(url), {
        timeoutMs: PAGE_TIMEOUT_MS,
        maxBytes: MAX_PAGE_BYTES,
        maxRedirects: 5,
        headers: { 'User-Agent': userAgent, Accept: 'text/html,*/*;q=0.5' },
      });
      return summarizePage(url, r.status, r.body.toString('utf8'), r.headers);
    } catch {
      return {
        url,
        status: null,
        title: null,
        description: null,
        h1Count: 0,
        canonical: null,
        noindex: false,
      };
    }
  });
}

export function checkLinks(
  links: { url: string; internal: boolean }[],
  userAgent: string
) {
  return mapLimit(links, 8, async ({ url, internal }): Promise<LinkResult> => {
    const attempt = async (method: 'HEAD' | 'GET') => {
      const r = await safeFetch(new URL(url), {
        method,
        timeoutMs: LINK_TIMEOUT_MS,
        maxBytes: 256 * 1024,
        maxRedirects: 5,
        headers: { 'User-Agent': userAgent },
      });
      return r.status;
    };
    try {
      let status = await attempt('HEAD');
      // Some servers answer HEAD with an error (Bluesky: 404, others 403 or
      // 405) but the page is fine: only a failed normal request counts.
      if (status >= 400) {
        status = await attempt('GET');
      }
      return { url, internal, status };
    } catch (error) {
      if (error instanceof BlockedUrlError) {
        // Larger than the read cap means the server answered: not broken.
        // A private address is not ours to test: leave it out as fine.
        return { url, internal, status: 200 };
      }
      return { url, internal, status: null };
    }
  });
}

// The llms.txt generator: reads a site's home page and a sample of its
// sitemap, and writes an llms.txt (https://llmstxt.org) that lists the pages
// with a line on each. Same fetch caps as the SEO checker.

import {
  assertPublicUrl,
  BlockedUrlError,
  safeFetch,
} from '@flarepanel/shared/server';
import * as cheerio from 'cheerio';
import type { CoreConfig } from '../../../config';
import type { Logger } from '../../../logger';
import { getClientIpFromHeaders } from '../../../shared/get-client-ip';
import { parseRobots } from './ai-crawler-access';
import { checkRateLimit } from './rate-limit';
import { absolute, fetchText, normalizePageUrl, USER_AGENT } from './seo-audit';
import {
  type CrawledPage,
  collectLinks,
  crawlPages,
  fetchSitemapPages,
  pickPages,
} from './seo-crawl';

/** Pages read besides the home page. */
export const MAX_LLMS_PAGES = 30;
const WINDOW_MS = 60 * 1000;
const MAX_PER_WINDOW = 6;
const PAGE_TIMEOUT_MS = 10_000;
const MAX_HTML_BYTES = 3_000_000;

export interface LlmsTxtResult {
  url: string;
  siteName: string;
  llmsTxt: string;
  /** Pages listed in the file, besides the home page. */
  pageCount: number;
  /** Where the page list came from. */
  source: 'sitemap' | 'links';
  /** The site already serves an llms.txt. */
  existing: boolean;
}

export type LlmsTxtOutcome =
  | { status: 200; result: LlmsTxtResult }
  | { status: 400 | 429; error: string };

export interface LlmsPage {
  url: string;
  title: string;
  description: string | null;
}

const SEPARATORS = /\s+[|·–—:-]\s+/;

/** "Pricing | Acme" → "Pricing", when the other part is the site name. */
export function cleanTitle(title: string, siteName: string): string {
  const parts = title.split(SEPARATORS).map((p) => p.trim());
  if (parts.length > 1) {
    const name = siteName.toLowerCase();
    const rest = parts.filter((p) => p.toLowerCase() !== name);
    if (rest.length && rest.length < parts.length) {
      return rest.join(' – ');
    }
  }
  return title.trim();
}

/** The site's name: og:site_name, else the shortest part of the title. */
export function siteNameOf(html: string, host: string): string {
  const $ = cheerio.load(html);
  const ogName = $('meta[property="og:site_name"]').attr('content')?.trim();
  if (ogName) {
    return ogName;
  }
  const title = $('title').first().text().trim();
  if (title) {
    const parts = title.split(SEPARATORS).map((p) => p.trim());
    return parts.reduce((a, b) => (b.length < a.length ? b : a));
  }
  return host.replace(/^www\./, '');
}

function sectionOf(url: URL): string {
  const first = url.pathname.split('/').filter(Boolean)[0];
  return first ? decodeURIComponent(first) : '';
}

function sectionLabel(segment: string): string {
  if (!segment) {
    return 'Pages';
  }
  const words = segment.replace(/[-_]+/g, ' ').trim();
  return words.charAt(0).toUpperCase() + words.slice(1);
}

const oneLine = (text: string) =>
  text.replace(/\s+/g, ' ').replace(/[[\]]/g, '').trim();

/** Builds the llms.txt Markdown from the home page and the listed pages. */
export function buildLlmsTxt(input: {
  siteName: string;
  description: string | null;
  home: string;
  pages: LlmsPage[];
}): string {
  const groups = new Map<string, LlmsPage[]>();
  for (const page of input.pages) {
    const key = sectionOf(new URL(page.url));
    // Pages directly under the root share one "Pages" group.
    const segments = new URL(page.url).pathname.split('/').filter(Boolean);
    const group = segments.length > 1 ? key : '';
    groups.set(group, [...(groups.get(group) ?? []), page]);
  }
  // Sections with one page join the main list rather than a heading each.
  for (const [key, pages] of [...groups]) {
    if (key && pages.length < 2) {
      groups.delete(key);
      groups.set('', [...(groups.get('') ?? []), ...pages]);
    }
  }
  const ordered = [...groups.entries()].sort(([a, pa], [b, pb]) => {
    if (!a) {
      return -1;
    }
    if (!b) {
      return 1;
    }
    return pb.length - pa.length || a.localeCompare(b);
  });

  const lines = [`# ${oneLine(input.siteName)}`, ''];
  if (input.description) {
    lines.push(`> ${oneLine(input.description)}`, '');
  }
  lines.push(`Home page: ${input.home}`, '');
  for (const [key, pages] of ordered) {
    lines.push(`## ${sectionLabel(key)}`, '');
    for (const page of pages) {
      const title = oneLine(page.title);
      lines.push(
        page.description
          ? `- [${title}](${page.url}): ${oneLine(page.description)}`
          : `- [${title}](${page.url})`
      );
    }
    lines.push('');
  }
  return `${lines.join('\n').trimEnd()}\n`;
}

/** Pages worth listing: answered 200, indexable, and canonical to themselves. */
export function listablePages(
  pages: CrawledPage[],
  siteName: string
): LlmsPage[] {
  const key = (u: string) => {
    const url = new URL(u);
    return `${url.host}${url.pathname.replace(/\/+$/, '') || '/'}`;
  };
  return pages
    .filter(
      (p) =>
        p.status === 200 &&
        !p.noindex &&
        p.title &&
        (!p.canonical || key(p.canonical) === key(p.url))
    )
    .map((p) => ({
      url: p.url,
      title: cleanTitle(p.title as string, siteName),
      description: p.description,
    }));
}

export async function runLlmsTxt(
  config: CoreConfig,
  urlParam: string | undefined,
  headers: Record<string, string | string[] | undefined> | Headers,
  logger?: Pick<Logger, 'error'>
): Promise<LlmsTxtOutcome> {
  const input = urlParam ? normalizePageUrl(urlParam) : null;
  if (!input) {
    return { status: 400, error: 'Enter a site address, such as example.com' };
  }
  const { ip } = getClientIpFromHeaders(config.ipHeaders, headers);
  if (ip && !checkRateLimit(`llms-txt:${ip}`, WINDOW_MS, MAX_PER_WINDOW)) {
    return {
      status: 429,
      error: 'Too many requests. Please try again in a minute.',
    };
  }
  // Always start from the home page of the site entered.
  const home = new URL('/', input);
  try {
    await assertPublicUrl(home);
  } catch (error) {
    return {
      status: 400,
      error:
        error instanceof BlockedUrlError
          ? 'Enter a public site address, such as example.com'
          : 'That domain could not be found.',
    };
  }

  let page: Awaited<ReturnType<typeof safeFetch>>;
  try {
    page = await safeFetch(home, {
      timeoutMs: PAGE_TIMEOUT_MS,
      maxBytes: MAX_HTML_BYTES,
      maxRedirects: 10,
      headers: {
        'User-Agent': USER_AGENT,
        Accept: 'text/html,application/xhtml+xml;q=0.9,*/*;q=0.5',
      },
    });
  } catch (error) {
    if (!(error instanceof BlockedUrlError)) {
      logger?.error(
        { err: error, url: home.toString() },
        'llms.txt: home fetch failed'
      );
    }
    return {
      status: 400,
      error: 'The home page did not answer within 10 seconds.',
    };
  }
  if (page.status >= 400) {
    return {
      status: 400,
      error: `The home page answered ${page.status}, so there is nothing to read.`,
    };
  }

  const final = new URL(page.finalUrl);
  const origin = `${final.protocol}//${final.host}`;
  const html = page.body.toString('utf8');
  const homeInfo = cheerio.load(html);
  const siteName = siteNameOf(html, final.hostname);
  const description =
    homeInfo('meta[name="description" i]').attr('content')?.trim() ||
    homeInfo('meta[property="og:description"]').attr('content')?.trim() ||
    null;

  const [robots, existing] = await Promise.all([
    fetchText(new URL('/robots.txt', origin), 'text/plain,*/*;q=0.5'),
    fetchText(
      new URL('/llms.txt', origin),
      'text/plain,text/markdown,*/*;q=0.5'
    ),
  ]);
  const declared =
    robots && robots.status < 300
      ? parseRobots(robots.text).sitemaps[0]
      : undefined;
  const sitemapUrl =
    absolute(declared, origin) ?? new URL('/sitemap.xml', origin);
  const fromSitemap = await fetchSitemapPages(sitemapUrl, USER_AGENT);
  const source: LlmsTxtResult['source'] = fromSitemap.length
    ? 'sitemap'
    : 'links';
  const candidates = fromSitemap.length
    ? fromSitemap
    : collectLinks(html, page.finalUrl, 80)
        .filter((l) => l.internal)
        .map((l) => l.url);
  const crawled = await crawlPages(
    pickPages(candidates, final.hostname, final, MAX_LLMS_PAGES),
    USER_AGENT
  );
  const pages = listablePages(crawled, siteName);

  return {
    status: 200,
    result: {
      url: final.toString(),
      siteName,
      llmsTxt: buildLlmsTxt({
        siteName,
        description,
        home: final.toString(),
        pages,
      }),
      pageCount: pages.length,
      source,
      existing: Boolean(
        existing &&
          existing.status === 200 &&
          /^\s*#\s/m.test(existing.text) &&
          !/<html/i.test(existing.text)
      ),
    },
  };
}

// SEO and AI readiness checker: fetches one public page plus the site's
// robots.txt, llms.txt, sitemap and plain-HTTP home page, then grades about
// forty checks in eight groups. The checks are a short, opinionated subset
// of what full crawlers grade (the open-source SEOmator audit was the
// reference for thresholds), chosen because each one has a clear fix.
//
// `auditPage` is pure and does no network work, so every check is tested
// from fixtures; `runSeoAudit` does the fetching.

import {
  assertPublicUrl,
  BlockedUrlError,
  safeFetch,
} from '@flarepanel/shared/server';
import * as cheerio from 'cheerio';
import type { CoreConfig } from '../../../config';
import type { Logger } from '../../../logger';
import { getClientIpFromHeaders } from '../../../shared/get-client-ip';
import {
  isAllowed,
  type ParsedRobots,
  parseRobots,
  rulesFor,
} from './ai-crawler-access';
import { checkRateLimit } from './rate-limit';
import {
  type CrawledPage,
  checkLinks,
  collectLinks,
  crawlPages,
  fetchSitemapPages,
  type LinkResult,
  MAX_SITE_PAGES,
  pickPages,
} from './seo-crawl';

const PAGE_TIMEOUT_MS = 10_000;
const SIDE_TIMEOUT_MS = 5000;
const MAX_HTML_BYTES = 3_000_000;
const MAX_TEXT_BYTES = 512 * 1024;
const WINDOW_MS = 60 * 1000;
const MAX_PER_WINDOW = 6;
export const USER_AGENT =
  'Mozilla/5.0 (compatible; FlarePanel-SEOChecker/1.0; +https://flarepanel.dev/tools/seo-checker)';

export type SeoCategory =
  | 'search'
  | 'crawl'
  | 'ai'
  | 'social'
  | 'schema'
  | 'speed'
  | 'security'
  | 'content'
  | 'site';

export const SEO_CATEGORIES: { id: SeoCategory; label: string }[] = [
  { id: 'search', label: 'Search basics' },
  { id: 'crawl', label: 'Crawling and indexing' },
  { id: 'ai', label: 'AI readiness' },
  { id: 'social', label: 'Social previews' },
  { id: 'schema', label: 'Structured data' },
  { id: 'speed', label: 'Speed and page weight' },
  { id: 'security', label: 'Security' },
  { id: 'content', label: 'Content and accessibility' },
  { id: 'site', label: 'Other pages on the site' },
];

/** `info` is shown but not scored. */
export type SeoStatus = 'pass' | 'warn' | 'fail' | 'info';

export interface SeoCheck {
  id: string;
  category: SeoCategory;
  label: string;
  status: SeoStatus;
  message: string;
  /** What to change; only on warn and fail. */
  fix?: string;
}

export interface SeoAuditInput {
  /** The URL that was asked for. */
  url: string;
  finalUrl: string;
  status: number;
  headers: Headers;
  html: string;
  /** Every requested URL with its status, the last one being the page. */
  chain: { url: string; status: number }[];
  /** Time to fetch the page, redirects included. */
  responseMs: number;
  /** null when robots.txt could not be read at all. */
  robots: { status: number; text: string } | null;
  /** HTTP status of /llms.txt, null when it could not be fetched. */
  llmsStatus: number | null;
  /** Whether a sitemap answered 2xx (the robots.txt one or /sitemap.xml). */
  sitemapFound: boolean;
  /**
   * What http://host/ answered: a redirect to HTTPS, something else, or
   * null when plain HTTP is not served at all (which is fine).
   */
  httpHome: { status: number; location: string | null } | null;
  /** Pages sampled from the sitemap; undefined when not crawled. */
  sitePages?: CrawledPage[];
  /** Links on the page that were tested; undefined when not tested. */
  links?: LinkResult[];
}

export interface SeoAuditResult {
  url: string;
  finalUrl: string;
  httpStatus: number;
  score: number;
  categories: { id: SeoCategory; label: string; score: number | null }[];
  checks: SeoCheck[];
  page: {
    title: string | null;
    responseMs: number;
    htmlBytes: number;
    redirects: number;
    words: number;
  };
  /** The pages sampled from the sitemap, for the report table. */
  sitePages: CrawledPage[];
  /** Links that did not answer or answered 4xx/5xx. */
  brokenLinks: LinkResult[];
  linksTested: number;
  checkedAt: string;
}

export type SeoAuditOutcome =
  | { status: 200; result: SeoAuditResult }
  | { status: 400 | 429 | 500; error: string };

const AI_SEARCH_BOTS = [
  'OAI-SearchBot',
  'ChatGPT-User',
  'Claude-SearchBot',
  'Claude-User',
  'PerplexityBot',
];
const AI_TRAINING_BOTS = [
  'GPTBot',
  'ClaudeBot',
  'Google-Extended',
  'Applebot-Extended',
  'CCBot',
];
const VAGUE_LINK_TEXT = new Set([
  'click here',
  'here',
  'read more',
  'more',
  'learn more',
  'this',
  'link',
  'this link',
  'continue',
  'details',
]);

function check(
  category: SeoCategory,
  id: string,
  label: string,
  status: SeoStatus,
  message: string,
  fix?: string
): SeoCheck {
  return status === 'pass' || status === 'info'
    ? { id, category, label, status, message }
    : { id, category, label, status, message, fix };
}

export function absolute(href: string | undefined, base: string): URL | null {
  if (!href) {
    return null;
  }
  try {
    return new URL(href.trim(), base);
  } catch {
    return null;
  }
}

/** Same page: scheme, host and path equal, trailing slash and query ignored. */
function samePage(a: URL, b: URL): boolean {
  const path = (u: URL) => u.pathname.replace(/\/+$/, '') || '/';
  return a.host === b.host && path(a) === path(b);
}

function words(text: string): number {
  const matches = text.match(/[\p{L}\p{N}][\p{L}\p{N}'’-]*/gu);
  return matches ? matches.length : 0;
}

function robotsDirectives($: cheerio.CheerioAPI, headers: Headers): string {
  const meta = $('meta[name="robots" i], meta[name="googlebot" i]')
    .map((_, el) => $(el).attr('content') ?? '')
    .get()
    .join(',');
  return `${meta},${headers.get('x-robots-tag') ?? ''}`.toLowerCase();
}

function jsonLdTypes(blocks: unknown[]): string[] {
  const types = new Set<string>();
  const visit = (node: unknown) => {
    if (Array.isArray(node)) {
      for (const item of node) {
        visit(item);
      }
      return;
    }
    if (node && typeof node === 'object') {
      const record = node as Record<string, unknown>;
      const type = record['@type'];
      for (const t of Array.isArray(type) ? type : [type]) {
        if (typeof t === 'string') {
          types.add(t);
        }
      }
      if (record['@graph']) {
        visit(record['@graph']);
      }
    }
  };
  visit(blocks);
  return [...types];
}

function searchBasics(
  $: cheerio.CheerioAPI,
  input: SeoAuditInput,
  final: URL,
  directives: string
): SeoCheck[] {
  const out: SeoCheck[] = [];
  const c = (
    ...args: Parameters<typeof check> extends [unknown, ...infer R] ? R : never
  ) => out.push(check('search', ...args));

  if (input.status >= 200 && input.status < 300) {
    c('status', 'Page answers 200', 'pass', `HTTP ${input.status}.`);
  } else {
    c(
      'status',
      'Page answers 200',
      'fail',
      `The page answered HTTP ${input.status}.`,
      'Search engines only index pages that answer with a 2xx status. Fix the error or link to the right URL.'
    );
  }

  const hops = input.chain.length - 1;
  if (hops <= 1) {
    c(
      'redirects',
      'Few redirects',
      'pass',
      hops ? 'One redirect before the page.' : 'No redirects.'
    );
  } else {
    c(
      'redirects',
      'Few redirects',
      'warn',
      `${hops} redirects before the page.`,
      'Link straight to the final URL; each hop costs time and crawl budget.'
    );
  }

  const title =
    $('head title').first().text().trim() || $('title').first().text().trim();
  if (!title) {
    c(
      'title',
      'Title tag',
      'fail',
      'No <title> found.',
      'Add a unique <title> that says what the page is about.'
    );
  } else if (title.length < 30 || title.length > 60) {
    c(
      'title',
      'Title tag',
      'warn',
      `Title is ${title.length} characters: “${title.slice(0, 80)}”.`,
      'Keep titles between 30 and 60 characters so they are not cut off in results.'
    );
  } else {
    c('title', 'Title tag', 'pass', `“${title}” (${title.length} characters).`);
  }

  const description = (
    $('meta[name="description" i]').attr('content') ?? ''
  ).trim();
  if (!description) {
    c(
      'description',
      'Meta description',
      'fail',
      'No meta description.',
      'Add a meta description of 70 to 160 characters; search engines often show it under the title.'
    );
  } else if (description.length < 70 || description.length > 160) {
    c(
      'description',
      'Meta description',
      'warn',
      `Description is ${description.length} characters.`,
      'Aim for 70 to 160 characters; longer text is cut off in results.'
    );
  } else {
    c(
      'description',
      'Meta description',
      'pass',
      `${description.length} characters.`
    );
  }

  const canonicalHref = $('link[rel="canonical" i]').attr('href');
  const canonical = absolute(canonicalHref, input.finalUrl);
  if (!canonicalHref) {
    c(
      'canonical',
      'Canonical URL',
      'warn',
      'No canonical link.',
      'Add <link rel="canonical" href="…"> with the page’s preferred URL so duplicates (tracking parameters, trailing slashes) count as one page.'
    );
  } else if (!canonical) {
    c(
      'canonical',
      'Canonical URL',
      'fail',
      `The canonical “${canonicalHref}” is not a valid URL.`,
      'Use a full, absolute URL in the canonical link.'
    );
  } else if (samePage(canonical, final)) {
    c('canonical', 'Canonical URL', 'pass', 'Points to this page.');
  } else {
    c(
      'canonical',
      'Canonical URL',
      'warn',
      `Points to another page: ${canonical.toString()}.`,
      'That tells search engines to index the other URL instead of this one. Make sure that is intended.'
    );
  }

  if (/\bnoindex\b|\bnone\b/.test(directives)) {
    c(
      'indexable',
      'Indexable',
      'fail',
      'The page asks not to be indexed (noindex in a robots meta tag or the X-Robots-Tag header).',
      'Remove noindex if this page should appear in search.'
    );
  } else {
    c('indexable', 'Indexable', 'pass', 'No noindex directive.');
  }

  const h1s = $('h1')
    .map((_, el) => $(el).text().trim())
    .get()
    .filter(Boolean);
  if (!h1s.length) {
    c(
      'h1',
      'One H1 heading',
      'fail',
      'No H1 heading.',
      'Give the page one H1 that states its main topic.'
    );
  } else if (h1s.length > 1) {
    c(
      'h1',
      'One H1 heading',
      'warn',
      `${h1s.length} H1 headings.`,
      'Use a single H1 and H2 to H6 for sections.'
    );
  } else {
    c('h1', 'One H1 heading', 'pass', `“${h1s[0]?.slice(0, 90)}”.`);
  }

  if ($('html').attr('lang')?.trim()) {
    c('lang', 'Page language', 'pass', `lang="${$('html').attr('lang')}".`);
  } else {
    c(
      'lang',
      'Page language',
      'warn',
      'No lang attribute on <html>.',
      'Add lang (for example lang="en") so search engines and screen readers know the language.'
    );
  }

  if ($('meta[name="viewport" i]').length) {
    c('viewport', 'Mobile viewport', 'pass', 'Viewport meta tag present.');
  } else {
    c(
      'viewport',
      'Mobile viewport',
      'fail',
      'No viewport meta tag.',
      'Add <meta name="viewport" content="width=device-width, initial-scale=1">; without it the page is not mobile-friendly.'
    );
  }

  if ($('link[rel~="icon" i]').length) {
    c('favicon', 'Favicon', 'pass', 'Favicon linked.');
  } else {
    c(
      'favicon',
      'Favicon',
      'warn',
      'No favicon link.',
      'Link a favicon; Google shows it next to your result on mobile.'
    );
  }
  return out;
}

function crawling(
  robots: ParsedRobots | null,
  input: SeoAuditInput,
  final: URL
): SeoCheck[] {
  const out: SeoCheck[] = [];
  if (!input.robots) {
    out.push(
      check(
        'crawl',
        'robots',
        'robots.txt',
        'warn',
        'robots.txt could not be read (server error or no answer).',
        'Serve /robots.txt with status 200, or 404 if you have none. Crawlers slow down when it errors.'
      )
    );
  } else if (input.robots.status >= 200 && input.robots.status < 300) {
    out.push(check('crawl', 'robots', 'robots.txt', 'pass', 'Found.'));
  } else if (input.robots.status >= 400 && input.robots.status < 500) {
    out.push(
      check(
        'crawl',
        'robots',
        'robots.txt',
        'warn',
        `No robots.txt (HTTP ${input.robots.status}); everything is allowed.`,
        'Add a robots.txt that lists your sitemap and says which crawlers may visit.'
      )
    );
  } else {
    out.push(
      check(
        'crawl',
        'robots',
        'robots.txt',
        'warn',
        `robots.txt answered HTTP ${input.robots.status}.`,
        'Serve /robots.txt with status 200. Crawlers back off while it errors.'
      )
    );
  }

  if (robots) {
    const path = final.pathname + final.search;
    const allowed = isAllowed(rulesFor(robots, 'Googlebot').rules, path);
    out.push(
      allowed
        ? check(
            'crawl',
            'googlebot',
            'Googlebot may crawl this page',
            'pass',
            'Not disallowed in robots.txt.'
          )
        : check(
            'crawl',
            'googlebot',
            'Googlebot may crawl this page',
            'fail',
            `robots.txt disallows ${final.pathname} for Googlebot.`,
            'Remove the Disallow rule that matches this path if the page should be in search.'
          )
    );
  }

  out.push(
    input.sitemapFound
      ? check('crawl', 'sitemap', 'XML sitemap', 'pass', 'Sitemap found.')
      : check(
          'crawl',
          'sitemap',
          'XML sitemap',
          'warn',
          'No sitemap in robots.txt and none at /sitemap.xml.',
          'Publish a sitemap and add a “Sitemap:” line to robots.txt so new pages are found quickly.'
        )
  );
  return out;
}

function aiReadiness(
  $: cheerio.CheerioAPI,
  robots: ParsedRobots | null,
  input: SeoAuditInput,
  final: URL,
  directives: string
): SeoCheck[] {
  const out: SeoCheck[] = [];
  const path = final.pathname + final.search;
  const blockedFor = (tokens: string[]) =>
    robots
      ? tokens.filter((t) => !isAllowed(rulesFor(robots, t).rules, path))
      : [];

  const searchBlocked = blockedFor(AI_SEARCH_BOTS);
  out.push(
    searchBlocked.length
      ? check(
          'ai',
          'ai-search-bots',
          'AI search crawlers allowed',
          'warn',
          `Blocked for this page: ${searchBlocked.join(', ')}.`,
          'These bots find and cite pages in ChatGPT, Claude and Perplexity answers. Blocking them keeps you out of those answers.'
        )
      : check(
          'ai',
          'ai-search-bots',
          'AI search crawlers allowed',
          'pass',
          'OAI-SearchBot, ChatGPT-User, Claude-SearchBot, Claude-User and PerplexityBot may read this page.'
        )
  );

  const trainingBlocked = blockedFor(AI_TRAINING_BOTS);
  out.push(
    check(
      'ai',
      'ai-training-bots',
      'AI training crawlers',
      'info',
      trainingBlocked.length
        ? `Blocked: ${trainingBlocked.join(', ')}. That is a choice, not an error; it does not affect AI search.`
        : 'GPTBot, ClaudeBot, Google-Extended, Applebot-Extended and CCBot may use this page for training. Block them in robots.txt if you prefer.'
    )
  );

  if (
    input.llmsStatus !== null &&
    input.llmsStatus >= 200 &&
    input.llmsStatus < 300
  ) {
    out.push(check('ai', 'llms-txt', 'llms.txt', 'pass', '/llms.txt found.'));
  } else {
    out.push(
      check(
        'ai',
        'llms-txt',
        'llms.txt',
        'warn',
        'No /llms.txt.',
        'Add /llms.txt: a short Markdown index of your most useful pages that AI assistants can read.'
      )
    );
  }

  if (/\bnosnippet\b|max-snippet\s*:\s*0\b/.test(directives)) {
    out.push(
      check(
        'ai',
        'snippets',
        'Quotable in AI answers',
        'warn',
        'nosnippet or max-snippet:0 is set.',
        'This stops Google from quoting the page, including in AI Overviews. Remove it unless intended.'
      )
    );
  } else {
    out.push(
      check(
        'ai',
        'snippets',
        'Quotable in AI answers',
        'pass',
        'No nosnippet or max-snippet:0.'
      )
    );
  }

  if ($('main').length) {
    out.push(
      check(
        'ai',
        'semantic',
        'Semantic HTML',
        'pass',
        'Content sits in a <main> element.'
      )
    );
  } else {
    out.push(
      check(
        'ai',
        'semantic',
        'Semantic HTML',
        'warn',
        'No <main> element.',
        'Wrap the main content in <main> (and articles in <article>) so crawlers can tell content from navigation.'
      )
    );
  }

  const levels = $('h1, h2, h3, h4, h5, h6')
    .map((_, el) => Number(el.tagName.slice(1)))
    .get();
  const skip = levels.findIndex(
    (level, i) => i > 0 && level - (levels[i - 1] ?? level) > 1
  );
  if (skip > 0) {
    out.push(
      check(
        'ai',
        'headings',
        'Heading order',
        'warn',
        `Heading levels skip from H${levels[skip - 1]} to H${levels[skip]}.`,
        'Go down one level at a time (H2, then H3). Clear outlines help both search engines and AI models split the page into sections.'
      )
    );
  } else if (levels.length) {
    out.push(
      check(
        'ai',
        'headings',
        'Heading order',
        'pass',
        `${levels.length} headings in order.`
      )
    );
  }

  const signal = input.robots?.text.match(/^\s*content-signal\s*:\s*(.+)$/im);
  out.push(
    check(
      'ai',
      'content-signal',
      'Content Signals',
      'info',
      signal
        ? `robots.txt states: ${signal[1]?.trim()}.`
        : 'No Content-Signal line in robots.txt. It lets you say whether content may be used for search, AI input or AI training.'
    )
  );
  return out;
}

function social($: cheerio.CheerioAPI, input: SeoAuditInput): SeoCheck[] {
  const out: SeoCheck[] = [];
  const og = (p: string) =>
    ($(`meta[property="og:${p}"]`).attr('content') ?? '').trim();
  const missing = ['title', 'description', 'image'].filter((p) => !og(p));
  out.push(
    missing.length
      ? check(
          'social',
          'open-graph',
          'Open Graph tags',
          missing.includes('title') ? 'fail' : 'warn',
          `Missing og:${missing.join(', og:')}.`,
          'Add og:title, og:description and og:image so links shared on LinkedIn, Slack and Facebook show a proper card.'
        )
      : check(
          'social',
          'open-graph',
          'Open Graph tags',
          'pass',
          'og:title, og:description and og:image set.'
        )
  );

  const ogUrl = absolute(og('url') || undefined, input.finalUrl);
  const canonical = absolute(
    $('link[rel="canonical" i]').attr('href'),
    input.finalUrl
  );
  if (ogUrl && canonical && !samePage(ogUrl, canonical)) {
    out.push(
      check(
        'social',
        'og-url',
        'og:url matches canonical',
        'warn',
        `og:url is ${ogUrl.toString()} but the canonical is ${canonical.toString()}.`,
        'Set og:url to the same URL as the canonical, or shares are counted for the wrong page.'
      )
    );
  } else if (ogUrl) {
    out.push(
      check(
        'social',
        'og-url',
        'og:url matches canonical',
        'pass',
        'og:url and canonical agree.'
      )
    );
  }

  const image = absolute(og('image') || undefined, input.finalUrl);
  if (image && image.protocol !== 'https:') {
    out.push(
      check(
        'social',
        'og-image-https',
        'Share image over HTTPS',
        'warn',
        'og:image is not an https:// URL.',
        'Use an absolute https:// URL; many apps ignore insecure images.'
      )
    );
  }

  out.push(
    $('meta[name="twitter:card" i]').length
      ? check(
          'social',
          'twitter-card',
          'X (Twitter) card',
          'pass',
          'twitter:card set.'
        )
      : check(
          'social',
          'twitter-card',
          'X (Twitter) card',
          'warn',
          'No twitter:card.',
          'Add <meta name="twitter:card" content="summary_large_image"> for a large preview on X.'
        )
  );
  return out;
}

function structuredData($: cheerio.CheerioAPI, final: URL): SeoCheck[] {
  const out: SeoCheck[] = [];
  const blocks: unknown[] = [];
  let invalid = 0;
  $('script[type="application/ld+json" i]').each((_, el) => {
    try {
      blocks.push(JSON.parse($(el).text()));
    } catch {
      invalid++;
    }
  });
  const microdata = $('[itemscope]').length;

  if (!(blocks.length || invalid || microdata)) {
    out.push(
      check(
        'schema',
        'present',
        'Structured data',
        'warn',
        'No JSON-LD or microdata.',
        'Add JSON-LD (schema.org) for what the page is: Organization and WebSite on the home page, Article on posts, Product or SoftwareApplication on product pages.'
      )
    );
    return out;
  }
  const types = jsonLdTypes(blocks);
  out.push(
    check(
      'schema',
      'present',
      'Structured data',
      'pass',
      types.length
        ? `Types: ${types.slice(0, 8).join(', ')}.`
        : `${microdata} microdata item(s).`
    )
  );
  if (invalid) {
    out.push(
      check(
        'schema',
        'valid',
        'JSON-LD parses',
        'fail',
        `${invalid} JSON-LD block(s) are not valid JSON.`,
        'Fix the JSON syntax; search engines ignore a block that does not parse.'
      )
    );
  } else if (blocks.length) {
    out.push(
      check(
        'schema',
        'valid',
        'JSON-LD parses',
        'pass',
        'All blocks are valid JSON.'
      )
    );
  }
  if (final.pathname === '/' || final.pathname === '') {
    const hasOrg = types.some((t) =>
      ['Organization', 'Corporation', 'LocalBusiness', 'Person'].includes(t)
    );
    out.push(
      hasOrg
        ? check(
            'schema',
            'organization',
            'Organization on the home page',
            'pass',
            'Found.'
          )
        : check(
            'schema',
            'organization',
            'Organization on the home page',
            'warn',
            'No Organization (or Person) markup on the home page.',
            'Describe who runs the site with Organization: name, url, logo and sameAs links to your profiles. It helps search engines and AI models recognise your brand.'
          )
    );
  }
  return out;
}

function speed(
  $: cheerio.CheerioAPI,
  input: SeoAuditInput,
  htmlBytes: number
): SeoCheck[] {
  const out: SeoCheck[] = [];
  const ms = Math.round(input.responseMs);
  out.push(
    ms <= 800
      ? check('speed', 'response-time', 'Server response', 'pass', `${ms} ms.`)
      : check(
          'speed',
          'response-time',
          'Server response',
          ms > 2000 ? 'fail' : 'warn',
          `${ms} ms to download the page.`,
          'Cache the HTML at the edge or speed up the server; aim for under 800 ms.'
        )
  );

  const kb = Math.round(htmlBytes / 1024);
  out.push(
    kb <= 150
      ? check('speed', 'html-size', 'HTML size', 'pass', `${kb} KB.`)
      : check(
          'speed',
          'html-size',
          'HTML size',
          kb > 1024 ? 'fail' : 'warn',
          `The HTML is ${kb} KB.`,
          'Move inline scripts, styles and data out of the HTML; aim for under 150 KB.'
        )
  );

  const blocking = $('head script[src]').filter((_, el) => {
    const s = $(el);
    return (
      s.attr('async') === undefined &&
      s.attr('defer') === undefined &&
      // Browsers that run modules skip nomodule scripts entirely.
      s.attr('nomodule') === undefined &&
      (s.attr('type') ?? '').toLowerCase() !== 'module'
    );
  }).length;
  out.push(
    blocking
      ? check(
          'speed',
          'render-blocking',
          'No render-blocking scripts',
          'warn',
          `${blocking} script(s) in <head> without async or defer.`,
          'Add defer (or async) to scripts in <head> so the page can render first.'
        )
      : check(
          'speed',
          'render-blocking',
          'No render-blocking scripts',
          'pass',
          'Scripts in <head> are async, deferred or modules.'
        )
  );

  const imgs = $('img');
  const unsized = imgs.filter(
    (_, el) => !($(el).attr('width') && $(el).attr('height'))
  ).length;
  if (imgs.length) {
    out.push(
      unsized
        ? check(
            'speed',
            'image-size',
            'Image dimensions',
            'warn',
            `${unsized} of ${imgs.length} images have no width and height.`,
            'Set width and height on images so the layout does not jump while they load (CLS).'
          )
        : check(
            'speed',
            'image-size',
            'Image dimensions',
            'pass',
            `All ${imgs.length} images have width and height.`
          )
    );
  }
  return out;
}

function security(
  $: cheerio.CheerioAPI,
  input: SeoAuditInput,
  final: URL
): SeoCheck[] {
  const out: SeoCheck[] = [];
  const h = input.headers;
  if (final.protocol !== 'https:') {
    out.push(
      check(
        'security',
        'https',
        'Served over HTTPS',
        'fail',
        'The page ends up on plain HTTP.',
        'Serve every page over HTTPS; browsers mark HTTP pages as not secure.'
      )
    );
  } else {
    out.push(check('security', 'https', 'Served over HTTPS', 'pass', 'HTTPS.'));
  }

  const home = input.httpHome;
  if (home) {
    const toHttps =
      [301, 302, 307, 308].includes(home.status) &&
      (home.location ?? '').toLowerCase().startsWith('https://');
    out.push(
      toHttps
        ? check(
            'security',
            'http-redirect',
            'HTTP redirects to HTTPS',
            home.status === 301 || home.status === 308 ? 'pass' : 'warn',
            home.status === 301 || home.status === 308
              ? `http:// answers ${home.status} to HTTPS.`
              : `http:// answers ${home.status} (temporary) to HTTPS.`,
            'Use a permanent 301 or 308 redirect so search engines move ranking to the HTTPS URL.'
          )
        : check(
            'security',
            'http-redirect',
            'HTTP redirects to HTTPS',
            'fail',
            `http:// answers ${home.status} without redirecting to HTTPS.`,
            'Redirect all plain-HTTP requests to HTTPS with a 301. On Cloudflare, turn on “Always Use HTTPS”.'
          )
    );
  }

  out.push(
    h.get('strict-transport-security')
      ? check(
          'security',
          'hsts',
          'HSTS',
          'pass',
          'Strict-Transport-Security set.'
        )
      : check(
          'security',
          'hsts',
          'HSTS',
          'warn',
          'No Strict-Transport-Security header.',
          'Send Strict-Transport-Security: max-age=31536000 so browsers always use HTTPS.'
        )
  );
  out.push(
    (h.get('x-content-type-options') ?? '').toLowerCase().includes('nosniff')
      ? check(
          'security',
          'nosniff',
          'X-Content-Type-Options',
          'pass',
          'nosniff.'
        )
      : check(
          'security',
          'nosniff',
          'X-Content-Type-Options',
          'warn',
          'No X-Content-Type-Options: nosniff.',
          'Send X-Content-Type-Options: nosniff to stop browsers guessing file types.'
        )
  );
  out.push(
    h.get('content-security-policy')
      ? check('security', 'csp', 'Content Security Policy', 'pass', 'CSP set.')
      : check(
          'security',
          'csp',
          'Content Security Policy',
          'warn',
          'No Content-Security-Policy header.',
          'A CSP limits where scripts can load from and blunts XSS. Start with a report-only policy.'
        )
  );

  if (final.protocol === 'https:') {
    const insecure = $(
      'script[src^="http:" i], img[src^="http:" i], link[rel="stylesheet" i][href^="http:" i], iframe[src^="http:" i]'
    ).length;
    out.push(
      insecure
        ? check(
            'security',
            'mixed-content',
            'No mixed content',
            'warn',
            `${insecure} resource(s) load over plain HTTP.`,
            'Load every script, style, image and frame over https://.'
          )
        : check(
            'security',
            'mixed-content',
            'No mixed content',
            'pass',
            'All resources use HTTPS.'
          )
    );
  }
  return out;
}

function content($: cheerio.CheerioAPI, wordCount: number): SeoCheck[] {
  const out: SeoCheck[] = [];
  out.push(
    wordCount >= 250
      ? check('content', 'words', 'Enough text', 'pass', `${wordCount} words.`)
      : check(
          'content',
          'words',
          'Enough text',
          wordCount < 100 ? 'fail' : 'warn',
          `${wordCount} words of visible text.`,
          'Thin pages rarely rank or get cited. Explain the topic in at least a few paragraphs.'
        )
  );

  const imgs = $('img');
  const noAlt = imgs.filter((_, el) => $(el).attr('alt') === undefined).length;
  if (imgs.length) {
    out.push(
      noAlt
        ? check(
            'content',
            'alt',
            'Image alt text',
            'warn',
            `${noAlt} of ${imgs.length} images have no alt attribute.`,
            'Describe each image in alt; use alt="" for purely decorative ones.'
          )
        : check(
            'content',
            'alt',
            'Image alt text',
            'pass',
            `All ${imgs.length} images have alt.`
          )
    );
  }

  let empty = 0;
  let vague = 0;
  $('a[href]').each((_, el) => {
    const a = $(el);
    const text = a.text().replace(/\s+/g, ' ').trim().toLowerCase();
    const label =
      a.attr('aria-label')?.trim() ||
      a.attr('title')?.trim() ||
      a.find('img[alt]').attr('alt')?.trim() ||
      a.find('svg title').text().trim();
    if (!(text || label)) {
      empty++;
    } else if (text && VAGUE_LINK_TEXT.has(text) && !label) {
      vague++;
    }
  });
  out.push(
    empty
      ? check(
          'content',
          'empty-links',
          'Links have names',
          'warn',
          `${empty} link(s) have no text or label.`,
          'Give icon links an aria-label so screen readers and crawlers know where they go.'
        )
      : check(
          'content',
          'empty-links',
          'Links have names',
          'pass',
          'Every link has text or a label.'
        )
  );
  out.push(
    vague
      ? check(
          'content',
          'vague-links',
          'Descriptive link text',
          'warn',
          `${vague} link(s) say only “click here”, “read more” or similar.`,
          'Use link text that names the destination; it is a ranking hint for that page.'
        )
      : check(
          'content',
          'vague-links',
          'Descriptive link text',
          'pass',
          'No “click here” style links.'
        )
  );
  return out;
}

function hreflang($: cheerio.CheerioAPI): SeoCheck[] {
  const alternates = $('link[rel="alternate" i][hreflang]')
    .map((_, el) => ($(el).attr('hreflang') ?? '').trim())
    .get();
  if (!alternates.length) {
    return [];
  }
  const invalid = alternates.filter(
    (code) =>
      code.toLowerCase() !== 'x-default' &&
      !/^[a-z]{2,3}(-[a-z]{4})?(-([a-z]{2}|\d{3}))?$/i.test(code)
  );
  if (invalid.length) {
    return [
      check(
        'search',
        'hreflang',
        'Language versions (hreflang)',
        'fail',
        `Invalid hreflang codes: ${invalid.slice(0, 5).join(', ')}.`,
        'Use ISO language codes with an optional region, such as en, en-GB or pt-BR. Search engines ignore invalid codes.'
      ),
    ];
  }
  if (!alternates.some((c) => c.toLowerCase() === 'x-default')) {
    return [
      check(
        'search',
        'hreflang',
        'Language versions (hreflang)',
        'warn',
        `${alternates.length} language versions, but no x-default.`,
        'Add <link rel="alternate" hreflang="x-default" href="…"> for visitors whose language you do not list.'
      ),
    ];
  }
  return [
    check(
      'search',
      'hreflang',
      'Language versions (hreflang)',
      'pass',
      `${alternates.length} language versions, including x-default.`
    ),
  ];
}

function imageFormats($: cheerio.CheerioAPI, base: string): SeoCheck[] {
  const legacy = $('img[src]').filter((_, el) => {
    const img = $(el);
    // A <picture> with modern sources or a srcset may serve WebP/AVIF.
    if (
      img.closest('picture').find('source[type*="webp"], source[type*="avif"]')
        .length
    ) {
      return false;
    }
    const src = absolute(img.attr('src'), base);
    return Boolean(src && /\.(jpe?g|png|gif|bmp)$/i.test(src.pathname));
  }).length;
  const total = $('img[src]').length;
  if (!total) {
    return [];
  }
  return [
    legacy
      ? check(
          'speed',
          'image-format',
          'Modern image formats',
          'warn',
          `${legacy} of ${total} images are JPEG, PNG or GIF.`,
          'Serve WebP or AVIF; they are usually 25 to 50% smaller at the same quality. On Cloudflare, Polish or Image Resizing can convert them for you.'
        )
      : check(
          'speed',
          'image-format',
          'Modern image formats',
          'pass',
          'No JPEG, PNG or GIF images found in plain <img> tags.'
        ),
  ];
}

/** @types of the JSON-LD blocks themselves (and their @graph), not of nested items. */
function topLevelTypes(blocks: string[]): string[] {
  const types: string[] = [];
  for (const block of blocks) {
    try {
      const data = JSON.parse(block) as unknown;
      const nodes = Array.isArray(data) ? data : [data];
      for (const node of nodes) {
        const record = node as Record<string, unknown>;
        const items = Array.isArray(record?.['@graph'])
          ? (record['@graph'] as Record<string, unknown>[])
          : [record];
        for (const item of items) {
          const t = item?.['@type'];
          types.push(
            ...(Array.isArray(t) ? t : [t]).filter(
              (x): x is string => typeof x === 'string'
            )
          );
        }
      }
    } catch {
      // invalid JSON-LD is reported elsewhere
    }
  }
  return types;
}

function articleTrust($: cheerio.CheerioAPI): SeoCheck[] {
  const ldBlocks = $('script[type="application/ld+json" i]')
    .map((_, el) => $(el).text())
    .get();
  const ld = ldBlocks.join(' ');
  const isArticle =
    ($('meta[property="og:type"]').attr('content') ?? '').toLowerCase() ===
      'article' ||
    topLevelTypes(ldBlocks).some((t) =>
      ['Article', 'BlogPosting', 'NewsArticle'].includes(t)
    );
  if (!isArticle) {
    return [];
  }
  const hasAuthor =
    /"author"\s*:/.test(ld) ||
    $('meta[name="author" i], [rel="author"], [itemprop="author"]').length > 0;
  const hasDate =
    /"datePublished"\s*:/.test(ld) ||
    $('meta[property="article:published_time"], time[datetime]').length > 0;
  const missing = [
    hasAuthor ? null : 'author',
    hasDate ? null : 'publish date',
  ].filter(Boolean);
  return [
    missing.length
      ? check(
          'content',
          'article-trust',
          'Author and date on articles',
          'warn',
          `This article has no ${missing.join(' or ')}.`,
          'Show who wrote it and when, and add author and datePublished to the Article JSON-LD. Search engines and AI answers weigh who stands behind content.'
        )
      : check(
          'content',
          'article-trust',
          'Author and date on articles',
          'pass',
          'Author and publish date are present.'
        ),
  ];
}

/**
 * Other sites often refuse automated requests (401, 403, 429, and 999 on
 * LinkedIn) while the page works fine in a browser: those are not counted as
 * broken. On your own site the same answers are worth fixing.
 */
const BOT_REFUSALS = new Set([401, 403, 429, 999]);

export function isRefusedLink(l: LinkResult): boolean {
  return !l.internal && l.status !== null && BOT_REFUSALS.has(l.status);
}

export function isBrokenLink(l: LinkResult): boolean {
  return (l.status === null || l.status >= 400) && !isRefusedLink(l);
}

function linkChecks(links: LinkResult[] | undefined): SeoCheck[] {
  if (!links?.length) {
    return [];
  }
  const broken = links.filter(isBrokenLink);
  const refused = links.filter(isRefusedLink).length;
  if (!broken.length) {
    return [
      check(
        'content',
        'broken-links',
        'No broken links',
        'pass',
        refused
          ? `${links.length} links tested; none broken. ${refused} on other sites refused automated checks (${refused === 1 ? 'a 401, 403 or 429' : '401, 403 or 429'}), which is normal and not counted.`
          : `${links.length} links tested; all answered.`
      ),
    ];
  }
  const internal = broken.filter((l) => l.internal).length;
  return [
    check(
      'content',
      'broken-links',
      'No broken links',
      internal ? 'fail' : 'warn',
      `${broken.length} of ${links.length} tested links are broken: ${broken
        .slice(0, 3)
        .map(
          (l) =>
            `${l.url.replace(/^https?:\/\//, '')} (${l.status ?? 'no answer'})`
        )
        .join(', ')}${broken.length > 3 ? ', …' : ''}.`,
      'Fix or remove links that answer 404 or do not answer. Broken internal links waste crawl budget and stop link value from reaching your pages.'
    ),
  ];
}

function siteChecks(pages: CrawledPage[] | undefined): SeoCheck[] {
  if (!pages) {
    return [];
  }
  if (!pages.length) {
    return [
      check(
        'site',
        'site-sample',
        'Pages sampled from the sitemap',
        'info',
        'No other pages could be read from the sitemap, so only this page was checked.'
      ),
    ];
  }
  const out: SeoCheck[] = [];
  const list = (items: CrawledPage[]) =>
    items
      .slice(0, 3)
      .map((p) => new URL(p.url).pathname)
      .join(', ') + (items.length > 3 ? ', …' : '');

  const failed = pages.filter((p) => p.status === null || p.status >= 400);
  out.push(
    failed.length
      ? check(
          'site',
          'site-status',
          'Sitemap pages answer',
          'fail',
          `${failed.length} of ${pages.length} sampled sitemap pages answer an error or nothing: ${list(failed)}.`,
          'A sitemap should list only live pages that answer 200. Fix the pages or remove them from the sitemap.'
        )
      : check(
          'site',
          'site-status',
          'Sitemap pages answer',
          'pass',
          `All ${pages.length} sampled pages answer.`
        )
  );

  const ok = pages.filter((p) => p.status !== null && p.status < 400);
  const noindexed = ok.filter((p) => p.noindex);
  if (noindexed.length) {
    out.push(
      check(
        'site',
        'site-noindex',
        'No noindex pages in the sitemap',
        'warn',
        `${noindexed.length} sampled sitemap pages are marked noindex: ${list(noindexed)}.`,
        'List only pages you want indexed. A noindex page in the sitemap sends search engines mixed signals.'
      )
    );
  }

  const noTitle = ok.filter((p) => !p.title);
  const noDesc = ok.filter((p) => !p.description);
  const noH1 = ok.filter((p) => p.h1Count === 0);
  const gaps = [
    noTitle.length ? `${noTitle.length} without a title` : '',
    noDesc.length ? `${noDesc.length} without a description` : '',
    noH1.length ? `${noH1.length} without an H1` : '',
  ].filter(Boolean);
  out.push(
    gaps.length
      ? check(
          'site',
          'site-basics',
          'Titles, descriptions and H1s on other pages',
          noTitle.length ? 'fail' : 'warn',
          `Of ${ok.length} sampled pages: ${gaps.join(', ')}.`,
          'Give every page its own title, meta description and one H1.'
        )
      : check(
          'site',
          'site-basics',
          'Titles, descriptions and H1s on other pages',
          'pass',
          `All ${ok.length} sampled pages have a title, a description and an H1.`
        )
  );

  const dupes = (pick: (p: CrawledPage) => string | null) => {
    const seen = new Map<string, number>();
    for (const p of ok) {
      const v = pick(p);
      if (v) {
        seen.set(v, (seen.get(v) ?? 0) + 1);
      }
    }
    return [...seen.values()].filter((n) => n > 1).reduce((a, n) => a + n, 0);
  };
  const dupTitles = dupes((p) => p.title);
  const dupDescs = dupes((p) => p.description);
  out.push(
    dupTitles || dupDescs
      ? check(
          'site',
          'site-duplicates',
          'Unique titles and descriptions',
          'warn',
          `${[
            dupTitles ? `${dupTitles} pages share a title` : '',
            dupDescs ? `${dupDescs} pages share a description` : '',
          ]
            .filter(Boolean)
            .join('; ')} (in the sample).`,
          'Write a title and description for each page. Duplicates make pages compete with each other and look like copies.'
        )
      : check(
          'site',
          'site-duplicates',
          'Unique titles and descriptions',
          'pass',
          'No duplicate titles or descriptions in the sample.'
        )
  );

  const elsewhere = ok.filter((p) => {
    if (!p.canonical) {
      return false;
    }
    try {
      return !samePage(new URL(p.canonical), new URL(p.url));
    } catch {
      return false;
    }
  });
  if (elsewhere.length) {
    out.push(
      check(
        'site',
        'site-canonical',
        'Sitemap pages are canonical',
        'warn',
        `${elsewhere.length} sampled sitemap pages point their canonical at another URL: ${list(elsewhere)}.`,
        'List the canonical URL of each page in the sitemap, not its duplicates.'
      )
    );
  }
  return out;
}

const WEIGHT: Record<Exclude<SeoStatus, 'info'>, number> = {
  pass: 1,
  warn: 0.5,
  fail: 0,
};

function score(checks: SeoCheck[]): number | null {
  const graded = checks.filter((c) => c.status !== 'info');
  if (!graded.length) {
    return null;
  }
  const total = graded.reduce(
    (sum, c) => sum + WEIGHT[c.status as Exclude<SeoStatus, 'info'>],
    0
  );
  return Math.round((total / graded.length) * 100);
}

export function auditPage(
  input: SeoAuditInput
): Omit<SeoAuditResult, 'checkedAt'> {
  const final = new URL(input.finalUrl);
  const $ = cheerio.load(input.html);
  const directives = robotsDirectives($, input.headers);
  const robots =
    input.robots && input.robots.status >= 200 && input.robots.status < 300
      ? parseRobots(input.robots.text)
      : input.robots && input.robots.status >= 400 && input.robots.status < 500
        ? parseRobots('')
        : null;
  const htmlBytes = new TextEncoder().encode(input.html).byteLength;

  const body = $('body').clone();
  body.find('script, style, noscript, template, svg').remove();
  const wordCount = words(body.text());

  const checks = [
    ...searchBasics($, input, final, directives),
    ...crawling(robots, input, final),
    ...aiReadiness($, robots, input, final, directives),
    ...social($, input),
    ...structuredData($, final),
    ...speed($, input, htmlBytes),
    ...security($, input, final),
    ...content($, wordCount),
    ...hreflang($),
    ...imageFormats($, input.finalUrl),
    ...articleTrust($),
    ...linkChecks(input.links),
    ...siteChecks(input.sitePages),
  ];

  return {
    url: input.url,
    finalUrl: input.finalUrl,
    httpStatus: input.status,
    score: score(checks) ?? 0,
    categories: SEO_CATEGORIES.map((category) => ({
      ...category,
      score: score(checks.filter((c) => c.category === category.id)),
    })),
    checks,
    page: {
      title: $('title').first().text().trim() || null,
      responseMs: Math.round(input.responseMs),
      htmlBytes,
      redirects: Math.max(0, input.chain.length - 1),
      words: wordCount,
    },
    sitePages: input.sitePages ?? [],
    brokenLinks: (input.links ?? []).filter(isBrokenLink),
    linksTested: input.links?.length ?? 0,
  };
}

/** "example.com/page" → "https://example.com/page"; null when not public-looking. */
export function normalizePageUrl(input: string): URL | null {
  const trimmed = input.trim();
  if (!trimmed || trimmed.length > 2000) {
    return null;
  }
  try {
    const url = new URL(
      /^[a-z][a-z0-9+.-]*:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`
    );
    if (url.protocol !== 'https:' && url.protocol !== 'http:') {
      return null;
    }
    if (url.username || url.password) {
      return null;
    }
    const host = url.hostname.toLowerCase();
    if (
      !/^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(host) ||
      /^\d+(\.\d+){3}$/.test(host)
    ) {
      return null;
    }
    url.hash = '';
    return url;
  } catch {
    return null;
  }
}

export async function fetchText(
  url: URL,
  accept: string
): Promise<{ status: number; text: string } | null> {
  try {
    const response = await safeFetch(url, {
      timeoutMs: SIDE_TIMEOUT_MS,
      maxBytes: MAX_TEXT_BYTES,
      maxRedirects: 5,
      headers: { 'User-Agent': USER_AGENT, Accept: accept },
    });
    return { status: response.status, text: response.body.toString('utf8') };
  } catch {
    return null;
  }
}

async function urlAnswers(url: URL): Promise<boolean> {
  try {
    const response = await safeFetch(url, {
      method: 'HEAD',
      timeoutMs: SIDE_TIMEOUT_MS,
      maxBytes: 1024,
      maxRedirects: 5,
      headers: { 'User-Agent': USER_AGENT },
    });
    return response.status >= 200 && response.status < 300;
  } catch {
    return false;
  }
}

async function plainHttpHome(
  host: string
): Promise<{ status: number; location: string | null } | null> {
  try {
    const response = await safeFetch(new URL(`http://${host}/`), {
      method: 'HEAD',
      timeoutMs: SIDE_TIMEOUT_MS,
      maxBytes: 64 * 1024,
      followRedirects: false,
      headers: { 'User-Agent': USER_AGENT },
    });
    return {
      status: response.status,
      location: response.headers.get('location'),
    };
  } catch {
    // Nothing listening on port 80 is fine: there is no HTTP page to leak.
    return null;
  }
}

export async function runSeoAudit(
  config: CoreConfig,
  urlParam: string | undefined,
  headers: Record<string, string | string[] | undefined> | Headers,
  logger?: Pick<Logger, 'error'>
): Promise<SeoAuditOutcome> {
  if (!urlParam) {
    return { status: 400, error: 'Enter a page address, such as example.com' };
  }
  const url = normalizePageUrl(urlParam);
  if (!url) {
    return {
      status: 400,
      error: 'Enter a public page address, such as example.com/pricing',
    };
  }

  const { ip } = getClientIpFromHeaders(config.ipHeaders, headers);
  if (ip && !checkRateLimit(`seo-audit:${ip}`, WINDOW_MS, MAX_PER_WINDOW)) {
    return {
      status: 429,
      error: 'Too many checks. Please try again in a minute.',
    };
  }

  return auditUrl(url, logger);
}

/**
 * The audit itself, without the per-visitor limit: for callers that apply
 * their own limits and caching (the SEO badge).
 */
export async function auditUrl(
  url: URL,
  logger?: Pick<Logger, 'error'>
): Promise<SeoAuditOutcome> {
  try {
    await assertPublicUrl(url);
  } catch (error) {
    if (error instanceof BlockedUrlError) {
      return {
        status: 400,
        error: 'Enter a public page address, such as example.com',
      };
    }
    return { status: 400, error: 'That domain could not be found.' };
  }

  const started = Date.now();
  let page: Awaited<ReturnType<typeof safeFetch>>;
  try {
    page = await safeFetch(url, {
      timeoutMs: PAGE_TIMEOUT_MS,
      maxBytes: MAX_HTML_BYTES,
      maxRedirects: 10,
      headers: {
        'User-Agent': USER_AGENT,
        Accept: 'text/html,application/xhtml+xml;q=0.9,*/*;q=0.5',
      },
    });
  } catch (error) {
    if (error instanceof BlockedUrlError) {
      return {
        status: 400,
        error: /size/i.test(error.message)
          ? 'The page is larger than 3 MB, so it was not checked.'
          : 'That address points somewhere we cannot check.',
      };
    }
    logger?.error(
      { err: error, url: url.toString() },
      'seo audit: page fetch failed'
    );
    return { status: 400, error: 'The page did not answer within 10 seconds.' };
  }
  const responseMs = Date.now() - started;

  const contentType = page.headers.get('content-type') ?? '';
  if (contentType && !/html|xml/i.test(contentType)) {
    return {
      status: 400,
      error: `That address returns ${contentType.split(';')[0]}, not a web page.`,
    };
  }

  const final = new URL(page.finalUrl);
  const origin = `${final.protocol}//${final.host}`;
  const [robots, llms, httpHome] = await Promise.all([
    fetchText(new URL('/robots.txt', origin), 'text/plain,*/*;q=0.5'),
    fetchText(
      new URL('/llms.txt', origin),
      'text/plain,text/markdown,*/*;q=0.5'
    ),
    plainHttpHome(final.host),
  ]);
  const declared =
    robots && robots.status < 300
      ? parseRobots(robots.text).sitemaps[0]
      : undefined;
  const sitemapUrl =
    absolute(declared, origin) ?? new URL('/sitemap.xml', origin);
  const html = page.body.toString('utf8');
  const [sitemapPages, links] = await Promise.all([
    fetchSitemapPages(sitemapUrl, USER_AGENT),
    checkLinks(collectLinks(html, page.finalUrl), USER_AGENT),
  ]);
  const sitemapFound =
    sitemapPages.length > 0 || (await urlAnswers(sitemapUrl));
  const sitePages = await crawlPages(
    pickPages(sitemapPages, final.hostname, final, MAX_SITE_PAGES),
    USER_AGENT
  );

  const audit = auditPage({
    url: url.toString(),
    finalUrl: page.finalUrl,
    status: page.status,
    headers: page.headers,
    html,
    chain: page.chain,
    responseMs,
    robots,
    llmsStatus: llms ? llms.status : null,
    sitemapFound,
    httpHome,
    sitePages,
    links,
  });
  return {
    status: 200,
    result: { ...audit, checkedAt: new Date().toISOString() },
  };
}

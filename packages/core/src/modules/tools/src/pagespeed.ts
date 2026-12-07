// The real-browser part of the SEO checker. Google's PageSpeed Insights API
// loads the page in Chrome and runs Lighthouse on Google's side, so we get
// rendered-page checks and Core Web Vitals without running a browser.
//
// It stays free by design: the API is free up to 25,000 requests a day; we
// stop at DAILY_CAP, cache each result for a day, and limit each visitor.

import { getPlatformStores } from '@flarepanel/platform';
import { assertPublicUrl, BlockedUrlError } from '@flarepanel/shared/server';
import type { CoreConfig } from '../../../config';
import type { Logger } from '../../../logger';
import { getClientIpFromHeaders } from '../../../shared/get-client-ip';
import { checkRateLimit } from './rate-limit';
import { normalizePageUrl } from './seo-audit';

const API = 'https://www.googleapis.com/pagespeedonline/v5/runPagespeed';
/** Google's free quota is 25,000 a day; we stop well before it. */
export const DAILY_CAP = 5000;
const DAY_MS = 24 * 60 * 60 * 1000;
const TIMEOUT_MS = 60_000;
const WINDOW_MS = 60 * 1000;
const MAX_PER_WINDOW = 6;
const MAX_ISSUES = 20;

type Rating = 'good' | 'needs-improvement' | 'poor';

export interface PageSpeedResult {
  url: string;
  strategy: 'mobile';
  /** 0 to 100, null when Lighthouse could not score the category. */
  scores: {
    performance: number | null;
    accessibility: number | null;
    bestPractices: number | null;
    seo: number | null;
  };
  /** Measured in one Lighthouse run on a throttled phone. */
  lab: {
    lcpMs: number | null;
    cls: number | null;
    tbtMs: number | null;
    fcpMs: number | null;
    speedIndexMs: number | null;
  };
  /** Chrome users over 28 days (CrUX); null for pages without enough traffic. */
  field: {
    lcp: { ms: number; rating: Rating } | null;
    inp: { ms: number; rating: Rating } | null;
    cls: { value: number; rating: Rating } | null;
  } | null;
  /** Failed Lighthouse audits for accessibility, best practices and SEO. */
  issues: {
    category: 'accessibility' | 'best-practices' | 'seo';
    id: string;
    title: string;
  }[];
  /** Biggest performance savings Lighthouse found. */
  opportunities: { id: string; title: string; savingsMs: number }[];
  fetchedAt: string;
  /** True when served from the one-day cache. */
  cached: boolean;
}

export type PageSpeedOutcome =
  | { status: 200; result: PageSpeedResult }
  | { status: 400 | 429 | 500 | 503; error: string };

interface LhAudit {
  score?: number | null;
  scoreDisplayMode?: string;
  title?: string;
  numericValue?: number;
  details?: { overallSavingsMs?: number; type?: string };
}
interface LhCategory {
  score?: number | null;
  auditRefs?: { id: string }[];
}
interface PsiResponse {
  lighthouseResult?: {
    finalUrl?: string;
    categories?: Record<string, LhCategory>;
    audits?: Record<string, LhAudit>;
  };
  loadingExperience?: {
    metrics?: Record<string, { percentile?: number; category?: string }>;
  };
  error?: { message?: string };
}

function rating(category: string | undefined): Rating {
  if (category === 'FAST') {
    return 'good';
  }
  return category === 'SLOW' ? 'poor' : 'needs-improvement';
}

/** The parts of a PageSpeed response the report shows. */
export function summarizePageSpeed(
  url: string,
  data: PsiResponse
): Omit<PageSpeedResult, 'fetchedAt' | 'cached'> {
  const lh = data.lighthouseResult ?? {};
  const cats = lh.categories ?? {};
  const audits = lh.audits ?? {};
  const pct = (c: LhCategory | undefined) =>
    typeof c?.score === 'number' ? Math.round(c.score * 100) : null;
  const num = (id: string) => {
    const v = audits[id]?.numericValue;
    return typeof v === 'number' ? v : null;
  };
  const round = (v: number | null, digits = 0) =>
    v === null ? null : Number(v.toFixed(digits));

  const issues: PageSpeedResult['issues'] = [];
  for (const category of ['accessibility', 'best-practices', 'seo'] as const) {
    for (const ref of cats[category]?.auditRefs ?? []) {
      const audit = audits[ref.id];
      if (
        audit &&
        typeof audit.score === 'number' &&
        audit.score < 1 &&
        (audit.scoreDisplayMode === 'binary' ||
          audit.scoreDisplayMode === 'numeric')
      ) {
        issues.push({ category, id: ref.id, title: audit.title ?? ref.id });
      }
    }
  }

  const opportunities = Object.entries(audits)
    .map(([id, a]) => ({
      id,
      title: a.title ?? id,
      savingsMs: Math.round(a.details?.overallSavingsMs ?? 0),
    }))
    .filter((o) => o.savingsMs >= 150)
    .sort((a, b) => b.savingsMs - a.savingsMs)
    .slice(0, 6);

  const m = data.loadingExperience?.metrics;
  const fieldMetric = (key: string) => {
    const metric = m?.[key];
    return typeof metric?.percentile === 'number' ? metric : null;
  };
  const lcp = fieldMetric('LARGEST_CONTENTFUL_PAINT_MS');
  const inp = fieldMetric('INTERACTION_TO_NEXT_PAINT');
  const cls = fieldMetric('CUMULATIVE_LAYOUT_SHIFT_SCORE');
  const field =
    lcp || inp || cls
      ? {
          lcp: lcp
            ? { ms: lcp.percentile as number, rating: rating(lcp.category) }
            : null,
          inp: inp
            ? { ms: inp.percentile as number, rating: rating(inp.category) }
            : null,
          // CrUX reports CLS multiplied by 100.
          cls: cls
            ? {
                value: (cls.percentile as number) / 100,
                rating: rating(cls.category),
              }
            : null,
        }
      : null;

  return {
    url,
    strategy: 'mobile',
    scores: {
      performance: pct(cats.performance),
      accessibility: pct(cats.accessibility),
      bestPractices: pct(cats['best-practices']),
      seo: pct(cats.seo),
    },
    lab: {
      lcpMs: round(num('largest-contentful-paint')),
      cls: round(num('cumulative-layout-shift'), 3),
      tbtMs: round(num('total-blocking-time')),
      fcpMs: round(num('first-contentful-paint')),
      speedIndexMs: round(num('speed-index')),
    },
    field,
    issues: issues.slice(0, MAX_ISSUES),
    opportunities,
  };
}

async function sha(text: string): Promise<string> {
  const digest = await crypto.subtle.digest(
    'SHA-256',
    new TextEncoder().encode(text)
  );
  return [...new Uint8Array(digest)]
    .slice(0, 16)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export async function runPageSpeed(
  config: CoreConfig,
  urlParam: string | undefined,
  headers: Record<string, string | string[] | undefined> | Headers,
  logger?: Pick<Logger, 'error' | 'warn'>
): Promise<PageSpeedOutcome> {
  const key = process.env.PAGESPEED_API_KEY;
  if (!key) {
    return {
      status: 503,
      error: 'The browser test is not set up on this server.',
    };
  }
  const url = urlParam ? normalizePageUrl(urlParam) : null;
  if (!url) {
    return {
      status: 400,
      error: 'Enter a public page address, such as example.com',
    };
  }

  const { ip } = getClientIpFromHeaders(config.ipHeaders, headers);
  if (ip && !checkRateLimit(`pagespeed:${ip}`, WINDOW_MS, MAX_PER_WINDOW)) {
    return {
      status: 429,
      error: 'Too many checks. Please try again in a minute.',
    };
  }
  try {
    await assertPublicUrl(url);
  } catch (error) {
    return {
      status: 400,
      error:
        error instanceof BlockedUrlError
          ? 'Enter a public page address, such as example.com'
          : 'That domain could not be found.',
    };
  }

  const store = getPlatformStores().coordination;
  const cacheKey = `tools:pagespeed:v1:${await sha(url.toString())}`;
  const cached = await store.get(cacheKey).catch(() => null);
  if (cached) {
    try {
      return {
        status: 200,
        result: {
          ...(JSON.parse(cached) as Omit<PageSpeedResult, 'url'>),
          url: url.toString(),
          cached: true,
        },
      };
    } catch {
      // fall through and fetch again
    }
  }

  // The day's budget, counted across every isolate.
  const used = await store.increment('tools:pagespeed:day', DAY_MS);
  if (used.count > DAILY_CAP) {
    logger?.warn({ used: used.count }, 'pagespeed: daily cap reached');
    return {
      status: 503,
      error:
        'The browser test has reached its daily limit. The other checks still work; try this part again tomorrow.',
    };
  }

  const query = new URLSearchParams({
    url: url.toString(),
    strategy: 'mobile',
    key,
  });
  for (const category of [
    'PERFORMANCE',
    'ACCESSIBILITY',
    'BEST_PRACTICES',
    'SEO',
  ]) {
    query.append('category', category);
  }
  let data: PsiResponse;
  try {
    const response = await fetch(`${API}?${query}`, {
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    data = (await response.json()) as PsiResponse;
    if (!(response.ok && data.lighthouseResult)) {
      const message = data.error?.message ?? `HTTP ${response.status}`;
      logger?.warn(
        { status: response.status, message },
        'pagespeed: no result'
      );
      return {
        status: 400,
        error: /quota|rate/i.test(message)
          ? 'The browser test is busy. Try this part again in a few minutes.'
          : 'Lighthouse could not load this page. It may block automated browsers or take too long to load.',
      };
    }
  } catch (error) {
    logger?.error(
      { err: error, url: url.toString() },
      'pagespeed: request failed'
    );
    return {
      status: 400,
      error: 'The browser test took longer than 60 seconds. Try again later.',
    };
  }

  const result: PageSpeedResult = {
    ...summarizePageSpeed(url.toString(), data),
    fetchedAt: new Date().toISOString(),
    cached: false,
  };
  // Cached under a hash of the address, without the address itself.
  const { url: _address, ...cacheable } = result;
  await store
    .set(cacheKey, JSON.stringify(cacheable), DAY_MS)
    .catch(() => undefined);
  return { status: 200, result };
}

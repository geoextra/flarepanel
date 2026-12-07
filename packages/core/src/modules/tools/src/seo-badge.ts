// The SEO score badge: an SVG with a page's SEO checker score, for READMEs
// and footers. Scores are cached for a day per address and fresh checks are
// capped per day, so a badge on a busy page costs one check a day.

import { getPlatformStores } from '@flarepanel/platform';
import type { Logger } from '../../../logger';
import { auditUrl, normalizePageUrl } from './seo-audit';

/** Fresh checks a day across all badges; cached scores are not counted. */
export const BADGE_DAILY_CAP = 1000;
const DAY_MS = 24 * 60 * 60 * 1000;
const RETRY_MS = 60 * 60 * 1000;

export interface BadgeOutcome {
  svg: string;
  /** Seconds browsers and image proxies may keep it. */
  maxAge: number;
}

function escapeXml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/** Rough text width in Verdana 11px, the usual badge font. */
function textWidth(text: string): number {
  let width = 0;
  for (const ch of text) {
    width += /[ilj.,:;|!'1]/.test(ch) ? 3.5 : /[mwMW@]/.test(ch) ? 10 : 7;
  }
  return Math.ceil(width);
}

export function badgeColor(score: number | null): string {
  if (score === null) {
    return '#71717a';
  }
  if (score >= 90) {
    return '#16a34a';
  }
  return score >= 50 ? '#d97706' : '#dc2626';
}

/** A flat two-part badge: "SEO score | 96/100". */
export function renderBadge(score: number | null, note?: string): string {
  const label = 'SEO score';
  const value = score === null ? (note ?? 'unavailable') : `${score}/100`;
  const lw = textWidth(label) + 12;
  const vw = textWidth(value) + 12;
  const w = lw + vw;
  const title = escapeXml(`${label}: ${value} (FlarePanel SEO checker)`);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="20" role="img" aria-label="${title}"><title>${title}</title><linearGradient id="s" x2="0" y2="100%"><stop offset="0" stop-color="#fff" stop-opacity=".1"/><stop offset="1" stop-opacity=".1"/></linearGradient><clipPath id="r"><rect width="${w}" height="20" rx="3" fill="#fff"/></clipPath><g clip-path="url(#r)"><rect width="${lw}" height="20" fill="#27272a"/><rect x="${lw}" width="${vw}" height="20" fill="${badgeColor(score)}"/><rect width="${w}" height="20" fill="url(#s)"/></g><g fill="#fff" text-anchor="middle" font-family="Verdana,Geneva,DejaVu Sans,sans-serif" font-size="11"><text x="${lw / 2}" y="15" fill="#010101" fill-opacity=".3">${label}</text><text x="${lw / 2}" y="14">${label}</text><text x="${lw + vw / 2}" y="15" fill="#010101" fill-opacity=".3">${escapeXml(value)}</text><text x="${lw + vw / 2}" y="14">${escapeXml(value)}</text></g></svg>`;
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

export async function runSeoBadge(
  urlParam: string | undefined,
  logger?: Pick<Logger, 'error' | 'warn'>
): Promise<BadgeOutcome> {
  const url = urlParam ? normalizePageUrl(urlParam) : null;
  if (!url) {
    return { svg: renderBadge(null, 'no address'), maxAge: DAY_MS / 1000 };
  }
  const store = getPlatformStores().coordination;
  // Keyed by a hash of the address; the address itself is not stored.
  const key = `tools:seo-badge:v1:${await sha(url.toString())}`;
  const cached = await store.get(key).catch(() => null);
  if (cached !== null && cached !== undefined) {
    const score = cached === 'x' ? null : Number(cached);
    return {
      svg: renderBadge(Number.isFinite(score) ? score : null),
      maxAge: 6 * 60 * 60,
    };
  }

  const used = await store.increment('tools:seo-badge:day', DAY_MS);
  if (used.count > BADGE_DAILY_CAP) {
    logger?.warn({ used: used.count }, 'seo badge: daily cap reached');
    return { svg: renderBadge(null, 'try later'), maxAge: 60 * 60 };
  }

  const outcome = await auditUrl(url, logger);
  if (outcome.status !== 200) {
    await store.set(key, 'x', RETRY_MS).catch(() => undefined);
    return { svg: renderBadge(null), maxAge: 60 * 60 };
  }
  const score = outcome.result.score;
  await store.set(key, String(score), DAY_MS).catch(() => undefined);
  return { svg: renderBadge(score), maxAge: 6 * 60 * 60 };
}

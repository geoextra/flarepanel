// Blog posts live in src/content/blog/<slug>.tsx: a `meta` export and a
// default component with the body. The list below is the only registry, so
// a post is published by adding it here.

import type { ComponentType } from 'react';
import * as ownKey from '@/content/blog/ai-analytics-own-key';
import * as aiAnswers from '@/content/blog/ai-answer-visibility';
import * as crawlerAgents from '@/content/blog/ai-crawler-user-agents';
import * as mcp from '@/content/blog/analytics-mcp-server';
import * as noClickhouse from '@/content/blog/analytics-without-clickhouse';
import * as builders from '@/content/blog/analytics-wordpress-framer-webflow';
import * as robots from '@/content/blog/block-or-allow-ai-crawlers';
import * as startupCredits from '@/content/blog/cloudflare-startup-credits-analytics';
import * as cfWebAnalytics from '@/content/blog/cloudflare-web-analytics-alternative';
import * as cfAlternatives from '@/content/blog/cloudflare-web-analytics-alternatives';
import * as cookieless from '@/content/blog/cookieless-visitor-counting';
import * as architecture from '@/content/blog/how-flarepanel-runs-on-cloudflare';
import * as introducing from '@/content/blog/introducing-flarepanel';
import * as openpanel from '@/content/blog/moving-from-openpanel';
import * as replay from '@/content/blog/open-source-session-replay';
import * as openpanelCloudflare from '@/content/blog/openpanel-alternative-cloudflare';
import * as docker from '@/content/blog/self-host-analytics-docker';
import * as workersSelfHost from '@/content/blog/self-hosted-analytics-cloudflare-workers';
import * as seoChecklist from '@/content/blog/seo-ai-readiness-checklist';
import * as crawlers from '@/content/blog/track-ai-crawlers';
import * as aiReferrals from '@/content/blog/track-ai-referral-traffic';

export type PostTag = 'Announcement' | 'Engineering' | 'Privacy' | 'Guides';

export interface PostMeta {
  slug: string;
  title: string;
  /** A short title for the cover image, readable at thumbnail size. */
  coverTitle?: string;
  description: string;
  /** ISO date, YYYY-MM-DD. */
  date: string;
  /** ISO date of the last real content change, if after `date`. */
  updated?: string;
  author: string;
  tags: PostTag[];
  /** Short questions and answers, shown under the post and as FAQ structured data. */
  faq?: { q: string; a: string }[];
}

export interface Post {
  meta: PostMeta;
  Body: ComponentType;
}

const MODULES: { meta: PostMeta; default: ComponentType }[] = [
  introducing,
  architecture,
  cookieless,
  openpanel,
  ownKey,
  crawlers,
  aiAnswers,
  docker,
  openpanelCloudflare,
  mcp,
  builders,
  aiReferrals,
  cfWebAnalytics,
  replay,
  robots,
  noClickhouse,
  crawlerAgents,
  workersSelfHost,
  cfAlternatives,
  startupCredits,
  seoChecklist,
];

/** Newest first. */
export const POSTS: Post[] = MODULES.map((m) => ({
  meta: m.meta,
  Body: m.default,
})).sort((a, b) => b.meta.date.localeCompare(a.meta.date));

/** The post's cover, rendered by scripts/build-covers.ts. */
export const COVER_SIZE = { width: 1200, height: 630 } as const;
export function postCover(slug: string) {
  return {
    jpg: `/blog/covers/${slug}.jpg`,
    webp: `/blog/covers/${slug}.webp`,
    ...COVER_SIZE,
  };
}

export function getPost(slug: string): Post | undefined {
  return POSTS.find((post) => post.meta.slug === slug);
}

export function formatPostDate(date: string): string {
  return new Date(`${date}T12:00:00Z`).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

// Every FlarePanel feature, in one list: the /features page, features.md,
// product.json and llms-full.txt all read it. Each line must describe what
// ships today; link the docs page that shows it.

import { site } from './site';

export interface Feature {
  name: string;
  body: string;
  docs?: string;
}

export interface FeatureGroup {
  id: string;
  title: string;
  intro: string;
  features: Feature[];
}

const docs = (path: string) => `${site.docs}${path}`;

export const FEATURE_GROUPS: FeatureGroup[] = [
  {
    id: 'ai-visibility',
    title: 'AI visibility',
    intro:
      'What AI reads on your site, what it says about you, and who it sends. Script-based analytics sees none of the first two.',
    features: [
      {
        name: 'AI crawlers and bots',
        body: 'GPTBot, ClaudeBot, PerplexityBot, OAI-SearchBot, ChatGPT-User, Googlebot, Bingbot and hundreds more, read at the edge and grouped by why they came: training, search or a live user request. With the pages they read and the errors they hit.',
        docs: docs('/tracking/ai-crawlers'),
      },
      {
        name: 'No-code Cloudflare import',
        body: 'Connect a Cloudflare zone with a read-only token and crawler hits come in without code changes.',
        docs: docs('/tracking/ai-crawlers'),
      },
      {
        name: 'AI answers (beta)',
        body: 'Once a day, FlarePanel asks ChatGPT and Claude the questions your customers would ask, and records whether the answer names you, your rank among competitors, and whether it cites your site.',
        docs: docs('/tracking/ai-answers'),
      },
      {
        name: 'AI referrals',
        body: 'Visits from ChatGPT, Perplexity, Claude, Gemini and Copilot answers as their own channel, next to search and social.',
        docs: docs('/tracking/ai-crawlers'),
      },
    ],
  },
  {
    id: 'web-analytics',
    title: 'Web analytics',
    intro:
      'The traffic report most sites need, cookieless, on one page and in real time.',
    features: [
      {
        name: 'Overview',
        body: 'Visitors, sessions, page views, bounce rate, session length and revenue, by page, referrer, UTM campaign, country, device and browser.',
      },
      {
        name: 'Realtime',
        body: 'Who is on the site now, on a live map with a feed of what they do.',
      },
      {
        name: 'Web Vitals',
        body: 'LCP, INP and CLS from real visitors, at the 75th percentile Google ranks on, per page and over time. Plus FCP and TTFB.',
        docs: docs('/tracking/web-vitals'),
      },
      {
        name: 'Search Console',
        body: 'Clicks, impressions, position and queries per page, next to the traffic they bring. Self-hosted today; Cloud coming.',
      },
      {
        name: 'Public dashboards and widgets',
        body: 'Share a read-only overview, or embed a live visitor counter or traffic chart on any site.',
        docs: docs('/features/widgets'),
      },
    ],
  },
  {
    id: 'product-analytics',
    title: 'Product analytics',
    intro:
      'Events and people, for the questions a pageview counter cannot answer.',
    features: [
      {
        name: 'Custom events and properties',
        body: 'Track sign-ups, clicks and anything else from the browser, your server or a mobile app, or with a data-track attribute and no code.',
        docs: docs('/tracking/events'),
      },
      {
        name: 'Funnels',
        body: 'Conversion between steps, with breakdowns and time to convert.',
      },
      {
        name: 'Retention and cohorts',
        body: 'Who comes back, by week or month, and saved cohorts to filter any report by.',
      },
      {
        name: 'User flows',
        body: 'The paths people take before and after an event.',
      },
      {
        name: 'Profiles and groups',
        body: 'Identify signed-in users and see each person’s or company’s full history.',
        docs: docs('/tracking/identify'),
      },
      {
        name: 'Revenue',
        body: 'Purchases and subscriptions as revenue, attributed to the pages, sources and campaigns that brought them.',
        docs: docs('/tracking/revenue'),
      },
      {
        name: 'Session replay',
        body: 'Watch real sessions with text and inputs masked by default. On every plan, with a monthly cap.',
      },
      {
        name: 'Reports and dashboards',
        body: 'Line, bar, area, pie, map, metric, funnel, retention, conversion, user-flow and distribution charts, with formulas, saved to dashboards.',
      },
      {
        name: 'Insights and notifications',
        body: 'Automatic spikes and drops, and alerts to email, Slack, Discord or a webhook.',
      },
    ],
  },
  {
    id: 'ai',
    title: 'AI and agents',
    intro:
      'Ask your analytics in plain words, from the dashboard or your own AI tools.',
    features: [
      {
        name: 'MCP server',
        body: 'Connect Claude, Cursor or any MCP client to query your own data: traffic, events, funnels, profiles and reports.',
        docs: docs('/features/mcp'),
      },
      {
        name: 'AI chat',
        body: 'The dashboard’s analyst answers questions and draws charts, on your own OpenAI or Anthropic key, billed by your provider.',
        docs: docs('/features/ai-keys'),
      },
      {
        name: 'AI observability',
        body: 'Log LLM calls, tokens, latency and cost as events with the @flarepanel/ai package.',
      },
    ],
  },
  {
    id: 'platform',
    title: 'Platform and privacy',
    intro: 'Open source, on Cloudflare, with no servers to run.',
    features: [
      {
        name: 'No tracking cookies',
        body: 'Visitor ids are a daily-rotating hash; IP addresses are not stored.',
        docs: docs('/security'),
      },
      {
        name: 'Native to Cloudflare',
        body: 'Workers for ingest and the API, Durable Objects for events and realtime, D1 for accounts, R2 for the raw archive and replays.',
        docs: docs('/self-hosting/architecture'),
      },
      {
        name: 'Self-host with every feature',
        body: 'Deploy to your own Cloudflare account with a Deploy button, or run it with Docker on your own server. No feature is held back.',
        docs: docs('/self-hosting'),
      },
      {
        name: 'OpenPanel compatible',
        body: 'An AGPL-3.0 fork of OpenPanel that accepts the same SDK calls, so moving is a change of client ID and API address.',
        docs: docs('/getting-started/openpanel'),
      },
      {
        name: 'SDKs',
        body: 'Script tag, JavaScript, React, Next.js, Astro, Nuxt, SvelteKit, React Router, React Native, Node.js, Express, Cloudflare Workers and a plain HTTP API.',
        docs: docs('/sdks/web'),
      },
      {
        name: 'Imports and exports',
        body: 'Bring history from Umami, Plausible or Mixpanel; export everything through the API.',
      },
      {
        name: 'Teams and security',
        body: 'Unlimited members on every plan, roles, and two-factor sign-in.',
        docs: docs('/security'),
      },
    ],
  },
];

/** What FlarePanel does not do yet, so answers about it stay accurate. */
export const NOT_YET = [
  'Feature flags and A/B experiments',
  'Error tracking',
  'Click heatmaps',
  'Surveys',
  'SQL access to raw events in the hosted dashboard',
  'An EU-only hosting region for FlarePanel Cloud',
];

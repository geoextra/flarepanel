// Comparison facts. Competitor facts come from each company's own pages,
// checked on the date in `checked`, with the page in `source`. A fact we could
// not confirm on an official page is left out (shown as "Not confirmed").
// Re-check before relying on prices: they change.

import { site } from './site';

export interface Fact {
  value: string | boolean;
  note?: string;
  source?: string;
}

export const COMPARE_ROWS = [
  { key: 'price', label: 'Cheapest paid plan' },
  { key: 'free', label: 'Free plan' },
  { key: 'cookies', label: 'Cookies' },
  { key: 'license', label: 'Open source' },
  { key: 'selfHost', label: 'Self-hosting' },
  { key: 'hosting', label: 'Where cloud data lives' },
  { key: 'funnels', label: 'Funnels' },
  { key: 'retention', label: 'Retention and cohorts' },
  { key: 'replay', label: 'Session replay' },
  { key: 'revenue', label: 'Revenue tracking' },
  { key: 'ai', label: 'AI assistant' },
  { key: 'mcp', label: 'MCP server' },
  { key: 'gsc', label: 'Google Search Console' },
] as const;

export type RowKey = (typeof COMPARE_ROWS)[number]['key'];

export interface Glance {
  free: string;
  paid: string;
  openSource: string;
  selfHost: string;
}

export const GLANCE_COLUMNS: { key: keyof Glance; label: string }[] = [
  { key: 'free', label: 'Free plan' },
  { key: 'paid', label: 'Paid from' },
  { key: 'openSource', label: 'Open source' },
  { key: 'selfHost', label: 'Self-host' },
];

/** FlarePanel's row on the index, from the same pricing and licence facts. */
export const FLAREPANEL_GLANCE: Glance = {
  free: '3K events',
  paid: '$1 / month',
  openSource: 'AGPL-3.0',
  selfHost: 'Every feature',
};

export type CompareGroup = 'cloudflare' | 'product' | 'web';

export const COMPARE_GROUPS: {
  id: CompareGroup;
  title: string;
  intro: string;
}[] = [
  {
    id: 'cloudflare',
    title: 'Also on Cloudflare',
    intro: 'Tools that, like FlarePanel, run on Cloudflare’s own services.',
  },
  {
    id: 'product',
    title: 'Product analytics platforms',
    intro: 'Events, funnels, retention and replay for apps and SaaS.',
  },
  {
    id: 'web',
    title: 'Website analytics',
    intro: 'Traffic, sources and pages for sites and blogs.',
  },
];

export interface Comparison {
  slug: string;
  name: string;
  group: CompareGroup;
  /** The difference in one line, for the index: under 60 characters. */
  tagline: string;
  /** Short values for the index columns; the facts below are the source. */
  glance: Glance;
  summary: string;
  /** For search results: 110 to 155 characters. */
  description: string;
  checked: string;
  facts: Partial<Record<RowKey, Fact>>;
  chooseUs: string[];
  chooseThem: string[];
  /** Short questions and answers, shown on the page and as FAQ structured data. */
  faq?: { q: string; a: string }[];
}

/** FlarePanel's own facts, from our pricing page and docs. */
export const FLAREPANEL: Record<RowKey, Fact> = {
  price: {
    value: '$1 a month',
    note: '5,000 events; every feature on every plan',
  },
  free: {
    value: true,
    note: '3,000 events a month, every feature',
  },
  cookies: { value: 'None', note: 'No cookies or persistent visitor ids' },
  license: { value: 'AGPL-3.0', note: 'SDKs MIT' },
  selfHost: {
    value: 'Yes, every feature',
    note: 'On your own Cloudflare account, or with Docker on your own server',
  },
  hosting: {
    value: "Cloudflare's global network",
    note: 'No EU-only option yet',
  },
  funnels: { value: true },
  retention: { value: true },
  replay: { value: true, note: 'On every plan, with a monthly cap' },
  revenue: { value: true },
  ai: { value: true, note: 'Runs on your own OpenAI or Anthropic key' },
  mcp: { value: true },
  gsc: { value: 'Yes', note: 'Self-hosted today; Cloud coming soon' },
};

const CHECKED = '26 November 2026';

export const COMPARISONS: Comparison[] = [
  {
    slug: 'posthog',
    name: 'PostHog',
    group: 'product',
    tagline: 'Broad platform with a big free tier; cookies by default.',
    glance: {
      free: '1M events',
      paid: 'Usage-based',
      openSource: 'MIT core',
      selfHost: 'Limited',
    },
    summary:
      'PostHog is a broad product platform with a large free tier and US or EU hosting. FlarePanel is focused analytics that sets no cookies, costs from $1 a month, and self-hosts with every feature on Cloudflare.',
    description:
      'FlarePanel vs PostHog: a broad product platform with a big free tier, or focused cookieless analytics from $1 a month that self-hosts on Cloudflare.',
    checked: CHECKED,
    facts: {
      price: {
        value: '$0 base, pay per event',
        note: 'From $0.00005 per event after the first 1M',
        source: 'https://posthog.com/pricing.md',
      },
      free: {
        value: true,
        note: '1M events and 5K recordings a month, 1 project, 1 year retention',
        source: 'https://posthog.com/pricing',
      },
      cookies: {
        value: 'Yes, by default',
        note: 'A 365-day cookie; cookieless mode is opt-in',
        source: 'https://posthog.com/docs/libraries/js/persistence',
      },
      license: {
        value: 'MIT',
        note: 'Except the ee/ directory',
        source:
          'https://raw.githubusercontent.com/PostHog/posthog/master/LICENSE',
      },
      selfHost: {
        value: 'Yes, limited',
        note: 'Paid-plan features are Cloud-only; self-hosting is unsupported',
        source: 'https://posthog.com/docs/self-host',
      },
      hosting: {
        value: 'US (Virginia) or EU (Frankfurt)',
        source: 'https://posthog.com/pricing',
      },
      funnels: { value: true, source: 'https://posthog.com/pricing.md' },
      retention: {
        value: true,
        source: 'https://posthog.com/docs/data/cohorts',
      },
      replay: {
        value: true,
        source: 'https://posthog.com/docs/session-replay',
      },
      revenue: {
        value: true,
        source: 'https://posthog.com/docs/revenue-analytics/start-here',
      },
      ai: {
        value: true,
        note: 'PostHog AI, with free credits',
        source: 'https://posthog.com/docs/posthog-ai',
      },
      mcp: {
        value: true,
        source: 'https://posthog.com/docs/model-context-protocol',
      },
      gsc: {
        value: true,
        note: 'As a data warehouse source',
        source:
          'https://posthog.com/docs/data-pipelines/sources/google-search-console',
      },
    },
    chooseUs: [
      'You want analytics without cookies, without configuring a special mode.',
      'You want to self-host with every feature, on Cloudflare instead of a Docker server you maintain.',
      'You prefer a fixed monthly price for an event volume over per-event billing.',
    ],
    chooseThem: [
      'You need an EU (Frankfurt) data region today.',
      'You want a large free tier: 1M events a month.',
      'You want a built-in AI analyst without bringing your own AI key.',
    ],
    faq: [
      {
        q: 'Is FlarePanel a PostHog alternative?',
        a: 'Yes, for web and product analytics: funnels, retention, profiles, session replay, revenue, an AI assistant and an MCP server. FlarePanel sets no cookies, while PostHog sets a 365-day cookie unless you turn on its cookieless mode. PostHog is the broader platform, with a 1M-event free tier and US or EU hosting.',
      },
      {
        q: 'Can I self-host PostHog or FlarePanel with every feature?',
        a: "FlarePanel self-hosts with every feature, on your own Cloudflare account or with Docker. PostHog's paid-plan features are Cloud-only, and its docs call self-hosting unsupported.",
      },
      {
        q: 'How is pricing different?',
        a: 'PostHog has a $0 base and bills per event after the first 1M. FlarePanel has fixed monthly plans by event volume, from $1 a month for 5,000 events, with every feature on every plan.',
      },
    ],
  },
  {
    slug: 'plausible',
    name: 'Plausible',
    group: 'web',
    tagline: 'Simple and cookieless, hosted only in the EU.',
    glance: {
      free: 'Trial only',
      paid: '$9 / month',
      openSource: 'AGPL-3.0',
      selfHost: 'Limited',
    },
    summary:
      'Plausible is simple, cookieless website analytics hosted only in the EU. FlarePanel is also cookieless, adds product analytics on every plan, and starts at $1 a month.',
    description:
      'Plausible is simple, cookieless analytics hosted in the EU. FlarePanel is also cookieless, adds product analytics on every plan, and starts at $1 a month.',
    checked: CHECKED,
    facts: {
      price: {
        value: '$9 a month',
        note: 'Starter, 10k pageviews; shown in € in some regions',
        source: 'https://plausible.io/#pricing',
      },
      free: {
        value: false,
        note: '30-day trial, no card',
        source: 'https://plausible.io/#pricing',
      },
      cookies: {
        value: 'None',
        note: 'No cookies or persistent identifiers',
        source: 'https://plausible.io/data-policy',
      },
      license: {
        value: 'AGPL-3.0',
        note: 'Community Edition',
        source:
          'https://raw.githubusercontent.com/plausible/analytics/master/LICENSE.md',
      },
      selfHost: {
        value: 'Yes, limited',
        note: 'Community Edition has no funnels, revenue goals or SSO',
        source: 'https://plausible.io/self-hosted-web-analytics',
      },
      hosting: {
        value: 'EU only',
        note: 'On European-owned infrastructure',
        source: 'https://plausible.io/data-policy',
      },
      funnels: {
        value: true,
        note: 'Business plan',
        source: 'https://plausible.io/#pricing',
      },
      revenue: {
        value: true,
        note: 'Business plan',
        source: 'https://plausible.io/docs/ecommerce-revenue-tracking',
      },
      mcp: {
        value: true,
        note: 'All plans',
        source: 'https://plausible.io/docs/mcp',
      },
      gsc: {
        value: true,
        source: 'https://plausible.io/docs/google-search-console-integration',
      },
    },
    chooseUs: [
      'You want funnels, revenue and session replay on every plan, not only the top one.',
      'You want product analytics too: profiles, retention and cohorts.',
      'You self-host and need funnels and revenue (the Community Edition leaves them out).',
    ],
    chooseThem: [
      'Your data must be stored only in the EU, on European-owned infrastructure.',
      'You want a provider incorporated in the EU.',
    ],
    faq: [
      {
        q: 'Is FlarePanel a Plausible alternative?',
        a: 'Yes. Both are cookieless, open source (AGPL-3.0) and simple to add with one script. FlarePanel adds product analytics (profiles, retention, cohorts), session replay and an AI assistant on every plan, and starts at $1 a month. Plausible starts at $9 a month and stores data only in the EU.',
      },
      {
        q: 'Which one should I self-host?',
        a: "Plausible's Community Edition leaves out funnels, revenue goals and SSO. FlarePanel self-hosts with every feature, on your own Cloudflare account with no server to run, or with Docker.",
      },
      {
        q: 'Does FlarePanel have an MCP server like Plausible?',
        a: "Yes. Both have one, so AI tools such as Claude or Cursor can query your analytics. FlarePanel's is read-only per project and included on every plan.",
      },
    ],
  },
  {
    slug: 'google-analytics',
    name: 'Google Analytics',
    group: 'web',
    tagline: 'Free, but sets cookies and keeps 14 months.',
    glance: {
      free: 'Yes',
      paid: '360 contract',
      openSource: 'No',
      selfHost: 'No',
    },
    summary:
      'Google Analytics 4 is free and deeply tied to Google’s ecosystem, but it sets cookies and keeps detailed data for up to 14 months on the free version. FlarePanel sets no cookies and keeps your raw data as long as your project exists.',
    description:
      'GA4 is free but sets cookies and keeps detailed data for up to 14 months. FlarePanel sets no cookies and keeps your raw data as long as your project exists.',
    checked: CHECKED,
    facts: {
      price: {
        value: 'Free',
        note: 'Analytics 360 is a separate contract',
        source: 'https://marketingplatform.google.com/about/analytics/',
      },
      free: {
        value: true,
        note: 'Data retention up to 14 months',
        source: 'https://support.google.com/analytics/answer/11202874?hl=en',
      },
      cookies: {
        value: 'Yes',
        note: '_ga cookies, 2 years; Google requires consent where the law does',
        source: 'https://support.google.com/analytics/answer/11397207?hl=en',
      },
      license: {
        value: 'No public source code found',
      },
      selfHost: {
        value: 'No self-hosted edition found',
      },
      funnels: {
        value: true,
        source: 'https://support.google.com/analytics/answer/9327974?hl=en',
      },
      retention: {
        value: true,
        source: 'https://support.google.com/analytics/answer/9670133?hl=en',
      },
      revenue: {
        value: true,
        note: 'Ecommerce events',
        source:
          'https://developers.google.com/analytics/devguides/collection/ga4/ecommerce',
      },
      ai: {
        value: true,
        note: 'Ask Advisor (beta, English only)',
        source: 'https://support.google.com/analytics/answer/16675569?hl=en',
      },
      mcp: {
        value: true,
        note: 'Official server you run yourself',
        source: 'https://developers.google.com/analytics/devguides/MCP',
      },
      gsc: {
        value: true,
        source: 'https://support.google.com/analytics/answer/10737381?hl=en',
      },
    },
    chooseUs: [
      'You want analytics without cookies.',
      'You want the code open and the option to run it in your own Cloudflare account.',
      'You want reports further back than the 14 months the free version keeps.',
    ],
    chooseThem: [
      'You need it free at any volume.',
      'You already work in Google’s tools, such as Search Console and BigQuery export.',
    ],
    faq: [
      {
        q: 'What is a good open-source alternative to Google Analytics?',
        a: 'FlarePanel is an open-source (AGPL-3.0) Google Analytics alternative that sets no cookies, runs on Cloudflare, and can be self-hosted with every feature. It covers pageviews, sources, funnels, retention, revenue and session replay, and also shows AI crawlers such as GPTBot and ClaudeBot.',
      },
      {
        q: 'Does FlarePanel need a cookie banner like Google Analytics?',
        a: "FlarePanel sets no cookies and stores no IP addresses; visitor ids are hashed and change every day. Google Analytics sets _ga cookies for 2 years, and Google requires consent where the law does. Whether you need a banner depends on your own setup and your lawyer's view.",
      },
      {
        q: 'How long is data kept?',
        a: 'The free Google Analytics keeps detailed data for up to 14 months. FlarePanel keeps your raw events as long as your project exists.',
      },
    ],
  },
  {
    slug: 'umami',
    name: 'Umami',
    group: 'web',
    tagline: 'Open source and cookieless; replay on Business only.',
    glance: {
      free: '100K events',
      paid: '$20 / month',
      openSource: 'MIT',
      selfHost: 'Yes',
    },
    summary:
      'Umami is open-source, cookieless analytics with a free hobby plan and US or EU hosting. FlarePanel adds session replay and an AI assistant on every plan and self-hosts on Cloudflare with no servers to run.',
    description:
      'Umami is open-source, cookieless analytics with a free hobby plan. FlarePanel adds session replay and an AI assistant to every plan and runs on Cloudflare.',
    checked: CHECKED,
    facts: {
      price: {
        value: '$20 a month',
        note: 'Pro: 1M events, then $0.00003 per event',
        source: 'https://umami.is/pricing',
      },
      free: {
        value: true,
        note: '100K events a month, 1 website, 6 months retention',
        source: 'https://umami.is/pricing',
      },
      cookies: {
        value: 'None',
        source: 'https://umami.is/pricing',
      },
      license: {
        value: 'MIT',
        source:
          'https://raw.githubusercontent.com/umami-software/umami/master/LICENSE',
      },
      selfHost: {
        value: 'Yes',
        note: 'Search Console and email reports are Cloud-only',
        source: 'https://umami.is/integrations',
      },
      hosting: {
        value: 'US or EU, you choose',
        source: 'https://umami.is/docs/cloud/sign-up',
      },
      funnels: { value: true, source: 'https://umami.is/pricing' },
      retention: { value: true, source: 'https://umami.is/docs/cloud' },
      replay: {
        value: true,
        note: 'Business plan and up',
        source: 'https://umami.is/pricing',
      },
      revenue: { value: true, source: 'https://umami.is/pricing' },
      mcp: {
        value: true,
        note: 'Pro and up',
        source: 'https://umami.is/mcp',
      },
      gsc: {
        value: true,
        note: 'Pro or Business',
        source: 'https://umami.is/docs/cloud/google-search-console',
      },
    },
    chooseUs: [
      'You want session replay on every plan, not only Business.',
      'You want an AI assistant that answers questions about your data, on your own key.',
      'You self-host and would rather not run a server and database: FlarePanel runs on Cloudflare Workers.',
    ],
    chooseThem: [
      'You want a free plan for a small site (100K events a month).',
      'You need to choose a US or EU data region.',
    ],
    faq: [
      {
        q: 'Is FlarePanel an Umami alternative?',
        a: 'Yes. Both are open source and cookieless. FlarePanel includes session replay and an AI assistant on every plan (Umami has replay on Business and up), and self-hosts on Cloudflare Workers with no server or database to run.',
      },
      {
        q: 'Which is cheaper?',
        a: "Umami has a free hobby plan of 100K events a month and Pro from $20 a month. FlarePanel's paid plans start at $1 a month for 5,000 events, with every feature.",
      },
    ],
  },
  {
    slug: 'mixpanel',
    name: 'Mixpanel',
    group: 'product',
    tagline: 'Mature and generous, cookies on by default.',
    glance: {
      free: '1M events',
      paid: 'Usage-based',
      openSource: 'SDK only',
      selfHost: '—',
    },
    summary:
      'Mixpanel is a mature product analytics platform with a big free plan and US, EU or India data residency. FlarePanel is open source, sets no cookies by default, and tracks revenue without a data warehouse.',
    description:
      'Mixpanel is mature product analytics with a big free plan. FlarePanel is open source, sets no cookies and tracks revenue without a data warehouse.',
    checked: CHECKED,
    facts: {
      price: {
        value: '$0 base, pay per event',
        note: 'e.g. $140 a month at 1.5M events ($100 billed yearly)',
        source: 'https://mixpanel.com/pricing/',
      },
      free: {
        value: true,
        note: '1M events and 10K replays a month',
        source: 'https://mixpanel.com/pricing/',
      },
      cookies: {
        value: 'Yes, by default',
        note: 'A 365-day cookie; can be turned off',
        source:
          'https://raw.githubusercontent.com/mixpanel/mixpanel-js/master/src/mixpanel-core.js',
      },
      license: {
        value: 'SDK only (Apache 2.0)',
        note: 'No public platform source found',
        source:
          'https://raw.githubusercontent.com/mixpanel/mixpanel-js/master/LICENSE',
      },
      hosting: {
        value: 'US, EU or India',
        note: 'Chosen when the project is created',
        source: 'https://mixpanel.com/pricing/',
      },
      funnels: { value: true, source: 'https://mixpanel.com/pricing/' },
      retention: {
        value: true,
        note: 'Saved cohorts from the Growth plan',
        source: 'https://mixpanel.com/pricing/',
      },
      replay: { value: true, source: 'https://mixpanel.com/pricing/' },
      revenue: {
        value: true,
        note: 'Needs warehouse connectors, not on Free',
        source: 'https://docs.mixpanel.com/docs/features/revenue-analytics',
      },
      ai: {
        value: true,
        note: 'Mixpanel Agent',
        source: 'https://docs.mixpanel.com/docs/mixpanel-agent',
      },
      mcp: { value: true, source: 'https://docs.mixpanel.com/docs/mcp' },
    },
    chooseUs: [
      'You want the platform open source, with the option to self-host it.',
      'You want analytics without cookies by default.',
      'You want revenue tracking without setting up a data warehouse.',
    ],
    chooseThem: [
      'You want a large free plan: 1M events and 10K replays a month.',
      'You need data residency in the US, EU or India.',
      'You want a built-in AI analyst without bringing your own AI key.',
    ],
    faq: [
      {
        q: 'Is FlarePanel a Mixpanel alternative for a small startup?',
        a: 'Yes. FlarePanel has funnels, retention, cohorts, profiles, session replay and revenue on every plan, from $1 a month, with no cookies by default. Mixpanel has a bigger free plan (1M events) and pay-per-event pricing above it.',
      },
      {
        q: 'Is FlarePanel open source?',
        a: 'Yes. The platform is AGPL-3.0 and the SDKs are MIT, so you can self-host it on your own Cloudflare account or with Docker. Mixpanel publishes its SDKs, but no public platform source was found.',
      },
    ],
  },
  {
    slug: 'openpanel',
    name: 'OpenPanel',
    group: 'product',
    tagline: 'Our upstream: same SDKs, ClickHouse to self-host.',
    glance: {
      free: 'Trial only',
      paid: '$2.50 / month',
      openSource: 'AGPL-3.0',
      selfHost: 'Docker',
    },
    summary:
      'FlarePanel is a fork of OpenPanel rebuilt to run natively on Cloudflare: Workers, D1, Durable Objects and R2 instead of ClickHouse, Postgres and Redis. Same kind of product analytics (funnels, retention, session replay, MCP), with no database servers to run when you self-host.',
    description:
      'FlarePanel is a fork of OpenPanel rebuilt on Cloudflare Workers, D1, Durable Objects and R2 instead of ClickHouse, Postgres and Redis. No servers to run.',
    checked: '29 November 2026',
    facts: {
      price: {
        value: '$2.50 a month',
        note: '5K events; every Cloud plan has every feature',
        source: 'https://openpanel.dev/pricing',
      },
      free: {
        value: false,
        note: '30-day trial, no card; free Cloud for open-source projects',
        source: 'https://openpanel.dev/pricing',
      },
      cookies: {
        value: 'None',
        note: 'Cookieless by default',
        source: 'https://openpanel.dev',
      },
      license: {
        value: 'AGPL-3.0',
        source: 'https://github.com/Openpanel-dev/openpanel',
      },
      selfHost: {
        value: 'Yes, with Docker',
        note: 'Postgres, ClickHouse, Redis and Redpanda; at least 4 GB of memory',
        source: 'https://openpanel.dev/docs/self-hosting/self-hosting',
      },
      hosting: { value: 'EU', source: 'https://openpanel.dev/pricing' },
      funnels: { value: true, source: 'https://openpanel.dev/pricing' },
      retention: { value: true, source: 'https://openpanel.dev' },
      replay: { value: true, source: 'https://openpanel.dev' },
      revenue: {
        value: true,
        source: 'https://github.com/Openpanel-dev/openpanel',
      },
      ai: {
        value: true,
        note: 'Self-hosted installs use an OpenAI or Anthropic key',
        source: 'https://openpanel.dev/docs/self-hosting/self-hosting',
      },
      mcp: {
        value: true,
        note: 'Hosted, 38 tools',
        source: 'https://github.com/Openpanel-dev/openpanel',
      },
      gsc: { value: true, source: 'https://openpanel.dev' },
    },
    chooseUs: [
      'You want to self-host on Cloudflare (Workers, D1, Durable Objects, R2) with no ClickHouse, Postgres or Redis to run.',
      'You want to see AI crawlers like GPTBot and ClaudeBot, which a JavaScript tracker never sees, including a no-code import from your Cloudflare zone.',
      'You want the cheapest paid plan: $1 a month for 5,000 events.',
    ],
    chooseThem: [
      'You want the original project, with its own team and roadmap.',
      'You need your Cloud data hosted in the EU.',
      'You already run Docker servers and are happy to look after ClickHouse.',
    ],
    faq: [
      {
        q: 'Is there an OpenPanel alternative that runs on Cloudflare?',
        a: 'Yes. FlarePanel is an open-source (AGPL-3.0) fork of OpenPanel that runs natively on Cloudflare: Workers for ingest and the API, D1 for accounts and projects, Durable Objects for events, sessions and realtime, and R2 for the raw event archive and session replays. It keeps funnels, retention, profiles, session replay and an MCP server, without ClickHouse, Postgres or Redis.',
      },
      {
        q: 'Can I move from OpenPanel to FlarePanel?',
        a: 'Yes. FlarePanel accepts the same SDK calls, so in most apps you change the client ID and the API address. The migration guide covers the details.',
      },
      {
        q: 'Does FlarePanel also run on a normal server?',
        a: 'Yes. Besides Cloudflare, it runs with Docker on one Linux machine (ClickHouse, Redis, Redpanda), much like OpenPanel.',
      },
    ],
  },
  {
    slug: 'counterscale',
    name: 'Counterscale',
    group: 'cloudflare',
    tagline: 'A small pageview counter on your own account.',
    glance: {
      free: 'Self-host',
      paid: 'None',
      openSource: 'MIT',
      selfHost: 'Cloudflare',
    },
    summary:
      'Counterscale and FlarePanel both run on your own Cloudflare account. Counterscale is a small, MIT-licensed pageview counter on Workers Analytics Engine. FlarePanel is full product analytics on Workers, D1, Durable Objects and R2: events, funnels, retention, profiles, session replay and AI crawler tracking.',
    description:
      'Both run on your own Cloudflare account: Counterscale is a small pageview counter, FlarePanel is full product analytics with funnels, retention and replay.',
    checked: '29 November 2026',
    facts: {
      price: {
        value: 'Free, self-hosted',
        note: 'You pay Cloudflare; the README says near-zero',
        source: 'https://github.com/benvinegar/counterscale',
      },
      free: {
        value: true,
        note: 'Self-hosted on a free or paid Cloudflare account',
        source: 'https://github.com/benvinegar/counterscale',
      },
      license: {
        value: 'MIT',
        source: 'https://github.com/benvinegar/counterscale',
      },
      selfHost: {
        value: 'Yes, on Cloudflare Workers',
        note: 'Workers Analytics Engine keeps 90 days; older data goes to R2',
        source: 'https://github.com/benvinegar/counterscale',
      },
      hosting: {
        value: 'Your own Cloudflare account',
        source: 'https://github.com/benvinegar/counterscale',
      },
    },
    chooseUs: [
      'You want custom events, funnels, retention, user profiles and session replay, not only pageviews.',
      'You want to see AI crawlers like GPTBot and ClaudeBot and the visits AI answers send you.',
      'You want a hosted option too: FlarePanel Cloud from $1 a month, or self-host with every feature.',
    ],
    chooseThem: [
      'You only need pageviews, referrers and UTM sources, and want the smallest possible setup.',
      'You want an MIT licence rather than AGPL.',
      'You are on the Workers Free plan: FlarePanel self-hosting is tested on Workers Paid today.',
    ],
    faq: [
      {
        q: 'What analytics tool can I self-host on Cloudflare Workers?',
        a: 'Two open-source options run entirely on your Cloudflare account. Counterscale (MIT) counts pageviews with Workers Analytics Engine. FlarePanel (AGPL-3.0) is full product analytics on Workers, D1, Durable Objects and R2, with events, funnels, retention, session replay, AI crawler tracking and an MCP server, and has Deploy to Cloudflare buttons.',
      },
      {
        q: 'How long does each keep data?',
        a: 'Counterscale shows the last 90 days from Analytics Engine and can keep older data in R2. FlarePanel keeps events in Durable Objects and archives raw events to R2; retention is a setting on self-hosted installs.',
      },
    ],
  },
  {
    slug: 'cloudflare-web-analytics',
    name: 'Cloudflare Web Analytics',
    group: 'cloudflare',
    tagline: 'Free pageviews and Web Vitals, no custom events.',
    glance: {
      free: 'Yes',
      paid: 'None',
      openSource: 'No',
      selfHost: 'No',
    },
    summary:
      "Cloudflare Web Analytics is Cloudflare's free, cookieless pageview counter with Core Web Vitals. FlarePanel also runs on Cloudflare and adds what Web Analytics does not do: custom events, UTM campaigns, funnels, retention, user profiles and session replay. Many sites run both.",
    description:
      'Cloudflare Web Analytics is a free, cookieless pageview counter. FlarePanel also runs on Cloudflare and adds custom events, UTM campaigns and funnels.',
    checked: '3 December 2026',
    facts: {
      price: {
        value: 'Free',
        note: 'No paid plan',
        source: 'https://developers.cloudflare.com/web-analytics/about/',
      },
      free: {
        value: true,
        source: 'https://developers.cloudflare.com/web-analytics/about/',
      },
      cookies: {
        value: 'None',
        note: 'No cookies or localStorage, no fingerprinting',
        source:
          'https://blog.cloudflare.com/free-privacy-first-analytics-for-a-better-web/',
      },
      license: { value: false, note: 'Closed source' },
      selfHost: { value: false, note: 'Cloudflare service only' },
      hosting: {
        value: "Cloudflare's network",
        note: 'Last six months shown; after 7 days data is kept as a ~10% sample',
        source: 'https://developers.cloudflare.com/web-analytics/limits/',
      },
      funnels: { value: false },
      retention: { value: false },
      replay: { value: false },
      revenue: {
        value: false,
        note: 'No custom events yet',
        source: 'https://developers.cloudflare.com/web-analytics/faq/',
      },
    },
    chooseUs: [
      'You need custom events such as sign-ups and purchases: Cloudflare Web Analytics does not support them yet.',
      'You want UTM campaign reports: Web Analytics does not log query strings.',
      'You want funnels, retention, user profiles, session replay and AI crawler tracking, on Cloudflare, open source and self-hostable.',
    ],
    chooseThem: [
      'You only need pageviews, referrers and Core Web Vitals, and want it free.',
      'Your site is proxied through Cloudflare and you want analytics with one switch, no script to add.',
      'Keep it alongside FlarePanel: the two scripts do not conflict.',
    ],
    faq: [
      {
        q: 'Does Cloudflare Web Analytics track custom events?',
        a: "No. Cloudflare's FAQ says custom events are not supported yet. It also does not log query strings, so UTM campaigns are not reported. FlarePanel, which also runs on Cloudflare, tracks custom events, UTM campaigns, funnels and retention.",
      },
      {
        q: 'Can I use Cloudflare Web Analytics and FlarePanel together?',
        a: 'Yes. A common setup keeps Cloudflare Web Analytics for Core Web Vitals and adds FlarePanel for events and campaigns. Pageview counts will differ a little, because each tool filters bots and counts visits its own way.',
      },
      {
        q: 'How long does Cloudflare Web Analytics keep data?',
        a: 'Cloudflare shows the previous six months. Data older than 7 days is kept as a sample of about 10%. FlarePanel keeps every event: recent events in Durable Objects and the full raw archive in R2.',
      },
    ],
  },
  {
    slug: 'flareboard',
    name: 'Flareboard',
    group: 'cloudflare',
    tagline: 'Bigger free plan; self-hosting is noncommercial.',
    glance: {
      free: '100K events',
      paid: '$19 / month',
      openSource: 'Noncommercial',
      selfHost: 'Noncommercial',
    },
    summary:
      'Flareboard and FlarePanel both run natively on Cloudflare. Flareboard has a larger free plan and more tools (error tracking, heatmaps, feature flags), but self-hosting is for noncommercial use only. FlarePanel is AGPL-3.0, self-hosts for any use with every feature, and tracks AI crawlers and AI answers.',
    description:
      'Both run natively on Cloudflare. Flareboard has a bigger free plan and flags; FlarePanel self-hosts for commercial use and tracks AI crawlers.',
    checked: '7 December 2026',
    facts: {
      price: {
        value: '$19 a month',
        note: 'Cloud: 1M events, 5K replays',
        source: 'https://flareboard.dev/pricing',
      },
      free: {
        value: true,
        note: '100K events a month, 1 website; no replay or heatmaps',
        source: 'https://flareboard.dev/pricing',
      },
      cookies: {
        value: 'None by default',
        note: 'An opt-in setting keeps a visitor id in localStorage',
        source: 'https://flareboard.dev/',
      },
      license: {
        value: 'PolyForm Noncommercial',
        note: 'Browser SDK MIT',
        source: 'https://github.com/Go7hic/flareboard',
      },
      selfHost: {
        value: 'Noncommercial only',
        note: 'On your Cloudflare account; commercial use needs a separate licence',
        source: 'https://github.com/Go7hic/flareboard',
      },
      hosting: {
        value: "Cloudflare's network",
        note: 'Region not stated',
        source: 'https://flareboard.dev/llms-full.txt',
      },
      funnels: { value: true, source: 'https://flareboard.dev/pricing' },
      retention: { value: true, source: 'https://flareboard.dev/pricing' },
      replay: {
        value: true,
        note: 'Paid plans only',
        source: 'https://flareboard.dev/pricing',
      },
      revenue: {
        value: true,
        note: 'Stripe MRR, churn and ARPU',
        source: 'https://flareboard.dev/llms-full.txt',
      },
      ai: {
        value: true,
        note: 'Uses DeepSeek; questions are sent to DeepSeek',
        source: 'https://github.com/Go7hic/flareboard/blob/main/docs/mcp.md',
      },
      mcp: {
        value: true,
        source: 'https://github.com/Go7hic/flareboard/blob/main/docs/mcp.md',
      },
    },
    chooseUs: [
      'You want to self-host for a business: FlarePanel is AGPL-3.0, Flareboard’s self-hosting licence is noncommercial.',
      'You want to see AI crawlers like GPTBot and ClaudeBot, and whether ChatGPT and Claude name you in their answers.',
      'You want session replay on every plan, including Free, and an AI assistant on your own OpenAI or Anthropic key.',
    ],
    chooseThem: [
      'You want a larger free plan: 100K events a month.',
      'You need error tracking, heatmaps, feature flags, experiments or surveys in the same tool.',
      'You already use PostHog SDKs: Flareboard accepts them.',
    ],
    faq: [
      {
        q: 'Can I self-host Flareboard for my company?',
        a: 'Not under its public licence. Flareboard is licensed under PolyForm Noncommercial 1.0.0, which allows personal and noncommercial use; commercial use needs separate permission. FlarePanel is AGPL-3.0, so a company can self-host it on its own Cloudflare account with every feature.',
      },
      {
        q: 'Do Flareboard and FlarePanel both run on Cloudflare?',
        a: 'Yes. Both use Workers, Durable Objects, D1 and R2, with no ClickHouse or Postgres. Flareboard keeps one SQLite store per website in a Durable Object; FlarePanel keeps each project’s events in its own Durable Object and archives raw events to R2.',
      },
    ],
  },
  {
    slug: 'dataflare',
    name: 'Dataflare',
    group: 'cloudflare',
    tagline: 'MIT, installed by CLI, built for coding agents.',
    glance: {
      free: 'Self-host',
      paid: 'None',
      openSource: 'MIT',
      selfHost: 'Cloudflare only',
    },
    summary:
      'Dataflare and FlarePanel both run natively on Cloudflare. Dataflare is MIT-licensed, installs into your own account from a CLI and is built for AI agents, with feature flags and experiments. FlarePanel is a dashboard-first product with a hosted Free plan, AI crawler tracking and cookieless tracking by default.',
    description:
      'Both run natively on Cloudflare. Dataflare is an agent-first CLI install with flags; FlarePanel adds a hosted free plan and AI crawler tracking.',
    checked: '7 December 2026',
    facts: {
      price: {
        value: 'No plans',
        note: 'Runs in your account; Cloudflare bills you directly',
        source: 'https://dataflare.dev/pricing/',
      },
      free: {
        value: true,
        note: 'Small sites fit Cloudflare’s Workers Free plan',
        source: 'https://dataflare.dev/',
      },
      cookies: {
        value: 'localStorage by default',
        note: 'Cookieless mode is opt-in',
        source: 'https://dataflare.dev/docs/sdk/',
      },
      license: {
        value: 'MIT',
        source: 'https://github.com/ISNIT0/glass-analytics',
      },
      selfHost: {
        value: 'Yes, the only option',
        note: 'Installed with npx dataflare-cli init',
        source: 'https://dataflare.dev/',
      },
      hosting: {
        value: 'Your own Cloudflare account',
        note: 'EU jurisdiction with --eu',
        source: 'https://dataflare.dev/',
      },
      funnels: { value: true, source: 'https://dataflare.dev/' },
      retention: { value: true, source: 'https://dataflare.dev/llms-full.txt' },
      replay: { value: true, source: 'https://dataflare.dev/' },
      revenue: {
        value: 'From event properties',
        note: 'No dedicated revenue report stated',
        source: 'https://dataflare.dev/llms-full.txt',
      },
      ai: {
        value: 'Through your coding agent',
        note: 'No in-product assistant stated',
        source: 'https://dataflare.dev/llms.txt',
      },
      mcp: { value: true, source: 'https://dataflare.dev/' },
    },
    chooseUs: [
      'You want a hosted option: FlarePanel Cloud is free up to 3,000 events a month, with nothing to deploy.',
      'You want analytics without cookies or a stored device id by default.',
      'You want to see AI crawlers like GPTBot and ClaudeBot, and whether ChatGPT and Claude name you in their answers.',
    ],
    chooseThem: [
      'You want an MIT licence rather than AGPL.',
      'You want feature flags and A/B experiments in the same tool.',
      'Your coding agent will set up and read analytics, through a CLI, MCP and SQL.',
    ],
    faq: [
      {
        q: 'Is there a hosted version of Dataflare?',
        a: 'Dataflare’s pricing page says there is no Dataflare subscription: it runs in your own Cloudflare account and Cloudflare bills you directly. FlarePanel can run either way: hosted, free up to 3,000 events a month, or self-hosted on your own account.',
      },
      {
        q: 'Do Dataflare and FlarePanel both run on Cloudflare?',
        a: 'Yes. Dataflare stores events in D1 and replays in R2. FlarePanel keeps each project’s events in a Durable Object, accounts in D1, and the raw archive and replays in R2.',
      },
    ],
  },
];

export const compareUrl = (slug: string) => `${site.url}/compare/${slug}`;

/**
 * Each tool's own icon, copied from its official site (or its Simple Icons
 * mark in brand colour) into public/logos, so no request leaves our site.
 * Shown only to identify the tool being compared.
 */
export const COMPARE_LOGOS: Record<string, { src: string; wide?: boolean }> = {
  posthog: { src: '/logos/posthog.svg', wide: true },
  plausible: { src: '/logos/plausible.svg' },
  'google-analytics': { src: '/logos/google-analytics.svg' },
  umami: { src: '/logos/umami.svg' },
  mixpanel: { src: '/logos/mixpanel.svg' },
  openpanel: { src: '/logos/openpanel.png' },
  counterscale: { src: '/logos/counterscale.svg' },
  'cloudflare-web-analytics': { src: '/logos/cloudflare-web-analytics.svg' },
  flareboard: { src: '/logos/flareboard.png' },
  dataflare: { src: '/logos/dataflare.svg' },
};

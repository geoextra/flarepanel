// Writes the machine-readable copies of the site for AI assistants and
// agents, from the same lists the pages render:
//   public/index.md, features.md, pricing.md, compare.md  (Markdown pages)
//   public/product.json                                  (facts as JSON)
//   public/llms-full.txt                                 (all of it, plus every docs page)
// llms.txt (the short map) is written by build-llms.ts.
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import {
  COMPARE_ROWS,
  COMPARISONS,
  compareUrl,
  type Fact,
  FLAREPANEL,
} from '../src/lib/compare';
import { FEATURE_GROUPS, NOT_YET } from '../src/lib/features';
import {
  FREE_EVENTS_PER_MONTH,
  formatEvents,
  formatPrice,
  PLANS,
  TRIAL_DAYS,
  TRIAL_EVENTS,
  yearly,
} from '../src/lib/pricing';
import { site } from '../src/lib/site';

const root = join(import.meta.dir, '..');
const publicDir = join(root, 'public');
const docsPages = join(root, '../docs/src/pages');
const today = new Date().toISOString().slice(0, 10);
const free = FREE_EVENTS_PER_MONTH.toLocaleString('en-US');

function header(title: string, url: string, summary: string): string[] {
  return [
    `# ${title}`,
    '',
    `> ${summary}`,
    '',
    `Source: ${url}`,
    `Updated: ${today}`,
    '',
  ];
}

function factText(fact: Fact | undefined): string {
  if (!fact) {
    return 'Not confirmed';
  }
  const value =
    fact.value === true ? 'Yes' : fact.value === false ? 'No' : fact.value;
  return fact.note ? `${value} (${fact.note})` : value;
}

const cell = (text: string) => text.replace(/\|/g, '\\|');

// --- index.md ---------------------------------------------------------------
const index = [
  ...header(
    'FlarePanel',
    `${site.url}/`,
    `${site.description} It also shows the AI crawlers that read your site and whether ChatGPT and Claude name you in their answers.`
  ),
  '## What it is',
  '',
  '- Open-source (AGPL-3.0) web and product analytics, an independent fork of OpenPanel.',
  '- Runs natively on Cloudflare: Workers, Durable Objects, D1 and R2. No servers or database to run.',
  '- Hosted at dashboard.flarepanel.dev, or self-hosted on your own Cloudflare account or with Docker, with every feature.',
  '- No tracking cookies: visitor ids are a daily-rotating hash and IP addresses are not stored.',
  '- Not affiliated with Cloudflare or OpenPanel.',
  '',
  '## Highlights',
  '',
  '- AI crawler tracking: GPTBot, ClaudeBot, PerplexityBot and hundreds more, read at the edge, which script-based analytics cannot see.',
  '- AI answers (beta): daily checks of whether ChatGPT and Claude name your brand, your rank and the sources they cite.',
  '- Traffic, events, funnels, retention, profiles, revenue, session replay and Web Vitals in one dashboard.',
  '- A built-in MCP server and an AI chat on your own OpenAI or Anthropic key.',
  '',
  '## Pricing in one line',
  '',
  `Free plan: ${free} events a month, every feature, no card. Paid plans from ${formatPrice(PLANS[0].monthly)} a month for ${PLANS[0].events.toLocaleString('en-US')} events. Self-hosting is free.`,
  '',
  '## Get started',
  '',
  `- Sign up: ${site.signUp}`,
  `- Docs: ${site.docs}`,
  `- Quickstart: ${site.docs}/getting-started/quickstart`,
  `- Source: ${site.github}`,
  '',
  '## More for machines',
  '',
  `- Features: ${site.url}/features.md`,
  `- Pricing: ${site.url}/pricing.md`,
  `- Comparisons: ${site.url}/compare.md`,
  `- Product facts as JSON: ${site.url}/product.json`,
  `- Everything in one file: ${site.url}/llms-full.txt`,
  '',
];

// --- features.md ------------------------------------------------------------
const features = [
  ...header(
    'FlarePanel features',
    `${site.url}/features`,
    'Every FlarePanel feature. Every feature is in every plan, including the Free plan.'
  ),
];
for (const group of FEATURE_GROUPS) {
  features.push(`## ${group.title}`, '', group.intro, '');
  for (const feature of group.features) {
    features.push(
      `- **${feature.name}**: ${feature.body}${feature.docs ? ` Docs: ${feature.docs}` : ''}`
    );
  }
  features.push('');
}
features.push('## Not yet', '', ...NOT_YET.map((item) => `- ${item}`), '');

// --- pricing.md -------------------------------------------------------------
const pricing = [
  ...header(
    'FlarePanel pricing',
    `${site.url}/pricing`,
    `A Free plan with ${free} events a month, paid plans by monthly events from ${formatPrice(PLANS[0].monthly)}, every feature in every plan.`
  ),
  '## Free plan',
  '',
  `- ${free} events a month, every feature, no credit card.`,
  '- Over the limit, new events are not recorded until the 1st of the next month (UTC), or until an upgrade.',
  '',
  '## Paid plans',
  '',
  '| Events a month | Monthly | Yearly (ten months) |',
  '|---|---|---|',
  ...PLANS.map(
    (plan) =>
      `| ${plan.events.toLocaleString('en-US')} | ${formatPrice(plan.monthly)} | ${formatPrice(yearly(plan))} |`
  ),
  '',
  `- Every account starts with a ${TRIAL_DAYS}-day free trial of up to ${formatEvents(TRIAL_EVENTS)} events.`,
  '- Unlimited websites, team members, dashboards and profiles on every plan. No feature tiers.',
  '- No overage charges: on a paid plan, events keep being collected over the limit and charts wait for an upgrade or the next period.',
  '- Session replay on every plan: one recorded session per 100 events of the plan, at least 1,000 and up to 100,000 a month.',
  '- The AI chat runs on your own OpenAI or Anthropic key; FlarePanel adds no AI charges.',
  '- Payments through Polar (merchant of record). Full refund of the first payment within 14 days.',
  '- Over 50M events a month: email hello@flarepanel.dev.',
  '',
  '## Self-hosting',
  '',
  'Free and open source, with no event limits. You pay Cloudflare (Workers Paid plan) or your own server host.',
  '',
];

// --- compare.md -------------------------------------------------------------
const compare = [
  ...header(
    'FlarePanel compared',
    `${site.url}/compare`,
    'FlarePanel next to other analytics tools. Competitor facts come from their own pages, checked on the date shown, with the source.'
  ),
];
for (const comparison of COMPARISONS) {
  compare.push(
    `## FlarePanel vs ${comparison.name}`,
    '',
    comparison.summary,
    '',
    `Page: ${compareUrl(comparison.slug)} · Checked: ${comparison.checked}`,
    '',
    `| | FlarePanel | ${comparison.name} |`,
    '|---|---|---|',
    ...COMPARE_ROWS.map(
      (row) =>
        `| ${row.label} | ${cell(factText(FLAREPANEL[row.key]))} | ${cell(factText(comparison.facts[row.key]))} |`
    ),
    '',
    'Choose FlarePanel if:',
    ...comparison.chooseUs.map((line) => `- ${line}`),
    '',
    `Choose ${comparison.name} if:`,
    ...comparison.chooseThem.map((line) => `- ${line}`),
    ''
  );
  const sources = [
    ...new Set(
      Object.values(comparison.facts)
        .map((fact) => fact?.source)
        .filter(Boolean)
    ),
  ];
  if (sources.length) {
    compare.push('Sources:', ...sources.map((s) => `- ${s}`), '');
  }
}

// --- product.json -----------------------------------------------------------
const product = {
  name: site.name,
  url: site.url,
  description: site.description,
  category: ['web analytics', 'product analytics', 'AI crawler analytics'],
  license: 'AGPL-3.0 (SDKs MIT)',
  source: site.github,
  docs: site.docs,
  signUp: site.signUp,
  openSource: true,
  selfHostable: true,
  cookies: false,
  runsOn: ['Cloudflare Workers', 'Durable Objects', 'D1', 'R2', 'Docker'],
  forkOf: { name: 'OpenPanel', url: site.openpanel },
  affiliation: 'Independent; not affiliated with Cloudflare or OpenPanel',
  pricing: {
    currency: 'USD',
    freePlan: { eventsPerMonth: FREE_EVENTS_PER_MONTH, card: false },
    trial: { days: TRIAL_DAYS, events: TRIAL_EVENTS },
    plans: PLANS.map((plan) => ({
      eventsPerMonth: plan.events,
      monthly: plan.monthly,
      yearly: yearly(plan),
    })),
    everyFeatureInEveryPlan: true,
    url: `${site.url}/pricing`,
  },
  features: FEATURE_GROUPS.map((group) => ({
    group: group.title,
    items: group.features.map((f) => ({
      name: f.name,
      description: f.body,
      ...(f.docs ? { docs: f.docs } : {}),
    })),
  })),
  notYet: NOT_YET,
  comparisons: COMPARISONS.map((c) => ({
    name: c.name,
    url: compareUrl(c.slug),
    checked: c.checked,
  })),
  machineReadable: {
    llmsTxt: `${site.url}/llms.txt`,
    llmsFullTxt: `${site.url}/llms-full.txt`,
    markdown: ['index.md', 'features.md', 'pricing.md', 'compare.md'].map(
      (f) => `${site.url}/${f}`
    ),
  },
  contact: 'hello@flarepanel.dev',
  updated: today,
};

// --- llms-full.txt ----------------------------------------------------------
function mdxFiles(dir: string): string[] {
  return readdirSync(dir)
    .sort()
    .flatMap((name) => {
      const path = join(dir, name);
      if (statSync(path).isDirectory()) {
        return mdxFiles(path);
      }
      return name.endsWith('.mdx') || name.endsWith('.md') ? [path] : [];
    });
}

function docsText(path: string): string {
  const raw = readFileSync(path, 'utf8');
  const body = raw
    .replace(/^---\n[\s\S]*?\n---\n/, '')
    .split('\n')
    .filter((line) => !/^(import|export) /.test(line))
    .join('\n')
    .replace(/^:{3,}.*$/gm, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
  const slug = relative(docsPages, path)
    .replace(/\.mdx?$/, '')
    .replace(/(^|\/)index$/, '');
  return `Source: ${site.docs}/${slug}\n\n${body}`;
}

const docs = mdxFiles(docsPages).map(docsText);
const full = [
  index.join('\n'),
  features.join('\n'),
  pricing.join('\n'),
  compare.join('\n'),
  '# FlarePanel documentation\n',
  ...docs,
].join('\n\n---\n\n');

const out: [string, string][] = [
  ['index.md', index.join('\n')],
  ['features.md', features.join('\n')],
  ['pricing.md', pricing.join('\n')],
  ['compare.md', compare.join('\n')],
  ['product.json', `${JSON.stringify(product, null, 2)}\n`],
  ['llms-full.txt', `${full}\n`],
];
for (const [name, text] of out) {
  writeFileSync(join(publicDir, name), text);
}
console.log(
  `AI files: ${out.map(([n, t]) => `${n} ${Math.round(t.length / 1024)} KB`).join(', ')}`
);

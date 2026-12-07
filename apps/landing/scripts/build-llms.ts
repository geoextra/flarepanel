// Writes public/llms.txt (https://llmstxt.org): a short, curated map of
// FlarePanel for language models, like openpanel.dev/llms.txt. The docs part
// is read from the docs site's sidebar and each page's frontmatter, so it
// follows the docs. /llms-full.txt, the Markdown pages and product.json are
// written by build-ai-files.ts.
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import docsConfig from '../../docs/vocs.config';
import { site } from '../src/lib/site';

interface SidebarItem {
  text: string;
  link?: string;
  items?: SidebarItem[];
}

const root = join(import.meta.dir, '..');
const pages = join(root, '../docs/src/pages');

/** A docs page's `description:` frontmatter, if it has one. */
function describe(link: string): string {
  const base = link === '/' ? 'index' : link.replace(/^\//, '');
  for (const path of [`${base}.mdx`, `${base}/index.mdx`]) {
    try {
      const text = readFileSync(join(pages, path), 'utf8');
      const match = /^description:\s*(.+)$/m.exec(text);
      return match?.[1]?.trim() ?? '';
    } catch {
      // Try the next layout.
    }
  }
  return '';
}

function entry(text: string, url: string, description = ''): string {
  return `- [${text}](${url})${description ? `: ${description}` : ''}`;
}

const sidebar = (docsConfig.sidebar ?? []) as SidebarItem[];
const docSections: string[] = [];
const looseLinks: string[] = [];
for (const item of sidebar) {
  if (item.items?.length) {
    docSections.push(
      `## ${item.text}`,
      ...item.items
        .filter((child) => child.link)
        .map((child) =>
          entry(
            child.text,
            `${site.docs}${child.link === '/' ? '' : child.link}`,
            describe(child.link as string)
          )
        ),
      ''
    );
  } else if (item.link) {
    looseLinks.push(
      entry(
        item.text,
        `${site.docs}${item.link === '/' ? '' : item.link}`,
        describe(item.link)
      )
    );
  }
}

const npmPackages = [
  ['@flarepanel/web', 'browser SDK (JavaScript, React)'],
  ['@flarepanel/nextjs', 'Next.js component and hooks'],
  ['@flarepanel/sdk', 'server and Node.js SDK'],
  ['@flarepanel/react-native', 'React Native SDK'],
  ['@flarepanel/astro', 'Astro component'],
  ['@flarepanel/nuxt', 'Nuxt module'],
  ['@flarepanel/express', 'Express middleware'],
  ['@flarepanel/ai', 'AI observability (LLM calls as events)'],
] as const;

const lines = [
  `# ${site.name}`,
  '',
  `> ${site.description} FlarePanel is an AGPL-3.0 fork of OpenPanel: the same tracking API and SDK calls, with storage and queries on Cloudflare Workers, Durable Objects, D1 and R2.`,
  '',
  '## Main pages',
  entry('Home', `${site.url}/`, 'what FlarePanel is, how it works, FAQ'),
  entry(
    'Dashboard sign-up',
    site.signUp,
    'create a project and get a client ID'
  ),
  entry('Script tag', `${site.url}/op1.js`, 'the hosted browser tracker'),
  entry(
    'About',
    `${site.url}/about`,
    'who makes FlarePanel and how to reach us'
  ),
  '',
  '## Free tools and guides',
  entry(
    'SEO and AI readiness checker',
    `${site.url}/tools/seo-checker`,
    'about 50 SEO and AI search checks, broken links, 10 sampled pages and a Lighthouse browser test'
  ),
  entry(
    'SEO and AI readiness checklist',
    `${site.url}/blog/seo-ai-readiness-checklist`,
    'what search engines and AI assistants need from a page'
  ),
  entry(
    'llms.txt generator',
    `${site.url}/tools/llms-txt-generator`,
    'writes an llms.txt from a site’s home page and sitemap'
  ),
  entry(
    'AI robots.txt generator',
    `${site.url}/tools/robots-txt-generator`,
    'a robots.txt that blocks or allows AI training and AI search crawlers separately'
  ),
  entry(
    'Open Graph preview',
    `${site.url}/tools/og-preview`,
    'how a link looks when shared on X, LinkedIn, Slack and Facebook'
  ),
  entry(
    'UTM link builder',
    `${site.url}/tools/utm-builder`,
    'campaign links with utm_source, utm_medium and utm_campaign'
  ),
  entry(
    'SEO score badge',
    `${site.url}/tools/seo-badge`,
    'an SEO and AI readiness score badge for a README or footer'
  ),
  entry(
    'AI crawler checker',
    `${site.url}/tools/ai-crawler-checker`,
    'is GPTBot, ClaudeBot or PerplexityBot blocked by a site’s robots.txt'
  ),
  entry(
    'AI crawler user agents',
    `${site.url}/blog/ai-crawler-user-agents`,
    'GPTBot, ClaudeBot, PerplexityBot and others by operator and purpose'
  ),
  entry(
    'Cloudflare-native analytics compared',
    `${site.url}/blog/self-hosted-analytics-cloudflare-workers`,
    'FlarePanel, Flareboard, Dataflare, Counterscale and Agent Analytics: licence, storage, plans'
  ),
  entry(
    'Cloudflare Web Analytics alternatives',
    `${site.url}/blog/cloudflare-web-analytics-alternatives`,
    'events, funnels and replay: FlarePanel, Plausible, Umami, PostHog, Counterscale'
  ),
  entry(
    'Product analytics on Cloudflare for Startups credits',
    `${site.url}/blog/cloudflare-startup-credits-analytics`,
    'self-hosted FlarePanel runs on the products the credits cover (up to $350k)'
  ),
  entry('Features', `${site.url}/features`, 'every feature, grouped'),
  entry(
    'Comparisons',
    `${site.url}/compare`,
    'FlarePanel vs PostHog, Plausible, Umami, Google Analytics, Mixpanel, OpenPanel, Counterscale, Cloudflare Web Analytics, Flareboard, Dataflare'
  ),
  entry(
    'Pricing',
    `${site.url}/pricing`,
    'Free plan 3,000 events a month; paid from $1'
  ),
  '',
  ...docSections,
  ...(looseLinks.length ? ['## More', ...looseLinks, ''] : []),
  '## SDKs on npm',
  ...npmPackages.map(([name, what]) =>
    entry(name, `https://www.npmjs.com/package/${name}`, what)
  ),
  '',
  '## API',
  entry(
    'Tracking API',
    site.api,
    'POST /track with the openpanel-client-id header'
  ),
  '',
  '## Full text and Markdown',
  entry(
    'llms-full.txt',
    `${site.url}/llms-full.txt`,
    'product, features, pricing, comparisons and every docs page in one file'
  ),
  entry('Home as Markdown', `${site.url}/index.md`),
  entry(
    'Features',
    `${site.url}/features.md`,
    'every feature, and what is not built yet'
  ),
  entry('Pricing', `${site.url}/pricing.md`, 'every plan and limit'),
  entry('Comparisons', `${site.url}/compare.md`, 'fact tables with sources'),
  entry('Product facts', `${site.url}/product.json`, 'the same facts as JSON'),
  '',
  '## Source',
  entry('GitHub', site.github),
  entry('License (AGPL-3.0)', site.license),
  entry('OpenPanel (upstream)', site.openpanel),
  '',
];

writeFileSync(join(root, 'public/llms.txt'), lines.join('\n'));
console.log(`llms.txt: ${lines.length} lines`);

import { describe, expect, it } from 'bun:test';
import { testCoreConfig } from '../../../../test/config-fixture';
import {
  auditPage,
  normalizePageUrl,
  runSeoAudit,
  type SeoAuditInput,
} from './seo-audit';
import {
  type CrawledPage,
  collectLinks,
  parseSitemap,
  pickPages,
} from './seo-crawl';

const GOOD_HTML = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Acme analytics: privacy-first product stats</title>
  <meta name="description" content="Acme shows you who visits your site, where they come from and what they do, without cookies or consent banners.">
  <link rel="canonical" href="https://acme.test/">
  <link rel="icon" href="/favicon.ico">
  <meta property="og:title" content="Acme analytics">
  <meta property="og:description" content="Privacy-first product stats.">
  <meta property="og:image" content="https://acme.test/og.png">
  <meta property="og:url" content="https://acme.test/">
  <meta name="twitter:card" content="summary_large_image">
  <script type="application/ld+json">{"@context":"https://schema.org","@graph":[{"@type":"Organization","name":"Acme"},{"@type":"WebSite","name":"Acme"}]}</script>
  <script src="/app.js" defer></script>
</head>
<body>
  <main>
    <h1>Privacy-first analytics</h1>
    <p>${'Acme counts visits without cookies and keeps the data in your region. '.repeat(30)}</p>
    <h2>Features</h2>
    <img src="/a.webp" alt="Dashboard" width="800" height="600">
    <a href="/pricing">See pricing</a>
    <a href="https://x.com/acme" aria-label="Acme on X"><svg></svg></a>
  </main>
</body>
</html>`;

function input(overrides: Partial<SeoAuditInput> = {}): SeoAuditInput {
  return {
    url: 'https://acme.test/',
    finalUrl: 'https://acme.test/',
    status: 200,
    headers: new Headers({
      'content-type': 'text/html',
      'strict-transport-security': 'max-age=31536000',
      'x-content-type-options': 'nosniff',
      'content-security-policy': "default-src 'self'",
    }),
    html: GOOD_HTML,
    chain: [{ url: 'https://acme.test/', status: 200 }],
    responseMs: 120,
    robots: {
      status: 200,
      text: 'User-agent: *\nAllow: /\nSitemap: https://acme.test/sitemap.xml',
    },
    llmsStatus: 200,
    sitemapFound: true,
    httpHome: { status: 301, location: 'https://acme.test/' },
    ...overrides,
  };
}

const statusOf = (result: ReturnType<typeof auditPage>, id: string) =>
  result.checks.find((c) => c.id === id)?.status;

describe('auditPage', () => {
  it('passes every graded check on a well-built page', () => {
    const result = auditPage(input());
    const notPassing = result.checks.filter(
      (c) => c.status !== 'pass' && c.status !== 'info'
    );
    expect(notPassing).toEqual([]);
    expect(result.score).toBe(100);
    expect(result.page.title).toBe(
      'Acme analytics: privacy-first product stats'
    );
    expect(result.page.words).toBeGreaterThan(250);
    expect(
      result.categories.every((c) => c.score === null || c.score === 100)
    ).toBe(true);
  });

  it('fails an empty page on the basics and gives a fix for each', () => {
    const result = auditPage(
      input({ html: '<html><head></head><body><p>Hi</p></body></html>' })
    );
    for (const id of ['title', 'description', 'h1', 'viewport', 'words']) {
      expect(statusOf(result, id)).toBe('fail');
    }
    expect(statusOf(result, 'lang')).toBe('warn');
    expect(statusOf(result, 'present')).toBe('warn');
    for (const c of result.checks) {
      if (c.status === 'warn' || c.status === 'fail') {
        expect(c.fix).toBeTruthy();
      }
    }
    expect(result.score).toBeLessThan(80);
  });

  it('flags a missing HTTP to HTTPS redirect, and accepts no port 80', () => {
    expect(
      statusOf(
        auditPage(input({ httpHome: { status: 200, location: null } })),
        'http-redirect'
      )
    ).toBe('fail');
    expect(
      statusOf(
        auditPage(
          input({ httpHome: { status: 302, location: 'https://acme.test/' } })
        ),
        'http-redirect'
      )
    ).toBe('warn');
    expect(
      auditPage(input({ httpHome: null })).checks.some(
        (c) => c.id === 'http-redirect'
      )
    ).toBe(false);
  });

  it('warns when og:url and the canonical disagree', () => {
    const html = GOOD_HTML.replace(
      '<link rel="canonical" href="https://acme.test/">',
      '<link rel="canonical" href="https://acme.test/tools">'
    );
    const result = auditPage(
      input({
        html,
        url: 'https://acme.test/tools',
        finalUrl: 'https://acme.test/tools',
      })
    );
    expect(statusOf(result, 'og-url')).toBe('warn');
    expect(statusOf(result, 'canonical')).toBe('pass');
    // Organization markup is only expected on the home page.
    expect(result.checks.some((c) => c.id === 'organization')).toBe(false);
  });

  it('fails noindex from the header and a robots.txt that blocks Googlebot', () => {
    const headers = new Headers({ 'x-robots-tag': 'noindex, nosnippet' });
    const result = auditPage(
      input({
        headers,
        robots: { status: 200, text: 'User-agent: *\nDisallow: /' },
      })
    );
    expect(statusOf(result, 'indexable')).toBe('fail');
    expect(statusOf(result, 'googlebot')).toBe('fail');
    expect(statusOf(result, 'snippets')).toBe('warn');
    expect(statusOf(result, 'ai-search-bots')).toBe('warn');
  });

  it('treats blocked training bots as information, not a failure', () => {
    const result = auditPage(
      input({
        robots: {
          status: 200,
          text: 'User-agent: GPTBot\nUser-agent: CCBot\nDisallow: /\n\nUser-agent: *\nAllow: /\nContent-Signal: search=yes, ai-train=no',
        },
      })
    );
    const training = result.checks.find((c) => c.id === 'ai-training-bots');
    expect(training?.status).toBe('info');
    expect(training?.message).toContain('GPTBot, CCBot');
    expect(statusOf(result, 'ai-search-bots')).toBe('pass');
    expect(
      result.checks.find((c) => c.id === 'content-signal')?.message
    ).toContain('ai-train=no');
    expect(result.score).toBe(100);
  });

  it('reads a missing robots.txt as allow-all and warns about it', () => {
    const result = auditPage(input({ robots: { status: 404, text: '' } }));
    expect(statusOf(result, 'robots')).toBe('warn');
    expect(statusOf(result, 'googlebot')).toBe('pass');
  });

  it('catches render-blocking scripts, unsized images, vague and empty links', () => {
    const html = GOOD_HTML.replace(
      '<script src="/app.js" defer></script>',
      '<script src="/a.js"></script><script src="/b.js" type="module"></script>'
    ).replace(
      '<a href="/pricing">See pricing</a>',
      '<a href="/pricing">Click here</a><a href="/x"><svg></svg></a><img src="/b.png">'
    );
    const result = auditPage(input({ html }));
    const render = result.checks.find((c) => c.id === 'render-blocking');
    expect(render?.status).toBe('warn');
    expect(render?.message).toContain('1 script');
    expect(statusOf(result, 'image-size')).toBe('warn');
    expect(statusOf(result, 'alt')).toBe('warn');
    expect(statusOf(result, 'vague-links')).toBe('warn');
    expect(statusOf(result, 'empty-links')).toBe('warn');
  });

  it('fails JSON-LD that does not parse and spots skipped heading levels', () => {
    const html = GOOD_HTML.replace(
      '</head>',
      '<script type="application/ld+json">{oops</script></head>'
    ).replace('<h2>Features</h2>', '<h4>Features</h4>');
    const result = auditPage(input({ html }));
    expect(statusOf(result, 'valid')).toBe('fail');
    expect(statusOf(result, 'headings')).toBe('warn');
  });

  it('flags slow, heavy pages and many redirects', () => {
    const result = auditPage(
      input({
        responseMs: 2500,
        html: GOOD_HTML.replace(
          '</body>',
          `<!-- ${'x'.repeat(200 * 1024)} --></body>`
        ),
        chain: [
          { url: 'http://acme.test/', status: 301 },
          { url: 'https://acme.test', status: 301 },
          { url: 'https://acme.test/', status: 200 },
        ],
      })
    );
    expect(statusOf(result, 'response-time')).toBe('fail');
    expect(statusOf(result, 'html-size')).toBe('warn');
    expect(statusOf(result, 'redirects')).toBe('warn');
    expect(result.page.redirects).toBe(2);
  });
});

describe('site-wide checks', () => {
  const page = (
    path: string,
    extra: Partial<CrawledPage> = {}
  ): CrawledPage => ({
    url: `https://acme.test${path}`,
    status: 200,
    title: `Title ${path}`,
    description: `Description ${path}`,
    h1Count: 1,
    canonical: `https://acme.test${path}`,
    noindex: false,
    ...extra,
  });

  it('passes a clean sample and reports it in the result', () => {
    const result = auditPage(input({ sitePages: [page('/a'), page('/b')] }));
    for (const id of ['site-status', 'site-basics', 'site-duplicates']) {
      expect(statusOf(result, id)).toBe('pass');
    }
    expect(result.sitePages).toHaveLength(2);
    expect(result.categories.find((c) => c.id === 'site')?.score).toBe(100);
  });

  it('flags dead, untitled, duplicate, noindex and non-canonical pages', () => {
    const result = auditPage(
      input({
        sitePages: [
          page('/gone', { status: 404 }),
          page('/x', { title: null }),
          page('/y', { description: 'Same' }),
          page('/z', { description: 'Same', noindex: true }),
          page('/w', { canonical: 'https://acme.test/other' }),
        ],
      })
    );
    expect(statusOf(result, 'site-status')).toBe('fail');
    expect(statusOf(result, 'site-basics')).toBe('fail');
    expect(statusOf(result, 'site-duplicates')).toBe('warn');
    expect(statusOf(result, 'site-noindex')).toBe('warn');
    expect(statusOf(result, 'site-canonical')).toBe('warn');
  });

  it('fails broken internal links and only warns for external ones', () => {
    const internal = auditPage(
      input({
        links: [
          { url: 'https://acme.test/ok', internal: true, status: 200 },
          { url: 'https://acme.test/gone', internal: true, status: 404 },
        ],
      })
    );
    expect(statusOf(internal, 'broken-links')).toBe('fail');
    expect(internal.brokenLinks).toHaveLength(1);
    const external = auditPage(
      input({
        links: [{ url: 'https://other.test/', internal: false, status: null }],
      })
    );
    expect(statusOf(external, 'broken-links')).toBe('warn');
  });

  it('does not count other sites refusing bots as broken', () => {
    const result = auditPage(
      input({
        links: [
          { url: 'https://dash.other.test/', internal: false, status: 403 },
          { url: 'https://linkedin.test/', internal: false, status: 999 },
          { url: 'https://acme.test/admin', internal: true, status: 403 },
        ],
      })
    );
    // The internal 403 still counts; the external refusals do not.
    expect(result.brokenLinks.map((l) => l.url)).toEqual([
      'https://acme.test/admin',
    ]);
    const external = auditPage(
      input({
        links: [
          { url: 'https://dash.other.test/', internal: false, status: 403 },
        ],
      })
    );
    expect(statusOf(external, 'broken-links')).toBe('pass');
    expect(external.brokenLinks).toHaveLength(0);
  });

  it('checks hreflang codes, image formats and article bylines', () => {
    const html = GOOD_HTML.replace(
      '</head>',
      '<link rel="alternate" hreflang="en" href="/"><link rel="alternate" hreflang="english" href="/en"><meta property="og:type" content="article"></head>'
    ).replace('/a.webp', '/a.jpg');
    const result = auditPage(input({ html }));
    expect(statusOf(result, 'hreflang')).toBe('fail');
    expect(statusOf(result, 'image-format')).toBe('warn');
    expect(statusOf(result, 'article-trust')).toBe('warn');
  });
});

describe('sitemap and link helpers', () => {
  it('reads pages and child sitemaps', () => {
    expect(
      parseSitemap(
        '<urlset><url><loc>https://a.test/x?a=1&amp;b=2</loc></url></urlset>'
      )
    ).toEqual({ pages: ['https://a.test/x?a=1&b=2'], sitemaps: [] });
    expect(
      parseSitemap(
        '<sitemapindex><sitemap><loc>https://a.test/s1.xml</loc></sitemap></sitemapindex>'
      )
    ).toEqual({ pages: [], sitemaps: ['https://a.test/s1.xml'] });
  });

  it('picks same-host pages spread across the list, skipping the checked one', () => {
    const urls = [
      'https://a.test/',
      'https://other.test/x',
      ...Array.from({ length: 30 }, (_, i) => `https://a.test/p${i}`),
    ];
    const picked = pickPages(urls, 'a.test', new URL('https://a.test/'), 10);
    expect(picked).toHaveLength(10);
    expect(picked).not.toContain('https://a.test/');
    expect(picked.some((u) => u.includes('other.test'))).toBe(false);
    expect(picked).toContain('https://a.test/p27');
  });

  it('collects unique http links, internal first, and skips mail and anchors', () => {
    const links = collectLinks(
      '<a href="/a">A</a><a href="/a#x">A again</a><a href="mailto:x@y.z">m</a><a href="#top">t</a><a href="https://ext.test/">e</a>',
      'https://a.test/'
    );
    expect(links).toEqual([
      { url: 'https://a.test/a', internal: true },
      { url: 'https://ext.test/', internal: false },
    ]);
  });
});

describe('normalizePageUrl', () => {
  it('adds https and keeps the path and query', () => {
    expect(normalizePageUrl('Example.com/pricing?a=1#x')?.toString()).toBe(
      'https://example.com/pricing?a=1'
    );
    expect(normalizePageUrl('http://example.com')?.toString()).toBe(
      'http://example.com/'
    );
  });

  it('rejects other schemes, credentials, bare IPs and single labels', () => {
    for (const bad of [
      '',
      'ftp://example.com',
      'https://user:pw@example.com',
      '10.0.0.1',
      'localhost',
      'javascript:alert(1)',
    ]) {
      expect(normalizePageUrl(bad)).toBeNull();
    }
  });
});

describe('runSeoAudit', () => {
  it('asks for an address when none is given', async () => {
    const outcome = await runSeoAudit(testCoreConfig(), undefined, {});
    expect(outcome.status).toBe(400);
  });

  it('refuses private addresses before fetching', async () => {
    const outcome = await runSeoAudit(
      testCoreConfig(),
      'localhost.localdomain',
      {}
    );
    expect(outcome.status).toBe(400);
  });
});

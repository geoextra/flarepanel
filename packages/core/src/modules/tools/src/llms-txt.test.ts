import { describe, expect, it } from 'bun:test';
import { testCoreConfig } from '../../../../test/config-fixture';
import {
  buildLlmsTxt,
  cleanTitle,
  listablePages,
  runLlmsTxt,
  siteNameOf,
} from './llms-txt';
import { badgeColor, renderBadge } from './seo-badge';

describe('llms.txt generator', () => {
  it('takes the site name from og:site_name or the shortest title part', () => {
    expect(
      siteNameOf(
        '<meta property="og:site_name" content="Acme"><title>Home | Acme Inc</title>',
        'acme.test'
      )
    ).toBe('Acme');
    expect(
      siteNameOf('<title>Fast invoices for teams | Acme</title>', 'acme.test')
    ).toBe('Acme');
    expect(siteNameOf('', 'www.acme.test')).toBe('acme.test');
  });

  it('drops the site name from page titles', () => {
    expect(cleanTitle('Pricing | Acme', 'Acme')).toBe('Pricing');
    expect(cleanTitle('Acme · Blog', 'acme')).toBe('Blog');
    expect(cleanTitle('Plans: monthly or yearly', 'Acme')).toBe(
      'Plans: monthly or yearly'
    );
  });

  it('keeps only indexable 200 pages that are canonical to themselves', () => {
    const base = {
      description: null,
      h1Count: 1,
      canonical: null,
      noindex: false,
    };
    const pages = listablePages(
      [
        { ...base, url: 'https://a.test/ok', status: 200, title: 'OK | A' },
        { ...base, url: 'https://a.test/gone', status: 404, title: 'Gone' },
        {
          ...base,
          url: 'https://a.test/hidden',
          status: 200,
          title: 'Hidden',
          noindex: true,
        },
        {
          ...base,
          url: 'https://a.test/copy',
          status: 200,
          title: 'Copy',
          canonical: 'https://a.test/original',
        },
        {
          ...base,
          url: 'https://a.test/self/',
          status: 200,
          title: 'Self',
          canonical: 'https://a.test/self',
        },
      ],
      'A'
    );
    expect(pages.map((p) => p.title)).toEqual(['OK', 'Self']);
  });

  it('groups pages into sections and writes llmstxt.org Markdown', () => {
    const text = buildLlmsTxt({
      siteName: 'Acme',
      description: 'Invoices\nfor teams.',
      home: 'https://acme.test/',
      pages: [
        {
          url: 'https://acme.test/pricing',
          title: 'Pricing',
          description: 'Plans and prices.',
        },
        {
          url: 'https://acme.test/blog/one',
          title: 'Post [one]',
          description: null,
        },
        { url: 'https://acme.test/blog/two', title: 'Two', description: null },
        {
          url: 'https://acme.test/docs/start',
          title: 'Start',
          description: null,
        },
      ],
    });
    expect(text).toBe(
      [
        '# Acme',
        '',
        '> Invoices for teams.',
        '',
        'Home page: https://acme.test/',
        '',
        '## Pages',
        '',
        '- [Pricing](https://acme.test/pricing): Plans and prices.',
        '- [Start](https://acme.test/docs/start)',
        '',
        '## Blog',
        '',
        '- [Post one](https://acme.test/blog/one)',
        '- [Two](https://acme.test/blog/two)',
        '',
      ].join('\n')
    );
  });

  it('refuses private addresses', async () => {
    const outcome = await runLlmsTxt(
      testCoreConfig(),
      'localhost.localdomain',
      {}
    );
    expect(outcome.status).toBe(400);
  });
});

describe('SEO badge', () => {
  it('colours the score like the checker', () => {
    expect(badgeColor(95)).toBe('#16a34a');
    expect(badgeColor(70)).toBe('#d97706');
    expect(badgeColor(20)).toBe('#dc2626');
    expect(badgeColor(null)).toBe('#71717a');
  });

  it('renders an accessible SVG with the score', () => {
    const svg = renderBadge(96);
    expect(svg.startsWith('<svg')).toBe(true);
    expect(svg).toContain('96/100');
    expect(svg).toContain('aria-label="SEO score: 96/100');
    expect(renderBadge(null, '<x>')).toContain('&lt;x&gt;');
  });
});

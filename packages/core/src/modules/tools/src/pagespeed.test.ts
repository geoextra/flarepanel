import { describe, expect, it } from 'bun:test';
import { testCoreConfig } from '../../../../test/config-fixture';
import { runPageSpeed, summarizePageSpeed } from './pagespeed';

const RESPONSE = {
  lighthouseResult: {
    categories: {
      performance: {
        score: 0.82,
        auditRefs: [{ id: 'largest-contentful-paint' }],
      },
      accessibility: {
        score: 0.9,
        auditRefs: [
          { id: 'color-contrast' },
          { id: 'image-alt' },
          { id: 'manual-check' },
        ],
      },
      'best-practices': { score: 1, auditRefs: [{ id: 'errors-in-console' }] },
      seo: { score: 0.92, auditRefs: [{ id: 'link-text' }] },
    },
    audits: {
      'largest-contentful-paint': {
        numericValue: 2512.4,
        score: 0.8,
        scoreDisplayMode: 'numeric',
      },
      'cumulative-layout-shift': { numericValue: 0.043_21 },
      'total-blocking-time': { numericValue: 180.2 },
      'first-contentful-paint': { numericValue: 1200 },
      'speed-index': { numericValue: 3100 },
      'color-contrast': {
        score: 0,
        scoreDisplayMode: 'binary',
        title: 'Contrast is too low',
      },
      'image-alt': {
        score: 1,
        scoreDisplayMode: 'binary',
        title: 'Images have alt',
      },
      'manual-check': {
        score: null,
        scoreDisplayMode: 'manual',
        title: 'Manual',
      },
      'errors-in-console': {
        score: 1,
        scoreDisplayMode: 'binary',
        title: 'No errors',
      },
      'link-text': {
        score: 0,
        scoreDisplayMode: 'binary',
        title: 'Links lack descriptive text',
      },
      'render-blocking-resources': {
        title: 'Eliminate render-blocking resources',
        details: { overallSavingsMs: 640 },
      },
      'unused-javascript': {
        title: 'Reduce unused JavaScript',
        details: { overallSavingsMs: 90 },
      },
    },
  },
  loadingExperience: {
    metrics: {
      LARGEST_CONTENTFUL_PAINT_MS: { percentile: 2100, category: 'FAST' },
      INTERACTION_TO_NEXT_PAINT: { percentile: 260, category: 'AVERAGE' },
      CUMULATIVE_LAYOUT_SHIFT_SCORE: { percentile: 30, category: 'SLOW' },
    },
  },
};

describe('summarizePageSpeed', () => {
  it('keeps the scores, metrics, failed audits and big savings', () => {
    const r = summarizePageSpeed('https://a.test/', RESPONSE);
    expect(r.scores).toEqual({
      performance: 82,
      accessibility: 90,
      bestPractices: 100,
      seo: 92,
    });
    expect(r.lab).toEqual({
      lcpMs: 2512,
      cls: 0.043,
      tbtMs: 180,
      fcpMs: 1200,
      speedIndexMs: 3100,
    });
    expect(r.field).toEqual({
      lcp: { ms: 2100, rating: 'good' },
      inp: { ms: 260, rating: 'needs-improvement' },
      cls: { value: 0.3, rating: 'poor' },
    });
    expect(r.issues).toEqual([
      {
        category: 'accessibility',
        id: 'color-contrast',
        title: 'Contrast is too low',
      },
      {
        category: 'seo',
        id: 'link-text',
        title: 'Links lack descriptive text',
      },
    ]);
    expect(r.opportunities).toEqual([
      {
        id: 'render-blocking-resources',
        title: 'Eliminate render-blocking resources',
        savingsMs: 640,
      },
    ]);
  });

  it('has no field data for pages without Chrome user data', () => {
    const r = summarizePageSpeed('https://a.test/', {
      lighthouseResult: RESPONSE.lighthouseResult,
    });
    expect(r.field).toBeNull();
  });
});

describe('runPageSpeed', () => {
  it('says it is not set up when there is no API key', async () => {
    const previous = process.env.PAGESPEED_API_KEY;
    delete process.env.PAGESPEED_API_KEY;
    try {
      const outcome = await runPageSpeed(testCoreConfig(), 'example.com', {});
      expect(outcome.status).toBe(503);
    } finally {
      if (previous !== undefined) {
        process.env.PAGESPEED_API_KEY = previous;
      }
    }
  });

  it('refuses private addresses before calling Google', async () => {
    const previous = process.env.PAGESPEED_API_KEY;
    process.env.PAGESPEED_API_KEY = 'test-key';
    try {
      const outcome = await runPageSpeed(
        testCoreConfig(),
        'localhost.localdomain',
        {}
      );
      expect(outcome.status).toBe(400);
    } finally {
      if (previous === undefined) {
        delete process.env.PAGESPEED_API_KEY;
      } else {
        process.env.PAGESPEED_API_KEY = previous;
      }
    }
  });
});

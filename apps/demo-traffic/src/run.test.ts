import { describe, expect, test } from 'bun:test';
import { type Env, runDemoTraffic, WINDOW_MS, windowFor } from './run';

const LIVE_FROM = new Date('2026-12-07T10:00:00Z');
const env: Env = {
  API_URL: 'https://api.example.com',
  DEMO_START: '2026-11-01',
  DEMO_LIVE_FROM: LIVE_FROM.toISOString(),
  SHOP_CLIENT_ID: 'shop-id',
  SHOP_CLIENT_SECRET: 'shop-secret',
};

describe('windowFor', () => {
  test('is the 10 minutes before the run slot', () => {
    const scheduled = Date.parse('2026-12-07T12:20:00Z');
    expect(windowFor(scheduled, LIVE_FROM)).toEqual({
      from: new Date('2026-12-07T12:10:00Z'),
      until: new Date('2026-12-07T12:20:00Z'),
    });
  });

  test('a late start keeps the slot, so windows neither overlap nor gap', () => {
    const late = Date.parse('2026-12-07T12:20:00Z') + 45_000;
    expect(windowFor(late, LIVE_FROM)?.until).toEqual(
      new Date('2026-12-07T12:20:00Z')
    );
  });

  test('never reaches before DEMO_LIVE_FROM', () => {
    expect(windowFor(LIVE_FROM.getTime(), LIVE_FROM)).toBeNull();
    expect(
      windowFor(
        LIVE_FROM.getTime() + WINDOW_MS,
        new Date(LIVE_FROM.getTime() + 60_000)
      )?.from
    ).toEqual(new Date(LIVE_FROM.getTime() + 60_000));
  });
});

describe('runDemoTraffic', () => {
  const noSleep = () => Promise.resolve();

  test('does nothing until DEMO_START and DEMO_LIVE_FROM are set', async () => {
    const run = await runDemoTraffic(
      { ...env, DEMO_LIVE_FROM: '' },
      Date.parse('2026-12-07T12:20:00Z')
    );
    expect(run).toEqual({ window: null, projects: [] });
  });

  test('sends the window of each project with credentials, skips the rest', async () => {
    const bodies: { url: string; body: Record<string, unknown> }[] = [];
    const run = await runDemoTraffic(env, Date.parse('2026-12-07T12:20:00Z'), {
      fetch: ((url: string, init: RequestInit) => {
        bodies.push({ url, body: JSON.parse(String(init.body)) });
        return Promise.resolve(new Response('{}', { status: 200 }));
      }) as typeof fetch,
      sleep: noSleep,
    });
    expect(run.projects.find((p) => p.project === 'saas')).toEqual({
      project: 'saas',
      skipped: 'no client secrets',
    });
    const shop = run.projects.find((p) => p.project === 'shop');
    expect(shop?.requests).toBeGreaterThan(0);
    expect(shop?.result?.ok).toBe(shop?.requests);
    expect(bodies.every((b) => b.url === 'https://api.example.com/track')).toBe(
      true
    );
    for (const { body } of bodies) {
      const payload = body.payload as { properties?: Record<string, unknown> };
      if (body.type !== 'track') {
        continue;
      }
      const at = Date.parse(String(payload.properties?.__timestamp));
      expect(at).toBeGreaterThanOrEqual(Date.parse('2026-12-07T12:10:00Z'));
      expect(at).toBeLessThan(Date.parse('2026-12-07T12:20:00Z'));
    }
  });
});

import { describe, expect, test } from 'bun:test';
import { DEMO_PROJECTS, DEMO_SEED, demoProject } from './config';
import { sendTrackRequests, sessionRequests, type TrackRequest } from './live';
import { csvField, csvHeader, sessionCsvLines } from './umami-csv';
import {
  DEMO_KEEP_DAYS,
  DEMO_ROLL_DAYS,
  type DemoSession,
  walkDemo,
  walkStartFor,
} from './walk';

const DAY = 86_400_000;
const START = new Date('2026-10-01T00:00:00Z');
const shop = demoProject('shop');
const saas = demoProject('saas');

function sessions(until: Date, project = shop): DemoSession[] {
  const out: DemoSession[] = [];
  walkDemo(
    {
      seed: DEMO_SEED,
      archetype: project.archetype,
      sessionsPerDay: project.sessionsPerDay,
      start: START,
      until,
    },
    (session) => out.push(session)
  );
  return out;
}

function requestsIn(
  list: DemoSession[],
  from: Date,
  until: Date,
  project = shop
): TrackRequest[] {
  return list.flatMap((session) =>
    sessionRequests(project.archetype, session, from, until)
  );
}

describe('walkDemo', () => {
  const until = new Date(START.getTime() + 3 * DAY + 13 * 3_600_000);
  const first = sessions(until);

  test('is deterministic', () => {
    const again = sessions(until);
    expect(again.map((s) => s.id)).toEqual(first.map((s) => s.id));
    expect(JSON.stringify(again)).toBe(JSON.stringify(first));
  });

  test('a later run continues an earlier one without changing it', () => {
    const later = sessions(new Date(until.getTime() + 5 * 3_600_000));
    expect(later.length).toBeGreaterThan(first.length);
    expect(JSON.stringify(later.slice(0, first.length))).toBe(
      JSON.stringify(first)
    );
  });

  test('sessions start before `until`, in order, with no AI events', () => {
    for (const [index, session] of first.entries()) {
      expect(session.start.getTime()).toBeLessThan(until.getTime());
      if (index > 0) {
        expect(session.start.getTime()).toBeGreaterThanOrEqual(
          first[index - 1]?.start.getTime() ?? 0
        );
      }
      expect(session.events.some((event) => event.ai)).toBe(false);
    }
  });

  test('visitors come back: some devices and people appear more than once', () => {
    const people = first.flatMap((s) => s.events.map((e) => e.person?.id));
    const counted = new Map<string, number>();
    for (const id of people.filter(Boolean) as string[]) {
      counted.set(id, (counted.get(id) ?? 0) + 1);
    }
    expect([...counted.values()].some((count) => count > 1)).toBe(true);
  });

  test('restarts the walk only after a long run', () => {
    expect(walkStartFor(START, new Date(START.getTime() + 200 * DAY))).toEqual(
      START
    );
    const late = new Date(
      START.getTime() + (DEMO_KEEP_DAYS + DEMO_ROLL_DAYS + 3) * DAY
    );
    const from = walkStartFor(START, late);
    expect(from.getTime()).toBe(START.getTime() + DEMO_ROLL_DAYS * DAY);
    expect((late.getTime() - from.getTime()) / DAY).toBeGreaterThan(
      DEMO_KEEP_DAYS
    );
  });

  test('refuses a native-app archetype', () => {
    expect(() =>
      walkDemo(
        {
          seed: DEMO_SEED,
          archetype: { ...shop.archetype, deviceClass: 'native' },
          sessionsPerDay: 10,
          start: START,
          until,
        },
        () => undefined
      )
    ).toThrow('native app');
  });
});

describe('demo volume', () => {
  test('stays near the documented 3,000 to 5,000 events a day', () => {
    const days = 14;
    const until = new Date(START.getTime() + days * DAY);
    let events = 0;
    for (const project of DEMO_PROJECTS) {
      for (const session of sessions(until, project)) {
        events += session.events.length;
      }
    }
    const perDay = events / days;
    expect(perDay).toBeGreaterThan(3000);
    expect(perDay).toBeLessThan(5000);
  });
});

describe('sessionRequests', () => {
  const until = new Date(START.getTime() + 2 * DAY);
  const list = sessions(until, saas);

  test('consecutive windows add up to one window', () => {
    const a = new Date(until.getTime() - 30 * 60_000);
    const b = new Date(until.getTime() - 20 * 60_000);
    const c = new Date(until.getTime() - 10 * 60_000);
    const whole = requestsIn(list, a, c, saas).map((r) =>
      JSON.stringify(r.body)
    );
    const parts = [
      ...requestsIn(list, a, b, saas),
      ...requestsIn(list, b, c, saas),
    ].map((r) => JSON.stringify(r.body));
    expect(parts.sort()).toEqual(whole.sort());
  });

  test('tracks carry the event time, device, address and path', () => {
    const from = new Date(START.getTime() + DAY);
    const requests = requestsIn(list, from, until, saas);
    const tracks = requests.filter((r) => r.body.type === 'track');
    expect(tracks.length).toBeGreaterThan(0);
    for (const request of tracks) {
      const payload = request.body.payload as {
        properties: Record<string, unknown>;
      };
      const at = Date.parse(String(payload.properties.__timestamp));
      expect(at).toBeGreaterThanOrEqual(from.getTime());
      expect(at).toBeLessThan(until.getTime());
      expect(payload.properties.__deviceId).toBeString();
      expect(payload.properties.__ip).toBeString();
      if (payload.properties.__path) {
        expect(String(payload.properties.__path)).toStartWith(
          'https://app.acme.test/'
        );
      }
    }
  });

  test('identify comes before the first event that carries the person', () => {
    const requests = requestsIn(list, START, until, saas);
    const identified = new Set<string>();
    for (const request of requests) {
      const payload = request.body.payload as { profileId?: string };
      if (request.body.type === 'identify') {
        identified.add(String(payload.profileId));
      } else if (payload.profileId) {
        expect(identified.has(payload.profileId)).toBe(true);
      }
    }
    expect(identified.size).toBeGreaterThan(0);
  });
});

describe('umami csv', () => {
  test('quotes only what needs it', () => {
    expect(csvField('plain')).toBe('plain');
    expect(csvField('a,b')).toBe('"a,b"');
    expect(csvField('say "hi"')).toBe('"say ""hi"""');
    expect(csvField(undefined)).toBe('');
    expect(csvField(12)).toBe('12');
  });

  test('one row per event before `until`, with properties and revenue', () => {
    const until = new Date(START.getTime() + 3 * DAY);
    const list = sessions(until);
    const columns = csvHeader().trim().split(',');
    const lines = list.flatMap((session) =>
      sessionCsvLines(shop.archetype, session, until)
    );
    const events = list.reduce((sum, s) => sum + s.events.length, 0);
    expect(lines.length).toBeLessThanOrEqual(events);
    expect(lines.length).toBeGreaterThan(events * 0.95);
    const revenue = lines.filter((line) => line.includes(',revenue,'));
    expect(revenue.length).toBeGreaterThan(0);
    expect(revenue[0]?.trim().endsWith(',')).toBe(false);
    const purchase = lines.find((line) => line.includes(',purchase,'));
    expect(purchase).toContain('""payment""');
    expect(columns).toContain('event_data');
    expect(columns).toContain('revenue');
  });
});

describe('sendTrackRequests', () => {
  const request: TrackRequest = {
    at: new Date(),
    userAgent: 'Mozilla/5.0 test',
    body: { type: 'track', payload: { name: 'screen_view' } },
  };
  const options = {
    apiUrl: 'https://api.example.com/',
    clientId: 'id',
    clientSecret: 'secret',
    sdk: { name: 'web', version: '1.0.0' },
    perSecond: 5,
  };

  test('posts to /track with the client, SDK and browser headers, paced', async () => {
    const calls: { url: string; headers: Record<string, string> }[] = [];
    const sleeps: number[] = [];
    const result = await sendTrackRequests([request, request, request], {
      ...options,
      fetch: ((url: string, init: RequestInit) => {
        calls.push({ url, headers: init.headers as Record<string, string> });
        return Promise.resolve(new Response('{}', { status: 200 }));
      }) as typeof fetch,
      sleep: (ms) => {
        sleeps.push(ms);
        return Promise.resolve();
      },
    });
    expect(result).toMatchObject({ sent: 3, ok: 3, failed: 0 });
    expect(calls[0]?.url).toBe('https://api.example.com/track');
    expect(calls[0]?.headers).toMatchObject({
      'openpanel-client-id': 'id',
      'openpanel-client-secret': 'secret',
      'openpanel-sdk-name': 'web',
      'user-agent': 'Mozilla/5.0 test',
    });
    expect(sleeps).toEqual([200, 200]);
  });

  test('waits and retries once on 429, and counts failures', async () => {
    const statuses = [429, 202, 429, 429];
    const result = await sendTrackRequests([request, request], {
      ...options,
      fetch: (() =>
        Promise.resolve(
          new Response('', { status: statuses.shift() ?? 500 })
        )) as unknown as typeof fetch,
      sleep: () => Promise.resolve(),
    });
    expect(result).toMatchObject({ sent: 2, ok: 1, failed: 1 });
    expect(result.statuses).toEqual({ '202': 1, '429': 1 });
  });
});
